import { NextRequest } from "next/server";
import { readTable, writeTable } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { requireAuth, unauthorized } from "@/lib/auth";

export async function GET(req: NextRequest) {
  if (!(await requireAuth(req))) return unauthorized();
  await ensureSeeded();
  return Response.json(await readTable("projects"));
}

export async function POST(req: NextRequest) {
  if (!(await requireAuth(req))) return unauthorized();
  const body = await req.json().catch(() => ({}));
  if (!body.id || !body.name) {
    return new Response(JSON.stringify({ error: "id and name are required" }), { status: 400 });
  }
  const rows = await readTable("projects");
  if (rows.some((p: any) => p.id === body.id)) {
    return new Response(JSON.stringify({ error: "project already exists" }), { status: 409 });
  }
  const project = { id: body.id, name: body.name, tasks: Array.isArray(body.tasks) ? body.tasks : [] };
  rows.push(project);
  await writeTable("projects", rows);
  return new Response(JSON.stringify(project), { status: 201 });
}
