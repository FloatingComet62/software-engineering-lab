"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemeToggle from "@/components/theme-toggle";

export default function SiteHeader() {
  const pathname = usePathname();
  const inLobby = pathname.startsWith("/lobby/");

  return (
    <header className="site-header">
      <nav className="site-nav" aria-label="Main navigation">
        <Link href="/" className="brand">
          <span className="brand-icon" aria-hidden="true">
            ⌘
          </span>
          <span>
            i see i type<span className="brand-dot">.</span>
          </span>
        </Link>
        <div className="nav-links">
          <Link href="/" aria-current={pathname === "/" ? "page" : undefined}>
            Practice
          </Link>
          <Link
            href="/multiplayer"
            aria-current={
              pathname === "/multiplayer"
                ? "page"
                : inLobby
                  ? "location"
                  : undefined
            }
          >
            Multiplayer
          </Link>
          <Link
            href="/progress"
            aria-current={pathname === "/progress" ? "page" : undefined}
          >
            Your progress
          </Link>
        </div>
        <div className="nav-actions">
          <ThemeToggle />
          <Link
            className="profile-link"
            href="/profile"
            aria-label="Profile"
            aria-current={pathname === "/profile" ? "page" : undefined}
            title="Profile"
          >
            <span className="profile-icon" aria-hidden="true" />
          </Link>
        </div>
      </nav>
    </header>
  );
}
