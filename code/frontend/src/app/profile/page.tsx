"use client";

import { UserRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  accents,
  setAccent,
  setAppearance,
  useAccent,
  useAppearance,
} from "@/lib/appearance";
import { authClient } from "@/lib/auth-client";

export default function ProfilePage() {
  const { data: session, isPending, error } = authClient.useSession();
  const appearance = useAppearance();
  const accent = useAccent();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  async function signOut() {
    setSigningOut(true);
    setSignOutError("");
    try {
      const response = await authClient.signOut();
      if (response.error) setSignOutError("Could not sign out. Try again.");
    } catch {
      setSignOutError("Could not sign out. Try again.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <main className="mp-room account-main">
      <div className="race-heading">
        <p className="pit-label">
          <UserRound size={16} /> YOUR ACCOUNT
        </p>
        <h1>
          Profile<span>.</span>
        </h1>
      </div>
      <section
        className="mp-panel profile-panel"
        aria-labelledby="account-title"
      >
        <h2 id="account-title">Account</h2>
        {isPending ? (
          <output className="intro">Loading your account…</output>
        ) : session ? (
          <>
            <dl className="profile-details">
              <div>
                <dt>Name</dt>
                <dd>{session.user.name}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{session.user.email}</dd>
              </div>
            </dl>
            <div className="account-gate-actions">
              <button
                type="button"
                className="mp-secondary"
                onClick={signOut}
                disabled={signingOut}
              >
                {signingOut ? "Signing out…" : "Sign out"}
              </button>
            </div>
            {signOutError && (
              <p className="mp-error" role="alert">
                {signOutError}
              </p>
            )}
          </>
        ) : error ? (
          <p role="alert">Could not load your account. Please try again.</p>
        ) : (
          <>
            <p>Log in to view your account details.</p>
            <div className="account-gate-actions">
              <Link href="/signup?next=/profile" className="mp-primary">
                Sign up
              </Link>
              <Link href="/login?next=/profile" className="mp-secondary">
                Log in
              </Link>
            </div>
          </>
        )}
      </section>
      <section
        className="mp-panel profile-panel"
        aria-labelledby="appearance-title"
      >
        <h2 id="appearance-title">Appearance</h2>
        <p>Your preferences are saved on this device.</p>
        <fieldset className="appearance-field">
          <legend>Color mode</legend>
          <div className="appearance-options">
            {(["light", "dark"] as const).map((mode) => (
              <label className="appearance-option" key={mode}>
                <input
                  className="sr-only"
                  type="radio"
                  name="color-mode"
                  value={mode}
                  checked={appearance === mode}
                  onChange={() => setAppearance(mode)}
                />
                {mode}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="appearance-field">
          <legend>Accent color</legend>
          <div className="appearance-options">
            {accents.map((color) => (
              <label className="appearance-option" key={color}>
                <input
                  className="sr-only"
                  type="radio"
                  name="accent-color"
                  value={color}
                  checked={accent === color}
                  onChange={() => setAccent(color)}
                />
                <span className={`swatch swatch-${color}`} aria-hidden="true" />
                {color === "graphite" ? "Cobalt" : color}
              </label>
            ))}
          </div>
        </fieldset>
      </section>
    </main>
  );
}
