import { NextRequest } from "next/server";
import { readTable, writeTable } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { requireAuth, unauthorized } from "@/lib/auth";
import { calcHours } from "@/lib/hours";
import type { Timesheet } from "@/lib/types";

function validateLines(lines: any[]): string | null {
  if (!Array.isArray(lines)) return "lines must be an array";
  for (const l of lines) {
    if (!l.projectId || !l.task || !l.payType) return "each line needs projectId, task and payType";
    for (const [date, d] of Object.entries<any>(l.days || {})) {
      if (!d.start || !d.end) return `start and end are required on ${date}`;
      if (d.end <= d.start) return `end must be after start on ${date}`;
      const h = calcHours(d.start, d.end, d.meal ?? 0.5);
      if (h <= 0 || h > 24) return `hours must be > 0 and <= 24 on ${date}`;
    }
  }
  return null;
}

export async function GET(req: NextRequest) {
  if (!(await requireAuth(req))) return unauthorized();
  await ensureSeeded();
  const rows = (await readTable("timesheets")) as Timesheet[];
  const week = req.nextUrl.searchParams.get("week");
  const employeeId = req.nextUrl.searchParams.get("employeeId");
  const status = req.nextUrl.searchParams.get("status");
  let out = rows;
  if (week) out = out.filter((t) => t.weekStart === week);
  if (employeeId) out = out.filter((t) => t.employeeId === employeeId);
  if (status) out = out.filter((t) => t.status === status);
  return Response.json(out);
}

export async function POST(req: NextRequest) {
  if (!(await requireAuth(req))) return unauthorized();
  const body = await req.json().catch(() => ({}));
  if (!body.employeeId || !body.weekStart) {
    return new Response(JSON.stringify({ error: "employeeId and weekStart are required" }), { status: 400 });
  }
  const err = validateLines(body.lines || []);
  if (err) return new Response(JSON.stringify({ error: err }), { status: 400 });
  const rows = (await readTable("timesheets")) as Timesheet[];
  const id = body.id || `TS-${body.employeeId.replace("-", "")}-${body.weekStart.replaceAll("-", "")}`;
  if (rows.some((t) => t.id === id)) {
    return new Response(JSON.stringify({ error: "timesheet already exists, use PUT" }), { status: 409 });
  }
  const ts: Timesheet = { id, employeeId: body.employeeId, weekStart: body.weekStart, status: "draft", lines: body.lines || [] };
  rows.push(ts);
  await writeTable("timesheets", rows);
  return new Response(JSON.stringify(ts), { status: 201 });
}
