from fastapi import FastAPI, APIRouter, HTTPException, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Literal
import uuid
from datetime import datetime, date, timezone
from collections import defaultdict
import io
import csv


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

logger = logging.getLogger(__name__)

# ============== Models ==============

PROPERTY_IMAGES = {
    "ap_palmares": "https://images.pexels.com/photos/31656143/pexels-photo-31656143.jpeg",
    "ap_praia": "https://images.unsplash.com/photo-1768568080838-99d3db4ec953?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NzR8MHwxfHNlYXJjaHwxfHxiZWFjaGZyb250JTIwYXBhcnRtZW50JTIwYmFsY29ueSUyMHZpZXd8ZW58MHx8fHwxNzc4NTg5OTkyfDA&ixlib=rb-4.1.0&q=85",
    "ap_sorocaba": "https://images.pexels.com/photos/35339499/pexels-photo-35339499.jpeg",
    "casa": "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NzN8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjBob3VzZXxlbnwwfHx8fDE3Nzg1ODk5OTJ8MA&ixlib=rb-4.1.0&q=85",
    "galpao": "https://images.pexels.com/photos/32390903/pexels-photo-32390903.jpeg",
}

DEFAULT_PROPERTIES = [
    {"name": "AP Palmares", "key": "ap_palmares", "icon": "Building2"},
    {"name": "AP Praia", "key": "ap_praia", "icon": "Waves"},
    {"name": "AP Sorocaba", "key": "ap_sorocaba", "icon": "Building"},
    {"name": "Casa", "key": "casa", "icon": "Home"},
    {"name": "Galpão", "key": "galpao", "icon": "Warehouse"},
]

DEFAULT_CATEGORIES = [
    {"key": "agua", "name": "Água", "icon": "Droplet", "color": "#5B8DB8"},
    {"key": "luz", "name": "Luz", "icon": "Lightbulb", "color": "#8FA8C9"},
    {"key": "condominio", "name": "Condomínio", "icon": "Building", "color": "#7AAE8C"},
    {"key": "internet", "name": "Internet", "icon": "Wifi", "color": "#6F9BC3"},
    {"key": "gas", "name": "Gás", "icon": "Flame", "color": "#D08B8B"},
    {"key": "iptu", "name": "IPTU", "icon": "Landmark", "color": "#A0BFA9"},
    {"key": "convenio", "name": "Convênio", "icon": "Heart", "color": "#C9A2A2"},
    {"key": "escola", "name": "Escola", "icon": "GraduationCap", "color": "#88B898"},
    {"key": "telefone", "name": "Telefone", "icon": "Phone", "color": "#6F9BC3"},
]


class PropertyCreate(BaseModel):
    name: str
    key: Optional[str] = None
    icon: Optional[str] = "Building"
    image_url: Optional[str] = None


