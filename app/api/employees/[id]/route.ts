import { NextRequest } from "next/server";
import { readTable, writeTable } from "@/lib/db";
import { requireAuth, unauthorized } from "@/lib/auth";

// PUT /api/employees/:id — update an employee (used to edit the ADP associate ID inline).
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await requireAuth(req))) return unauthorized();
  const body = await req.json().catch(() => ({}));
  const rows = await readTable("employees");
  const i = rows.findIndex((e: any) => e.id === id);
  if (i < 0) return new Response(JSON.stringify({ error: "employee not found" }), { status: 404 });
  rows[i] = { ...rows[i], ...body, id: id };
  await writeTable("employees", rows);
  return Response.json(rows[i]);
}
