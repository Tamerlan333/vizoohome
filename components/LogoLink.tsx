"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
/** Header logo. A click goes home and redraws the orange roof line once, left to right: a white cover on top of the roof
 *  slides away, so the line that appears is the one in logo.jpeg. The SVG uses the image pixels as coordinates to stay aligned. */
export default function LogoLink() {
  const cover = useRef<SVGPathElement>(null);
  const redraw = () => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    cover.current?.getAnimations().forEach((a) => a.cancel());
    cover.current?.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: -101 }], { duration: 560, easing: "ease-in-out" });
  };
  return (<Link href="/" onClick={redraw} className="relative col-start-2 block h-10 w-[131px] justify-self-center overflow-hidden max-md:h-[31px] max-md:w-[102px]">
    {/* logo.jpeg is 16:9 with wide white margins: the image renders at 160x90 and the link is a 131x40 window onto the artwork.
        On mobile the window and both layers shrink to 77.5% around the same corner, so the roof cover stays aligned. */}
    <Image src="/logo.jpeg" alt="VizooHome" width={160} height={90} priority className="absolute left-[-14px] top-[-25.5px] max-md:origin-[14px_25.5px] max-md:scale-[.775] max-w-none" />
    <svg viewBox="0 0 2688 1512" width={160} height={90} aria-hidden="true" className="pointer-events-none absolute left-[-14px] top-[-25.5px] max-md:origin-[14px_25.5px] max-md:scale-[.775]">
      <path ref={cover} d="M1237 792 1828 476 2419 791" pathLength={100} fill="none" stroke="#fff" strokeWidth={84} strokeDasharray="100 200" strokeDashoffset={-101} /></svg></Link>);
}
