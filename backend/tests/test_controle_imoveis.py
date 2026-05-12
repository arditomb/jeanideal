"""Backend API tests for Controle de Imóveis (Real Estate Cost Control)."""
import os
import pytest
import requests
from datetime import date, timedelta

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL") or os.environ.get("EXPO_BACKEND_URL")
if not BASE_URL:
    # fallback to frontend .env value
    with open("/app/frontend/.env") as f:
        for line in f:
            if line.startswith("EXPO_PUBLIC_BACKEND_URL"):
                BASE_URL = line.split("=", 1)[1].strip()
                break
BASE_URL = BASE_URL.rstrip("/")

API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def s():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    return sess


# ---------- Properties ----------
class TestProperties:
    def test_list_properties_seeds_five_defaults(self, s):
        r = s.get(f"{API}/properties", timeout=30)
        assert r.status_code == 200
        data = r.json()
        names = {p["name"] for p in data}
        expected = {"AP Palmares", "AP Praia", "AP Sorocaba", "Casa", "Galpão"}
        assert expected.issubset(names), f"Missing default properties. Got: {names}"
        # Validate fields
        for p in data:
            assert "id" in p and "key" in p and "name" in p

    def test_create_and_delete_property(self, s):
        payload = {"name": "TEST_Imovel_X"}
        r = s.post(f"{API}/properties", json=payload, timeout=30)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["name"] == "TEST_Imovel_X"
        pid = body["id"]
        # verify in list
        r2 = s.get(f"{API}/properties", timeout=30)
        assert any(p["id"] == pid for p in r2.json())
        # delete
        rd = s.delete(f"{API}/properties/{pid}", timeout=30)
        assert rd.status_code == 200


# ---------- Categories ----------
class TestCategories:
    def test_list_categories_seeds_nine(self, s):
        r = s.get(f"{API}/categories", timeout=30)
        assert r.status_code == 200
        data = r.json()
        keys = {c["key"] for c in data}
        expected = {"agua", "luz", "condominio", "internet", "gas", "iptu", "convenio", "escola", "telefone"}
        assert expected.issubset(keys), f"Missing defaults. Got: {keys}"

    def test_create_and_delete_custom_category(self, s):
        payload = {"name": "TEST_Jardinagem", "color": "#88B898"}
        r = s.post(f"{API}/categories", json=payload, timeout=30)
        assert r.status_code == 200
        cat = r.json()
        assert cat["name"] == "TEST_Jardinagem"
        assert cat["is_default"] is False
        cid = cat["id"]
        # cannot delete defaults
        r_list = s.get(f"{API}/categories", timeout=30).json()
        default = next(c for c in r_list if c["is_default"])
        r_def = s.delete(f"{API}/categories/{default['id']}", timeout=30)
        assert r_def.status_code == 400
        # delete custom
        rd = s.delete(f"{API}/categories/{cid}", timeout=30)
        assert rd.status_code == 200


