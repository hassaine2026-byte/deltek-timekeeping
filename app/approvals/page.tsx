"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { calcHours } from "@/lib/hours";

export default function Approvals() {
  const [rows, setRows] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [open, setOpen] = useState<any>(null);
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const [t, e] = await Promise.all([api("/api/timesheets?status=submitted"), api("/api/employees")]);
    setRows(t); setEmployees(e);
  }
  useEffect(() => { load().catch((e) => setError(e.message)); }, []);

  const name = (id: string) => employees.find((e) => e.id === id)?.name || id;
  const total = (ts: any) => ts.lines.reduce((s: number, l: any) =>
    s + Object.values<any>(l.days || {}).reduce((a, d) => a + calcHours(d.start, d.end, d.meal ?? 0.5), 0), 0);

  async function act(path: string, body: any, label: string) {
    setError(""); setMsg("");
    try {
      await api(`/api/timesheets/${open.id}${path}`, { method: "POST", body: JSON.stringify(body) });
      setMsg(label);
      setOpen(null); setNote("");
      await load();
    } catch (e: any) { setError(e.message); }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-deltek mb-1">Approvals</h1>
      <p className="text-sm text-gray-500 mb-4">Approver: Sarah Chen (team manager). Switch to acting as Sarah Chen on My Timesheet to enter her hours; approvals are listed here.</p>
      {error && <p className="bg-red-100 text-red-700 rounded px-3 py-2 text-sm mb-4">{error}</p>}
      {msg && <p className="bg-green-100 text-green-700 rounded px-3 py-2 text-sm mb-4">{msg}</p>}

      <div className="bg-white rounded shadow overflow-x-auto mb-4">
        <table className="w-full text-sm">
          <thead><tr className="bg-deltek text-white text-left">
            <th className="px-3 py-2">Employee</th><th className="px-3 py-2">Week starting</th>
            <th className="px-3 py-2">Total hours</th><th className="px-3 py-2">Submitted</th><th className="px-3 py-2"></th>
          </tr></thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.id} className="border-t">
                <td className="px-3 py-2">{name(t.employeeId)}</td>
                <td className="px-3 py-2">{t.weekStart}</td>
                <td className="px-3 py-2">{total(t).toFixed(2)}</td>
                <td className="px-3 py-2">{t.submittedAt ? t.submittedAt.slice(0, 10) : "—"}</td>
                <td className="px-3 py-2"><button className="text-deltek underline" onClick={() => { setOpen(t); setNote(""); }}>Review</button></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td className="px-3 py-4 text-gray-500" colSpan={5}>No weeks waiting for approval.</td></tr>}
          </tbody>
        </table>
      </div>

      {open && (
        <div className="bg-white rounded shadow p-4">
          <h2 className="font-bold mb-2">{name(open.employeeId)} — week of {open.weekStart} ({total(open).toFixed(2)}h)</h2>
          {open.lines.map((l: any, i: number) => (
            <div key={i} className="border-t py-2 text-sm">
              <b>{l.projectId} / {l.task} / {l.payType}</b>
              <div className="flex flex-wrap gap-3 mt-1">
                {Object.entries<any>(l.days || {}).map(([date, d]) => (
                  <span key={date} className="bg-gray-100 rounded px-2 py-1">
                    {date.slice(5)}: {d.start}–{d.end} ({calcHours(d.start, d.end, d.meal ?? 0.5).toFixed(2)}h)
                  </span>
                ))}
              </div>
            </div>
          ))}
          <label className="block text-sm mt-3">Note (needed when returning)
            <input className="w-full border rounded px-2 py-1.5 mt-1" value={note}
              onChange={(e) => setNote(e.target.value)} placeholder="e.g. Please fix Wednesday hours." />
          </label>
          <div className="flex gap-2 mt-3">
            <button className="bg-green-700 text-white rounded px-4 py-2 text-sm" onClick={() => act("/approve", {}, "Approved.")}>Approve</button>
            <button className="bg-amber-600 text-white rounded px-4 py-2 text-sm" onClick={() => act("/return", { note }, "Returned to draft with a note.")}>Return with note</button>
            <button className="border rounded px-4 py-2 text-sm" onClick={() => setOpen(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
