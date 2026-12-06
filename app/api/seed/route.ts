import { seedAll } from "@/lib/seed";
// POST /api/seed — no auth (sample-data app). Idempotent: overwrites all tables.
export async function POST() {
  const counts = await seedAll();
  return Response.json({ seeded: true, counts });
}
