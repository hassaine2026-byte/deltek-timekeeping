// Small client helpers: token storage + authed fetch.
export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("deltek_token");
}

export async function api(path: string, opts: RequestInit = {}): Promise<any> {
  const token = getToken();
  const res = await fetch(path, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(opts.headers || {}),
    },
  });
  if (res.status === 401) {
    if (typeof window !== "undefined" && window.location.pathname !== "/signin") {
      window.location.href = "/signin";
    }
    throw new Error("Signed out. Please sign in again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as any).error || `Request failed (${res.status})`);
  return data;
}
