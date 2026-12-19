"use client";
// PixelHero — pixel-art hero: still background picture + moving birds, windmill, falling petals, laptop code.
// Background: /public/hero/background.jpg (1522 x 704, windmill blades removed so the SVG ones can spin).
// All positions are in BACKGROUND IMAGE PIXELS (1522 x 704) via the u() helper.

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
const K = 1.5; // size of one code "character" on the laptop screen, in image pixels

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
      if (visible > 0) bars.push(<span key={k} className="ph-bar" style={{ left: u(x * K), width: u(visible * K), background: color }} />);
      x += w + 1;
    });
    const isCur = animate && i === state.line;
    rows.push(
      <div key={i} className="ph-row" style={{ top: u(((i - first) * 3 + 2) * K) }}>
        {bars}
        {isCur && <span className="ph-cursor" style={{ left: u((Math.min(state.col, 29) + 1) * K) }} />}
      </div>
    );
  }
  return (
    <div className="ph-screen" style={{ left: u(976), top: u(522), width: u(51), height: u(34) }} aria-hidden="true">
      {rows}
    </div>
  );
}

/* ---------- birds ---------- */
function Bird({ x, y, delay, scale = 2 }) {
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
  { x: 0, y: 20, d: 0 }, { x: 24, y: 8, d: 0.15 }, { x: 50, y: 26, d: 0.3 },
  { x: 72, y: 0, d: 0.1 }, { x: 94, y: 18, d: 0.25 }, { x: 116, y: 6, d: 0.05 },
];

/* ---------- falling petals ---------- */
// [x, y, delay, colour] — start points inside the lower half of the tree's canopy
const PETALS = [
  [920, 400, 0, "#f2a7a0"], [990, 340, 2.6, "#f5e56b"], [1060, 420, 5.1, "#f2a7a0"], [1120, 330, 1.4, "#f5e56b"],
  [1180, 400, 3.8, "#f2a7a0"], [1240, 360, 6.4, "#f5e56b"], [950, 450, 7.7, "#f5e56b"], [1030, 300, 4.4, "#f2a7a0"],
  [1150, 440, 8.9, "#f5e56b"], [1210, 300, 9.8, "#f2a7a0"], [1090, 380, 3.1, "#f5e56b"], [1000, 430, 6.9, "#f2a7a0"],
];
const GROUND_Y = 596;

/* ---------- windmill ---------- */
function Windmill({ animate }) {
  return (
    // hub sits at (1335, 481) in the picture; the tower is part of the picture
    <svg className="ph-windmill" viewBox="-26 -26 52 52" shapeRendering="crispEdges"
      style={{ left: u(1335 - 26 * 1.6), top: u(481 - 26 * 1.6), width: u(52 * 1.6), height: u(52 * 1.6) }} aria-hidden="true">
      <g>
        {animate && <animateTransform attributeName="transform" type="rotate" from="0 0 0" to="360 0 0" dur="7s" repeatCount="indefinite" />}
        {[0, 120, 240].map((r) => (
          <g key={r} transform={`rotate(${r})`}>
            <rect x="-1.2" y="-22" width="2.4" height="21" fill="#e6ebf2" />
            <rect x="0.4" y="-17" width="0.8" height="12" fill="#c3c9d4" />
          </g>
        ))}
      </g>
      <rect x="-2.5" y="-2.5" width="5" height="5" fill="#4a3e4a" />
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
        {/* the picture: sky, clouds, tree, bench, laptop, windmill tower */}
        <img className="ph-scene" src={`${ASSET}/background.jpg`} alt="" />

        {/* birds */}
        <div className="ph-flock" style={{ top: u(200), width: u(140), height: u(48) }}>
          {FLOCK.map((b, i) => <Bird key={i} x={b.x} y={b.y} delay={b.d} />)}
        </div>

        <Windmill animate={animate} />

        {PETALS.map(([x, y, d, c], i) => (
          <span key={i} className="ph-petal"
            style={{ left: u(x), top: u(y), width: u(4), height: u(4), background: c, animationDelay: `${d}s`, "--fall": u(GROUND_Y - y) }} />
        ))}

        <div className="ph-glow" style={{ left: u(951), top: u(498), width: u(100), height: u(80) }} />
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
