import { cookies } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";

const backendUrl = process.env.NEXT_PUBLIC_NEST_API_URL || "http://localhost:3001";

export async function requireAuthenticatedSession() {
  await connection();
  const cookieStore = await cookies();
  const session = cookieStore.get("avasia_session")?.value;

  if (!session) redirect("/login");

  let response;
  try {
    response = await fetch(`${backendUrl}/api/auth/profile`, {
      headers: { cookie: `avasia_session=${encodeURIComponent(session)}` },
      cache: "no-store",
    });
  } catch {
    redirect("/login");
  }

  if (!response.ok) redirect("/login");
}