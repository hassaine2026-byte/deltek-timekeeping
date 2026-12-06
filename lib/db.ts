// Data layer. Every route goes through readTable / writeTable only.
// Two backends behind this one interface:
//  - Blob backend when BLOB_READ_WRITE_TOKEN is set (used on Vercel).
//  - Local JSON files under data/tables/ otherwise (local dev only).
// A Postgres backend can be added later behind this same interface.
import fs from "fs";
import path from "path";

const APP = "deltek-timekeeping";

function onVercel(): boolean {
  return process.env.VERCEL === "1";
}

function useBlob(): boolean {
  return !!process.env.BLOB_READ_WRITE_TOKEN;
}

export function assertBlobOnVercel(): void {
  // On Vercel the Blob token is required. Fail loudly, never fall back silently.
  if (onVercel() && !useBlob()) {
    throw new Error("BLOB_READ_WRITE_TOKEN is required on Vercel but is not set.");
  }
}

function localPath(name: string): string {
  return path.join(process.cwd(), "data", "tables", `${name}.json`);
}

async function readBlob(name: string): Promise<any[]> {
  const { list } = await import("@vercel/blob");
  const key = `${APP}/tables/${name}.json`;
  const res = await list({ prefix: key });
  const hit = res.blobs.find((b) => b.pathname === key);
  if (!hit) return [];
  const r = await fetch(hit.url);
  if (!r.ok) return [];
  return (await r.json()) as any[];
}

async function writeBlob(name: string, rows: any[]): Promise<void> {
  const { put } = await import("@vercel/blob");
  await put(`${APP}/tables/${name}.json`, JSON.stringify(rows, null, 2), {
    access: "public",
    addRandomSuffix: false,
    contentType: "application/json",
  });
}

export async function readTable(name: string): Promise<any[]> {
  assertBlobOnVercel();
  if (useBlob()) return readBlob(name);
  const p = localPath(name);
  if (!fs.existsSync(p)) return [];
  try {
    return JSON.parse(fs.readFileSync(p, "utf8")) as any[];
  } catch {
    return [];
  }
}

export async function writeTable(name: string, rows: any[]): Promise<void> {
  assertBlobOnVercel();
  if (useBlob()) {
    await writeBlob(name, rows);
    return;
  }
  const p = localPath(name);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(rows, null, 2));
}
