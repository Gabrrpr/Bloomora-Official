import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

// A one-time shower of petals over the home hero: soft rose and blossom
// petals, small blossoms and slim green leaves. Pieces sit at four depths,
// from small soft far ones to a few big close-ups near the viewer. Each one
// swings like a pendulum, turns slowly and flutters in 3D as it falls.
// Animations use transforms and opacity only.

/* ── Shapes (inline SVG, each with its own gradient) ── */

// Rounded rose petal, blush pink, deeper at the base.
const PETAL_ROSE = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 80'>
  <defs>
    <radialGradient id='g' cx='50%' cy='92%' r='95%'>
      <stop offset='0%' stop-color='#D8336F'/>
      <stop offset='45%' stop-color='#F27BA6'/>
      <stop offset='100%' stop-color='#FFE1EC'/>
    </radialGradient>
  </defs>
  <path d='M30 78 C12 66 2 44 6 24 C9 10 20 3 30 8 C40 3 51 10 54 24 C58 44 48 66 30 78 Z' fill='url(#g)'/>
  <path d='M30 72 C26 54 26 32 30 13' stroke='#FFFFFF' stroke-opacity='0.35' stroke-width='1.2' fill='none' stroke-linecap='round'/>
  <ellipse cx='22' cy='26' rx='7' ry='12' fill='#FFFFFF' opacity='0.28' transform='rotate(-18 22 26)'/>
</svg>`;

// Cherry blossom petal with the notched tip, very pale.
const PETAL_SAKURA = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 80'>
  <defs>
    <linearGradient id='g' x1='0.5' y1='1' x2='0.5' y2='0'>
      <stop offset='0%' stop-color='#EE7FA8'/>
      <stop offset='50%' stop-color='#F9C2D6'/>
      <stop offset='100%' stop-color='#FFF6FA'/>
    </linearGradient>
  </defs>
  <path d='M30 78 C15 64 7 46 10 28 C12 15 20 7 27 6 L30 15 L33 6 C40 7 48 15 50 28 C53 46 45 64 30 78 Z' fill='url(#g)'/>
  <path d='M30 72 L30 22' stroke='#FFFFFF' stroke-opacity='0.4' stroke-width='1' stroke-linecap='round'/>
</svg>`;

// Curled deep-rose petal for contrast.
const PETAL_DEEP = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 80'>
  <defs>
    <linearGradient id='g' x1='0.2' y1='1' x2='0.8' y2='0'>
      <stop offset='0%' stop-color='#8E1240'/>
      <stop offset='50%' stop-color='#C9285F'/>
      <stop offset='100%' stop-color='#F587AE'/>
    </linearGradient>
  </defs>
  <path d='M30 78 C10 62 5 36 16 18 C22 8 35 4 45 12 C55 22 53 50 30 78 Z' fill='url(#g)'/>
  <path d='M18 20 C27 13 38 12 44 16' stroke='#FFFFFF' stroke-opacity='0.35' stroke-width='1.4' fill='none' stroke-linecap='round'/>
</svg>`;

// Small five-petal blossom with a golden center.
const BLOSSOM = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'>
  <defs>
    <linearGradient id='p' gradientUnits='userSpaceOnUse' x1='50' y1='50' x2='50' y2='8'>
      <stop offset='0%' stop-color='#E2457F'/>
      <stop offset='55%' stop-color='#F7A9C6'/>
      <stop offset='100%' stop-color='#FFF2F7'/>
    </linearGradient>
    <radialGradient id='c' cx='45%' cy='40%' r='60%'>
      <stop offset='0%' stop-color='#FFF6CF'/>
      <stop offset='60%' stop-color='#F7C948'/>
      <stop offset='100%' stop-color='#D99A1E'/>
    </radialGradient>
  </defs>
  <g>
    ${[0, 72, 144, 216, 288].map(a => `<path d='M50 50 C38 43 31 28 36 15 C39 9 45 8 50 13 C55 8 61 9 64 15 C69 28 62 43 50 50 Z' fill='url(#p)' stroke='#FFFFFF' stroke-opacity='0.45' stroke-width='0.8' transform='rotate(${a} 50 50)'/>`).join("")}
  </g>
  <circle cx='50' cy='50' r='9' fill='url(#c)'/>
  ${Array.from({ length: 9 }, (_, i) => { const t = (i / 9) * Math.PI * 2; return `<circle cx='${(50 + Math.cos(t) * 10).toFixed(1)}' cy='${(50 + Math.sin(t) * 10).toFixed(1)}' r='1.6' fill='#FFE9A8' stroke='#C9871A' stroke-width='0.5'/>`; }).join("")}
</svg>`;

