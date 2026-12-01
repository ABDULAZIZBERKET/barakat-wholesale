export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5050";

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("barakat_admin_token");
}

export function setAuthToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) localStorage.setItem("barakat_admin_token", token);
  else localStorage.removeItem("barakat_admin_token");
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  auth = false
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  if (auth) {
    const token = getAuthToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    let errMsg = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      errMsg = data.message || data.title || errMsg;
    } catch {}
    throw new Error(errMsg);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

export function getSessionId(): string {
  if (typeof window === "undefined") return "ssr";
  let sid = sessionStorage.getItem("barakat_sid");
  if (!sid) {
    sid = "v-" + Math.random().toString(36).substring(2, 12);
    sessionStorage.setItem("barakat_sid", sid);
  }
  return sid;
}

export function trackEvent(
  eventType: "PageView" | "JacketView" | "JacketClick" | "AddToCart" | "WhatsAppClick",
  jacketId?: number,
  path?: string
) {
  if (typeof window === "undefined") return;
  const deviceType = window.innerWidth < 768 ? "Mobile" : "Desktop";
  fetch(`${API_BASE}/api/analytics/track`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      eventType,
      jacketId: jacketId ?? null,
      sessionId: getSessionId(),
      path: path ?? window.location.pathname,
      deviceType,
    }),
  }).catch(() => {});
}
