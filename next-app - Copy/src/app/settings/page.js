"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import AppHeader from "../components/AppHeader";
import { getProfileWithNest, updateProfileWithNest, deactivateAccountWithNest } from "../lib/nest-api";
import { useRouter } from "next/navigation";


const emptyProfile = {
  fullName: "",
  nickname: "",
  address: "",
  birthday: "",
  contactNumber: "",
  username: "",
  email: "",
};


export default function SettingsPage() {
  const [profile, setProfile] = useState(emptyProfile);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const router = useRouter();
  const [deactivating, setDeactivating] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getProfileWithNest(controller.signal)
      .then((result) => setProfile(result.user))
      .catch((reason) => {
        if (reason.name !== "AbortError") setError(reason.message || "Could not load your profile.");
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  function change(event) {
    setProfile((current) => ({ ...current, [event.target.name]: event.target.value }));
    setSuccess("");
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      const result = await updateProfileWithNest({
        fullName: profile.fullName,
        nickname: profile.nickname,
        address: profile.address,
        birthday: profile.birthday,
        contactNumber: profile.contactNumber,
      });
      setProfile(result.user);
      setSuccess("Your profile was updated in Neon Postgres.");
    } catch (reason) {
      setError(reason.message || "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  }
  async function deactivate() {
  const confirmed = window.confirm(
    "Deactivate your account? You will be logged out and will not be able to log in again."
  );

  if (!confirmed) return;

  setError("");
  setDeactivating(true);

  try {
    await deactivateAccountWithNest();
    router.replace("/login");
    router.refresh();
  } catch (reason) {
    setError(reason.message || "Could not deactivate your account.");
    setDeactivating(false);
  }
}

  return (
    <main className="home-page">
      <AppHeader name={profile.nickname || "there"} activePage="settings" />
      <div className="settings-content">
        <div className="settings-heading">
          <p className="eyebrow">YOUR ACCOUNT</p>
          <h1>Profile settings</h1>
          <p>Edit your profile details. Username and email are fixed after registration.</p>
        </div>

        {error && <p className="form-message error-message" role="alert">{error}</p>}
        {success && <p className="form-message success-message" role="status">{success}</p>}

        {loading ? (
          <section className="auth-panel settings-panel" role="status">Loading your profile…</section>
        ) : error && !profile.username ? (
          <section className="auth-panel settings-panel settings-login-prompt">
            <h2>Log in to edit your profile</h2>
            <p>Your saved profile is loaded securely from the NestJS backend.</p>
            <Link className="button button-primary settings-login-button" href="/login">Go to login</Link>
          </section>
        ) : (
          <form className="auth-panel form-grid settings-panel" noValidate onSubmit={submit}>
            <div className="field">
              <label htmlFor="fullName">Full name</label>
              <input 
                  autoComplete="name" 
                  id="fullName" 
                  name="fullName" 
                  onChange={change} 
                  required value={profile.fullName} 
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
                  value={profile.nickname} 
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
                  value={profile.address} 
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
                  value={profile.birthday} 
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
                  value={profile.contactNumber} 
                  />
            </div>
            <div className="field">
              <label htmlFor="username">Username</label>
              <input 
                  id="username" 
                  readOnly 
                  value={profile.username} 
                  aria-describedby="fixed-account-fields" 
                  />
            </div>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input 
                  id="email" 
                  readOnly 
                  type="email" 
                  value={profile.email} 
                  aria-describedby="fixed-account-fields" 
                  />
            </div>
            <p className="fixed-fields-note field-wide" id="fixed-account-fields">Username and email cannot be changed.</p>
            <button className="button button-primary field-wide" disabled={saving} type="submit">
              {saving ? "Saving changes…" : "Save profile"}
            </button>
            
            <section className="field-wide" aria-labelledby="deactivate-heading">
              <h2 id="deactivate-heading">Deactivate account</h2>
              <p>Your account will be disabled, and you will be logged out.</p>
              <button
                className="button button-outline"
                disabled={deactivating}
                onClick={deactivate}
                type="button"
              >
                {deactivating ? "Deactivating…" : "Deactivate account"}
              </button>
            </section>
          </form>
          
        )}
      </div>
    </main>
  );
}
