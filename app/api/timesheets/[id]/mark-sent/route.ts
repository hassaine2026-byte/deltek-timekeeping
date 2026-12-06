import { NextRequest } from "next/server";
import { transition } from "@/lib/transition";
import { readTable, writeTable } from "@/lib/db";
import { calcHours } from "@/lib/hours";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const res = await transition(req, id, ["approved"], "sent");
  if (res.status !== 200) return res;
  // Record the send in the sync-runs log.
  const ts = await res.clone().json();
  let linesSent = 0;
  for (const l of ts.lines || []) linesSent += Object.keys(l.days || {}).length;
  const runs = await readTable("syncRuns");
  runs.push({
    id: `SR-${Date.now()}`,
    at: new Date().toISOString(),
    timesheetId: ts.id,
    employeeId: ts.employeeId,
    weekStart: ts.weekStart,
    linesSent,
    status: "sent",
    note: "Marked sent to ADP.",
  });
  await writeTable("syncRuns", runs);
  return res;
}