# ---------- Expenses CRUD ----------
class TestExpenses:
    @pytest.fixture(scope="class")
    def property_id(self, s):
        props = s.get(f"{API}/properties", timeout=30).json()
        return props[0]["id"]

    def test_create_get_update_pay_delete(self, s, property_id):
        future = (date.today() + timedelta(days=5)).isoformat()
        payload = {
            "property_id": property_id,
            "category_key": "luz",
            "title": "TEST_Conta_Luz",
            "amount": 123.45,
            "due_date": future,
            "type": "particular",
            "is_recurring": False,
        }
        r = s.post(f"{API}/expenses", json=payload, timeout=30)
        assert r.status_code == 200, r.text
        exp = r.json()
        eid = exp["id"]
        assert exp["status"] == "pendente"
        assert exp["amount"] == 123.45

        # GET
        rg = s.get(f"{API}/expenses/{eid}", timeout=30)
        assert rg.status_code == 200
        assert rg.json()["title"] == "TEST_Conta_Luz"

        # Update amount
        ru = s.put(f"{API}/expenses/{eid}", json={"amount": 200.00}, timeout=30)
        assert ru.status_code == 200
        assert ru.json()["amount"] == 200.00

        # Pay
        rp = s.post(f"{API}/expenses/{eid}/pay", timeout=30)
        assert rp.status_code == 200
        body = rp.json()
        assert body["status"] == "pago"
        assert body["paid_at"] is not None

        # Delete
        rd = s.delete(f"{API}/expenses/{eid}", timeout=30)
        assert rd.status_code == 200
        rg2 = s.get(f"{API}/expenses/{eid}", timeout=30)
        assert rg2.status_code == 404

    def test_auto_status_atrasado(self, s, property_id):
        past = (date.today() - timedelta(days=3)).isoformat()
        payload = {
            "property_id": property_id,
            "category_key": "agua",
            "amount": 50.0,
            "due_date": past,
            "type": "particular",
        }
        r = s.post(f"{API}/expenses", json=payload, timeout=30)
        assert r.status_code == 200
        exp = r.json()
        # compute_status should mark as atrasado on insert
        assert exp["status"] == "atrasado", f"Expected atrasado, got {exp['status']}"
        s.delete(f"{API}/expenses/{exp['id']}", timeout=30)

    def test_filters_by_property_and_status(self, s, property_id):
        # create one paid, one pending
        d_future = (date.today() + timedelta(days=10)).isoformat()
        e1 = s.post(f"{API}/expenses", json={
            "property_id": property_id, "category_key": "gas",
            "amount": 10.0, "due_date": d_future, "type": "particular",
        }, timeout=30).json()
        e2 = s.post(f"{API}/expenses", json={
            "property_id": property_id, "category_key": "gas",
            "amount": 20.0, "due_date": d_future, "type": "flutuante",
            "is_recurring": True,
        }, timeout=30).json()
        s.post(f"{API}/expenses/{e1['id']}/pay", timeout=30)

        # filter property + status=pago
        r = s.get(f"{API}/expenses", params={"property_id": property_id, "status": "pago"}, timeout=30)
        assert r.status_code == 200
        ids = {x["id"] for x in r.json()}
        assert e1["id"] in ids
        assert e2["id"] not in ids

        # filter type=flutuante
        r2 = s.get(f"{API}/expenses", params={"type": "flutuante"}, timeout=30)
        ids2 = {x["id"] for x in r2.json()}
        assert e2["id"] in ids2

        # month/year filter
        target = date.today() + timedelta(days=10)
        r3 = s.get(f"{API}/expenses", params={"month": target.month, "year": target.year}, timeout=30)
        assert r3.status_code == 200

        # cleanup
        s.delete(f"{API}/expenses/{e1['id']}", timeout=30)
        s.delete(f"{API}/expenses/{e2['id']}", timeout=30)


# ---------- Stats summary ----------
class TestStats:
    def test_summary_structure(self, s):
        r = s.get(f"{API}/stats/summary", timeout=30)
        assert r.status_code == 200
        body = r.json()
        for key in ["total", "pago", "pendente", "atrasado", "by_property", "by_category", "upcoming", "count", "month", "year"]:
            assert key in body, f"Missing key: {key}"
        assert isinstance(body["by_property"], list)
        assert isinstance(body["by_category"], list)
        assert isinstance(body["upcoming"], list)

    def test_summary_with_month_year(self, s):
        r = s.get(f"{API}/stats/summary", params={"month": 1, "year": 2026}, timeout=30)
        assert r.status_code == 200
        body = r.json()
        assert body["month"] == 1
        assert body["year"] == 2026


# ---------- Export CSV ----------
class TestExport:
    def test_export_csv_returns_data(self, s):
        r = s.get(f"{API}/expenses/export/csv", timeout=30)
        assert r.status_code == 200, r.text
        body = r.json()
        assert "csv" in body
        assert "count" in body
        if body["count"] > 0:
            assert "Imóvel" in body["csv"]
            assert "Categoria" in body["csv"]
