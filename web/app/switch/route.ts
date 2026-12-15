import { NextResponse } from "next/server";

/** From a reminder or a shared note: open Book It on that club, on one of its own pages (?to=/vote). The cookie only picks among your own clubs; anything else falls back to your first. */
export async function GET(req: Request) {
  const club = new URL(req.url).searchParams.get("club") ?? "";
  // The address the person used (behind Vercel's proxy, or a dev server listening on 0.0.0.0).
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? new URL(req.url).host;
  const proto = req.headers.get("x-forwarded-proto") ?? new URL(req.url).protocol.replace(":", "");
  const to = new URL(req.url).searchParams.get("to") ?? "/";
  const path = /^\/[a-z/-]*$/.test(to) && !to.startsWith("//") ? to : "/";
  const res = NextResponse.redirect(`${proto}://${host}${path}`);
  if (/^[0-9a-f-]{36}$/i.test(club)) res.cookies.set("bookit-club", club, { path: "/", maxAge: 31536000, sameSite: "lax" });
  return res;
}
