import { useEffect, useId, useState } from "react"
import estingsLogo     from "../assets/EstingsLogo.svg"
import estingsText     from "../assets/Estings.svg"

const QUICK_LINKS = [
  { label: "Home",       page: "home" },
  { label: "Shop",       page: "shop" },
  { label: "About Us",   page: "about" },
  { label: "Contact Us", page: "contact" },
]
const CUSTOMER_CARE = [
  { label: "FAQs",           page: "faq" },
  { label: "Track My Order", page: "orders" },
]

const LEGAL_LINKS = [
  { label: "Data Privacy Policy",     page: "privacy" },
  { label: "Terms & Conditions",      page: "terms" },
  { label: "Cookie Policy",           page: "cookie-policy" },
  { label: "Ordering & Fulfillment",  page: "ordering-fulfillment" },
]
const SOCIAL_LINKS = [
  { name: "Facebook",  href: "https://www.facebook.com/estingsflowershop", icon: <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24"><path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z"/></svg> },
  { name: "Instagram", href: "https://www.instagram.com/estingsflowershop/",            icon: <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg> },
  { name: "Gmail",     href: "mailto:estingsflowerintl@gmail.com", icon: <svg width="16" height="16" fill="currentColor" viewBox="0 0 512 512"><path d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z"/></svg> },
]

const C = {
  accentLight: "#b8d4c2",
  text:        "rgba(255,255,255,0.95)",
  textMid:     "rgba(255,255,255,0.75)",
  textDim:     "rgba(255,255,255,0.45)",
  divider:     "rgba(255,255,255,0.08)",
  cardBg:      "rgba(255,255,255,0.04)",
}
const FOOTER_BG = "#0C5240"

const FOOTER_CSS = `
  .ft-navlink {
    background: none; border: none; cursor: pointer; padding: 0;
    font-size: 13px; text-align: left; display: block;
    transition: color 0.15s, padding-left 0.15s;
    font-family: var(--font-ui);
  }
  .ft-navlink:hover { color: white !important; padding-left: 5px; }
  .ft-social {
    width: 34px; height: 34px; display: flex; align-items: center;
    justify-content: center; border-radius: 8px; text-decoration: none;
    transition: background 0.18s, border-color 0.18s, color 0.18s;
  }
  .ft-social:hover {
    background: rgba(125,170,145,0.18) !important;
    border-color: #7daa91 !important; color: white !important;
  }
  .ft-legal-link {
    background: none; border: none; cursor: pointer; padding: 0;
    font-size: 12px; color: rgba(255,255,255,0.45);
    transition: color 0.15s; font-family: var(--font-ui);
  }
  .ft-legal-link:hover { color: rgba(255,255,255,0.95) !important; }

  @keyframes ftSway1 { 0%,100%{ transform:rotate(-3deg)   } 50%{ transform:rotate(3deg)   } }
  @keyframes ftSway2 { 0%,100%{ transform:rotate(2.5deg)  } 50%{ transform:rotate(-3.5deg) } }
  @keyframes ftSway3 { 0%,100%{ transform:rotate(-2deg)   } 50%{ transform:rotate(2.5deg)  } }
  @keyframes ftSway4 { 0%,100%{ transform:rotate(3.5deg)  } 50%{ transform:rotate(-2.5deg) } }
  @keyframes ftSway5 { 0%,100%{ transform:rotate(-1.5deg) } 50%{ transform:rotate(3deg)    } }
  .ft-sway1 { animation: ftSway1 4.2s ease-in-out infinite; }
  .ft-sway2 { animation: ftSway2 3.7s ease-in-out infinite 0.6s; }
  .ft-sway3 { animation: ftSway3 5.0s ease-in-out infinite 1.1s; }
  .ft-sway4 { animation: ftSway4 3.4s ease-in-out infinite 0.3s; }
  .ft-sway5 { animation: ftSway5 4.8s ease-in-out infinite 0.9s; }

  .ft-flower-border { display: block; }
  @media (prefers-reduced-motion: reduce) {
    .ft-sway1, .ft-sway2, .ft-sway3, .ft-sway4, .ft-sway5 { animation: none; }
  }
`

const PinIcon   = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" style={{ color:"#b8d4c2", flexShrink:0, marginTop:"2px" }}><path fillRule="evenodd" clipRule="evenodd" d="M11.54 22.351a.76.76 0 00.723 0C14.339 21.187 21 16.492 21 10.5a9 9 0 10-18 0c0 5.992 6.661 10.687 8.54 11.851zM12 13.5a3 3 0 100-6 3 3 0 000 6z"/></svg>
const ClockIcon = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color:"#b8d4c2", flexShrink:0, marginTop:"1px" }}><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
const PhoneIcon = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color:"#b8d4c2", flexShrink:0, marginTop:"1px" }}><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.81a19.79 19.79 0 01-3.07-8.63A2 2 0 012 1h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.09 8.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/></svg>

