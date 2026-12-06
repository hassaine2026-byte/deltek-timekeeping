// Data layer. Every route goes through readTable / writeTable only.
// Two backends behind this one interface:
//  - Blob backend when BLOB_READ_WRITE_TOKEN is set (used on Vercel).
//  - In-memory store otherwise (module-level Map). This fallback applies
//    whenever no Blob token is set, including on Vercel: the app keeps
//    working instead of failing. The memory store lives for the life of
//    this server instance; on first access it is seeded with the practice
//    data from lib/seed.ts, so the app always opens with the practice
//    company, employees, timesheets and batches.
// A Postgres backend can be added later behind this same interface.

const APP = "deltek-timekeeping";

function useBlob(): boolean {
  return !!process.env.BLOB_READ_WRITE_TOKEN;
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

// ---- In-memory fallback (no Blob token) ----

const memoryTables = new Map<string, any[]>();
let memorySeeded = false;
let memorySeedPromise: Promise<void> | null = null;

function deepCopy<T>(rows: T[]): T[] {
  return JSON.parse(JSON.stringify(rows)) as T[];
}

// Seed the memory store from lib/seed.ts on first access. The seed data is
// copied in directly (not through seedAll/writeTable) so seeding can never
// recurse back into this function.
async function ensureMemorySeeded(): Promise<void> {
  if (memorySeeded) return;
  if (memorySeedPromise) return memorySeedPromise;
  memorySeedPromise = (async () => {
    const s = await import("./seed");
    memoryTables.set("employees", deepCopy(s.employees));
    memoryTables.set("projects", deepCopy(s.projects));
    memoryTables.set("payTypes", s.payTypes.map((p) => ({ code: p })));
    memoryTables.set("timesheets", deepCopy(s.timesheets));
    memoryTables.set("punches", []);
    memoryTables.set("syncRuns", []);
    memoryTables.set("tokens", []);
    memorySeeded = true;
  })();
  return memorySeedPromise;
}

export async function readTable(name: string): Promise<any[]> {
  if (useBlob()) return readBlob(name);
  await ensureMemorySeeded();
  return deepCopy(memoryTables.get(name) ?? []);
}

export async function writeTable(name: string, rows: any[]): Promise<void> {
  if (useBlob()) {
    await writeBlob(name, rows);
    return;
  }
  await ensureMemorySeeded();
  memoryTables.set(name, deepCopy(rows));
}
