"use client";
import { useEffect, useState } from "react";
// @ts-ignore -- react-dom has no type package in this project, and this feature adds no dependencies
import { createPortal } from "react-dom";
type Pt = [number, number];
type Box = { x: number; y: number; w: number; h: number };
/** Snow lying on an edge: follows the edge underneath, and an uneven, tapered top above it. `depth` is the thickest point. */
function drift(edge: Pt[], depth: number, seed: number) {
  const steps = 28, at = (t: number): Pt => {
    const f = t * (edge.length - 1), i = Math.min(Math.floor(f), edge.length - 2), k = f - i;
    return [edge[i][0] + (edge[i + 1][0] - edge[i][0]) * k, edge[i][1] + (edge[i + 1][1] - edge[i][1]) * k];
  };
  const top: Pt[] = [], base: Pt[] = [];
  for (let s = 0; s <= steps; s++) {
    const t = s / steps, [x, y] = at(t);
    const lumps = 0.72 + 0.17 * Math.sin(t * 9 + seed) + 0.11 * Math.sin(t * 21 + seed * 2.3);
    top.push([x, y - depth * lumps * Math.pow(Math.sin(Math.PI * (0.06 + t * 0.88)), 0.45)]);
    base.push([x, y + depth * (0.2 + 0.12 * Math.sin(t * 15 + seed * 1.7))]);
  }
  const n = (v: number) => v.toFixed(1), all = [...top, ...base.reverse()];
  // Smooth closed curve through the midpoints, so no straight facets show.
  const mid = (a: Pt, b: Pt) => `${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2)}`;
  return `M${mid(all[all.length - 1], all[0])}` + all.map((p, i) => `Q${n(p[0])} ${n(p[1])} ${mid(p, all[(i + 1) % all.length])}`).join("") + "Z";
}
const arc = (cx: number, cy: number, r: number, spread: number): Pt[] => Array.from({ length: 9 }, (_, i) => {
  const a = ((i / 8) * 2 - 1) * spread;
  return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
});
/** Upward-facing edges of the artwork, in logo.jpeg pixels (2688x1512). The letters under the roof stay bare, as they would outdoors. */
const LOGO_SNOW = [
  drift([[1240, 762], [1337, 709]], 40, 1), drift([[1388, 682], [1828, 449], [2268, 682], [2417, 762]], 50, 2.2),
  drift([[1330, 575], [1395, 575]], 46, 0.6),
  drift([[266, 789], [329, 789]], 30, 3), drift([[467, 789], [529, 789]], 30, 4), drift(arc(577, 814, 31, 1), 26, 5),
  drift([[641, 865], [820, 865]], 34, 1.4), drift(arc(950, 970, 109, 0.85), 36, 2.8), drift(arc(1192, 970, 109, 0.85), 36, 0.3)];
export default function HeaderSnow() {
  const [place, setPlace] = useState<{ header: HTMLElement; logo: Box; button: Box | null } | null>(null);
  useEffect(() => {
    const header = document.querySelector("header"), logo = header?.querySelector<HTMLElement>('a[href="/"] img');
    if (!header || !logo) return;
    const button = header.querySelector<HTMLElement>('a[href="/new-listing"]');
    const measure = () => {
      const h = header.getBoundingClientRect();
      const box = (el: Element): Box => { const r = el.getBoundingClientRect(); return { x: r.x - h.x, y: r.y - h.y, w: r.width, h: r.height }; };
      setPlace({ header, logo: box(logo), button: button && box(button) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    [header, logo, button].forEach((el) => el && ro.observe(el));
    return () => ro.disconnect();
  }, []);
  if (!place) return null;
  const { header, logo, button } = place;
  return createPortal(<svg aria-hidden="true" data-christmas="snow" className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden">
    <defs>
      <linearGradient id="xmas-snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset=".5" stopColor="#f6f9fd" /><stop offset="1" stopColor="#c3d3e6" /></linearGradient>
      <filter id="xmas-soft" x="-20%" y="-60%" width="140%" height="240%"><feDropShadow dx="0" dy=".5" stdDeviation=".6" floodColor="#2b4a72" floodOpacity=".5" /></filter>
    </defs>
    <g filter="url(#xmas-soft)" fill="url(#xmas-snow)">
      <g transform={`translate(${logo.x} ${logo.y}) scale(${logo.w / 2688})`}>{LOGO_SNOW.map((d) => <path key={d} d={d} />)}</g>
      {button && <path d={drift([[button.x + 5, button.y + 0.5], [button.x + button.w * 0.62, button.y + 0.5]], 4, 1.1)} />}
      {button && <path d={drift([[button.x + button.w * 0.7, button.y + 0.5], [button.x + button.w - 5, button.y + 0.5]], 3, 3.4)} />}
    </g></svg>, header);
}
