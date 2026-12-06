"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

export default function Clock() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [actingAs, setActingAs] = useState("E-1001");
  const [punches, setPunches] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const today = new Date().toISOString().slice(0, 10);

  async function load() {
    const p = await api(`/api/clock?employeeId=${actingAs}&date=${today}`);
    setPunches(p);
  }
  useEffect(() => {
    api("/api/employees").then(setEmployees).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { load().catch((e) => setError(e.message)); }, [actingAs]);

  async function punch(action: "in" | "out") {
    setError(""); setMsg("");
    try {
      const r = await api("/api/clock", { method: "POST", body: JSON.stringify({ employeeId: actingAs, action }) });
      setMsg(`Clocked ${action === "in" ? "in" : "out"} at ${r.time}. Today's ${action === "in" ? "start" : "end"} time was set on this week's timesheet.`);
      await load();
    } catch (e: any) { setError(e.message); }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-deltek mb-4">Clock In/Out</h1>
      <div className="bg-white rounded shadow p-4 max-w-lg">
        <label className="text-sm">Employee
          <select className="block border rounded px-2 py-1.5 mt-1" value={actingAs} onChange={(e) => setActingAs(e.target.value)}>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.id})</option>)}
          </select>
        </label>
        <p className="text-sm text-gray-500 mt-3">Today: {today}</p>
        {error && <p className="text-red-600 text-sm mt-2">{error}</p>}
        {msg && <p className="text-green-700 text-sm mt-2">{msg}</p>}
        <div className="flex gap-2 mt-4">
          <button className="bg-green-700 text-white rounded px-6 py-2" onClick={() => punch("in")}>Clock in</button>
          <button className="bg-deltek text-white rounded px-6 py-2" onClick={() => punch("out")}>Clock out</button>
        </div>
        <h2 className="font-bold mt-6 mb-2 text-sm">Today's punches</h2>
        {punches.length === 0 && <p className="text-sm text-gray-500">No punches yet today.</p>}
        <ul className="text-sm space-y-1">
          {punches.map((p) => <li key={p.id} className="bg-gray-100 rounded px-2 py-1">Clock {p.type} — {p.time}</li>)}
        </ul>
        <p className="text-xs text-gray-500 mt-4">Clock-in sets today's start time and clock-out sets today's end time on the current week's timesheet (project 1001 / Build, REG if no line exists yet). You can also type start and end times by hand on My Timesheet.</p>
      </div>
    </div>
  );
}
