import { NextRequest } from "next/server";
import { readTable, writeTable } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { requireAuth, unauthorized } from "@/lib/auth";
import { mondayOf, roundToQuarter } from "@/lib/hours";
import type { Timesheet } from "@/lib/types";

// POST /api/clock {employeeId, action: "in"|"out"}
// Clock-in sets today's start, clock-out sets today's end on the current
// week's timesheet (creates today's line if needed, project 1001/Build, REG).
export async function POST(req: NextRequest) {
  if (!(await requireAuth(req))) return unauthorized();
  await ensureSeeded();
  const body = await req.json().catch(() => ({}));
  const employeeId = body.employeeId as string;
  const action = body.action as "in" | "out";
  if (!employeeId || (action !== "in" && action !== "out")) {
    return new Response(JSON.stringify({ error: "employeeId and action in|out are required" }), { status: 400 });
  }
  const today = new Date().toISOString().slice(0, 10);
  const weekStart = mondayOf(today);
  const now = roundToQuarter(new Date());

  const punches = await readTable("punches");
  punches.push({ id: `P-${Date.now()}`, employeeId, date: today, type: action, time: now, at: new Date().toISOString() });
  await writeTable("punches", punches);

  const rows = (await readTable("timesheets")) as Timesheet[];
  let ts = rows.find((t) => t.employeeId === employeeId && t.weekStart === weekStart);
  if (!ts) {
    ts = { id: `TS-${employeeId.replace("-", "")}-${weekStart.replaceAll("-", "")}`, employeeId, weekStart, status: "draft", lines: [] };
    rows.push(ts);
  }
  if (ts.status === "sent") {
    return new Response(JSON.stringify({ error: "this week is sent and locked" }), { status: 409 });
  }
  let line = ts.lines.find((l) => l.projectId === "1001" && l.task === "Build" && l.payType === "REG");
  if (!line) {
    line = { id: `L${String(ts.lines.length + 1).padStart(2, "0")}`, projectId: "1001", task: "Build", payType: "REG", days: {} };
    ts.lines.push(line);
  }
  const day = line.days[today] || { start: "", end: "", meal: 0.5 };
  if (action === "in") day.start = now;
  else day.end = now;
  line.days[today] = day;
  await writeTable("timesheets", rows);
  return Response.json({ employeeId, date: today, action, time: now, weekStart, timesheetId: ts.id });
}

// GET /api/clock?employeeId=E-1001&date=2026-12-06 — today's punches.
export async function GET(req: NextRequest) {
  if (!(await requireAuth(req))) return unauthorized();
  const employeeId = req.nextUrl.searchParams.get("employeeId");
  const date = req.nextUrl.searchParams.get("date") || new Date().toISOString().slice(0, 10);
  const punches = await readTable("punches");
  return Response.json(punches.filter((p: any) => (!employeeId || p.employeeId === employeeId) && p.date === date));
}
