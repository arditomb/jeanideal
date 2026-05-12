const BASE = process.env.EXPO_PUBLIC_BACKEND_URL;

async function request<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE}/api${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text}`);
  }
  return res.json();
}

export const api = {
  properties: {
    list: () => request<any[]>("/properties"),
    create: (data: any) =>
      request("/properties", { method: "POST", body: JSON.stringify(data) }),
    update: (id: string, data: any) =>
      request(`/properties/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    remove: (id: string) => request(`/properties/${id}`, { method: "DELETE" }),
  },
  categories: {
    list: () => request<any[]>("/categories"),
    create: (data: any) =>
      request("/categories", { method: "POST", body: JSON.stringify(data) }),
    remove: (id: string) => request(`/categories/${id}`, { method: "DELETE" }),
  },
  expenses: {
    list: (params: Record<string, any> = {}) => {
      const qs = new URLSearchParams(
        Object.entries(params).filter(([_, v]) => v !== undefined && v !== null && v !== "")
          .map(([k, v]) => [k, String(v)])
      ).toString();
      return request<any[]>(`/expenses${qs ? `?${qs}` : ""}`);
    },
    get: (id: string) => request(`/expenses/${id}`),
    create: (data: any) =>
      request("/expenses", { method: "POST", body: JSON.stringify(data) }),
    update: (id: string, data: any) =>
      request(`/expenses/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    pay: (id: string) => request(`/expenses/${id}/pay`, { method: "POST" }),
    remove: (id: string) => request(`/expenses/${id}`, { method: "DELETE" }),
    exportCsv: (params: Record<string, any> = {}) => {
      const qs = new URLSearchParams(
        Object.entries(params).filter(([_, v]) => v !== undefined && v !== null && v !== "")
          .map(([k, v]) => [k, String(v)])
      ).toString();
      return request<{ csv: string; count: number }>(`/expenses/export/csv${qs ? `?${qs}` : ""}`);
    },
  },
  stats: {
    summary: (month?: number, year?: number) => {
      const qs = new URLSearchParams();
      if (month) qs.append("month", String(month));
      if (year) qs.append("year", String(year));
      return request<any>(`/stats/summary${qs.toString() ? `?${qs}` : ""}`);
    },
  },
};

export type Property = {
  id: string;
  name: string;
  key: string;
  icon: string;
  image_url?: string;
};

export type Category = {
  id: string;
  key: string;
  name: string;
  icon: string;
  color: string;
  is_default: boolean;
};

export type Expense = {
  id: string;
  property_id: string;
  category_key: string;
  title: string;
  amount: number;
  due_date: string;
  status: "pago" | "pendente" | "atrasado";
  type: "particular" | "flutuante";
  is_recurring: boolean;
  notes: string;
  attachment?: string | null;
  paid_at?: string | null;
};