class Property(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    key: str
    icon: str = "Building"
    image_url: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class CategoryCreate(BaseModel):
    name: str
    icon: Optional[str] = "Tag"
    color: Optional[str] = "#5C6B64"


class Category(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    key: str
    name: str
    icon: str = "Tag"
    color: str = "#5C6B64"
    is_default: bool = False


class ExpenseCreate(BaseModel):
    property_id: str
    category_key: str
    title: Optional[str] = None
    amount: float
    due_date: str  # YYYY-MM-DD
    status: Literal["pago", "pendente", "atrasado"] = "pendente"
    type: Literal["particular", "flutuante"] = "particular"
    is_recurring: bool = False
    notes: Optional[str] = ""
    attachment: Optional[str] = None  # base64
    paid_at: Optional[str] = None


class ExpenseUpdate(BaseModel):
    property_id: Optional[str] = None
    category_key: Optional[str] = None
    title: Optional[str] = None
    amount: Optional[float] = None
    due_date: Optional[str] = None
    status: Optional[Literal["pago", "pendente", "atrasado"]] = None
    type: Optional[Literal["particular", "flutuante"]] = None
    is_recurring: Optional[bool] = None
    notes: Optional[str] = None
    attachment: Optional[str] = None
    paid_at: Optional[str] = None


class Expense(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    property_id: str
    category_key: str
    title: str = ""
    amount: float
    due_date: str
    status: Literal["pago", "pendente", "atrasado"] = "pendente"
    type: Literal["particular", "flutuante"] = "particular"
    is_recurring: bool = False
    notes: str = ""
    attachment: Optional[str] = None
    paid_at: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


# ============== Helpers ==============

def slugify(text: str) -> str:
    import re, unicodedata
    text = unicodedata.normalize('NFKD', text).encode('ascii', 'ignore').decode()
    text = re.sub(r'[^a-zA-Z0-9]+', '_', text).strip('_').lower()
    return text or str(uuid.uuid4())[:8]


def compute_status(exp: dict) -> str:
    """Auto-mark atrasado if past due and not paid."""
    if exp.get("status") == "pago":
        return "pago"
    try:
        due = datetime.strptime(exp["due_date"], "%Y-%m-%d").date()
        if due < date.today():
            return "atrasado"
    except Exception:
        pass
    return "pendente"


def clean_doc(doc: dict) -> dict:
    if doc is None:
        return doc
    doc.pop("_id", None)
    return doc


async def ensure_seed():
    """Seed default properties and categories if empty."""
    count_props = await db.properties.count_documents({})
    if count_props == 0:
        for p in DEFAULT_PROPERTIES:
            prop = Property(
                name=p["name"],
                key=p["key"],
                icon=p["icon"],
                image_url=PROPERTY_IMAGES.get(p["key"]),
            )
            await db.properties.insert_one(prop.model_dump())
    count_cats = await db.categories.count_documents({})
    if count_cats == 0:
        for c in DEFAULT_CATEGORIES:
            cat = Category(
                key=c["key"],
                name=c["name"],
                icon=c["icon"],
                color=c["color"],
                is_default=True,
            )
            await db.categories.insert_one(cat.model_dump())


# ============== Routes ==============

@api_router.get("/")
async def root():
    return {"message": "Controle de Imóveis API"}


# ----- Properties -----
@api_router.get("/properties", response_model=List[Property])
async def list_properties():
    await ensure_seed()
    docs = await db.properties.find({}, {"_id": 0}).to_list(1000)
    return [Property(**d) for d in docs]


@api_router.post("/properties", response_model=Property)
async def create_property(payload: PropertyCreate):
    key = payload.key or slugify(payload.name)
    # avoid duplicates
    existing = await db.properties.find_one({"key": key}, {"_id": 0})
    if existing:
        key = f"{key}_{str(uuid.uuid4())[:4]}"
    prop = Property(
        name=payload.name,
        key=key,
        icon=payload.icon or "Building",
        image_url=payload.image_url or PROPERTY_IMAGES.get(key),
    )
    await db.properties.insert_one(prop.model_dump())
    return prop


@api_router.put("/properties/{property_id}", response_model=Property)
async def update_property(property_id: str, payload: PropertyCreate):
    update = {k: v for k, v in payload.model_dump().items() if v is not None}
    result = await db.properties.find_one_and_update(
        {"id": property_id},
        {"$set": update},
        return_document=True,
    )
    if not result:
        raise HTTPException(404, "Property not found")
    return Property(**clean_doc(result))


@api_router.delete("/properties/{property_id}")
async def delete_property(property_id: str):
    res = await db.properties.delete_one({"id": property_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "Property not found")
    await db.expenses.delete_many({"property_id": property_id})
    return {"ok": True}


# ----- Categories -----
@api_router.get("/categories", response_model=List[Category])
async def list_categories():
    await ensure_seed()
    docs = await db.categories.find({}, {"_id": 0}).to_list(1000)
    return [Category(**d) for d in docs]


@api_router.post("/categories", response_model=Category)
async def create_category(payload: CategoryCreate):
    key = slugify(payload.name)
    existing = await db.categories.find_one({"key": key}, {"_id": 0})
    if existing:
        key = f"{key}_{str(uuid.uuid4())[:4]}"
    cat = Category(
        key=key,
        name=payload.name,
        icon=payload.icon or "Tag",
        color=payload.color or "#5C6B64",
        is_default=False,
    )
    await db.categories.insert_one(cat.model_dump())
    return cat


@api_router.delete("/categories/{category_id}")
async def delete_category(category_id: str):
    cat = await db.categories.find_one({"id": category_id}, {"_id": 0})
    if not cat:
        raise HTTPException(404, "Category not found")
    if cat.get("is_default"):
        raise HTTPException(400, "Cannot delete default category")
    await db.categories.delete_one({"id": category_id})
    return {"ok": True}


# ----- Expenses -----
@api_router.get("/expenses", response_model=List[Expense])
async def list_expenses(
    property_id: Optional[str] = None,
    type: Optional[str] = None,
    month: Optional[int] = None,
    year: Optional[int] = None,
    status: Optional[str] = None,
):
    q = {}
    if property_id:
        q["property_id"] = property_id
    if type:
        q["type"] = type
    if status:
        q["status"] = status
    docs = await db.expenses.find(q, {"_id": 0}).to_list(5000)
    out = []
    for d in docs:
        # Auto-update status
        new_status = compute_status(d)
        if new_status != d.get("status"):
            d["status"] = new_status
            await db.expenses.update_one({"id": d["id"]}, {"$set": {"status": new_status}})
        # Filter by month/year on due_date
        if month or year:
            try:
                due = datetime.strptime(d["due_date"], "%Y-%m-%d").date()
                if month and due.month != month:
                    continue
                if year and due.year != year:
                    continue
            except Exception:
                continue
        out.append(Expense(**d))
    # Sort by due_date desc
    out.sort(key=lambda e: e.due_date, reverse=True)
    return out


@api_router.get("/expenses/{expense_id}", response_model=Expense)
async def get_expense(expense_id: str):
    doc = await db.expenses.find_one({"id": expense_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Expense not found")
    return Expense(**doc)


@api_router.post("/expenses", response_model=Expense)
async def create_expense(payload: ExpenseCreate):
    # Validate property exists
    prop = await db.properties.find_one({"id": payload.property_id}, {"_id": 0})
    if not prop:
        raise HTTPException(400, "Property not found")
    data = payload.model_dump()
    if not data.get("title"):
        cat = await db.categories.find_one({"key": data["category_key"]}, {"_id": 0})
        data["title"] = cat["name"] if cat else data["category_key"].title()
    # Compute initial status
    data["status"] = compute_status(data)
    exp = Expense(**data)
    await db.expenses.insert_one(exp.model_dump())
    return exp


@api_router.put("/expenses/{expense_id}", response_model=Expense)
async def update_expense(expense_id: str, payload: ExpenseUpdate):
    update = {k: v for k, v in payload.model_dump().items() if v is not None}
    if update.get("status") == "pago" and not update.get("paid_at"):
        update["paid_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.expenses.find_one_and_update(
        {"id": expense_id},
        {"$set": update},
        return_document=True,
    )
    if not result:
        raise HTTPException(404, "Expense not found")
    clean_doc(result)
    # recompute status if not paid
    if result.get("status") != "pago":
        new_s = compute_status(result)
        if new_s != result["status"]:
            result["status"] = new_s
            await db.expenses.update_one({"id": expense_id}, {"$set": {"status": new_s}})
    return Expense(**result)


@api_router.post("/expenses/{expense_id}/pay", response_model=Expense)
async def mark_paid(expense_id: str):
    now = datetime.now(timezone.utc).isoformat()
    result = await db.expenses.find_one_and_update(
        {"id": expense_id},
        {"$set": {"status": "pago", "paid_at": now}},
        return_document=True,
    )
    if not result:
        raise HTTPException(404, "Expense not found")
    return Expense(**clean_doc(result))


@api_router.delete("/expenses/{expense_id}")
async def delete_expense(expense_id: str):
    res = await db.expenses.delete_one({"id": expense_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "Expense not found")
    return {"ok": True}


# ----- Dashboard / Stats -----
@api_router.get("/stats/summary")
async def stats_summary(month: Optional[int] = None, year: Optional[int] = None):
    today = date.today()
    month = month or today.month
    year = year or today.year
    docs = await db.expenses.find({}, {"_id": 0}).to_list(10000)
    # auto-update statuses
    for d in docs:
        ns = compute_status(d)
        if ns != d.get("status"):
            d["status"] = ns
            await db.expenses.update_one({"id": d["id"]}, {"$set": {"status": ns}})
    # filter by month/year
    filt = []
    for d in docs:
        try:
            due = datetime.strptime(d["due_date"], "%Y-%m-%d").date()
        except Exception:
            continue
        if due.month == month and due.year == year:
            filt.append(d)
    total = sum(d["amount"] for d in filt)
    pago = sum(d["amount"] for d in filt if d["status"] == "pago")
    pendente = sum(d["amount"] for d in filt if d["status"] == "pendente")
    atrasado = sum(d["amount"] for d in filt if d["status"] == "atrasado")

    by_prop = defaultdict(float)
    by_cat = defaultdict(float)
    for d in filt:
        by_prop[d["property_id"]] += d["amount"]
        by_cat[d["category_key"]] += d["amount"]

    props = await db.properties.find({}, {"_id": 0}).to_list(1000)
    prop_map = {p["id"]: p["name"] for p in props}
    by_property = [
        {"property_id": pid, "name": prop_map.get(pid, "—"), "amount": amt}
        for pid, amt in by_prop.items()
    ]
    by_property.sort(key=lambda x: x["amount"], reverse=True)

    cats = await db.categories.find({}, {"_id": 0}).to_list(1000)
    cat_map = {c["key"]: c for c in cats}
    by_category = [
        {
            "category_key": ck,
            "name": cat_map.get(ck, {}).get("name", ck),
            "color": cat_map.get(ck, {}).get("color", "#5C6B64"),
            "amount": amt,
        }
        for ck, amt in by_cat.items()
    ]
    by_category.sort(key=lambda x: x["amount"], reverse=True)

    # Upcoming (next 14 days, not paid)
    upcoming = []
    for d in docs:
        if d.get("status") == "pago":
            continue
        try:
            due = datetime.strptime(d["due_date"], "%Y-%m-%d").date()
        except Exception:
            continue
        delta = (due - today).days
        if -30 <= delta <= 14:
            d["days_until_due"] = delta
            d["property_name"] = prop_map.get(d["property_id"], "—")
            d["category_name"] = cat_map.get(d["category_key"], {}).get("name", d["category_key"])
            upcoming.append(Expense(**{k: v for k, v in d.items() if k in Expense.model_fields}).model_dump() | {
                "days_until_due": delta,
                "property_name": d["property_name"],
                "category_name": d["category_name"],
            })
    upcoming.sort(key=lambda x: x["due_date"])

    return {
        "month": month,
        "year": year,
        "total": total,
        "pago": pago,
        "pendente": pendente,
        "atrasado": atrasado,
        "count": len(filt),
        "by_property": by_property,
        "by_category": by_category,
        "upcoming": upcoming[:20],
    }


# ----- Export -----
@api_router.get("/expenses/export/csv")
async def export_csv(
    property_id: Optional[str] = None,
    month: Optional[int] = None,
    year: Optional[int] = None,
):
    q = {}
    if property_id:
        q["property_id"] = property_id
    docs = await db.expenses.find(q, {"_id": 0}).to_list(10000)
    props = await db.properties.find({}, {"_id": 0}).to_list(1000)
    cats = await db.categories.find({}, {"_id": 0}).to_list(1000)
    prop_map = {p["id"]: p["name"] for p in props}
    cat_map = {c["key"]: c["name"] for c in cats}

    rows = []
    for d in docs:
        try:
            due = datetime.strptime(d["due_date"], "%Y-%m-%d").date()
        except Exception:
            continue
        if month and due.month != month:
            continue
        if year and due.year != year:
            continue
        rows.append({
            "Imóvel": prop_map.get(d["property_id"], "—"),
            "Categoria": cat_map.get(d["category_key"], d["category_key"]),
            "Título": d.get("title", ""),
            "Valor (R$)": f"{d['amount']:.2f}".replace(".", ","),
            "Vencimento": due.strftime("%d/%m/%Y"),
            "Status": d.get("status", "").capitalize(),
            "Tipo": d.get("type", "").capitalize(),
            "Recorrente": "Sim" if d.get("is_recurring") else "Não",
            "Pago em": d.get("paid_at") or "",
            "Observações": d.get("notes", ""),
        })
    output = io.StringIO()
    if rows:
        writer = csv.DictWriter(output, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)
    return {"csv": output.getvalue(), "count": len(rows)}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)


@app.on_event("startup")
async def startup_event():
    await ensure_seed()


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
