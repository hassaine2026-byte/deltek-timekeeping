"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { calcHours, weekDates, addDays } from "@/lib/hours";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function emptyLine(n: number) {
  return { id: `L${String(n).padStart(2, "0")}`, projectId: "1001", task: "Build", payType: "REG", days: {} as Record<string, any> };
}

export default function MyTimesheet() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [payTypes, setPayTypes] = useState<string[]>([]);
  const [actingAs, setActingAs] = useState("E-1001");
  const [weekStart, setWeekStart] = useState("2026-11-30");
  const [ts, setTs] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const dates = weekDates(weekStart);
  const locked = ts?.status === "sent";
  const editable = !ts || ts.status === "draft";

  useEffect(() => {
    (async () => {
      const [e, p, pt] = await Promise.all([
        api("/api/employees"), api("/api/projects"), api("/api/pay-types"),
      ]);
      setEmployees(e); setProjects(p); setPayTypes(pt);
    })().catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!actingAs) return;
    api(`/api/timesheets?week=${weekStart}&employeeId=${actingAs}`)
      .then((rows) => {
        if (rows.length > 0) setTs(rows[0]);
        else setTs({ id: null, employeeId: actingAs, weekStart, status: "draft", lines: [emptyLine(1)] });
      })
      .catch((e) => setError(e.message));
  }, [actingAs, weekStart]);

  function setCell(li: number, date: string, field: string, value: string | number) {
    setTs((prev: any) => {
      const lines = prev.lines.map((l: any, i: number) => {
        if (i !== li) return l;
        const days = { ...l.days };
        const day = { ...(days[date] || { start: "", end: "", meal: 0.5 }) };
        (day as any)[field] = value;
        days[date] = day;
        return { ...l, days };
      });
      return { ...prev, lines };
    });
  }

  function setLine(li: number, field: string, value: string) {
    setTs((prev: any) => {
      const lines = prev.lines.map((l: any, i: number) => (i === li ? { ...l, [field]: value } : l));
      return { ...prev, lines };
    });
  }

  function dayHours(line: any, date: string) {
    const d = line.days?.[date];
    if (!d?.start || !d?.end) return 0;
    return calcHours(d.start, d.end, d.meal ?? 0.5);
  }
  function dayTotal(date: string) {
    return (ts?.lines || []).reduce((s: number, l: any) => s + dayHours(l, date), 0);
  }
  const weekTotal = dates.reduce((s, d) => s + dayTotal(d), 0);

  async function save() {
    setError(""); setMsg("");
    try {
      const body = { employeeId: actingAs, weekStart, lines: ts.lines };
      const saved = ts.id
        ? await api(`/api/timesheets/${ts.id}`, { method: "PUT", body: JSON.stringify(body) })
        : await api("/api/timesheets", { method: "POST", body: JSON.stringify(body) });
      setTs(saved);
      setMsg("Draft saved.");
      return saved;
    } catch (e: any) { setError(e.message); return null; }
  }

  async function doAction(path: string, label: string) {
    setError(""); setMsg("");
    try {
      const saved = await save();
      if (!saved?.id) return;
      const updated = await api(`/api/timesheets/${saved.id}${path}`, { method: "POST", body: "{}" });
      setTs(updated);
      setMsg(label);
    } catch (e: any) { setError(e.message); }
  }

  const emp = employees.find((e) => e.id === actingAs);

  return (
    <div>
      <h1 className="text-2xl font-bold text-deltek mb-4">My Timesheet</h1>

      <div className="bg-white rounded shadow p-4 mb-4 flex flex-wrap gap-4 items-end">
        <label className="text-sm">Acting as
          <select className="block border rounded px-2 py-1.5 mt-1" value={actingAs}
            onChange={(e) => setActingAs(e.target.value)}>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.id})</option>)}
          </select>
        </label>
        <label className="text-sm">Week starting (Monday)
          <input type="date" className="block border rounded px-2 py-1.5 mt-1" value={weekStart}
            onChange={(e) => setWeekStart(e.target.value)} />
        </label>
        <button className="border rounded px-3 py-1.5 text-sm" onClick={() => setWeekStart(addDays(weekStart, -7))}>← Prev week</button>
        <button className="border rounded px-3 py-1.5 text-sm" onClick={() => setWeekStart(addDays(weekStart, 7))}>Next week →</button>
        <span className="ml-auto text-sm">Status: <b className="uppercase">{ts?.status || "draft"}</b>
          {emp && <span className="text-gray-500"> — {emp.name}</span>}
        </span>
      </div>

      {ts?.note && <p className="bg-amber-100 border border-amber-300 text-amber-800 rounded px-3 py-2 text-sm mb-4">Returned: {ts.note}</p>}
      {error && <p className="bg-red-100 text-red-700 rounded px-3 py-2 text-sm mb-4">{error}</p>}
      {msg && <p className="bg-green-100 text-green-700 rounded px-3 py-2 text-sm mb-4">{msg}</p>}
      {locked && <p className="bg-gray-200 rounded px-3 py-2 text-sm mb-4">This week was sent to ADP and is locked.</p>}

      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="w-full text-sm min-w-[900px]">
          <thead>
            <tr className="bg-deltek text-white">
              <th className="text-left px-2 py-2">Project / Task / Pay type</th>
              {dates.map((d, i) => (
                <th key={d} className="px-1 py-2 text-center">{DAYS[i]}<br /><span className="font-normal text-xs">{d.slice(5)}</span></th>
              ))}
              <th className="px-2 py-2">Total</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {(ts?.lines || []).map((line: any, li: number) => (
              <tr key={li} className="border-t align-top">
                <td className="px-2 py-2 space-y-1">
                  <select className="block w-full border rounded px-1 py-1" value={line.projectId} disabled={!editable}
                    onChange={(e) => setLine(li, "projectId", e.target.value)}>
                    {projects.map((p) => <option key={p.id} value={p.id}>{p.id} — {p.name}</option>)}
                  </select>
                  <select className="block w-full border rounded px-1 py-1" value={line.task} disabled={!editable}
                    onChange={(e) => setLine(li, "task", e.target.value)}>
                    {(projects.find((p) => p.id === line.projectId)?.tasks || [line.task]).map((t: string) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                  <select className="block w-full border rounded px-1 py-1" value={line.payType} disabled={!editable}
                    onChange={(e) => setLine(li, "payType", e.target.value)}>
                    {payTypes.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </td>
                {dates.map((d) => {
                  const day = line.days?.[d] || { start: "", end: "", meal: 0.5 };
                  const h = dayHours(line, d);
                  return (
                    <td key={d} className="px-1 py-2 text-center">
                      <input type="time" className="w-[74px] border rounded px-1 py-0.5 text-xs" value={day.start}
                        disabled={!editable} onChange={(e) => setCell(li, d, "start", e.target.value)} />
                      <input type="time" className="w-[74px] border rounded px-1 py-0.5 text-xs mt-1" value={day.end}
                        disabled={!editable} onChange={(e) => setCell(li, d, "end", e.target.value)} />
                      <div className="text-xs text-gray-500 mt-1">meal {day.meal ?? 0.5}h</div>
                      <div className="font-semibold">{h > 0 ? h.toFixed(2) : "—"}</div>
                    </td>
                  );
                })}
                <td className="px-2 py-2 text-center font-bold">
                  {(ts.lines || []).length && line
                    ? dates.reduce((s, d) => s + dayHours(line, d), 0).toFixed(2) : "0.00"}
                </td>
                <td className="px-2 py-2">
                  {editable && ts.lines.length > 1 && (
                    <button className="text-red-600 text-xs" onClick={() => setTs((p: any) => ({ ...p, lines: p.lines.filter((_: any, i: number) => i !== li) }))}>Remove</button>
                  )}
                </td>
              </tr>
            ))}
            <tr className="border-t bg-gray-50 font-semibold">
              <td className="px-2 py-2">Day totals</td>
              {dates.map((d) => <td key={d} className="px-1 py-2 text-center">{dayTotal(d).toFixed(2)}</td>)}
              <td className="px-2 py-2 text-center">{weekTotal.toFixed(2)}</td>
              <td></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-2 mt-4">
        {editable && (
          <>
            <button className="bg-white border rounded px-4 py-2 text-sm"
              onClick={() => setTs((p: any) => ({ ...p, lines: [...p.lines, emptyLine(p.lines.length + 1)] }))}>+ Add line</button>
            <button className="bg-deltek text-white rounded px-4 py-2 text-sm" onClick={save}>Save draft</button>
            <button className="bg-green-700 text-white rounded px-4 py-2 text-sm" onClick={() => doAction("/submit", "Signed and submitted for approval.")}>Sign &amp; Submit</button>
          </>
        )}
        {ts?.status === "approved" && (
          <button className="bg-amber-600 text-white rounded px-4 py-2 text-sm" onClick={() => doAction("/reopen", "Week reopened to draft.")}>Reopen week</button>
        )}
        {ts?.status === "submitted" && <span className="text-sm text-gray-500 self-center">Waiting for approval from Sarah Chen.</span>}
        {ts?.status === "approved" && <span className="text-sm text-gray-500 self-center">Approved. Ready to send to ADP.</span>}
      </div>
      <p className="text-xs text-gray-500 mt-3">Hours = end − start − meal (meal 0.5h), rounded to the nearest 0.25. Hours are worked out for you; you only type start and end times.</p>
    </div>
  );
}
