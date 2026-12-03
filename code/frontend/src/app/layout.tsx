import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "@fontsource/barlow-condensed/latin-800.css";
import "@fontsource/barlow-condensed/latin-800-italic.css";
import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import SiteHeader from "@/components/site-header";
import "./globals.css";
import "./velocity.css";
import "./keyboard.css";

export const metadata: Metadata = {
  title: {
    default: "I See I Type — The Typing Club",
    template: "%s · I See I Type",
  },
  description:
    "Practice typing, take on the daily challenge, and race your friends in real time.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className="h-full antialiased">
      <body className="typing-app">
        <Script id="appearance-init" strategy="beforeInteractive">{`try {
          const root = document.documentElement;
          root.dataset.appearance = localStorage.getItem("iseeitype-appearance") === "dark" ? "dark" : "light";
          root.dataset.accent = localStorage.getItem("iseeitype-accent") ?? "graphite";
        } catch {}`}</Script>
        <SiteHeader />
        {children}
        <footer className="site-footer">
          <Link href="/">
            I SEE I TYPE<span>.</span>
          </Link>
          <a
            href="https://github.com/FloatingComet62/software-engineering-lab"
            rel="noreferrer"
            target="_blank"
          >
            Source on GitHub ↗
          </a>
        </footer>
      </body>
    </html>
  );
}
