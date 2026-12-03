"use client";

import { useEffect, useRef } from "react";

type Fragment = {
  x: number;
  y: number;
  width: number;
  height: number;
  grain: number;
  looseUntil: number;
  offsetX: number;
  offsetY: number;
  vx: number;
  vy: number;
};

// Copy the actual faces, bearings, baseline and ink colors from the two text runs.
// Keep the antialiased edges in the source bitmap as the pieces travel.
function printTitle(letters: HTMLElement, canvas: HTMLCanvasElement) {
  const bounds = canvas.getBoundingClientRect();
  const scale = Math.min(devicePixelRatio || 1, 2);
  const print = document.createElement("canvas");
  print.width = canvas.width = Math.ceil(bounds.width * scale);
  print.height = canvas.height = Math.ceil(bounds.height * scale);
  const pen = print.getContext("2d", { willReadFrequently: true });
  const marker = letters.querySelector(".title-baseline");
  if (!pen || !marker) return null;
  const baseline = marker.getBoundingClientRect().top - bounds.top;
  pen.scale(scale, scale);
  for (const run of letters.querySelectorAll<HTMLElement>("[data-run]")) {
    const style = getComputedStyle(run);
    pen.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    pen.letterSpacing = style.letterSpacing;
    pen.fillStyle = style.color;
    pen.fillText(
      run.textContent ?? "",
      run.getBoundingClientRect().left - bounds.left,
      baseline,
    );
  }

  const { width, height } = print;
  const pixels = pen.getImageData(0, 0, width, height).data;
  const pieces: Fragment[] = [];
  // Offset the cuts between rows so the broken edges don't form a square grid.
  const row = Math.max(2, Math.round(2 * scale));
  for (let y = 0; y < height; y += row) {
    for (let x = 0; x < width; ) {
      const grain = Math.random();
      const w = Math.min(width - x, Math.round((1.4 + grain * 2.6) * scale));
      const h = Math.min(row, height - y);
      let hasInk = false;
      for (let j = 0; j < h && !hasInk; j++) {
        for (let i = 0; i < w; i++) {
          if (pixels[((y + j) * width + x + i) * 4 + 3]) {
            hasInk = true;
            break;
          }
        }
      }
      if (hasInk)
        pieces.push({
          x,
          y,
          width: w,
          height: h,
          grain,
          looseUntil: 0,
          offsetX: 0,
          offsetY: 0,
          vx: 0,
          vy: 0,
        });
      x += w;
    }
  }
  return { print, pieces, scale };
}

