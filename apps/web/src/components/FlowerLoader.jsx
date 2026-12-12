import { useId } from "react"

// The site-wide loading flower: a layered pink blossom with a golden center
// and two Esting's-green leaves. The back petals breathe, the front petals
// open one after another, and the whole head turns slowly.

const STYLE_ID = "flower-loader-styles"
const CSS = `
@keyframes flTurn{to{transform:rotate(360deg)}}
@keyframes flBreathe{0%,100%{transform:scale(.93)}50%{transform:scale(1.03)}}
@keyframes flPetal{0%,100%{transform:scale(.82);opacity:.6}40%{transform:scale(1);opacity:1}}
@keyframes flCore{0%,100%{transform:scale(.9)}50%{transform:scale(1.08)}}
@keyframes flHalo{0%,100%{opacity:.35;transform:scale(.86)}50%{opacity:.85;transform:scale(1.02)}}
@keyframes flLeafL{0%,100%{transform:rotate(0deg)}50%{transform:rotate(-5deg)}}
@keyframes flLeafR{0%,100%{transform:rotate(0deg)}50%{transform:rotate(5deg)}}
.fl-svg{overflow:visible;filter:drop-shadow(0 6px 10px rgba(163,18,74,.16))}
.fl-svg *{transform-box:view-box}
.fl-turn{transform-origin:50px 46px;animation:flTurn 14s linear infinite}
.fl-breathe{transform-origin:50px 46px;animation:flBreathe 2.8s ease-in-out infinite}
.fl-petal{transform-origin:50px 46px;animation:flPetal 2.1s ease-in-out infinite both}
.fl-core{transform-origin:50px 46px;animation:flCore 2.1s ease-in-out infinite}
.fl-halo{transform-origin:50px 46px;animation:flHalo 2.8s ease-in-out infinite}
.fl-leaf-l{transform-origin:47px 70px;animation:flLeafL 3.2s ease-in-out infinite}
.fl-leaf-r{transform-origin:53px 70px;animation:flLeafR 3.2s ease-in-out infinite}
@media (prefers-reduced-motion: reduce){.fl-turn,.fl-breathe,.fl-petal,.fl-core,.fl-halo,.fl-leaf-l,.fl-leaf-r{animation:none}}
`

function ensureStyles() {
  if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return
  const el = document.createElement("style")
  el.id = STYLE_ID
  el.textContent = CSS
  document.head.appendChild(el)
}

// Petals point up from the flower center (50, 46); a small notch at the tip.
const BACK_PETAL = "M50 46 C37 39 29 24 34 11 C37 5 44 4 50 9 C56 4 63 5 66 11 C71 24 63 39 50 46 Z"
const FRONT_PETAL = "M50 46 C40 40 34 27 38 16 C40 11 45 10 50 15 C55 10 60 11 62 16 C66 27 60 40 50 46 Z"
const LEAF_LEFT = "M48 68 C37 63 22 68 11 84 C27 88 41 82 48 68 Z"
const LEAF_RIGHT = "M52 68 C63 63 78 68 89 84 C73 88 59 82 52 68 Z"

