"use client";
import { useEffect, useRef } from "react";
/** depth 0 = far (small, slow, faint), 1 = near. Burst flakes also have an age and a life in seconds; negative age = not started. */
type Flake = { x: number; y: number; vx: number; vy: number; fall: number; size: number; depth: number; sway: number; phase: number; angle: number; spin: number; look: number; age: number; life: number };
const LOOKS = 7, SPRITE = 48, MAX_BURST = 120;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const bell = () => (Math.random() + Math.random() + Math.random()) / 1.5 - 1; // -1..1, mostly near 0
/** Small irregular clumps of soft grains, drawn once and reused: they look like wet snow and show their rotation.
 *  `lit` adds a paler, smaller heart to every grain, so snow on the white card reads as snow and not as a coloured dot. */
function sprites(rgb: string, strength: number, lit = false) {
  return Array.from({ length: LOOKS }, () => {
    const c = document.createElement("canvas"); c.width = c.height = SPRITE;
    const g = c.getContext("2d")!, grains = 5 + Math.floor(Math.random() * 4);
    for (let i = 0; i < grains; i++) {
      const r = rnd(0.13, 0.27) * SPRITE, x = SPRITE / 2 + bell() * SPRITE * 0.3, y = SPRITE / 2 + bell() * SPRITE * 0.22;
      const blob = (color: string, a: number, radius: number) => {
        const f = g.createRadialGradient(x, y, 0, x, y, radius);
        f.addColorStop(0, `rgba(${color},${a})`); f.addColorStop(0.5, `rgba(${color},${a * 0.62})`); f.addColorStop(1, `rgba(${color},0)`);
        g.fillStyle = f; g.fillRect(0, 0, SPRITE, SPRITE);
      };
      blob(rgb, strength, r); if (lit) blob("240,246,253", 0.75, r * 0.6);
    }
    return c;
  });
}
/** Snow over the whole homepage search section. PropertySearch renders it as its `backdrop`: above the white card's background and
 *  below every label, field and button, so it can never cover them. A click or tap on an empty spot lets a handful of snow fall.
 *  It never takes pointer events, and draws nothing while off screen, in a hidden tab or under prefers-reduced-motion. */
