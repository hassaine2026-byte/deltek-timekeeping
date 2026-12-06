import { NextRequest } from "next/server";
import { transition } from "@/lib/transition";
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  return transition(req, params.id, ["submitted"], "draft", (ts, body) => {
    ts.note = body.note || "Returned by approver.";
  });
}
