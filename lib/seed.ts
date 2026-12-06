// Seed data (sample data). Idempotent: seedAll overwrites every table.
import { readTable, writeTable } from "./db";
import type { Employee, Project, Timesheet, TimesheetLine } from "./types";

export const WEEK = "2026-11-30"; // week 1 of the open pay period Nov 30-Dec 13, 2026

export const employees: Employee[] = [
  { id: "E-1001", adpId: "A-1001", name: "Sarah Chen", rate: 62.5, role: "worker + team manager (approver)" },
  { id: "E-1002", adpId: "A-1002", name: "Marcus Webb", rate: 58.0, role: "worker" },
  { id: "E-1003", adpId: "A-1003", name: "Priya Nair", rate: 55.0, role: "worker" },
  { id: "E-1004", adpId: null, name: "Tom Alvarez", rate: 60.0, role: "worker" },
  { id: "E-1005", adpId: "A-1005", name: "Lena Fischer", rate: 57.0, role: "worker" },
];

export const projects: Project[] = [
  { id: "1001", name: "Website Build", tasks: ["Design", "Build", "Test"] },
  { id: "2005", name: "Support", tasks: ["Helpdesk", "On-call"] },
];

export const payTypes: string[] = ["REG", "OT", "VAC", "SICK", "HOL", "TRV"];

function line(id: string, projectId: string, task: string, payType: string, dates: string[], start: string, end: string, meal = 0.5): TimesheetLine {
  const days: Record<string, { start: string; end: string; meal: number }> = {};
  for (const d of dates) days[d] = { start, end, meal };
  return { id, projectId, task, payType, days };
}

const monFri = ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"];
const monThu = monFri.slice(0, 4);
const monWed = monFri.slice(0, 3);

export const timesheets: Timesheet[] = [
  {
    id: "TS-E1001-20261130", employeeId: "E-1001", weekStart: WEEK, status: "approved",
    lines: [line("L01", "1001", "Design", "REG", monFri, "09:00", "17:30")],
    approvedAt: "2026-12-04T15:00:00Z",
  },
  {
    id: "TS-E1005-20261130", employeeId: "E-1005", weekStart: WEEK, status: "approved",
    lines: [line("L01", "1001", "Build", "REG", monThu, "09:00", "17:30")],
    approvedAt: "2026-12-04T15:00:00Z",
  },
  {
    id: "TS-E1004-20261130", employeeId: "E-1004", weekStart: WEEK, status: "approved",
    lines: [line("L01", "1001", "Build", "TRV", monWed, "09:00", "17:00")],
    approvedAt: "2026-12-04T15:00:00Z",
  },
  {
    id: "TS-E1002-20261130", employeeId: "E-1002", weekStart: WEEK, status: "submitted",
    lines: [line("L01", "2005", "Helpdesk", "REG", monFri, "09:00", "17:30")],
    submittedAt: "2026-12-04T16:00:00Z",
  },
  {
    id: "TS-E1003-20261130", employeeId: "E-1003", weekStart: WEEK, status: "draft",
    lines: [line("L01", "1001", "Test", "REG", monFri, "09:00", "17:00")],
  },
];

export async function seedAll(): Promise<Record<string, number>> {
  await writeTable("employees", employees);
  await writeTable("projects", projects);
  await writeTable("payTypes", payTypes.map((p) => ({ code: p })));
  await writeTable("timesheets", timesheets);
  await writeTable("punches", []);
  await writeTable("syncRuns", []);
  await writeTable("tokens", []);
  return {
    employees: employees.length,
    projects: projects.length,
    payTypes: payTypes.length,
    timesheets: timesheets.length,
    punches: 0,
    syncRuns: 0,
  };
}

export async function ensureSeeded(): Promise<void> {
  // readTable supplies defaults only when a table has never been saved.
  // An empty saved timesheet table must not reset employees, tokens or sync logs.
  await readTable("timesheets");
}