export default function ParticleTitle() {
  const stage = useRef<HTMLSpanElement>(null);
  const ink = useRef<HTMLSpanElement>(null);
  const dust = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const area = stage.current;
    const letters = ink.current;
    const canvas = dust.current;
    if (!area || !letters || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let atlas: ReturnType<typeof printTitle> = null;
    let frame = 0;
    let lastFrame = 0;

    let lastTouch = 0;
    let releaseAt = 0;
    let brushing = false;
    let x = 0,
      y = 0,
      radius = 1;
    let fromX = 0,
      fromY = 0;
    let entry = false;
    let strokePending = false;

    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      atlas = null;
      strokePending = false;
      brushing = false;
      releaseAt = 0;
      area?.removeAttribute("data-dispersing");
    }

    function draw(now: number) {
      if (!atlas || !ctx || !canvas || !area) return;
      frame = 0;
      const { print, pieces, scale } = atlas;
      const dt = Math.min(0.032, Math.max(0.001, (now - lastFrame) / 1000));
      lastFrame = now;
      if (releaseAt && now >= releaseAt) {
        brushing = false;
        releaseAt = 0;
      }
      const sx = x - fromX,
        sy = y - fromY;
      const lengthSquared = sx * sx + sy * sy;
      const speed = Math.sqrt(lengthSquared) / dt;
      const gain = Math.min(speed, 1200) * 0.65;
      const length = Math.sqrt(lengthSquared) || 1;
      let moving = false;
      const displaced: Fragment[] = [];
      ctx.clearRect(0, 0, print.width, print.height);
      ctx.drawImage(print, 0, 0);
      for (const p of pieces) {
        const hx = (p.x + p.width / 2) / scale;
        const hy = (p.y + p.height / 2) / scale;
        const px = hx + p.offsetX,
          py = hy + p.offsetY;
        // Strike the moving pieces along the whole stroke, even between frames.
        if (strokePending) {
          const t = lengthSquared
            ? Math.min(
                1,
                Math.max(
                  0,
                  ((px - fromX) * sx + (py - fromY) * sy) / lengthSquared,
                ),
              )
            : 1;
          const dx = px - (fromX + sx * t),
            dy = py - (fromY + sy * t);
          const distance = Math.hypot(dx, dy);
          if (distance < radius && (entry || lengthSquared > 0.01)) {
            const weight =
              (1 - distance / radius) ** 1.4 * (0.55 + p.grain * 0.85);
            const kick = entry ? 240 : Math.min(gain, 460);
            p.vx +=
              weight *
              ((sx / length) * gain + (dx / Math.max(1, distance)) * kick);
            p.vy +=
              weight *
              ((sy / length) * gain + (dy / Math.max(1, distance)) * kick);
            const limit = Math.max(1, Math.hypot(p.vx, p.vy) / 880);
            p.vx /= limit;
            p.vy /= limit;
            p.looseUntil = now + 95 + p.grain * 115;
          }
        }
        // A resting pointer parts the ink. Dislodged pieces first coast under drag,
        // then tension from their original stroke draws them back into register.
        const dx = hx - x,
          dy = hy - y;
        const distance = Math.hypot(dx, dy);
        const influence = brushing ? Math.max(0, 1 - distance / radius) : 0;
        const spread = influence * influence * (0.6 + 1.9 * p.grain);
        const twist = influence * influence * (0.85 + 1.4 * p.grain);
        const tx = spread * dx - twist * dy,
          ty = spread * dy + twist * dx;
        if (!(tx || ty || p.offsetX || p.offsetY || p.vx || p.vy)) continue;
        const loose = now < p.looseUntil;
        const spring = loose ? 12 : 119;
        const damping = Math.exp(-dt * (loose ? 4.3 : 13));
        p.vx = (p.vx + (tx - p.offsetX) * spring * dt) * damping;
        p.vy = (p.vy + (ty - p.offsetY) * spring * dt) * damping;
        p.offsetX += p.vx * dt;
        p.offsetY += p.vy * dt;
        if (
          Math.abs(tx - p.offsetX) +
            Math.abs(ty - p.offsetY) +
            (Math.abs(p.vx) + Math.abs(p.vy)) * 0.08 <
          0.09
        ) {
          p.offsetX = tx;
          p.offsetY = ty;
          p.vx = p.vy = 0;
        } else moving = true;
        if (!p.offsetX && !p.offsetY) continue;
        ctx.clearRect(p.x, p.y, p.width, p.height);
        displaced.push(p);
      }
      fromX = x;
      fromY = y;
      entry = false;
      strokePending = false;
      for (const p of displaced) {
        const drift = Math.min(
          1,
          (Math.abs(p.offsetX) + Math.abs(p.offsetY)) / radius,
        );
        ctx.globalAlpha = 1 - 0.5 * drift;
        ctx.drawImage(
          print,
          p.x,
          p.y,
          p.width,
          p.height,
          p.x + p.offsetX * scale,
          p.y + p.offsetY * scale,
          p.width * (1 - drift * 0.28),
          p.height * (1 - drift * 0.28),
        );
      }
      ctx.globalAlpha = 1;
      if (displaced.length) area.dataset.dispersing = "";
      else area.removeAttribute("data-dispersing");

      if (moving || releaseAt) frame = requestAnimationFrame(draw);
    }

    function wake() {
      if (frame) return;
      lastFrame = performance.now() - 16;
      frame = requestAnimationFrame(draw);
    }

    function track(event: PointerEvent) {
      if (
        !area ||
        !letters ||
        !canvas ||
        preference.matches ||
        document.hidden ||
        !event.isPrimary ||
        (event.pointerType === "touch" &&
          event.type !== "pointerdown" &&
          !event.buttons)
      )
        return;
      atlas ??= printTitle(letters, canvas);
      if (!atlas) return;
      const bounds = canvas.getBoundingClientRect();
      const nx = event.clientX - bounds.left,
        ny = event.clientY - bounds.top;
      const now = performance.now();
      if (!brushing) {
        fromX = nx;
        fromY = ny;
        entry = true;
      }
      strokePending = true;
      if (event.pointerType === "touch") lastTouch = now;
      releaseAt = 0;
      brushing = true;
      x = nx;
      y = ny;
      radius = Math.max(34, Math.min(74, area.clientHeight * 0.66));
      wake();
    }

    function release(event: PointerEvent) {
      if (event.type === "pointerup" && event.pointerType === "mouse") return;
      if (!atlas) return;
      if (event.pointerType === "touch" && event.type !== "pointercancel")
        releaseAt = lastTouch + 160;
      else brushing = false;
      wake();
    }

    const resize = new ResizeObserver(reset);
    resize.observe(area);
    const appearance = new MutationObserver(reset);
    appearance.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-appearance", "data-accent"],
    });
    for (const name of ["pointerenter", "pointermove", "pointerdown"] as const)
      area.addEventListener(name, track);
    for (const name of ["pointerleave", "pointerup", "pointercancel"] as const)
      area.addEventListener(name, release);
    document.fonts.addEventListener("loadingdone", reset);
    preference.addEventListener("change", reset);
    document.addEventListener("visibilitychange", reset);
    return () => {
      reset();
      resize.disconnect();
      appearance.disconnect();
      for (const name of [
        "pointerenter",
        "pointermove",
        "pointerdown",
      ] as const)
        area.removeEventListener(name, track);
      for (const name of [
        "pointerleave",
        "pointerup",
        "pointercancel",
      ] as const)
        area.removeEventListener(name, release);
      document.fonts.removeEventListener("loadingdone", reset);
      preference.removeEventListener("change", reset);
      document.removeEventListener("visibilitychange", reset);
    };
  }, []);

  return (
    <h1>
      <span className="title-stage" ref={stage}>
        <span className="title-ink" ref={ink}>
          <span data-run>I see, I </span>
          <em data-run>type.</em>
          <span aria-hidden="true" className="title-baseline" />
        </span>
        <span aria-hidden="true" inert>
          <canvas className="title-dust" ref={dust} />
        </span>
      </span>
    </h1>
  );
}