const ColLabel = ({ children }) => (
  <p style={{ fontSize:"9.5px", fontWeight:700, letterSpacing:"0.13em", textTransform:"uppercase", color:"#b8d4c2", marginBottom:"14px", marginTop:0 }}>
    {children}
  </p>
)
const InfoRow = ({ icon, children }) => (
  <div style={{ display:"flex", alignItems:"flex-start", gap:"7px", marginBottom:"6px" }}>
    <span style={{ marginTop:"2px" }}>{icon}</span>
    <p style={{ fontSize:"12.5px", color:"rgba(255,255,255,0.75)", margin:0, lineHeight:"1.5", fontFamily:"var(--font-ui)" }}>{children}</p>
  </div>
)

/* ══════════════════════════════════════════════════════════════
   FLOWER MEADOW BORDER

   A hand-drawn bouquet strip in the brand palette: layered roses,
   cosmos daisies with golden centres, tulips, lavender spikes,
   baby's breath and closed buds, over gradient grass and leaves.
   Every petal has its own gradient (deeper at the base, light at
   the tip). Stems sway gently; the sway stops for visitors who
   prefer less motion.

   On phones the strip shows a closer crop of the middle of the
   meadow, so the flowers stay big enough to read.
══════════════════════════════════════════════════════════════ */
const MEADOW_PALETTES = {
  pink:     ["#D6336F", "#F27BA6", "#FFD9E7"],
  rose:     ["#A3124A", "#E23B7E", "#FBB8D2"],
  lavender: ["#6F42A8", "#B48BE0", "#EFE3FC"],
  blush:    ["#E0628F", "#F7B3CB", "#FFF3F8"],
  coral:    ["#C9392E", "#F47C66", "#FFD5C6"],
  butter:   ["#D99A1E", "#F7CF5C", "#FFF4CF"],
}

const MEADOW_FLOWERS = [
  { x:62,   g:202, h:66,  s:16, kind:"rose",  pal:"pink",     sway:"ft-sway2" },
  { x:168,  g:197, h:50,  s:13, kind:"daisy", pal:"blush",    sway:"ft-sway4" },
  { x:285,  g:209, h:92,  s:22, kind:"rose",  pal:"rose",     sway:"ft-sway1" },
  { x:398,  g:200, h:68,  s:15, kind:"tulip", pal:"coral",    sway:"ft-sway3" },
  { x:510,  g:207, h:80,  s:19, kind:"rose",  pal:"lavender", sway:"ft-sway5" },
  { x:622,  g:196, h:50,  s:13, kind:"daisy", pal:"butter",   sway:"ft-sway2" },
  { x:740,  g:211, h:100, s:24, kind:"rose",  pal:"pink",     sway:"ft-sway1" },
  { x:862,  g:200, h:74,  s:15, kind:"tulip", pal:"rose",     sway:"ft-sway3" },
  { x:978,  g:206, h:82,  s:20, kind:"rose",  pal:"lavender", sway:"ft-sway4" },
  { x:1092, g:197, h:52,  s:13, kind:"daisy", pal:"blush",    sway:"ft-sway2" },
  { x:1210, g:208, h:92,  s:23, kind:"rose",  pal:"rose",     sway:"ft-sway5" },
  { x:1322, g:199, h:66,  s:14, kind:"tulip", pal:"pink",     sway:"ft-sway3" },
  { x:1404, g:204, h:70,  s:17, kind:"daisy", pal:"lavender", sway:"ft-sway1" },
]

const MEADOW_FILLERS = [
  { x:112,  g:198, h:60, kind:"lavender",            sway:"ft-sway3" },
  { x:226,  g:199, h:44, kind:"bud",    pal:"pink",  sway:"ft-sway5" },
  { x:342,  g:198, h:54, kind:"breath",              sway:"ft-sway2" },
  { x:455,  g:198, h:64, kind:"lavender",            sway:"ft-sway4" },
  { x:568,  g:197, h:42, kind:"bud",    pal:"rose",  sway:"ft-sway1" },
  { x:684,  g:198, h:58, kind:"breath",              sway:"ft-sway3" },
  { x:802,  g:198, h:66, kind:"lavender",            sway:"ft-sway2" },
  { x:920,  g:197, h:44, kind:"bud",    pal:"coral", sway:"ft-sway5" },
  { x:1036, g:198, h:62, kind:"lavender",            sway:"ft-sway1" },
  { x:1152, g:198, h:52, kind:"breath",              sway:"ft-sway4" },
  { x:1266, g:197, h:42, kind:"bud",    pal:"blush", sway:"ft-sway2" },
  { x:1366, g:198, h:56, kind:"breath",              sway:"ft-sway5" },
]

