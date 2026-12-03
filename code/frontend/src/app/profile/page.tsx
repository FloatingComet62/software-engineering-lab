"use client";

import Link from "next/link";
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

  return (
    <main className="mp-room account-main">
      <h1>Profile</h1>
      <section
        className="mp-panel profile-panel"
        aria-labelledby="account-title"
      >
        <h2 id="account-title">Account</h2>
        {isPending ? (
          <output className="intro">Loading your account…</output>
        ) : session ? (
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
                {color}
              </label>
            ))}
          </div>
        </fieldset>
      </section>
    </main>
  );
}
