import type { Subscription, CatalogItem, Stats, User } from "./types";

// In production set VITE_API_URL to your backend URL (e.g. https://xxx.onrender.com).
// In local dev leave it empty — Vite proxies /api to the backend.
const BASE = (import.meta.env.VITE_API_URL || "") + "/api";

// Bearer token fallback (used when cross-site cookies are blocked by the browser).
const TOKEN_KEY = "sm_token";
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t: string) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

async function req<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Error ${res.status}`);
  return data as T;
}

type AuthOk = { user: User; token: string };

export const api = {
  register: (email: string, password: string) =>
    req<AuthOk>("/auth/register", { method: "POST", body: JSON.stringify({ email, password }) }),
  login: (email: string, password: string) =>
    req<AuthOk>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  logout: () => req<{ ok: boolean }>("/auth/logout", { method: "POST" }),
  me: () => req<{ user: User }>("/auth/me"),

  catalog: () => req<CatalogItem[]>("/catalog"),
  list: () => req<Subscription[]>("/subscriptions"),
  add: (s: Partial<Subscription>) => req<Subscription>("/subscriptions", { method: "POST", body: JSON.stringify(s) }),
  update: (id: number, patch: Partial<Subscription>) =>
    req<Subscription>(`/subscriptions/${id}`, { method: "PUT", body: JSON.stringify(patch) }),
  remove: (id: number) => req<{ ok: boolean }>(`/subscriptions/${id}`, { method: "DELETE" }),
  stats: () => req<Stats>("/stats"),
};
