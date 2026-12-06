// Bearer token auth for the API. Login mints a token, good for 1 hour.
// The token is stateless (HMAC signed), so it works the same on local dev
// and on Vercel, where each API route runs separately and cannot share
// tokens stored in memory or in a table.
import { NextRequest } from "next/server";
import crypto from "crypto";

export const LOGIN_USER = "integration";
export const LOGIN_PASS = "deltek123";

const SECRET = process.env.DELTEK_SESSION_SECRET || "deltek-sample-secret-change-me";
const ONE_HOUR_MS = 60 * 60 * 1000;

export async function mintToken(): Promise<{ token: string; expiresIn: number }> {
  const exp = Date.now() + ONE_HOUR_MS;
  const payload = `${LOGIN_USER}.${exp}`;
  const sig = crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
  const token = Buffer.from(`${payload}.${sig}`).toString("base64url");
  return { token, expiresIn: 3600 };
}

export function verifyToken(token: string): boolean {
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const [username, exp, sig] = decoded.split(".");
    if (!username || !exp || !sig) return false;
    if (username !== LOGIN_USER) return false;
    if (Number(exp) < Date.now()) return false;
    const expected = crypto
      .createHmac("sha256", SECRET)
      .update(`${username}.${exp}`)
      .digest("hex");
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  } catch {
    return false;
  }
}

export async function requireAuth(req: NextRequest): Promise<boolean> {
  const header = req.headers.get("authorization") || "";
  const token = header.replace(/^Bearer\s+/i, "").trim();
  if (!token) return false;
  return verifyToken(token);
}

export function unauthorized() {
  return new Response(JSON.stringify({ error: "unauthorized" }), {
    status: 401,
    headers: { "Content-Type": "application/json" },
  });
}
