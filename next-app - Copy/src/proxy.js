
import { NextResponse } from "next/server";

const backendUrl =
  process.env.NEXT_PUBLIC_NEST_API_URL ||
  "http://localhost:3001";

export async function proxy(request) {
  const session = request.cookies.get("avasia_session")?.value;
  const pathname = request.nextUrl.pathname;

  const isAuthPage =
    pathname === "/login" ||
    pathname === "/signup";

  const isProtectedPage =
    pathname.startsWith("/home") ||
    pathname.startsWith("/settings");

  // No session: allow login/signup, protect home/settings.
  if (!session) {
    if (isProtectedPage) {
      return NextResponse.redirect(new URL("/login", request.url));
    }

    return NextResponse.next();
  }

  // Check whether the existing session is still valid.
  let authenticated = false;

  try {
    const response = await fetch(
      `${backendUrl}/api/auth/profile`,
      {
        headers: {
          Cookie: `avasia_session=${encodeURIComponent(session)}`,
        },
        cache: "no-store",
      }
    );

    authenticated = response.ok;
  } catch (error) {
    console.error("Session validation failed:", error);
  }

  // Logged-in users should not see login or signup.
  if (isAuthPage && authenticated) {
    return NextResponse.redirect(new URL("/home", request.url));
  }

  // Logged-out or expired sessions cannot access protected pages.
  if (isProtectedPage && !authenticated) {
    const response = NextResponse.redirect(
      new URL("/login", request.url)
    );

    response.cookies.delete("avasia_session");
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/signup",
    "/home/:path*",
    "/settings/:path*",
  ],
};
