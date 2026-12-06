"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { useState } from "react";

const LINKS = [
  { href: "/timesheet", label: "My Timesheet" },
  { href: "/history", label: "Timesheet History" },
  { href: "/approvals", label: "Approvals" },
  { href: "/clock", label: "Clock In/Out" },
  { href: "/directory", label: "Directory" },
];

export default function Nav() {
  const path = usePathname();
  const router = useRouter();
  const [msg, setMsg] = useState("");
  if (path === "/signin") return null;
  return (
    <header className="bg-deltek text-white">
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center gap-4">
        <span className="font-bold text-lg">Deltek Time &amp; Expense</span>
        <nav className="flex flex-wrap gap-1">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href}
              className={`px-3 py-1.5 rounded text-sm ${path === l.href ? "bg-white text-deltek font-semibold" : "hover:bg-deltekLight"}`}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <button
            className="text-xs border border-white/60 rounded px-2 py-1 hover:bg-deltekLight"
            onClick={async () => {
              await api("/api/seed", { method: "POST" });
              setMsg("Reset to sample data.");
              setTimeout(() => window.location.reload(), 600);
            }}
          >
            Reset to sample data
          </button>
          <button
            className="text-xs border border-white/60 rounded px-2 py-1 hover:bg-deltekLight"
            onClick={() => { localStorage.removeItem("deltek_token"); router.push("/signin"); }}
          >
            Sign out
          </button>
        </div>
      </div>
      {msg && <div className="bg-green-600 text-white text-sm px-4 py-1 text-center">{msg}</div>}
    </header>
  );
}