// Slim leaf in Esting's greens.
const LEAF = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 90'>
  <defs>
    <linearGradient id='g' x1='0' y1='1' x2='1' y2='0'>
      <stop offset='0%' stop-color='#0C573E'/>
      <stop offset='50%' stop-color='#2E8B34'/>
      <stop offset='100%' stop-color='#8FD99D'/>
    </linearGradient>
  </defs>
  <path d='M20 88 C6 66 3 36 20 3 C37 36 34 66 20 88 Z' fill='url(#g)'/>
  <path d='M20 84 C19 60 19 34 20 9' stroke='#D6F5DC' stroke-opacity='0.55' stroke-width='1.1' fill='none' stroke-linecap='round'/>
</svg>`;

const encode = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
const SHAPES = {
  rose:    { bg: encode(PETAL_ROSE),   ratio: 80 / 60 },
  sakura:  { bg: encode(PETAL_SAKURA), ratio: 80 / 60 },
  deep:    { bg: encode(PETAL_DEEP),   ratio: 80 / 60 },
  blossom: { bg: encode(BLOSSOM),      ratio: 1 },
  leaf:    { bg: encode(LEAF),         ratio: 90 / 40 },
};

function pickShape(r) {
  if (r < 0.24) return "rose";
  if (r < 0.48) return "sakura";
  if (r < 0.62) return "deep";
  if (r < 0.82) return "blossom";
  return "leaf";
}

// Width in px per shape, scaled by depth.
const BASE_WIDTH = { rose: 34, sakura: 30, deep: 28, blossom: 50, leaf: 22 };

// Four depths. Far pieces are small, soft and slow; close-ups are big, crisp
// and pass quicker, like petals drifting right past the camera.
const DEPTHS = {
  far:   { scale: 0.6,  blur: 1.4, opacity: 0.55, speed: 1.3 },
  mid:   { scale: 1.0,  blur: 0,   opacity: 0.88, speed: 1.0 },
  near:  { scale: 1.75, blur: 0,   opacity: 0.95, speed: 0.85 },
  close: { scale: 3.0,  blur: 0,   opacity: 0.93, speed: 0.7 },
};
const CLOSE_SHAPES = ["blossom", "blossom", "rose", "rose", "sakura", "deep", "leaf"];

const rand = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// Built once per mount and kept in state, so re-renders never re-randomize a
// piece mid-fall. Phones get fewer pieces and fewer, smaller close-ups.
function makeItems(small) {
  const plan = small
    ? { far: 9, mid: 10, near: 5, close: 2 }
    : { far: 13, mid: 15, near: 8, close: 4 };
  const items = [];
  Object.entries(plan).forEach(([tier, count]) => {
    const depth = DEPTHS[tier];
    const isClose = tier === "close";
    for (let n = 0; n < count; n++) {
      const shape = isClose ? pick(CLOSE_SHAPES) : pickShape(Math.random());
      const scale = isClose && small ? depth.scale * 0.75 : depth.scale;
      const width = BASE_WIDTH[shape] * scale * rand(0.8, 1.25);
      const flip = isClose ? 0.55 : 1;
      items.push({
        id: items.length,
        shape,
        width,
        height: width * SHAPES[shape].ratio,
        depth,
        isClose,
        // Close-ups keep to the edges so they frame the hero text instead of covering it.
        left: isClose ? (n % 2 === 0 ? rand(-6, 14) : rand(80, 98)) : rand(-3, 100),
        fallDur: rand(9, 13.5) * depth.speed,
        delay: isClose ? 0.6 + n * rand(2.4, 3.2) : rand(0, 7.5),
        swayAmp: rand(14, 36) * Math.sqrt(scale),
        swayDur: rand(2.6, 4.4) * (isClose ? 1.35 : 1),
        tilt: rand(8, 22),
        spinDur: rand(9, 18) * (isClose ? 1.4 : 1),
        spinDir: Math.random() < 0.5 ? -1 : 1,
        spinStart: rand(0, 360),
        flutterDur: rand(1.6, 3.2) * (isClose ? 1.4 : 1),
        flipX: rand(15, 45) * flip,
        flipY: rand(12, 40) * flip,
        phase: Math.random(),
      });
    }
  });
  return items;
}

const isSmallScreen = () => typeof window !== "undefined" && window.innerWidth < 640;

// Every loop below is seamless: the fall runs once from fully above the
// screen to fully below it, the spin turns a whole 360 degrees (so its last
// frame equals its first), and sway and flutter run back and forth
// (alternate), so nothing ever snaps back to a start position.
const STYLE_ID = "bloomora-petals-v6";
const CSS = `
@keyframes frFall{
  0%{transform:translate3d(0,calc(-100% - 8vh),0);opacity:0}
  5%{opacity:1}
  93%{opacity:1}
  100%{transform:translate3d(0,108vh,0);opacity:0}
}
@keyframes frSway{
  0%{transform:translateX(calc(var(--sa) * -1)) rotate(calc(var(--tilt) * -1))}
  100%{transform:translateX(var(--sa)) rotate(var(--tilt))}
}
@keyframes frSpin{
  from{transform:rotate(var(--r0))}
  to{transform:rotate(calc(var(--r0) + var(--rot)))}
}
@keyframes frFlutter{
  0%{transform:rotateX(calc(var(--fx) * -1)) rotateY(var(--fy))}
  100%{transform:rotateX(var(--fx)) rotateY(calc(var(--fy) * -1))}
}
.fr-fall{position:absolute;top:0;will-change:transform,opacity}
.fr-piece{background-size:100% 100%;background-repeat:no-repeat;backface-visibility:visible}
`;

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

export default function FallingRoses() {
  // Read initial state from localStorage; default to enabled
  const [enabled, setEnabled] = useState(() =>
    localStorage.getItem("bloomora-falling-roses") !== "false"
  );
  const [reduced] = useState(prefersReducedMotion);
  const [items] = useState(() => makeItems(isSmallScreen()));
  const [done, setDone] = useState(false);

  // When the last piece has fallen, the layer is removed so nothing keeps animating.
  useEffect(() => {
    const showerMs = Math.ceil(Math.max(...items.map(f => f.delay + f.fallDur)) * 1000) + 500;
    const timer = setTimeout(() => setDone(true), showerMs);
    return () => clearTimeout(timer);
  }, [items]);

  // Listen for toggle events dispatched by AdminHero
  useEffect(() => {
    const handler = (e) => setEnabled(e.detail?.enabled ?? true);
    window.addEventListener("bloomora:roses-toggle", handler);
    return () => window.removeEventListener("bloomora:roses-toggle", handler);
  }, []);

  useEffect(() => {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.appendChild(style);
  }, []);

  // Nothing at all when switched off or when the visitor prefers less motion.
  if (!enabled || reduced || done || typeof document === "undefined") return null;

  // Rendered straight into <body>: page-reveal effects slide sections in with
  // a transform, and a transformed parent would carry this fixed layer with
  // it, then drop it back to the top of the screen when the reveal ends,
  // making every petal jump.
  return createPortal(
    <div
      style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 1, overflow: "hidden" }}
      aria-hidden="true"
    >
      {items.map((f) => (
        <div
          key={f.id}
          className="fr-fall"
          style={{
            left: `${f.left}%`,
            animation: `frFall ${f.fallDur}s linear ${f.delay}s 1 both`,
          }}
        >
          <div
            style={{
              "--sa": `${f.swayAmp}px`,
              "--tilt": `${f.tilt}deg`,
              animation: `frSway ${f.swayDur}s ease-in-out ${-f.phase * f.swayDur}s infinite alternate`,
            }}
          >
            <div
              className="fr-spin"
              style={{
                "--r0": `${f.spinStart}deg`,
                "--rot": `${f.spinDir * 360}deg`,
                perspective: `${Math.round(Math.max(420, f.width * 6))}px`,
                animation: `frSpin ${f.spinDur}s linear ${-f.phase * f.spinDur}s infinite`,
              }}
            >
              <div
                className="fr-piece"
                style={{
                  width: `${f.width}px`,
                  height: `${f.height}px`,
                  backgroundImage: SHAPES[f.shape].bg,
                  opacity: f.depth.opacity,
                  filter: f.depth.blur
                    ? `blur(${f.depth.blur}px)`
                    : f.isClose
                      ? "drop-shadow(0 12px 14px rgba(90,20,50,0.22))"
                      : f.depth.scale > 1
                        ? "drop-shadow(0 6px 8px rgba(120,20,60,0.18))"
                        : "none",
                  "--fx": `${f.flipX}deg`,
                  "--fy": `${f.flipY}deg`,
                  animation: `frFlutter ${f.flutterDur}s ease-in-out ${-f.phase * f.flutterDur}s infinite alternate`,
                }}
              />
            </div>
          </div>
        </div>
      ))}
    </div>,
    document.body
  );
}
