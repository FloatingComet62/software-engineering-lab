"use client";

import {
  ArrowUpRight,
  CalendarDays,
  CornerDownLeft,
  Delete,
  House,
  Keyboard,
  Trophy,
  UserRound,
} from "lucide-react";
import {
  motion,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import ParticleTitle from "@/components/particle-title";

const MotionLink = motion.create(Link);
const capPoses = {
  rest: { y: 0, rotateX: 0 },
  lifted: { y: -2.5, rotateX: -5 },
  pressed: { y: 4, rotateX: 1 },
};

const destinations = {
  Home: { href: "/", icon: House, width: 1.5 },
  Practice: { href: "/practice", icon: Keyboard, width: 4.9 },
  Multiplayer: { href: "/multiplayer", icon: CornerDownLeft, width: 2.6 },
  Daily: { href: "/daily", icon: CalendarDays, width: 1.7 },
  Standings: { href: "/progress", icon: Trophy, width: 1.8 },
  Profile: { href: "/profile", icon: UserRound, width: 1.6 },
};
const rows = [
  ["Esc", ..."1234567890", "Backspace"],
  ["Home", ..."QWERTYUIOP", "/"],
  ["Caps", ..."ASDFGHJKL", "Multiplayer"],
  ["Daily", ..."ZXCVBNM", ",", ".", "?"],
  ["Profile", "Standings", "Practice"],
];

export default function Home() {
  const [display, setDisplay] = useState("");
  const [caps, setCaps] = useState(false);
  const [pressed, setPressed] = useState<ReadonlySet<string>>(new Set());
  const [highlight, setHighlight] = useState("");
  const reduced = useReducedMotion();
  const router = useRouter();
  const bench = useRef<HTMLDivElement>(null);
  const chassisSpring = { stiffness: 200, damping: 18, mass: 1.1 };
  const pitch = useSpring(0, chassisSpring);
  const yaw = useSpring(0, chassisSpring);
  const sheenX = useTransform(yaw, [-8, 8], ["19%", "81%"]);
  const travel = useSpring(0, { stiffness: 390, damping: 18, mass: 0.8 });

  const rock = useCallback(
    (clientX: number, clientY: number, pressed: boolean) => {
      const bounds = bench.current?.getBoundingClientRect();
      if (!bounds || reduced) return;
      const x = Math.max(
        -1,
        Math.min(1, (2 * (clientX - bounds.left)) / bounds.width - 1),
      );
      const y = Math.max(
        -1,
        Math.min(1, (2 * (clientY - bounds.top)) / bounds.height - 1),
      );
      pitch.set(-y * (pressed ? 10 : 3));
      yaw.set(x * (pressed ? 8 : 3.5));
      travel.set(pressed ? 3.6 : 0);
    },
    [pitch, yaw, travel, reduced],
  );

  const settle = useCallback(() => {
    pitch.set(0);
    yaw.set(0);
    travel.set(0);
  }, [pitch, yaw, travel]);

  const type = useCallback((char: string) => {
    setDisplay((value) => (value + char).slice(-24));
  }, []);
  useEffect(() => {
    const held = new Map<string, string>();
    function down(event: KeyboardEvent) {
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.isComposing ||
        (event.target instanceof HTMLElement &&
          event.target.closest("input,textarea,[contenteditable=true]"))
      )
        return;
      const key = event.key;
      if (
        (key === "Enter" || key === " ") &&
        event.target instanceof Element &&
        event.target.closest("button,a")
      )
        return;
      if (key === "Enter" || key === " ") {
        event.preventDefault();
        if (!event.repeat)
          router.push(key === "Enter" ? "/multiplayer" : "/practice");
      } else if (key === "Backspace") {
        event.preventDefault();
        setDisplay((value) => value.slice(0, -1));
      } else if (key === "Escape") setDisplay("");
      else if (key.length === 1) type(key);
      const legend =
        { Escape: "Esc", CapsLock: "Caps" }[key] ??
        (key.length === 1 ? key.toUpperCase() : key);
      if (!event.repeat) {
        held.set(event.code || key, legend);
        setPressed(new Set(held.values()));
      }
      if (!reduced && !event.repeat) {
        const cap = bench.current?.querySelector<HTMLElement>(
          `.switch[data-key="${CSS.escape(legend)}"]`,
        );
        if (cap?.offsetWidth) {
          const rect = cap.getBoundingClientRect();
          rock(rect.left + rect.width / 2, rect.top + rect.height / 2, true);
        }
      }
    }
    function releaseKey(event: KeyboardEvent) {
      if (!held.delete(event.code || event.key)) return;
      setPressed(new Set(held.values()));
      if (held.size === 0) settle();
    }
    function release() {
      held.clear();
      setPressed(new Set());
      settle();
    }
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", releaseKey);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", releaseKey);
      window.removeEventListener("blur", release);
    };
  }, [router, type, reduced, rock, settle]);

  return (
    <main className="desk">
      <header className="desk-heading">
        <ParticleTitle />
        <p>Try the switches, or choose a mode on the keyboard.</p>
      </header>
      <div
        className="workbench"
        ref={bench}
        onPointerMove={(event) => {
          if (
            event.isPrimary &&
            (event.pointerType === "mouse" || event.buttons === 1)
          )
            rock(event.clientX, event.clientY, event.buttons === 1);
        }}
        onPointerDown={(event) => {
          if (event.isPrimary && event.button === 0)
            rock(event.clientX, event.clientY, true);
        }}
        onPointerUp={(event) => {
          if (event.pointerType === "mouse")
            rock(event.clientX, event.clientY, false);
          else settle();
        }}
        onPointerCancel={settle}
        onPointerLeave={settle}
      >
        <motion.section
          aria-label="Interactive keyboard"
          className="instrument"
          style={{
            rotateX: reduced ? 0 : pitch,
            rotateY: reduced ? 0 : yaw,
            y: reduced ? 0 : travel,
          }}
        >
          <motion.span
            aria-hidden="true"
            className="chassis-sheen"
            style={{ backgroundPositionX: reduced ? "50%" : sheenX }}
          />
          <div className="chassis-top">
            <span className="engraving">
              i/i <i>type</i>
            </span>
            <span className="vents" aria-hidden="true" />
            <output
              className="mini-display"
              aria-live="off"
              aria-label="Keyboard display"
            >
              {highlight.toUpperCase() || display || "READY"}
              <i aria-hidden="true">▍</i>
            </output>
          </div>
          <div className="switch-bed">
            {rows.map((row) => (
              <div className="switch-row" key={row[0]}>
                {row.map((key) => {
                  const destination =
                    destinations[key as keyof typeof destinations];
                  if (destination) {
                    const Icon = destination.icon;
                    return (
                      <MotionLink
                        initial={false}
                        animate="rest"
                        whileHover={reduced ? undefined : "lifted"}
                        whileFocus={reduced ? undefined : "lifted"}
                        whileTap={reduced ? undefined : "pressed"}
                        onHoverStart={() => setHighlight(key)}
                        onHoverEnd={() => setHighlight("")}
                        onFocus={() => setHighlight(key)}
                        onBlur={() => setHighlight("")}
                        key={key}
                        href={destination.href}
                        className="switch mode-key"
                        data-key={key}
                        style={{ flexGrow: destination.width }}
                        onClick={() => {
                          if (key === "Home") setDisplay("");
                        }}
                      >
                        <motion.span
                          className="switch-face"
                          variants={capPoses}
                          transition={{
                            type: "spring",
                            stiffness: 540,
                            damping: 29,
                            mass: 0.65,
                          }}
                        >
                          <Icon aria-hidden="true" />
                          <b>{key}</b>
                          <ArrowUpRight
                            aria-hidden="true"
                            className="cap-direction"
                          />
                        </motion.span>
                      </MotionLink>
                    );
                  }
                  const action = key.length > 1;
                  const description =
                    key === "Esc"
                      ? "Clear display"
                      : key === "Caps"
                        ? "Caps lock"
                        : key;
                  return (
                    <button
                      key={key}
                      type="button"
                      tabIndex={action ? 0 : -1}
                      className={`switch ${action ? "control-key" : ""}`}
                      data-key={key}
                      data-down={pressed.has(key) || (key === "Caps" && caps)}
                      aria-label={description}
                      aria-pressed={key === "Caps" ? caps : undefined}
                      style={{
                        flexGrow:
                          key === "Backspace" ? 1.9 : key === "Caps" ? 1.65 : 1,
                      }}
                      onClick={() => {
                        if (key === "Backspace")
                          setDisplay((value) => value.slice(0, -1));
                        else if (key === "Esc") setDisplay("");
                        else if (key === "Caps") setCaps((value) => !value);
                        else type(caps ? key : key.toLowerCase());
                      }}
                    >
                      <span className="switch-face">
                        {key === "Backspace" ? <Delete size={19} /> : key}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </motion.section>
      </div>
      <div className="desk-controls">
        <div className="desk-shortcuts">
          <kbd>space</kbd> Practice <kbd>↵</kbd> Multiplayer
        </div>
      </div>
    </main>
  );
}
