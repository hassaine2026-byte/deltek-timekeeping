"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

export default function Directory() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [payTypes, setPayTypes] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [newProject, setNewProject] = useState({ id: "", name: "", tasks: "" });
  const [newPayType, setNewPayType] = useState("");

  async function load() {
    const [e, p, pt] = await Promise.all([api("/api/employees"), api("/api/projects"), api("/api/pay-types")]);
    setEmployees(e); setProjects(p); setPayTypes(pt);
  }
  useEffect(() => { load().catch((e) => setError(e.message)); }, []);

  async function saveAdpId(emp: any, adpId: string) {
    setError(""); setMsg("");
    try {
      await api(`/api/employees/${emp.id}`, { method: "PUT", body: JSON.stringify({ adpId: adpId || null }) });
      setMsg(`Saved ${emp.name}'s ADP associate ID.`);
      await load();
    } catch (e: any) { setError(e.message); }
  }

  async function addProject() {
    setError(""); setMsg("");
    try {
      await api("/api/projects", {
        method: "POST",
        body: JSON.stringify({ id: newProject.id, name: newProject.name, tasks: newProject.tasks.split(",").map((t) => t.trim()).filter(Boolean) }),
      });
      setMsg("Project added.");
      setNewProject({ id: "", name: "", tasks: "" });
      await load();
    } catch (e: any) { setError(e.message); }
  }

  async function addPayType() {
    setError(""); setMsg("");
    try {
      await api("/api/pay-types", { method: "POST", body: JSON.stringify({ code: newPayType }) });
      setMsg("Pay type added.");
      setNewPayType("");
      await load();
    } catch (e: any) { setError(e.message); }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-deltek mb-4">Directory</h1>
      {error && <p className="bg-red-100 text-red-700 rounded px-3 py-2 text-sm mb-4">{error}</p>}
      {msg && <p className="bg-green-100 text-green-700 rounded px-3 py-2 text-sm mb-4">{msg}</p>}

      <h2 className="font-bold mb-2">Employees</h2>
      <div className="bg-white rounded shadow overflow-x-auto mb-6">
        <table className="w-full text-sm">
          <thead><tr className="bg-deltek text-white text-left">
            <th className="px-3 py-2">Deltek ID</th><th className="px-3 py-2">ADP associate ID</th>
            <th className="px-3 py-2">Name</th><th className="px-3 py-2">Hourly rate</th><th className="px-3 py-2">Role</th>
          </tr></thead>
          <tbody>
            {employees.map((e) => (
              <tr key={e.id} className="border-t">
                <td className="px-3 py-2 font-semibold">{e.id}</td>
                <td className="px-3 py-2">
                  <input className="border rounded px-2 py-1 w-28" defaultValue={e.adpId || ""} key={e.id + (e.adpId || "")}
                    placeholder="none yet" onBlur={(ev) => { if (ev.target.value !== (e.adpId || "")) saveAdpId(e, ev.target.value); }} />
                </td>
                <td className="px-3 py-2">{e.name}</td>
                <td className="px-3 py-2">${e.rate.toFixed(2)}</td>
                <td className="px-3 py-2">{e.role}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-500 -mt-4 mb-6">Click an ADP associate ID, edit it, then click elsewhere to save. Tom Alvarez has no ADP associate ID yet on purpose.</p>

      <h2 className="font-bold mb-2">Projects</h2>
      <div className="bg-white rounded shadow p-4 mb-6">
        {projects.map((p) => (
          <div key={p.id} className="border-b py-2 text-sm last:border-0">
            <b>{p.id} — {p.name}</b> <span className="text-gray-500">Tasks: {p.tasks.join(", ")}</span>
          </div>
        ))}
        <div className="flex flex-wrap gap-2 mt-3">
          <input className="border rounded px-2 py-1.5 text-sm w-24" placeholder="ID, e.g. 3001" value={newProject.id} onChange={(e) => setNewProject({ ...newProject, id: e.target.value })} />
          <input className="border rounded px-2 py-1.5 text-sm" placeholder="Project name" value={newProject.name} onChange={(e) => setNewProject({ ...newProject, name: e.target.value })} />
          <input className="border rounded px-2 py-1.5 text-sm flex-1" placeholder="Tasks, comma separated" value={newProject.tasks} onChange={(e) => setNewProject({ ...newProject, tasks: e.target.value })} />
          <button className="bg-deltek text-white rounded px-3 py-1.5 text-sm" onClick={addProject}>Add project</button>
        </div>
      </div>

      <h2 className="font-bold mb-2">Pay types</h2>
      <div className="bg-white rounded shadow p-4">
        <div className="flex flex-wrap gap-2">
          {payTypes.map((p) => <span key={p} className="bg-gray-100 rounded px-3 py-1 text-sm font-semibold">{p}</span>)}
        </div>
        <div className="flex gap-2 mt-3">
          <input className="border rounded px-2 py-1.5 text-sm w-32" placeholder="New code, e.g. OT" value={newPayType} onChange={(e) => setNewPayType(e.target.value)} />
          <button className="bg-deltek text-white rounded px-3 py-1.5 text-sm" onClick={addPayType}>Add pay type</button>
        </div>
      </div>
    </div>
  );
}
