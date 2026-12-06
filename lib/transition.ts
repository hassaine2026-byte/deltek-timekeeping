import { NextRequest } from "next/server";
import { readTable, writeTable } from "./db";
import { requireAuth, unauthorized } from "./auth";
import type { Timesheet, TimesheetStatus } from "./types";

export async function transition(
  req: NextRequest,
  id: string,
  from: TimesheetStatus[],
  to: TimesheetStatus,
  extra?: (ts: Timesheet, body: any) => void
) {
  if (!(await requireAuth(req))) return unauthorized();
  const body = await req.json().catch(() => ({}));
  const rows = (await readTable("timesheets")) as Timesheet[];
  const i = rows.findIndex((t) => t.id === id);
  if (i < 0) return new Response(JSON.stringify({ error: "timesheet not found" }), { status: 404 });
  if (!from.includes(rows[i].status)) {
    return new Response(
      JSON.stringify({ error: `cannot move a ${rows[i].status} timesheet to ${to}` }),
      { status: 409 }
    );
  }
  rows[i].status = to;
  if (to === "submitted") rows[i].submittedAt = new Date().toISOString();
  if (to === "approved") rows[i].approvedAt = new Date().toISOString();
  if (extra) extra(rows[i], body);
  await writeTable("timesheets", rows);
  return Response.json(rows[i]);
}
