// Hours rule: hours = (end - start) - meal, rounded to the nearest 0.25.
// Meal defaults to 0.5. Times are 24-hour HH:MM.
export function toMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export function calcHours(start: string, end: string, meal = 0.5): number {
  if (!start || !end) return 0;
  const mins = toMinutes(end) - toMinutes(start) - meal * 60;
  if (mins <= 0) return 0;
  return Math.round(mins / 15) * 0.25; // nearest quarter hour
}

export function roundToQuarter(d: Date): string {
  const mins = Math.round(d.getMinutes() / 15) * 15;
  const c = new Date(d);
  c.setMinutes(mins, 0, 0);
  return String(c.getHours()).padStart(2, "0") + ":" + String(c.getMinutes()).padStart(2, "0");
}

// Monday of the week that holds this date (YYYY-MM-DD).
export function mondayOf(dateStr: string): string {
  const d = new Date(dateStr + "T12:00:00");
  const day = d.getDay(); // 0 Sun .. 6 Sat
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d.toISOString().slice(0, 10);
}

// Seven dates Mon-Sun starting at weekStart.
export function weekDates(weekStart: string): string[] {
  const out: string[] = [];
  const d = new Date(weekStart + "T12:00:00");
  for (let i = 0; i < 7; i++) {
    const c = new Date(d);
    c.setDate(d.getDate() + i);
    out.push(c.toISOString().slice(0, 10));
  }
  return out;
}

// ISO week number, e.g. 2026-11-30 -> 49.
export function isoWeek(dateStr: string): { year: number; week: number } {
  const d = new Date(dateStr + "T12:00:00");
  const target = new Date(d);
  target.setDate(target.getDate() + 3 - ((d.getDay() + 6) % 7));
  const year = target.getFullYear();
  const firstThursday = new Date(year, 0, 4);
  firstThursday.setDate(firstThursday.getDate() + 3 - ((firstThursday.getDay() + 6) % 7));
  const week = 1 + Math.round((target.getTime() - firstThursday.getTime()) / (7 * 24 * 60 * 60 * 1000));
  return { year, week };
}

export function addDays(dateStr: string, n: number): string {
  const d = new Date(dateStr + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}
