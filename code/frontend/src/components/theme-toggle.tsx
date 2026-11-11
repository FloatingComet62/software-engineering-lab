"use client";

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
      <span className="appearance-icon" aria-hidden="true">
        {light ? "☾" : "☀"}
      </span>
      <span className="appearance-toggle-label">
        {light ? "Dark mode" : "Light mode"}
      </span>
    </button>
  );
}
