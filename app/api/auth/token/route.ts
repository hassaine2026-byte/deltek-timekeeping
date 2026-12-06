import { NextRequest } from "next/server";
import { loginHandler } from "@/lib/loginRoute";
export async function POST(req: NextRequest) { return loginHandler(req); }
