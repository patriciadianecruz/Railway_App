"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getNestHealth, registerWithNest } from "../lib/nest-api";

const emptyForm = {
  fullName: "",
  nickname: "",
  address: "",
  birthday: "",
  contactNumber: "",
  username: "",
  email: "",
  password: "",
};

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [backend, setBackend] = useState("checking");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const birthdayInput = document.getElementById("birthday");

    if (birthdayInput) {
      birthdayInput.max = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Manila",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date());
    }

    const controller = new AbortController();

    getNestHealth(controller.signal)
      .then((result) => {
        setBackend(result.success ? "connected" : "offline");
      })
      .catch((reason) => {
        if (reason.name !== "AbortError") {
          setBackend("offline");
        }
      });

    return () => controller.abort();
  }, []);

  function change(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);

    try {
      await registerWithNest(form);
      router.replace("/signup");
    } catch (reason) {
      setError(reason.message || "Unable to register this account.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-intro" />

      <section className="auth-panel">
        <div className="panel-heading">
          <p className="eyebrow">YOUR ACCOUNT</p>
          <h2>Sign up</h2>
          <p>Please input your credentials here.</p>
        </div>

        {error && (
          <p className="form-message error-message" role="alert">
            {error}
          </p>
        )}

        <form className="form-grid" noValidate onSubmit={submit}>
          <div className="field">
            <label htmlFor="fullName">Full name</label>
            <input
              autoComplete="name"
              id="fullName"
              name="fullName"
              onChange={change}
              required
              value={form.fullName}
            />
          </div>

          <div className="field">
            <label htmlFor="nickname">Nickname</label>
            <input
              autoComplete="nickname"
              id="nickname"
              name="nickname"
              onChange={change}
              required
              value={form.nickname}
            />
          </div>

          <div className="field field-wide">
            <label htmlFor="address">Address</label>
            <input
              autoComplete="street-address"
              id="address"
              name="address"
              onChange={change}
              required
              value={form.address}
            />
          </div>

          <div className="field">
            <label htmlFor="birthday">Birthday</label>
            <input
              autoComplete="bday"
              id="birthday"
              name="birthday"
              onChange={change}
              required
              type="date"
              value={form.birthday}
            />
          </div>

          <div className="field">
            <label htmlFor="contactNumber">Contact number</label>
            <input
              autoComplete="tel"
              id="contactNumber"
              inputMode="numeric"
              name="contactNumber"
              onChange={change}
              required
              value={form.contactNumber}
            />
          </div>

          <div className="field">
            <label htmlFor="username">Username</label>
            <input
              autoComplete="username"
              id="username"
              name="username"
              onChange={change}
              required
              value={form.username}
            />
          </div>

          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              autoComplete="email"
              id="email"
              name="email"
              onChange={change}
              required
              type="email"
              value={form.email}
            />
          </div>

          <div className="field field-wide">
            <label htmlFor="password">Password</label>
            <input
              autoComplete="new-password"
              id="password"
              name="password"
              onChange={change}
              required
              type="password"
              value={form.password}
            />
            <small>
              At least 8 characters with uppercase, lowercase, number, and
              special character.
            </small>
          </div>

          <button
            className="button button-primary field-wide"
            disabled={saving}
            type="submit"
          >
            {saving ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p className="login-signup-link">
          Already have an account? <Link href="/login">Log in</Link>
        </p>
      </section>
    </main>
  );
}