export default function SearchSnow() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current, ctx = canvas?.getContext("2d"), card = canvas?.parentElement, area = canvas?.closest("section");
    if (!canvas || !ctx || !card || !area) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)"), onNavy = sprites("255,255,255", 0.85), onWhite = sprites("146,172,204", 0.8, true);
    let w = 0, h = 0, dpr = 1, box = { l: 0, t: 0, r: 0, b: 0 }, flakes: Flake[] = [], burst: Flake[] = [], frame = 0, last = 0, visible = false;
    const make = (y: number): Flake => {
      const depth = Math.random() ** 1.6;
      return { x: rnd(0, w), y, vx: rnd(-5, 7), vy: 0, fall: 16 + depth * 30 + rnd(0, 10), size: 5 + depth * 10, depth, sway: rnd(4, 13), phase: rnd(0, 6.3), angle: rnd(0, 6.3), spin: rnd(-0.7, 0.7), look: Math.floor(Math.random() * LOOKS), age: 0, life: 0 };
    };
    const paint = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
      const put = (f: Flake, alpha: number) => {
        const white = f.x > box.l && f.x < box.r && f.y > box.t && f.y < box.b, k = (f.size / SPRITE) * dpr, c = Math.cos(f.angle) * k, s = Math.sin(f.angle) * k;
        ctx.globalAlpha = Math.max(0, alpha * Math.min(1, (h - f.y) / 28));
        ctx.setTransform(c, s, -s, c, f.x * dpr, f.y * dpr); ctx.drawImage((white ? onWhite : onNavy)[f.look], -SPRITE / 2, -SPRITE / 2);
      };
      for (const f of flakes) put(f, 0.5 + f.depth * 0.4);
      for (const f of burst) if (f.age > 0) put(f, Math.min(1, f.age * 7) * Math.min(1, (f.life - f.age) / 0.9));
    };
    const move = (f: Flake, dt: number) => {
      f.phase += dt * (0.7 + f.depth * 0.5); f.angle += f.spin * dt;
      f.x += (f.vx + Math.sin(f.phase) * f.sway) * dt; f.y += (f.fall + f.vy) * dt;
    };
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = (now - last) / 1000;
      if (!burst.length && dt < 0.028) return; // slow background snow needs no more than about 30 frames a second
      last = now; const step = Math.min(dt, 0.05);
      for (const f of flakes) {
        move(f, step);
        if (f.y > h + 6) Object.assign(f, make(-6));
        if (f.x < -8) f.x = w + 6; else if (f.x > w + 8) f.x = -6;
      }
      for (const f of burst) if ((f.age += step) > 0) { const drag = 1 - 2.2 * step; f.vx *= drag; f.vy *= drag; move(f, step); }
      burst = burst.filter((f) => f.age < f.life && f.y < h + 6);
      paint();
    };
    const sync = () => {
      const run = visible && !document.hidden && !still.matches;
      if (run && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
      if (!run && frame) { cancelAnimationFrame(frame); frame = 0; }
      if (still.matches) { burst = []; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); }
    };
    // The canvas covers the section exactly. It is repainted in the same frame, so opening the filters does not make it blink.
    const fit = () => {
      const a = area.getBoundingClientRect(), c = card.getBoundingClientRect(), old = w;
      w = a.width; h = a.height; dpr = Math.min(devicePixelRatio || 1, 1.5);
      box = { l: c.left - a.left, t: c.top - a.top, r: c.right - a.left, b: c.bottom - a.top };
      Object.assign(canvas.style, { left: `${-box.l}px`, top: `${-box.t}px`, width: `${w}px`, height: `${h}px` });
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      if (old) for (const f of flakes) f.x *= w / old;
      const want = Math.round(Math.min(110, Math.max(26, (w * h) / 8000)));
      while (flakes.length < want) flakes.push(make(rnd(0, h)));
      flakes.length = want;
      if (!still.matches) paint();
    };
    let from: { x: number; y: number } | null = null;
    // Looks up what is really under the finger: browsers move a tap that lands close to the header onto the header.
    const down = (e: PointerEvent) => {
      const el = e.isPrimary && e.button === 0 ? document.elementFromPoint(e.clientX, e.clientY) : null;
      from = el && area.contains(el) && !el.closest("button,a,input,select,textarea,label,[role=dialog]") ? { x: e.clientX, y: e.clientY } : null;
    };
    const up = (e: PointerEvent) => {
      if (!from || Math.hypot(e.clientX - from.x, e.clientY - from.y) > 10 || still.matches) return; // a scroll or a text selection
      from = null;
      const a = area.getBoundingClientRect(), x = e.clientX - a.left, y = e.clientY - a.top, n = Math.round(rnd(24, 34));
      for (let i = 0; i < n && burst.length < MAX_BURST; i++) {
        const depth = Math.random() ** 1.3, f = make(y + bell() * 34);
        burst.push({ ...f, depth, x: x + bell() * 62, vx: bell() * 95, vy: rnd(-60, 25), fall: 34 + depth * 62 + rnd(0, 22), size: 5 + depth * 12, sway: rnd(8, 26), spin: rnd(-2.2, 2.2), age: -rnd(0, 0.5), life: rnd(1.7, 3.4) });
      }
    };
    const cancel = () => { from = null; };
    const sizes = new ResizeObserver(fit), seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); });
    fit(); sizes.observe(area); sizes.observe(card); seen.observe(area);
    document.addEventListener("pointerdown", down); document.addEventListener("pointerup", up); document.addEventListener("pointercancel", cancel);
    document.addEventListener("visibilitychange", sync); still.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame); sizes.disconnect(); seen.disconnect();
      document.removeEventListener("pointerdown", down); document.removeEventListener("pointerup", up); document.removeEventListener("pointercancel", cancel);
      document.removeEventListener("visibilitychange", sync); still.removeEventListener("change", sync);
    };
  }, []);
  return <canvas ref={ref} aria-hidden="true" data-christmas="search" className="pointer-events-none absolute max-w-none" />;
}
