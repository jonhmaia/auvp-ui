"use client";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new ApiError(res.status, data?.error || `Erro ${res.status}`, data?.code);
    if (res.status === 401 && typeof window !== "undefined" && !window.location.pathname.startsWith("/onboarding")) {
      window.location.replace(new URL("/onboarding?expired=1", window.location.origin).toString());
    }
    throw err;
  }
  return data as T;
}
