import { NextRequest } from "next/server";
import { readTable, writeTable } from "@/lib/db";
import { requireAuth, unauthorized } from "@/lib/auth";
import { calcHours } from "@/lib/hours";
import type { Timesheet } from "@/lib/types";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await requireAuth(req))) return unauthorized();
  const rows = (await readTable("timesheets")) as Timesheet[];
  const ts = rows.find((t) => t.id === id);
  if (!ts) return new Response(JSON.stringify({ error: "timesheet not found" }), { status: 404 });
  return Response.json(ts);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await requireAuth(req))) return unauthorized();
  const body = await req.json().catch(() => ({}));
  const rows = (await readTable("timesheets")) as Timesheet[];
  const i = rows.findIndex((t) => t.id === id);
  if (i < 0) return new Response(JSON.stringify({ error: "timesheet not found" }), { status: 404 });
  if (rows[i].status === "sent") {
    return new Response(JSON.stringify({ error: "sent timesheet is locked" }), { status: 409 });
  }
  if (body.lines) {
    for (const l of body.lines) {
      for (const [date, d] of Object.entries<any>(l.days || {})) {
        if (!d.start || !d.end) return new Response(JSON.stringify({ error: `start and end are required on ${date}` }), { status: 400 });
        if (d.end <= d.start) return new Response(JSON.stringify({ error: `end must be after start on ${date}` }), { status: 400 });
        const h = calcHours(d.start, d.end, d.meal ?? 0.5);
        if (h <= 0 || h > 24) return new Response(JSON.stringify({ error: `hours must be > 0 and <= 24 on ${date}` }), { status: 400 });
      }
    }
    rows[i].lines = body.lines;
  }
  if (body.weekStart) rows[i].weekStart = body.weekStart;
  if (body.note !== undefined) rows[i].note = body.note;
  await writeTable("timesheets", rows);
  return Response.json(rows[i]);
}
