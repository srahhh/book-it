import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_KEY, SUPABASE_URL, supabaseConfigured } from "@/lib/supabase/env";

// Keeps this device's Supabase session fresh on every page request, so server code sees a valid user.
// Signing in (anonymously) happens in the browser, in components/DeviceProvider.tsx, so bots and
// link previews don't create users.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!supabaseConfigured) return response;

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet, headers) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });
  await supabase.auth.getClaims();

  // Re-send the sign-in cookies from the server on every visit. iPhones cap cookies a page writes for
  // itself at 7 days; cookies sent by the server keep their full life, so an app opened now and then
  // stays signed in.
  const already = new Set(response.cookies.getAll().map((c) => c.name));
  for (const c of request.cookies.getAll()) {
    if (c.name.startsWith("sb-") && c.name.includes("-auth-token") && !already.has(c.name)) {
      response.cookies.set(c.name, c.value, { path: "/", sameSite: "lax", secure: true, maxAge: 400 * 24 * 60 * 60 });
    }
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|assets/|favicon.ico|sw\\.js|.*\\.(?:png|jpg|jpeg|webp|svg|ico)$).*)"],
};
