// Shared shapes for the Deltek app. Plain objects, no clever types.
export type TimesheetStatus = "draft" | "submitted" | "approved" | "sent";

export interface Employee {
  id: string; // Deltek ID, e.g. E-1001
  adpId: string | null; // ADP associate ID, e.g. A-1001 (null when not linked yet)
  name: string;
  rate: number; // hourly rate in dollars
  role: string;
}

export interface Project {
  id: string; // e.g. 1001
  name: string;
  tasks: string[];
}

export interface DayEntry {
  start: string; // HH:MM, 24-hour
  end: string; // HH:MM, 24-hour
  meal: number; // meal hours, default 0.5
}

// One row on a timesheet: a project + task + pay type, with one entry per date.
export interface TimesheetLine {
  id: string; // e.g. L01
  projectId: string;
  task: string;
  payType: string; // REG, OT, VAC, SICK, HOL, TRV
  days: Record<string, DayEntry>; // key is a date YYYY-MM-DD
}

export interface Timesheet {
  id: string;
  employeeId: string;
  weekStart: string; // Monday date YYYY-MM-DD
  status: TimesheetStatus;
  lines: TimesheetLine[];
  note?: string; // return note from the approver
  submittedAt?: string;
  approvedAt?: string;
}

export interface Punch {
  id: string;
  employeeId: string;
  date: string; // YYYY-MM-DD
  type: "in" | "out";
  time: string; // HH:MM
  at: string; // ISO timestamp
}

export interface SyncRun {
  id: string;
  at: string; // ISO timestamp
  timesheetId: string;
  employeeId: string;
  weekStart: string;
  linesSent: number;
  status: string; // e.g. sent
  note?: string;
}
