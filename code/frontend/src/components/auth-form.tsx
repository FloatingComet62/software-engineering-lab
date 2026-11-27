"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";

export default function AuthForm({
  signup = false,
  next,
  oauthError,
}: {
  signup?: boolean;
  oauthError: boolean;
  next: string | string[] | undefined;
}) {
  const router = useRouter();
  const [error, setError] = useState(
    oauthError ? "Google sign-in did not finish. Try again or use email." : "",
  );
  const [googleEnabled, setGoogleEnabled] = useState<boolean | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    api<{ google: boolean }>("/sign-in-options", { signal: controller.signal })
      .then((options) => setGoogleEnabled(options.google))
      .catch(() => {
        if (!controller.signal.aborted) setGoogleEnabled(false);
      });
    return () => controller.abort();
  }, []);
  const [loading, setLoading] = useState<"email" | "google" | null>(null);
  const destination =
    next === "/multiplayer" ||
    next === "/profile" ||
    next === "/progress" ||
    next === "/daily"
      ? next
      : "/";
  const otherPage = signup ? "/login" : "/signup";
  const otherHref =
    destination === "/"
      ? otherPage
      : { pathname: otherPage, query: { next: destination } };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email") ?? "");
    const password = String(fields.get("password") ?? "");
    setError("");
    setLoading("email");

    try {
      const result = signup
        ? await authClient.signUp.email({
            name: String(fields.get("name") ?? ""),
            email,
            password,
          })
        : await authClient.signIn.email({ email, password });
      if (result.error) {
        setError(
          result.error.message ??
            (signup ? "Could not create your account." : "Could not log in."),
        );
        setLoading(null);
        return;
      }
      router.replace(destination);
    } catch {
      setError("Could not connect. Please try again.");
      setLoading(null);
    }
  }

  async function signInWithGoogle() {
    if (loading || !googleEnabled) return;
    setLoading("google");
    setError("");
    try {
      const retry = new URL(
        signup ? "/signup" : "/login",
        window.location.origin,
      );
      retry.searchParams.set("next", destination);
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: new URL(destination, window.location.origin).href,
        errorCallbackURL: retry.href,
      });
      if (result.error) {
        setError("Google sign-in could not start. Try again or use email.");
        setLoading(null);
      }
    } catch {
      setError("Could not connect. Please try again.");
      setLoading(null);
    }
  }

  const title = signup ? "Create an account" : "Log in";

  return (
    <main className="auth-main">
      <section className="auth-card" aria-labelledby="auth-title">
        <h1 id="auth-title">{title}</h1>
        <button
          type="button"
          className="google-auth"
          onClick={signInWithGoogle}
          disabled={!googleEnabled || Boolean(loading)}
          aria-describedby={
            googleEnabled === false ? "google-unavailable" : undefined
          }
        >
          <svg aria-hidden="true" viewBox="0 0 48 48" width="19" height="19">
            <path
              fill="#4285F4"
              d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.2h6.7c3.9-3.6 6-8.8 6-15.1Z"
            />
            <path
              fill="#34A853"
              d="M24 44c5.5 0 10.1-1.8 13.6-4.9l-6.7-5.2c-1.9 1.3-4.2 2-6.9 2-5.3 0-9.9-3.6-11.5-8.5H5.6v5.4A20.5 20.5 0 0 0 24 44Z"
            />
            <path
              fill="#FBBC05"
              d="M12.5 27.4a12.4 12.4 0 0 1 0-7.8v-5.4H5.6a20.5 20.5 0 0 0 0 18.6Z"
            />
            <path
              fill="#EA4335"
              d="M24 11.1c3 0 5.6 1 7.6 3l5.7-5.7A19.4 19.4 0 0 0 24 3a20.5 20.5 0 0 0-18.4 11.2l6.9 5.4c1.6-4.9 6.2-8.5 11.5-8.5Z"
            />
          </svg>
          {loading === "google" ? "Opening Google…" : "Continue with Google"}
        </button>
        {googleEnabled === false && (
          <p className="google-note" id="google-unavailable">
            Google sign-in is unavailable on this server.
          </p>
        )}
        <div className="auth-divider">or use email</div>
        <form className="auth-form" onSubmit={handleSubmit}>
          {error && (
            <p className="mp-error" role="alert">
              {error}
            </p>
          )}
          {signup && (
            <label>
              Name
              <input name="name" autoComplete="name" required />
            </label>
          )}
          <label>
            Email
            <input type="email" name="email" autoComplete="email" required />
          </label>
          <label>
            Password
            <input
              type="password"
              name="password"
              autoComplete={signup ? "new-password" : "current-password"}
              minLength={8}
              required
            />
          </label>
          <button
            type="submit"
            className="mp-primary"
            disabled={Boolean(loading)}
          >
            {loading === "email"
              ? signup
                ? "Creating account…"
                : "Logging in…"
              : title}
          </button>
        </form>
        <p className="auth-switch">
          {signup ? "Already have an account?" : "Need an account?"}{" "}
          <Link href={otherHref}>{signup ? "Log in" : "Sign up"}</Link>
        </p>
      </section>
    </main>
  );
}
