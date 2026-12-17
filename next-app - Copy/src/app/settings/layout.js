import { Suspense } from "react";
import { requireAuthenticatedSession } from "../lib/require-auth";

async function AuthenticatedSettings({ children }) {
  await requireAuthenticatedSession();
  return children;
}

export default function SettingsLayout({ children }) {
  return (
    <Suspense fallback={<main className="auth-shell">Checking your session...</main>}>
      <AuthenticatedSettings>{children}</AuthenticatedSettings>
    </Suspense>
  );
}