"use client";
// PixelHero — animated pixel-art hero (still clouds; birds, petals, windmill, laptop code)
// Layers live in /public/hero: clouds.png, scene.png (stored at 3x for sharp scaling)
// All positions are in ORIGINAL IMAGE PIXELS (765 x 448) via the u() helper.

import { useEffect, useRef, useState } from "react";
// @next-fonts-start
import { Pixelify_Sans, Instrument_Sans } from "next/font/google";
import "./pixel-hero.css";
const pixel = Pixelify_Sans({ subsets: ["latin"], weight: ["500", "700"], variable: "--ph-font-pixel" });
const body = Instrument_Sans({ subsets: ["latin"], weight: ["400", "500"], variable: "--ph-font-body" });
const FONT_CLASSES = `${pixel.variable} ${body.variable}`;
// @next-fonts-end

const ASSET = "/hero";
const u = (n) => `calc(var(--u) * ${n})`;

/* ---------- laptop screen code (colored token bars, like the original art) ---------- */
const C = { kw: "#c792ea", fn: "#82aaff", str: "#c3e88d", num: "#f78c6c", txt: "#a6accd", tag: "#ffcb6b" };
const CODE = [
  [[C.kw, 4], [C.fn, 7]],
  [[C.txt, 2], [C.kw, 3], [C.str, 9]],
  [[C.txt, 2], [C.fn, 5], [C.num, 3]],
  [[C.txt, 4], [C.tag, 6], [C.txt, 4]],
  [[C.txt, 2], [C.kw, 5], [C.str, 6]],
  [[C.fn, 3]],
  [[C.kw, 3], [C.txt, 4], [C.num, 2]],
  [[C.txt, 2], [C.str, 11]],
  [[C.txt, 2], [C.fn, 6], [C.tag, 4]],
  [[C.kw, 2]],
];
const lineLen = (l) => l.reduce((s, [, w]) => s + w + 1, 0) - 1;
const MAX_LINES = 6;

function LaptopCode({ animate }) {
  const [state, setState] = useState({ line: 0, col: 0, start: 0 });
  useEffect(() => {
    if (!animate) return;
    const id = setInterval(() => {
      setState(({ line, col, start }) => {
        const cur = CODE[line % CODE.length];
        if (col < lineLen(cur)) return { line, col: col + 1, start };
        const next = line + 1;
        return { line: next, col: 0, start: next - start >= MAX_LINES ? start + 1 : start };
      });
    }, 70);
    return () => clearInterval(id);
  }, [animate]);

  const rows = [];
  const first = animate ? state.start : 0;
  const last = animate ? state.line : MAX_LINES - 1;
  for (let i = first; i <= last; i++) {
    const tokens = CODE[i % CODE.length];
    const typed = !animate || i < state.line ? Infinity : state.col;
    let x = 0;
    const bars = [];
    tokens.forEach(([color, w], k) => {
      const visible = Math.max(0, Math.min(w, typed - x));
      if (visible > 0) bars.push(<span key={k} className="ph-bar" style={{ left: u(x), width: u(visible), background: color }} />);
      x += w + 1;
    });
    const isCur = animate && i === state.line;
    rows.push(
      <div key={i} className="ph-row" style={{ top: u((i - first) * 3 + 2) }}>
        {bars}
        {isCur && <span className="ph-cursor" style={{ left: u(Math.min(state.col, 29) + 1) }} />}
      </div>
    );
  }
  return (
    <div className="ph-screen" style={{ left: u(518), top: u(332), width: u(33), height: u(21) }} aria-hidden="true">
      {rows}
    </div>
  );
}

/* ---------- birds ---------- */
function Bird({ x, y, delay, scale = 1 }) {
  return (
    <div className="ph-bird" style={{ left: u(x), top: u(y), width: u(7 * scale), height: u(4 * scale), animationDelay: `${delay}s` }}>
      <svg viewBox="0 0 7 4" shapeRendering="crispEdges" width="100%" height="100%">
        <g className="ph-wing-up" fill="#4b4552">
          <rect x="0" y="0" width="1" height="1" /><rect x="6" y="0" width="1" height="1" />
          <rect x="1" y="1" width="1" height="1" /><rect x="5" y="1" width="1" height="1" />
          <rect x="2" y="2" width="1" height="1" /><rect x="4" y="2" width="1" height="1" />
          <rect x="3" y="3" width="1" height="1" />
        </g>
        <g className="ph-wing-down" fill="#4b4552">
          <rect x="3" y="1" width="1" height="1" />
          <rect x="1" y="2" width="2" height="1" /><rect x="4" y="2" width="2" height="1" />
          <rect x="0" y="3" width="1" height="1" /><rect x="6" y="3" width="1" height="1" />
        </g>
      </svg>
    </div>
  );
}
const FLOCK = [
  { x: 0, y: 10, d: 0 }, { x: 12, y: 4, d: 0.15 }, { x: 25, y: 13, d: 0.3 },
  { x: 36, y: 0, d: 0.1 }, { x: 47, y: 9, d: 0.25 }, { x: 58, y: 3, d: 0.05 },
];

