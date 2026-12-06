import { NextRequest } from "next/server";
import { mintToken, LOGIN_USER, LOGIN_PASS } from "./auth";

export async function loginHandler(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  if (body.username !== LOGIN_USER || body.password !== LOGIN_PASS) {
    return new Response(JSON.stringify({ error: "invalid username or password" }), {
      status: 401, headers: { "Content-Type": "application/json" },
    });
  }
  const { token, expiresIn } = await mintToken();
  return Response.json({ token, expiresIn, tokenType: "Bearer" });
}
