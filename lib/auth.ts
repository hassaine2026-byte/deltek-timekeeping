// Bearer token auth for the API. Login mints a token, good for 1 hour.
import { NextRequest } from "next/server";
import { readTable, writeTable } from "./db";
import crypto from "crypto";

export const LOGIN_USER = "integration";
export const LOGIN_PASS = "deltek123";

export async function mintToken(): Promise<{ token: string; expiresIn: number }> {
  const token = crypto.randomBytes(24).toString("hex");
  const expiresAt = Date.now() + 60 * 60 * 1000; // 1 hour
  const tokens = await readTable("tokens");
  tokens.push({ token, expiresAt });
  await writeTable("tokens", tokens);
  return { token, expiresIn: 3600 };
}

export async function requireAuth(req: NextRequest): Promise<boolean> {
  const header = req.headers.get("authorization") || "";
  const token = header.replace(/^Bearer\s+/i, "").trim();
  if (!token) return false;
  const tokens = await readTable("tokens");
  const hit = tokens.find((t: any) => t.token === token);
  if (!hit) return false;
  if (Date.now() > Number(hit.expiresAt)) return false;
  return true;
}

export function unauthorized() {
  return new Response(JSON.stringify({ error: "unauthorized" }), {
    status: 401,
    headers: { "Content-Type": "application/json" },
  });
}
