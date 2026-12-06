import { NextRequest } from "next/server";
import { transition } from "@/lib/transition";
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return transition(req, id, ["submitted"], "draft", (ts, body) => {
    ts.note = body.note || "Returned by approver.";
  });
}
