"use client";

import { Moon, Sun } from "lucide-react";
import { setAppearance, useAppearance } from "@/lib/appearance";

export default function ThemeToggle() {
  const light = useAppearance() === "light";
  const next = light ? "dark" : "light";
  const label = `Switch to ${next} mode`;

  return (
    <button
      type="button"
      className="appearance-toggle"
      aria-label={label}
      title={label}
      onClick={() => setAppearance(next)}
    >
      {light ? (
        <Moon size={18} aria-hidden="true" />
      ) : (
        <Sun size={18} aria-hidden="true" />
      )}
    </button>
  );
}
