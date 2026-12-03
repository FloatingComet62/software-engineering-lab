"use client";

import { Flag, Keyboard, Trophy, UserRound, Zap } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemeToggle from "@/components/theme-toggle";

const links = [
  { href: "/practice", label: "Practice", icon: Keyboard },
  { href: "/multiplayer", label: "Multiplayer", icon: Flag },
  { href: "/daily", label: "Daily", icon: Zap },
  { href: "/progress", label: "Standings", icon: Trophy },
];

export default function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="site-header">
      <nav className="site-nav" aria-label="Main navigation">
        <Link href="/" className="brand" aria-label="i/i home">
          <svg className="club-mark" viewBox="0 0 66 40" aria-hidden="true">
            <g fill="currentColor">
              <path d="M10 13h11l-3 19 3 3H6z M12 3h11l-1.3 7H10.8z" />
              <path d="M48 13h11l-3 19 3 3H44z M50 3h11l-1.3 7H48.8z" />
            </g>
            <path fill="var(--wine)" d="M39 1h6L27 39h-6z" />
          </svg>
        </Link>
        <div className="nav-links">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={
                pathname === href
                  ? "page"
                  : href === "/multiplayer" && pathname.startsWith("/lobby/")
                    ? "location"
                    : undefined
              }
            >
              <Icon size={15} aria-hidden="true" /> {label}
            </Link>
          ))}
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
            <UserRound size={18} aria-hidden="true" />
          </Link>
        </div>
      </nav>
    </header>
  );
}
