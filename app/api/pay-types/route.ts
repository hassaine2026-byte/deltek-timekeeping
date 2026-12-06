import { NextRequest } from "next/server";
import { readTable, writeTable } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { requireAuth, unauthorized } from "@/lib/auth";

export async function GET(req: NextRequest) {
  if (!(await requireAuth(req))) return unauthorized();
  await ensureSeeded();
  const rows = await readTable("payTypes");
  return Response.json(rows.map((r: any) => r.code || r));
}

export async function POST(req: NextRequest) {
  if (!(await requireAuth(req))) return unauthorized();
  const body = await req.json().catch(() => ({}));
  const code = String(body.code || "").trim().toUpperCase();
  if (!code) return new Response(JSON.stringify({ error: "code is required" }), { status: 400 });
  const rows = await readTable("payTypes");
  if (rows.some((r: any) => (r.code || r) === code)) {
    return new Response(JSON.stringify({ error: "pay type already exists" }), { status: 409 });
  }
  rows.push({ code });
  await writeTable("payTypes", rows);
  return new Response(JSON.stringify({ code }), { status: 201 });
}
