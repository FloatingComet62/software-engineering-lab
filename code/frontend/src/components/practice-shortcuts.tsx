"use client";

import { ArrowUpRight, CalendarDays, Flag, Trophy } from "lucide-react";
import { motion, useReducedMotion, useSpring } from "motion/react";
import Link from "next/link";

const links = [
  {
    href: "/daily",
    label: "Daily challenge",
    detail: "One passage. A fresh board every day.",
    icon: CalendarDays,
    hover: { y: -2, rotate: -4 },
  },
  {
    href: "/multiplayer",
    label: "Multiplayer",
    detail: "Join the grid and race in real time.",
    icon: Flag,
    hover: { y: -1, rotate: 9 },
  },
  {
    href: "/progress",
    label: "Leaderboard",
    detail: "See how your rating stacks up.",
    icon: Trophy,
    hover: { y: -3, rotate: -5 },
  },
];
const MotionLink = motion.create(Link);
const spring = {
  type: "spring",
  stiffness: 350,
  damping: 26,
  mass: 0.8,
} as const;
const panel = {
  rest: { y: 0, scale: 1 },
  hover: { y: -4, scale: 1 },
  press: { y: 1, scale: 0.987 },
};
const arrow = {
  rest: { x: 0, y: 0 },
  hover: { x: 20, y: -20 },
  press: { x: 20, y: -20 },
};

function Shortcut({
  href,
  label,
  detail,
  icon: Icon,
  hover,
}: (typeof links)[number]) {
  const reduced = useReducedMotion();
  const tilt = useSpring(0, spring);
  return (
    <MotionLink
      href={href}
      initial={false}
      animate="rest"
      whileHover={reduced ? undefined : "hover"}
      whileFocus={reduced ? undefined : "hover"}
      whileTap={reduced ? undefined : "press"}
      onPointerMove={(event) => {
        if (reduced || event.pointerType !== "mouse") return;
        const rect = event.currentTarget.getBoundingClientRect();
        tilt.set(3 * ((event.clientX - rect.left) / rect.width - 0.5));
      }}
      onPointerLeave={() => tilt.set(0)}
    >
      <motion.span
        className="shortcut-panel"
        variants={panel}
        transition={spring}
        style={{ rotateY: reduced ? 0 : tilt }}
      >
        <motion.span
          className="shortcut-icon"
          variants={{
            rest: { y: 0, rotate: 0 },
            hover,
            press: { y: 2, rotate: 0 },
          }}
          transition={spring}
        >
          <Icon size={21} />
        </motion.span>
        <span>
          <strong>{label}</strong>
          <small>{detail}</small>
        </span>
        <span className="shortcut-arrow" aria-hidden="true">
          <motion.span
            variants={arrow}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          >
            <ArrowUpRight size={17} />
            <ArrowUpRight size={17} />
          </motion.span>
        </span>
      </motion.span>
    </MotionLink>
  );
}

export default function PracticeShortcuts() {
  return (
    <nav className="pit-shortcuts" aria-label="More ways to play">
      {links.map((link) => (
        <Shortcut key={link.href} {...link} />
      ))}
    </nav>
  );
}
