"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SignIn() {
  const [username, setUsername] = useState("integration");
  const [password, setPassword] = useState("deltek123");
  const [error, setError] = useState("");
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/auth/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error || "Sign in failed."); return; }
    localStorage.setItem("deltek_token", data.token);
    router.push("/timesheet");
  }

  return (
    <div className="max-w-sm mx-auto bg-white rounded shadow p-6 mt-10">
      <h1 className="text-xl font-bold text-deltek mb-1">Deltek Time &amp; Expense</h1>
      <p className="text-sm text-gray-500 mb-4">Sign in to enter your timesheet.</p>
      <form onSubmit={submit} className="space-y-3">
        <label className="block text-sm">Username
          <input className="w-full border rounded px-2 py-1.5 mt-1" value={username} onChange={(e) => setUsername(e.target.value)} />
        </label>
        <label className="block text-sm">Password
          <input type="password" className="w-full border rounded px-2 py-1.5 mt-1" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="w-full bg-deltek text-white rounded py-2 font-semibold">Sign in</button>
      </form>
      <p className="text-xs text-gray-400 mt-3">Sample sign-in: username <b>integration</b>, password <b>deltek123</b>. The token lasts 1 hour.</p>
    </div>
  );
}
