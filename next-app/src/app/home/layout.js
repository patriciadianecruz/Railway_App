import { Suspense } from "react";
import { requireAuthenticatedSession } from "../lib/require-auth";

async function AuthenticatedHome({ children }) {
  await requireAuthenticatedSession();
  return children;
}

export default function HomeLayout({ children }) {
  return (
    <Suspense fallback={<main className="auth-shell">Checking your session...</main>}>
      <AuthenticatedHome>{children}</AuthenticatedHome>
    </Suspense>
  );
}