"use client";
import { useQuery } from "@tanstack/react-query";

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const form = typeof FormData !== "undefined" && init.body instanceof FormData;
  const res = await fetch(`/api/v1${path}`, {
    method: init.method ?? "GET",
    headers: { "X-Roam-Client": "web", ...(init.body && !form ? { "Content-Type": "application/json" } : {}) },
    body: form ? (init.body as FormData) : init.body ? JSON.stringify(init.body) : undefined,
  });
  if (!res.ok) throw new Error(errorMessage(await res.json().catch(() => null), res.status));
  return res.status === 204 ? (undefined as T) : res.json();
}

export function errorMessage(body: unknown, status: number): string {
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map((d) => `${d.loc?.at(-1)}: ${d.msg}`).join("; ");
  return `Request failed (${status}). Is the API running?`;
}

export function useApi<T>(path: string | null) {
  return useQuery<T>({ queryKey: [path], queryFn: () => api<T>(path!), enabled: !!path });
}
