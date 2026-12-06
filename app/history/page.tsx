"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";

export default function History() {
  const [rows, setRows] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api("/api/timesheets"), api("/api/employees")])
      .then(([t, e]) => { setRows(t); setEmployees(e); })
      .catch((e) => setError(e.message));
  }, []);

  const name = (id: string) => employees.find((e) => e.id === id)?.name || id;

  return (
    <div>
      <h1 className="text-2xl font-bold text-deltek mb-4">Timesheet History</h1>
      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}
      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="bg-deltek text-white text-left">
            <th className="px-3 py-2">Employee</th><th className="px-3 py-2">Week starting</th>
            <th className="px-3 py-2">Status</th><th className="px-3 py-2">Lines</th><th className="px-3 py-2"></th>
          </tr></thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.id} className="border-t">
                <td className="px-3 py-2">{name(t.employeeId)}</td>
                <td className="px-3 py-2">{t.weekStart}</td>
                <td className="px-3 py-2 uppercase font-semibold">{t.status}</td>
                <td className="px-3 py-2">{t.lines.length}</td>
                <td className="px-3 py-2"><Link className="text-deltek underline" href={`/timesheet`}>Open</Link></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td className="px-3 py-4 text-gray-500" colSpan={5}>No timesheets yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-500 mt-3">Open a week from My Timesheet by picking the employee (Acting as) and the week.</p>
    </div>
  );
}