/* ---------- small pixel clouds ---------- */
const WISP = "M2 0h6v1h3v1h2v2H0V2h1V1h1z";
function Wisp({ left, top, w, opacity = 1 }) {
  return (
    <div className="ph-wisp" style={{ left: u(left), top: u(top), width: u(w), height: u((w * 4) / 13), opacity }}>
      <svg viewBox="0 0 13 4" shapeRendering="crispEdges" width="100%" height="100%">
        <path d={WISP} fill="#ffffff" />
        <path d="M0 3h13v1H0z" fill="#80c8f0" />
      </svg>
    </div>
  );
}

/* ---------- falling petals ---------- */
const PETALS = [
  [488, 190, 0, "#f2a7a0"], [530, 160, 2.6, "#f5e56b"], [575, 205, 5.1, "#f2a7a0"], [612, 150, 1.4, "#f5e56b"],
  [648, 200, 3.8, "#f2a7a0"], [690, 215, 6.4, "#f5e56b"], [505, 235, 7.7, "#f5e56b"], [560, 130, 4.4, "#f2a7a0"],
  [630, 240, 8.9, "#f5e56b"], [670, 170, 9.8, "#f2a7a0"],
];

/* ---------- windmill ---------- */
function Windmill({ animate }) {
  return (
    <svg className="ph-windmill" viewBox="-26 -26 52 54" shapeRendering="crispEdges"
      style={{ left: u(747 - 26), top: u(305 - 26), width: u(52), height: u(54) }} aria-hidden="true">
      <rect x="-1" y="0" width="3" height="28" fill="#5b4a55" />
      <g>
        {animate && <animateTransform attributeName="transform" type="rotate" from="0 0 0" to="360 0 0" dur="7s" repeatCount="indefinite" />}
        {[0, 120, 240].map((r) => (
          <g key={r} transform={`rotate(${r})`}>
            <rect x="-1" y="-22" width="2" height="21" fill="#e4e8ee" />
            <rect x="1" y="-17" width="1" height="12" fill="#c3c9d4" />
          </g>
        ))}
      </g>
      <rect x="-2" y="-2" width="4" height="4" fill="#4a3e4a" />
    </svg>
  );
}

/* ---------- hero ---------- */
export default function PixelHero({
  eyebrow = "Automation Developer",
  title = "Build quietly. Ship like the weather.",
  subtitle = "AI agents and workflow automations that handle the busywork, so your team can stay outside a little longer.",
  ctaLabel = "Start a project",
  ctaHref = "#contact",
  secondaryLabel = "See the work",
  secondaryHref = "#work",
}) {
  const ref = useRef(null);
  const [animate, setAnimate] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setAnimate(!mq.matches);
    const onChange = (e) => setAnimate(!e.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  return (
    <section ref={ref} className={`ph-hero ${typeof FONT_CLASSES !== "undefined" ? FONT_CLASSES : ""}`}>
      <div className="ph-stage" aria-hidden="true">
        {/* far sky: little still clouds */}
        <div className="ph-par">
          <Wisp left={560} top={34} w={30} />
          <Wisp left={690} top={64} w={18} opacity={0.85} />
          <Wisp left={140} top={30} w={16} opacity={0.7} />
        </div>

        {/* big cumulus cut from the original art (still) */}
        <img className="ph-clouds" src={`${ASSET}/clouds.png`} alt=""
          style={{ left: 0, top: u(54), width: u(547), height: u(322) }} />

        {/* birds */}
        <div className="ph-flock" style={{ top: u(108), width: u(70), height: u(24) }}>
          {FLOCK.map((b, i) => <Bird key={i} x={b.x} y={b.y} delay={b.d} />)}
        </div>

        {/* ground, trunk, bench, laptop */}
        <img className="ph-scene" src={`${ASSET}/scene.png`} alt="" />

        <Windmill animate={animate} />

        {PETALS.map(([x, y, d, c], i) => (
          <span key={i} className="ph-petal"
            style={{ left: u(x), top: u(y), width: u(2), height: u(2), background: c, animationDelay: `${d}s`, "--fall": u(385 - y) }} />
        ))}

        <div className="ph-glow" style={{ left: u(510), top: u(322), width: u(50), height: u(40) }} />
        <LaptopCode animate={animate} />
      </div>

      <div className="ph-content">
        <p className="ph-eyebrow">{eyebrow}</p>
        <h1 className="ph-title">{title}</h1>
        <p className="ph-sub">{subtitle}</p>
        <div className="ph-actions">
          <a className="ph-btn ph-btn-primary" href={ctaHref}>{ctaLabel}</a>
          <a className="ph-btn ph-btn-ghost" href={secondaryHref}>{secondaryLabel}</a>
        </div>
      </div>
    </section>
  );
}
