"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getNestHealth, loginWithNest } from "../lib/nest-api";
// Legacy localStorage session handling is kept for reference but is disabled.
// import { getUsers, saveSession } from "../lib/storage";

export default function LoginPage() {
  const router = useRouter();
  const [credentials, setCredentials] = useState({ identifier: "", password: "" });
  const [backend, setBackend] = useState("checking");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getNestHealth(controller.signal)
      .then((result) => setBackend(result.success ? "connected" : "offline"))
      .catch((reason) => { if (reason.name !== "AbortError") setBackend("offline"); });
    return () => controller.abort();
  }, []);

  function change(event) {
    setCredentials((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      await loginWithNest(credentials);
      // Previous localStorage login flow (disabled):
      // const result = await loginWithNest(credentials, getUsers());
      // saveSession(result.user);
      router.push("/home");
    } catch (reason) {
      setError(reason.message || "Unable to log in.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-intro">
        {/* <Link className="brand" href="/signup"><span className="brand-mark">A</span><span>vasia</span></Link>
        <p className="eyebrow">YOUR ACCOUNT</p>
        <h1>Welcome back.</h1>
        <p className="intro-copy">Enter your saved account details. NestJS checks your credentials; this prototype keeps accounts in this browser.</p> */}
      </section>
      <section className="auth-panel login-panel">
        <div className="panel-heading">
          <p className="eyebrow">SIGN IN</p>
          <h2>Log in</h2>
          <p>Use the username or email and password from signup.</p>
          </div>
        {/* <div className={`backend-status ${backend}`} role="status">
        <span className="status-dot" />NestJS backend: {backend === "checking" ? "checking connection…" : backend === "connected" ? "connected" : "offline"}</div> */}
        {error && <p className="form-message error-message" 
        role="alert">{error}</p>}
        {success && <p className="form-message success-message" 
        role="status">{success} <Link href="/home">Continue to home</Link></p>}
        
        <form className="form-grid" noValidate onSubmit={submit}>

          <div className="field field-wide">
            <label htmlFor="identifier">Username or email</label>
            <input 
              autoComplete="username" 
              id="identifier" 
              name="identifier" 
              onChange={change} 
              required value={credentials.identifier} 
              />
              </div>
          <div className="field field-wide">
            <label htmlFor="password">Password</label>
            <input 
                autoComplete="current-password" 
                id="password" 
                name="password" 
                onChange={change} 
                required type="password" 
                value={credentials.password} 
                />
                </div>

          <button className="button button-primary field-wide" disabled={saving} type="submit">{saving ? "Checking login…" : "Log in"}</button>
        </form>
        {/* <p className="prototype-note">Credentials are checked by the NestJS backend against Neon Postgres.</p> */}
        <p className="login-signup-link">Don’t have an account? <Link href="/signup">Sign up</Link></p>
      </section>
    </main>
  );
}