const MEADOW_GRASS = [
  [18,198,30,"ft-sway3"], [65,197,22,"ft-sway1"], [115,197,38,"ft-sway5"], [170,198,20,"ft-sway3"],
  [226,199,33,"ft-sway2"], [282,197,24,"ft-sway4"], [340,197,37,"ft-sway4"], [395,198,21,"ft-sway2"],
  [452,198,30,"ft-sway1"], [508,197,23,"ft-sway5"], [565,197,40,"ft-sway3"], [622,198,22,"ft-sway1"],
  [680,198,33,"ft-sway5"], [740,197,26,"ft-sway3"], [800,198,43,"ft-sway2"], [860,198,22,"ft-sway4"],
  [920,197,34,"ft-sway4"], [978,198,24,"ft-sway2"], [1035,198,37,"ft-sway1"], [1093,197,21,"ft-sway5"],
  [1151,198,30,"ft-sway3"], [1208,197,23,"ft-sway1"], [1265,197,40,"ft-sway5"], [1313,198,22,"ft-sway3"],
  [1362,198,33,"ft-sway2"], [1432,198,27,"ft-sway4"],
]

const GROUND_FRONT_PATH = `
  M0,270 L0,192
  C30,188 55,186 90,190 C125,194 148,196 185,192
  C222,188 248,182 285,185 C322,188 348,194 385,192
  C415,190 440,184 480,186 C520,188 545,194 585,192
  C620,190 645,183 685,185 C725,187 750,193 790,192
  C825,191 850,184 892,186 C934,188 958,194 998,192
  C1030,190 1055,183 1095,185 C1135,187 1160,193 1200,192
  C1232,191 1258,184 1300,186 C1342,188 1368,192 1408,190
  C1428,189 1436,190 1440,192 L1440,270 Z`
// The same top edge as an open line, for a soft rim light along the ground.
const GROUND_RIM_PATH = GROUND_FRONT_PATH.replace(/M0,270 L0,192/, "M0,192").replace(/L1440,270 Z/, "")
const GROUND_BACK_PATH = `
  M0,270 L0,206
  C90,198 180,194 270,200 C360,206 440,200 540,194
  C640,188 720,196 810,200 C900,204 980,196 1080,192
  C1180,188 1260,196 1360,198 C1400,199 1425,197 1440,200
  L1440,270 Z`

/* ── Shapes ── */
const rad = a => (a * Math.PI) / 180
const roundPetal = (pw, ph) =>
  `M 0 0 C ${-pw*0.92} ${-ph*0.10},${-pw*0.78} ${-ph*0.86}, 0 ${-ph} ` +
  `C ${pw*0.78} ${-ph*0.86},${pw*0.92} ${-ph*0.10}, 0 0 Z`
const slimPetal = (pw, ph) =>
  `M 0 0 C ${-pw*0.88} ${-ph*0.10},${-pw*0.62} ${-ph*0.78}, ${-pw*0.18} ${-ph} ` +
  `L 0 ${-ph*0.93} L ${pw*0.18} ${-ph} C ${pw*0.62} ${-ph*0.78},${pw*0.88} ${-ph*0.10}, 0 0 Z`
const leafShape = (lx, ly, len, tilt) => {
  const tx = lx + Math.sin(rad(tilt)) * len, ty = ly - Math.cos(rad(tilt)) * len
  const c1x = lx + Math.sin(rad(tilt - 34)) * len * 0.6, c1y = ly - Math.cos(rad(tilt - 34)) * len * 0.6
  const c2x = lx + Math.sin(rad(tilt + 34)) * len * 0.6, c2y = ly - Math.cos(rad(tilt + 34)) * len * 0.6
  const mx = lx + Math.sin(rad(tilt + 6)) * len * 0.5, my = ly - Math.cos(rad(tilt + 6)) * len * 0.5
  return {
    d: `M ${lx} ${ly} C ${c1x} ${c1y} ${tx} ${ty} ${tx} ${ty} C ${tx} ${ty} ${c2x} ${c2y} ${lx} ${ly} Z`,
    rib: `M ${lx} ${ly} Q ${mx} ${my} ${tx} ${ty}`,
  }
}
const bladePath = (cx, groundY, h, tilt) => {
  const w = Math.max(2.5, h * 0.11)
  const r = rad(tilt)
  const tx = cx + Math.sin(r) * h, ty = groundY - Math.cos(r) * h
  const mx = cx + Math.sin(r) * h * 0.48, my = groundY - Math.cos(r) * h * 0.48
  return `M ${cx - w} ${groundY} Q ${mx - w * 0.4} ${my} ${tx} ${ty} Q ${mx + w * 0.4} ${my} ${cx + w} ${groundY} Z`
}

