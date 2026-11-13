"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { authClient } from "@/lib/auth-client";

export default function AuthForm({
  signup = false,
  next,
}: {
  signup?: boolean;
  next: string | string[] | undefined;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const destination =
    next === "/multiplayer" || next === "/profile" || next === "/progress"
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
    setLoading(true);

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
        setLoading(false);
        return;
      }
      router.replace(destination);
    } catch {
      setError("Could not connect. Please try again.");
      setLoading(false);
    }
  }

  const title = signup ? "Create an account" : "Log in";

  return (
    <main className="auth-main">
      <section className="auth-card" aria-labelledby="auth-title">
        <h1 id="auth-title">{title}</h1>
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
          <button type="submit" className="mp-primary" disabled={loading}>
            {loading ? (signup ? "Creating account…" : "Logging in…") : title}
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
