import { useSyncExternalStore } from "react";

export const accents = ["graphite", "lavender", "sage", "peach"] as const;
type Accent = (typeof accents)[number];
type Appearance = "dark" | "light";

const storageKeys = {
  appearance: "iseeitype-appearance",
  accent: "iseeitype-accent",
};
const changeEvent = "iseeitype-appearance-change";

function subscribe(update: () => void) {
  function sync(event: StorageEvent) {
    if (event.storageArea !== window.localStorage) return;
    const root = document.documentElement;
    if (event.key === storageKeys.appearance || event.key === null) {
      root.dataset.appearance = event.newValue === "light" ? "light" : "dark";
    }
    if (event.key === storageKeys.accent || event.key === null) {
      root.dataset.accent = event.newValue ?? "graphite";
    }
    update();
  }

  window.addEventListener("storage", sync);
  window.addEventListener(changeEvent, update);
  return () => {
    window.removeEventListener("storage", sync);
    window.removeEventListener(changeEvent, update);
  };
}

function setPreference(key: keyof typeof storageKeys, value: string) {
  document.documentElement.dataset[key] = value;
  try {
    localStorage.setItem(storageKeys[key], value);
  } catch {
    // Apply the preference for this visit when storage is unavailable.
  }
  window.dispatchEvent(new Event(changeEvent));
}

export function setAppearance(appearance: Appearance) {
  setPreference("appearance", appearance);
}

export function setAccent(accent: Accent) {
  setPreference("accent", accent);
}

export function useAppearance() {
  return useSyncExternalStore<Appearance>(
    subscribe,
    () =>
      document.documentElement.dataset.appearance === "light"
        ? "light"
        : "dark",
    () => "dark",
  );
}

export function useAccent() {
  return useSyncExternalStore<Accent>(
    subscribe,
    () =>
      accents.find(
        (accent) => accent === document.documentElement.dataset.accent,
      ) ?? "graphite",
    () => "graphite",
  );
}