function useNarrowMeadow() {
  const query = "(max-width: 639px)"
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && !!window.matchMedia?.(query).matches)
  useEffect(() => {
    const media = window.matchMedia?.(query)
    if (!media) return undefined
    const onChange = () => setNarrow(media.matches)
    onChange()
    media.addEventListener?.("change", onChange)
    return () => media.removeEventListener?.("change", onChange)
  }, [])
  return narrow
}

function FlowerBorder() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const narrow = useNarrowMeadow()
  const petal = pal => `url(#${uid}-p-${pal})`
  const cup = pal => `url(#${uid}-c-${pal})`
  const LEAF = `url(#${uid}-leaf)`
  const GOLD = `url(#${uid}-gold)`
  const STEM = "#1d6f47"

  const grassTuft = (cx, groundY, sz) => [
    [-sz * 0.55, -24, 0.80, true], [-sz * 0.28, -13, 0.96, false], [-sz * 0.05, -3, 1.06, false],
    [sz * 0.18, 9, 0.98, true], [sz * 0.40, 19, 0.84, false], [-sz * 0.12, 13, 0.72, true],
  ].map(([dx, tilt, hf, dark], i) => (
    <path key={i} d={bladePath(cx + dx, groundY, sz * hf, tilt)} fill={`url(#${uid}-${dark ? "grassD" : "grassL"})`} />
  ))

  const leaf = ({ x, y, len, tilt }) => {
    const shape = leafShape(x, y, len, tilt)
    return (
      <g>
        <path d={shape.d} fill={LEAF} />
        <path d={shape.rib} fill="none" stroke="#c9f0d2" strokeOpacity="0.5" strokeWidth="0.8" strokeLinecap="round" />
      </g>
    )
  }

  const stem = ({ x, g, top, curve, width }) => (
    <g>
      <path d={`M ${x} ${g} Q ${x + curve} ${g - (g - top) * 0.5} ${x} ${top}`} stroke={STEM} strokeWidth={width} strokeLinecap="round" fill="none" />
      <path d={`M ${x + width * 0.22} ${g - 2} Q ${x + curve + width * 0.22} ${g - (g - top) * 0.5} ${x + width * 0.22} ${top + 3}`} stroke="#6fd08f" strokeOpacity="0.35" strokeWidth={Math.max(0.6, width * 0.28)} strokeLinecap="round" fill="none" />
    </g>
  )

  const roseBloom = ({ s, pal }) => {
    const ph = s * 1.5
    const [, , tip] = MEADOW_PALETTES[pal]
    const r = s * 0.5
    return (
      <g>
        {[0, 72, 144, 216, 288].map(a => (
          <path key={`o${a}`} d={roundPetal(s, ph)} fill={petal(pal)} stroke="#ffffff" strokeOpacity="0.4" strokeWidth="0.7" transform={`rotate(${a})`} />
        ))}
        {[36, 108, 180, 252, 324].map(a => (
          <path key={`i${a}`} d={roundPetal(s * 0.74, ph * 0.7)} fill={petal(pal)} stroke="#ffffff" strokeOpacity="0.5" strokeWidth="0.6" transform={`rotate(${a})`} />
        ))}
        <circle r={r} fill={cup(pal)} />
        <path d={`M ${-r * 0.62} ${r * 0.1} A ${r * 0.6} ${r * 0.6} 0 1 1 ${r * 0.28} ${r * 0.55}`} fill="none" stroke={tip} strokeOpacity="0.8" strokeWidth={Math.max(0.8, s * 0.075)} strokeLinecap="round" />
        <path d={`M ${-r * 0.22} ${-r * 0.05} A ${r * 0.26} ${r * 0.26} 0 1 1 ${r * 0.12} ${r * 0.22}`} fill="none" stroke={tip} strokeOpacity="0.7" strokeWidth={Math.max(0.7, s * 0.06)} strokeLinecap="round" />
        <ellipse cx={-s * 0.5} cy={-s * 0.95} rx={s * 0.18} ry={s * 0.36} fill="#ffffff" opacity="0.28" transform={`rotate(-32 ${-s * 0.5} ${-s * 0.95})`} />
      </g>
    )
  }

  const daisyBloom = ({ s, pal }) => {
    const ph = s * 1.55
    const n = 10
    const step = 360 / n
    const angles = Array.from({ length: n }, (_, i) => i * step)
    const [base] = MEADOW_PALETTES[pal]
    return (
      <g>
        {angles.map(a => (
          <path key={`b${a}`} d={slimPetal(s * 0.5, ph * 0.86)} fill={petal(pal)} opacity="0.8" transform={`rotate(${a + step / 2})`} />
        ))}
        {angles.map(a => (
          <path key={`f${a}`} d={slimPetal(s * 0.56, ph)} fill={petal(pal)} stroke={base} strokeOpacity="0.3" strokeWidth="0.5" transform={`rotate(${a})`} />
        ))}
        <circle r={s * 0.5} fill={GOLD} />
        {Array.from({ length: 12 }, (_, i) => {
          const a = rad(i * 30)
          return <circle key={`d${i}`} cx={Math.cos(a) * s * 0.36} cy={Math.sin(a) * s * 0.36} r={s * 0.055} fill="#a8650c" opacity="0.55" />
        })}
        <circle cx={-s * 0.14} cy={-s * 0.15} r={s * 0.15} fill="#ffffff" opacity="0.5" />
      </g>
    )
  }

  const tulipBloom = ({ s, pal }) => {
    const W = s * 1.05
    const H = s * 2.1
    const [base] = MEADOW_PALETTES[pal]
    const side = dir =>
      `M 0 0 C ${dir * -W} ${-H * 0.08}, ${dir * -W * 1.05} ${-H * 0.72}, ${dir * -W * 0.62} ${-H} ` +
      `C ${dir * -W * 0.35} ${-H * 0.78}, ${dir * -W * 0.12} ${-H * 0.55}, 0 ${-H * 0.42} Z`
    const front = `M 0 0 C ${-W * 0.8} ${-H * 0.12}, ${-W * 0.62} ${-H * 0.86}, 0 ${-H * 1.04} C ${W * 0.62} ${-H * 0.86}, ${W * 0.8} ${-H * 0.12}, 0 0 Z`
    return (
      <g>
        <path d={side(1)} fill={petal(pal)} />
        <path d={side(-1)} fill={petal(pal)} />
        <path d={side(1)} fill={base} opacity="0.22" />
        <path d={side(-1)} fill={base} opacity="0.22" />
        <path d={front} fill={petal(pal)} stroke="#ffffff" strokeOpacity="0.4" strokeWidth="0.7" />
        <path d={`M 0 ${-H * 0.14} C ${-W * 0.08} ${-H * 0.5}, ${-W * 0.06} ${-H * 0.8}, 0 ${-H * 0.98}`} fill="none" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="1" strokeLinecap="round" />
      </g>
    )
  }

  const lavender = ({ x, top, h }) => {
    const len = h * 0.42
    const buds = []
    for (let k = 0; k <= 8; k++) {
      const t = k / 8
      const y = top + len * t
      const r = 2 + 2.4 * t
      buds.push(
        <ellipse key={`l${k}`} cx={x - r * 0.55} cy={y} rx={r * 0.55} ry={r * 0.95} fill={petal("lavender")} transform={`rotate(-24 ${x - r * 0.55} ${y})`} />,
        <ellipse key={`r${k}`} cx={x + r * 0.55} cy={y + r * 0.4} rx={r * 0.55} ry={r * 0.95} fill={petal("lavender")} transform={`rotate(24 ${x + r * 0.55} ${y + r * 0.4})`} />
      )
    }
    return (
      <g>
        {buds}
        <ellipse cx={x} cy={top - 2.5} rx={1.6} ry={3} fill={petal("lavender")} />
      </g>
    )
  }

  const breath = ({ x, top }) => {
    const sprigs = [[-14, -10], [-5, -18], [6, -16], [15, -8], [0, -6]]
    return (
      <g>
        {sprigs.map(([dx, dy], i) => (
          <g key={i}>
            <path d={`M ${x} ${top + 8} Q ${x + dx * 0.4} ${top + dy * 0.2} ${x + dx} ${top + dy}`} stroke={STEM} strokeWidth="0.9" fill="none" strokeLinecap="round" />
            {[[0, 0, 2.6], [2.6, 1.6, 1.9], [-2.4, 1.8, 2], [0.6, -2.6, 1.8]].map(([ox, oy, r], j) => (
              <circle key={j} cx={x + dx + ox} cy={top + dy + oy} r={r} fill="#fff3f8" stroke="#e8a3bf" strokeOpacity="0.9" strokeWidth="0.6" />
            ))}
          </g>
        ))}
      </g>
    )
  }

  const bud = ({ x, top, pal }) => {
    const s = 7.5
    return (
      <g transform={`translate(${x}, ${top})`}>
        <path d={`M 0 2 C ${-s * 0.75} ${-s * 0.3}, ${-s * 0.55} ${-s * 1.5}, 0 ${-s * 2} C ${s * 0.55} ${-s * 1.5}, ${s * 0.75} ${-s * 0.3}, 0 2 Z`} fill={petal(pal)} stroke="#ffffff" strokeOpacity="0.45" strokeWidth="0.6" />
        {leaf({ x: 0, y: 3, len: s * 1.1, tilt: -30 })}
        {leaf({ x: 0, y: 3, len: s * 1.1, tilt: 30 })}
      </g>
    )
  }

  const viewBox = narrow ? "300 0 840 260" : "0 0 1440 260"

  return (
    <div className="ft-flower-border" aria-hidden="true"
      style={{ display:"block", width:"100%", lineHeight:0, marginBottom:"-8px", pointerEvents:"none", backgroundColor:"transparent" }}>
      <svg viewBox={viewBox} preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"
        style={narrow
          ? { display:"block", width:"100%", height:"auto", aspectRatio:"840 / 260" }
          : { display:"block", width:"100%", height:"clamp(60px, 18vw, 230px)" }}>
        <defs>
          {Object.entries(MEADOW_PALETTES).map(([key, [base, mid, tip]]) => (
            <linearGradient key={`p${key}`} id={`${uid}-p-${key}`} x1="0.5" y1="1" x2="0.5" y2="0">
              <stop offset="0%" stopColor={base} />
              <stop offset="55%" stopColor={mid} />
              <stop offset="100%" stopColor={tip} />
            </linearGradient>
          ))}
          {Object.entries(MEADOW_PALETTES).map(([key, [base, mid]]) => (
            <radialGradient key={`c${key}`} id={`${uid}-c-${key}`} cx="45%" cy="40%" r="65%">
              <stop offset="0%" stopColor={base} />
              <stop offset="100%" stopColor={mid} />
            </radialGradient>
          ))}
          <radialGradient id={`${uid}-gold`} cx="40%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#FFF6CF" />
            <stop offset="55%" stopColor="#F5C443" />
            <stop offset="100%" stopColor="#C98A14" />
          </radialGradient>
          <linearGradient id={`${uid}-leaf`} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#0C573E" />
            <stop offset="55%" stopColor="#2E8B34" />
            <stop offset="100%" stopColor="#7DD38E" />
          </linearGradient>
          <linearGradient id={`${uid}-grassL`} x1="0.5" y1="1" x2="0.5" y2="0">
            <stop offset="0%" stopColor="#17714a" />
            <stop offset="100%" stopColor="#5cc27c" />
          </linearGradient>
          <linearGradient id={`${uid}-grassD`} x1="0.5" y1="1" x2="0.5" y2="0">
            <stop offset="0%" stopColor="#0e5236" />
            <stop offset="100%" stopColor="#2a9a5c" />
          </linearGradient>
        </defs>

        {/* Back ground */}
        <path fill="#0e6b53" fillOpacity="0.55" d={GROUND_BACK_PATH} />

        {/* Grass tufts, drawn first so flowers sit on top */}
        {MEADOW_GRASS.map(([x, g, sz, sway], idx) => (
          <g key={`gt-${idx}`} className={sway} style={{ transformOrigin: `${x}px ${g}px` }}>
            {grassTuft(x, g, sz)}
          </g>
        ))}

        {/* Fillers: lavender, baby's breath and buds */}
        {MEADOW_FILLERS.map((f, idx) => {
          const top = f.g - f.h
          const curve = [3, -3, 2, -4, 3][idx % 5]
          return (
            <g key={`fl-${idx}`} className={f.sway} style={{ transformOrigin: `${f.x}px ${f.g}px` }}>
              {stem({ x: f.x, g: f.g, top, curve, width: 1.6 })}
              {f.kind === "lavender" && leaf({ x: f.x, y: f.g - f.h * 0.22, len: f.h * 0.24, tilt: -38 })}
              {f.kind === "lavender" && lavender({ x: f.x, top, h: f.h })}
              {f.kind === "breath" && breath({ x: f.x, top })}
              {f.kind === "bud" && leaf({ x: f.x, y: f.g - f.h * 0.35, len: f.h * 0.3, tilt: 36 })}
              {f.kind === "bud" && bud({ x: f.x, top, pal: f.pal })}
            </g>
          )
        })}

        {/* Main flowers */}
        {MEADOW_FLOWERS.map((f, idx) => {
          const top = f.g - f.h
          const curve = [5, -4, 3, -5, 4, -3, 2][idx % 7]
          const tulip = f.kind === "tulip"
          return (
            <g key={`fw-${idx}`} className={f.sway} style={{ transformOrigin: `${f.x}px ${f.g}px` }}>
              {grassTuft(f.x, f.g, f.s * 0.9)}
              {stem({ x: f.x, g: f.g, top, curve: tulip ? curve * 0.4 : curve, width: f.s > 20 ? 3 : 2.3 })}
              {tulip ? (
                <>
                  <path d={bladePath(f.x - 2, f.g, f.h * 0.72, -12)} fill={LEAF} />
                  <path d={bladePath(f.x + 2, f.g, f.h * 0.6, 15)} fill={LEAF} />
                </>
              ) : (
                <>
                  {leaf({ x: f.x, y: f.g - f.h * 0.36, len: f.h * 0.3, tilt: -36 })}
                  {leaf({ x: f.x, y: f.g - f.h * 0.58, len: f.h * 0.26, tilt: 40 })}
                </>
              )}
              <g transform={`translate(${f.x}, ${top})`}>
                {f.kind === "rose" && roseBloom({ s: f.s, pal: f.pal })}
                {f.kind === "daisy" && daisyBloom({ s: f.s, pal: f.pal })}
                {tulip && tulipBloom({ s: f.s, pal: f.pal })}
              </g>
            </g>
          )
        })}

        {/* Front ground; y extends to 270 so no seam shows */}
        <path fill={FOOTER_BG} d={GROUND_FRONT_PATH} />
        <path d={GROUND_RIM_PATH} fill="none" stroke="#3fae73" strokeOpacity="0.35" strokeWidth="2" />
      </svg>
    </div>
  )
}

