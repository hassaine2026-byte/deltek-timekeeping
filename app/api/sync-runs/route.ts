import { NextRequest } from "next/server";
import { readTable } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { requireAuth, unauthorized } from "@/lib/auth";

// GET /api/sync-runs — record of mark-sent events.
export async function GET(req: NextRequest) {
  if (!(await requireAuth(req))) return unauthorized();
  await ensureSeeded();
  return Response.json(await readTable("syncRuns"));
}
