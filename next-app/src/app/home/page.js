"use client";

import { useEffect, useState } from "react";
import AppHeader from "../components/AppHeader";
import { getProfileWithNest } from "../lib/nest-api";

export default function HomePage() {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getProfileWithNest(controller.signal)
      .then((result) => setProfile(result.user))
      .catch((reason) => {
        if (reason.name !== "AbortError") setError(reason.message || "Could not load your profile.");
      });
    return () => controller.abort();
  }, []);

  return (
    <main className="home-page">
      <AppHeader name={profile?.nickname || profile?.fullName || "there"} activePage="home" />
      <div className="home-content">
        <section className="home-hero">
          <div className="home-hero-copy">
            <p className="eyebrow">YOUR AVASIA WORKSPACE</p>
            <h1>{profile ? `Welcome, ${profile.nickname || profile.fullName}!` : "Welcome to Home Page!"}</h1>
            <p className="home-lead">pls help me Im under the water</p>
            {error && <p className="form-message error-message" role="alert">{error}</p>}
          </div>
          <img className="home-video" src="/videos/cat-ai.gif" alt="Animated homepage visual" />
        </section>
      </div>
    </main>
  );
}