export default function Footer({ onNavigate }) {
  const go = page => onNavigate?.(page)

  // "Cookie Policy" re-opens the cookie consent banner. App.jsx can listen for
  // this event to set showCookieConsent back to true.
  const openCookieSettings = () => window.dispatchEvent(new CustomEvent("bloomora:open-cookie-settings"))

  const handleLegal = (link) => {
    if (link.action === "cookies") openCookieSettings()
    else if (link.page) go(link.page)
  }

  useEffect(() => {
    if (document.getElementById("bloomora-footer-css")) return
    const tag = document.createElement("style")
    tag.id = "bloomora-footer-css"
    tag.textContent = FOOTER_CSS
    document.head.appendChild(tag)
    return () => document.getElementById("bloomora-footer-css")?.remove()
  }, [])

  return (
    <div className="w-full overflow-hidden">
      <FlowerBorder />

      <footer style={{ backgroundColor: FOOTER_BG, color: "white" }}>
        <div className="ft-inner" style={{ maxWidth: "1280px", margin: "0 auto", padding: "48px 40px 0" }}>

          {/* ROW 1 */}
          <div className="ft-row1" style={{ display:"flex", alignItems:"center", gap:"20px", flexWrap:"wrap",
            paddingBottom:"36px", borderBottom:`1px solid ${C.divider}`, marginBottom:"40px" }}>
            <div style={{ display:"flex", alignItems:"center", gap:"10px", flexShrink:0 }}>
              <img src={estingsLogo} alt=""
                style={{ width:"40px", height:"40px", objectFit:"contain" }}
                onError={e => e.target.style.display="none"} />
              <img src={estingsText} alt="Esting's"
                style={{ height:"34px", maxWidth:"55vw", objectFit:"contain", filter:"brightness(0) invert(1)" }}
                onError={e => e.target.style.display="none"} />
            </div>
            <div className="ft-row1-sep" style={{ width:"1px", height:"36px", background:"rgba(255,255,255,0.20)", flexShrink:0 }} />
            <p style={{ fontSize:"12.5px", color:C.textMid, margin:0, lineHeight:"1.6", fontFamily:"var(--font-ui)", flexShrink:0 }}>
              Fresh flowers, handcrafted with care.<br />Serving Manila &amp; Pampanga since 1959.
            </p>
            <div style={{ flex:1 }} />
            <div style={{ display:"flex", alignItems:"center", gap:"10px", flexShrink:0, flexWrap:"wrap" }}>
              <p style={{ fontSize:"9.5px", fontWeight:700, letterSpacing:"0.13em", textTransform:"uppercase", color:C.accentLight, margin:0, whiteSpace:"nowrap" }}>
                Connect With Us
              </p>
              <div style={{ display:"flex", gap:"6px" }}>
                {SOCIAL_LINKS.map(s => (
                  <a key={s.name} href={s.href} title={s.name} target="_blank" rel="noopener noreferrer"
                    className="ft-social"
                    style={{ background:C.cardBg, border:`1px solid ${C.divider}`, color:C.textMid }}>
                    {s.icon}
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* ROW 2 */}
          <div style={{ display:"grid", gridTemplateColumns:"160px 140px 1fr 1fr", gap:"40px",
            alignItems:"start", paddingBottom:"44px" }} className="ft-main-row">
            <div>
              <ColLabel>Quick Links</ColLabel>
              <ul style={{ listStyle:"none", margin:0, padding:0, display:"flex", flexDirection:"column", gap:"10px" }}>
                {QUICK_LINKS.map(l => (
                  <li key={l.label}>
                    <button className="ft-navlink" onClick={() => go(l.page)} style={{ color:C.textMid }}>
                      {l.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <ColLabel>Customer Care</ColLabel>
              <ul style={{ listStyle:"none", margin:0, padding:0, display:"flex", flexDirection:"column", gap:"10px" }}>
                {CUSTOMER_CARE.map(l => (
                  <li key={l.label}>
                    <button className="ft-navlink" onClick={() => go(l.page)} style={{ color:C.textMid }}>
                      {l.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <ColLabel>Manila Branch</ColLabel>
              <InfoRow icon={<PinIcon />}>Laon-Laan Cor. Dos Castillas St., Sampaloc</InfoRow>
              <InfoRow icon={<ClockIcon />}>Mon – Sat · 9:00 AM – 9:00 PM</InfoRow>
              <InfoRow icon={<PhoneIcon />}>+63 918 902 2401</InfoRow>
            </div>
            <div>
              <ColLabel>Pampanga Branch</ColLabel>
              <InfoRow icon={<PinIcon />}>McArthur Hi-way, Dolores, San Fernando</InfoRow>
              <InfoRow icon={<ClockIcon />}>Mon – Sat · 7:30 AM – 5:00 PM</InfoRow>
            </div>
          </div>

          <style>{`
            @media (max-width: 1024px) { .ft-main-row { grid-template-columns: repeat(3, 1fr) !important; } }
            @media (max-width: 640px)  {
              .ft-main-row { grid-template-columns: repeat(2, 1fr) !important; gap: 28px !important; }
              .ft-inner    { padding-left: 22px !important; padding-right: 22px !important; }
              .ft-copybar  { padding-left: 22px !important; padding-right: 22px !important; }
              .ft-row1     { flex-direction: column !important; align-items: flex-start !important; gap: 18px !important; }
              .ft-row1-sep { display: none !important; }
              .ft-copybar  { flex-direction: column !important; align-items: flex-start !important; }
              .ft-legal    { justify-content: flex-start !important; }
            }
            @media (max-width: 400px)  { .ft-main-row { grid-template-columns: 1fr !important; } }
            @media (max-width: 380px)  {
              .ft-inner   { padding-left: 16px !important; padding-right: 16px !important; }
              .ft-copybar { padding-left: 16px !important; padding-right: 16px !important; }
            }
          `}</style>
        </div>

        {/* Copyright + legal bar */}
        <div style={{ borderTop:`1px solid ${C.divider}`, background:"rgba(0,0,0,0.18)" }}>
          <div className="ft-copybar" style={{ maxWidth:"1280px", margin:"0 auto", padding:"14px 40px 20px",
            display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:"12px" }}>
            <p style={{ fontSize:"12px", color:C.textDim, margin:0, fontFamily:"var(--font-ui)" }}>
              © {new Date().getFullYear()} Esting's Flower International Inc. All rights reserved.
            </p>
            <div className="ft-legal" style={{ display:"flex", alignItems:"center", gap:"18px", flexWrap:"wrap" }}>
              {LEGAL_LINKS.map(link => (
                <button key={link.label} onClick={() => handleLegal(link)} className="ft-legal-link"
                  style={{
                    background:"none", border:"none", padding:0, margin:0, cursor:"pointer",
                    fontSize:"12px", lineHeight:1.4, fontWeight:400,
                    fontFamily:"var(--font-ui)", color:C.textDim,
                    whiteSpace:"nowrap", transition:"color 0.15s",
                  }}
                  onMouseEnter={e => e.currentTarget.style.color = C.text}
                  onMouseLeave={e => e.currentTarget.style.color = C.textDim}>
                  {link.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