export function FlowerMark({ size = 120, className = "", style }) {
  ensureStyles()
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const id = name => `fl-${uid}-${name}`
  const stamens = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2
    return { x: 50 + Math.cos(a) * 8.6, y: 46 + Math.sin(a) * 8.6 }
  })

  return (
    <svg className={`fl-svg ${className}`} style={style} width={size} height={size} viewBox="0 0 100 100" role="img" aria-hidden="true">
      <defs>
        <radialGradient id={id("halo")} cx="50%" cy="46%" r="50%">
          <stop offset="0%" stopColor="#F9A8C9" stopOpacity="0.55" />
          <stop offset="60%" stopColor="#F9A8C9" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#F9A8C9" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("back")} gradientUnits="userSpaceOnUse" x1="50" y1="46" x2="50" y2="5">
          <stop offset="0%" stopColor="#EC6A9C" />
          <stop offset="55%" stopColor="#F8B4CF" />
          <stop offset="100%" stopColor="#FFF1F6" />
        </linearGradient>
        <linearGradient id={id("front")} gradientUnits="userSpaceOnUse" x1="50" y1="46" x2="50" y2="10">
          <stop offset="0%" stopColor="#A3124A" />
          <stop offset="45%" stopColor="#E23B7E" />
          <stop offset="100%" stopColor="#FBB8D2" />
        </linearGradient>
        <linearGradient id={id("leaf")} gradientUnits="userSpaceOnUse" x1="50" y1="68" x2="12" y2="86">
          <stop offset="0%" stopColor="#0C573E" />
          <stop offset="55%" stopColor="#2E8B34" />
          <stop offset="100%" stopColor="#7DD38E" />
        </linearGradient>
        <linearGradient id={id("leafR")} gradientUnits="userSpaceOnUse" x1="50" y1="68" x2="88" y2="86">
          <stop offset="0%" stopColor="#0C573E" />
          <stop offset="55%" stopColor="#2E8B34" />
          <stop offset="100%" stopColor="#7DD38E" />
        </linearGradient>
        <radialGradient id={id("core")} cx="45%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#FFF6CF" />
          <stop offset="55%" stopColor="#F7C948" />
          <stop offset="100%" stopColor="#D99A1E" />
        </radialGradient>
        <radialGradient id={id("pistil")} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#9BE3A9" />
          <stop offset="100%" stopColor="#1F7A3A" />
        </radialGradient>
      </defs>

      <circle className="fl-halo" cx="50" cy="46" r="44" fill={`url(#${id("halo")})`} />

      <path className="fl-leaf-l" d={LEAF_LEFT} fill={`url(#${id("leaf")})`} />
      <path className="fl-leaf-l" d="M47 69 C38 71 27 76 17 84" fill="none" stroke="#B8EBC4" strokeOpacity="0.55" strokeWidth="0.9" strokeLinecap="round" />
      <path className="fl-leaf-r" d={LEAF_RIGHT} fill={`url(#${id("leafR")})`} />
      <path className="fl-leaf-r" d="M53 69 C62 71 73 76 83 84" fill="none" stroke="#B8EBC4" strokeOpacity="0.55" strokeWidth="0.9" strokeLinecap="round" />

      <g className="fl-turn">
        <g className="fl-breathe">
          {[36, 108, 180, 252, 324].map(angle => (
            <path key={angle} d={BACK_PETAL} transform={`rotate(${angle} 50 46)`} fill={`url(#${id("back")})`}
              stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="0.6" />
          ))}
        </g>
        {[0, 72, 144, 216, 288].map((angle, i) => (
          <g key={angle} transform={`rotate(${angle} 50 46)`}>
            <g className="fl-petal" style={{ animationDelay: `${(i * 0.22).toFixed(2)}s` }}>
              <path d={FRONT_PETAL} fill={`url(#${id("front")})`} stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="0.5" />
              <path d="M50 42 L50 21" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="0.8" strokeLinecap="round" />
            </g>
          </g>
        ))}
        <g className="fl-core">
          <circle cx="50" cy="46" r="8" fill={`url(#${id("core")})`} />
          {stamens.map(({ x, y }, i) => (
            <circle key={i} cx={x} cy={y} r="1.35" fill="#FFE9A8" stroke="#C9871A" strokeWidth="0.4" />
          ))}
          <circle cx="50" cy="46" r="3.1" fill={`url(#${id("pistil")})`} />
          <circle cx="48.9" cy="44.9" r="0.9" fill="#FFFFFF" fillOpacity="0.8" />
        </g>
      </g>
    </svg>
  )
}

/**
 * Loading state with the flower and a message.
 * - default: centered block that fills `minHeight` (admin pages, panels)
 * - overlay: full-screen frosted overlay (login, sign up)
 */
export default function FlowerLoader({
  message = "Loading...",
  isDark = false,
  size = 120,
  minHeight = "60vh",
  overlay = false,
}) {
  const text = (
    <p className={`${size >= 90 ? "mt-4" : "mt-3"} text-sm font-medium tracking-wide`}
      style={{ color: isDark ? "#94a3b8" : "#6b7280" }}>
      {message}
    </p>
  )

  if (overlay) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center backdrop-blur-sm"
        style={{ backgroundColor: isDark ? "rgba(15,23,42,0.85)" : "rgba(255,255,255,0.8)" }}
        role="status" aria-live="polite">
        <FlowerMark size={size} />
        {text}
      </div>
    )
  }

  return (
    <div className="w-full flex flex-col items-center justify-center rounded-xl" style={{ minHeight }} role="status" aria-live="polite">
      <FlowerMark size={size} />
      {text}
    </div>
  )
}
