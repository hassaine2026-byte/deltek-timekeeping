import { NextRequest } from "next/server";
import { readTable } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { requireAuth, unauthorized } from "@/lib/auth";
import { calcHours, isoWeek } from "@/lib/hours";
import type { Timesheet } from "@/lib/types";

// GET /api/time-entries?status=approved&period=2026-11-30..2026-12-13
// Daily entries from APPROVED timesheets only (sent weeks count as approved:
// they were approved before they were sent).
export async function GET(req: NextRequest) {
  if (!(await requireAuth(req))) return unauthorized();
  await ensureSeeded();
  const status = req.nextUrl.searchParams.get("status") || "approved";
  const period = req.nextUrl.searchParams.get("period") || "";
  let start = "", end = "";
  if (period.includes("..")) [start, end] = period.split("..");

  const employees = await readTable("employees");
  const nameById = new Map(employees.map((e: any) => [e.id, e.name]));
  const rows = (await readTable("timesheets")) as Timesheet[];
  const out: any[] = [];
  let n = 0;
  for (const ts of rows) {
    const isApproved = ts.status === "approved" || ts.status === "sent";
    if (status === "approved" && !isApproved) continue;
    if (status !== "approved" && ts.status !== status) continue;
    const { year, week } = isoWeek(ts.weekStart);
    for (const line of ts.lines) {
      for (const [date, d] of Object.entries(line.days || {})) {
        if (start && date < start) continue;
        if (end && date > end) continue;
        n += 1;
        const hours = calcHours(d.start, d.end, d.meal ?? 0.5);
        out.push({
          sourceRef: `DEL-${year}W${String(week).padStart(2, "0")}-L${String(n).padStart(2, "0")}`,
          date,
          start_time: d.start,
          end_time: d.end,
          meal_hours: d.meal ?? 0.5,
          paycode: line.payType,
          hours,
          employee: { id: ts.employeeId, name: nameById.get(ts.employeeId) || ts.employeeId },
          employeeId: ts.employeeId,
          projectId: line.projectId,
          task: line.task,
          timesheetId: ts.id,
        });
      }
    }
  }
  out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.sourceRef < b.sourceRef ? -1 : 1));
  return Response.json(out);
}
