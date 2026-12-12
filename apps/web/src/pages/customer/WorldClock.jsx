import { useState } from "react"
import { useTheme } from "../../context/ThemeContext"
import Footer  from "../../components/Footer"
import PageHero from "../../components/PageHero"
import { SERIF_FONT as SERIF } from "../../utils/serifFont"
import { SHOP_TZ, shopStatus, timeParts, useNow } from "../../utils/shopHours"

const PH_TZ = SHOP_TZ
const G     = "#2E8B34"
const DG    = "#0C573E"

const COUNTRIES = [
  { code:"SA", name:"Saudi Arabia",   city:"Riyadh",      tz:"Asia/Riyadh",         region:"Middle East" },
  { code:"AE", name:"UAE",            city:"Dubai",       tz:"Asia/Dubai",          region:"Middle East" },
  { code:"QA", name:"Qatar",          city:"Doha",        tz:"Asia/Qatar",          region:"Middle East" },
  { code:"KW", name:"Kuwait",         city:"Kuwait City", tz:"Asia/Kuwait",         region:"Middle East" },
  { code:"HK", name:"Hong Kong",      city:"Hong Kong",   tz:"Asia/Hong_Kong",      region:"Asia-Pacific" },
  { code:"SG", name:"Singapore",      city:"Singapore",   tz:"Asia/Singapore",      region:"Asia-Pacific" },
  { code:"JP", name:"Japan",          city:"Tokyo",       tz:"Asia/Tokyo",          region:"Asia-Pacific" },
  { code:"KR", name:"South Korea",    city:"Seoul",       tz:"Asia/Seoul",          region:"Asia-Pacific" },
  { code:"US", name:"USA (East)",     city:"New York",    tz:"America/New_York",    region:"North America" },
  { code:"US", name:"USA (West)",     city:"Los Angeles", tz:"America/Los_Angeles", region:"North America" },
  { code:"CA", name:"Canada",         city:"Toronto",     tz:"America/Toronto",     region:"North America" },
  { code:"GB", name:"United Kingdom", city:"London",      tz:"Europe/London",       region:"Europe" },
  { code:"IT", name:"Italy",          city:"Rome",        tz:"Europe/Rome",         region:"Europe" },
]

const REGIONS = ["All", "Middle East", "Asia-Pacific", "North America", "Europe"]

// ── Helpers ───────────────────────────────────────────────────────────────────
function phaseOf(h) {
  if (h >= 6 && h < 17)  return "day"
  if (h >= 17 && h < 21) return "evening"
  return "night"
}

const SunIcon = (p) => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4"/></svg>
const SunsetIcon = (p) => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}><path d="M12 10V3M5.6 6.6l1.4 1.4M2 14h2M20 14h2M17 8l1.4-1.4M22 20H2M16 14a4 4 0 0 0-8 0"/></svg>
const MoonIcon = (p) => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>

const PHASE = {
  day:     { label:"Daytime", Icon:SunIcon },
  evening: { label:"Evening", Icon:SunsetIcon },
  night:   { label:"Night",   Icon:MoonIcon },
}

function getOffset(tz, now) {
  const ph  = new Date(now.toLocaleString("en-US", { timeZone:PH_TZ }))
  const loc = new Date(now.toLocaleString("en-US", { timeZone:tz }))
  const diff = (loc - ph) / 3_600_000
  if (diff === 0) return null
  const abs  = Math.abs(diff)
  const hrs  = Math.floor(abs)
  const mins = Math.round((abs - hrs) * 60)
  return { label: mins ? `${hrs}h ${mins}m` : `${hrs}h`, ahead: diff > 0 }
}

function to12h(h, m) {
  return { hm: `${h % 12 || 12}:${String(m).padStart(2, "0")}`, ap: h < 12 ? "AM" : "PM" }
}

// ── Flag ──────────────────────────────────────────────────────────────────────
function Flag({ code, size = 16 }) {
  return (
    <img
      src={`https://flagcdn.com/w40/${code.toLowerCase()}.png`}
      alt=""
      style={{ width:size*1.4, height:size, objectFit:"cover", borderRadius:"2px", flexShrink:0, boxShadow:"0 0 0 1px rgba(0,0,0,0.08)" }}
      onError={e => { e.target.style.display="none" }}
    />
  )
}

// ── Manila wall clock ─────────────────────────────────────────────────────────
function AnalogClock({ h, m, s, label }) {
  const hourA = (h % 12) * 30 + m * 0.5
  const minA  = m * 6 + s * 0.1
  const secA  = s * 6
  return (
    <svg viewBox="0 0 200 200" className="wc-clock w-full h-auto" role="img" aria-label={label}>
      <circle cx="100" cy="100" r="96" fill="var(--wc-face)" stroke="var(--wc-rule)" strokeWidth="1.5"/>
      <circle cx="100" cy="100" r="89" fill="none" stroke="var(--wc-rule)" strokeWidth="1"/>
      {Array.from({ length: 60 }, (_, i) => {
        if (i % 15 === 0) return null
        const major = i % 5 === 0
        return (
          <line key={i} x1="100" y1={major ? 15 : 16} x2="100" y2={major ? 25 : 19}
            stroke="var(--wc-ink)" strokeOpacity={major ? 0.55 : 0.22} strokeWidth={major ? 2 : 1} strokeLinecap="round"
            transform={`rotate(${i * 6} 100 100)`}/>
        )
      })}
      {[["12", 100, 32], ["3", 168, 100], ["6", 100, 168], ["9", 32, 100]].map(([t, x, y]) => (
        <text key={t} x={x} y={y} textAnchor="middle" dominantBaseline="central" className="wc-serif"
          fontSize="21" fontStyle="italic" fill="var(--wc-ink)" fillOpacity="0.8">{t}</text>
      ))}
      <text x="100" y="138" textAnchor="middle" className="wc-serif" fontSize="10.5" fontStyle="italic" fill="var(--wc-ink)" fillOpacity="0.45">Esting's</text>
      <line x1="100" y1="112" x2="100" y2="58" stroke="var(--wc-ink)" strokeWidth="6" strokeLinecap="round" transform={`rotate(${hourA} 100 100)`}/>
      <line x1="100" y1="116" x2="100" y2="34" stroke="var(--wc-ink)" strokeWidth="3.5" strokeLinecap="round" transform={`rotate(${minA} 100 100)`}/>
      <g transform={`rotate(${secA} 100 100)`}>
        <line x1="100" y1="124" x2="100" y2="30" stroke="var(--wc-rose)" strokeWidth="1.5" strokeLinecap="round"/>
        <circle cx="100" cy="30" r="3" fill="var(--wc-rose)"/>
      </g>
      <circle cx="100" cy="100" r="5.5" fill="var(--wc-rose)"/>
      <circle cx="100" cy="100" r="2" fill="var(--wc-face)"/>
    </svg>
  )
}

// ── 24-hour strip: night, day, evening, night, with a marker at "now" ────────
function DayStrip({ h, m }) {
  const pct = ((h * 60 + m) / 1440) * 100
  return (
    <div className="wc-strip relative h-2 rounded-full" aria-hidden="true">
      <span className="wc-marker absolute top-1/2 w-3.5 h-3.5 rounded-full" style={{ left:`${pct}%` }}/>
    </div>
  )
}

const SCALE = [["12 AM", 0], ["6 AM", 25], ["12 PM", 50], ["6 PM", 75], ["12 AM", 100]]
const ROW_COLS = "grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1.1fr)_150px_minmax(0,1.7fr)_120px]"

// ── Main page ─────────────────────────────────────────────────────────────────
export default function WorldClock({ onNavigate }) {
  const { isDark } = useTheme()
  const [region, setRegion] = useState("All")
  const now = useNow(1000)

  // ── color tokens ──────────────────────────────────────────────────────────
  const pageBg  = isDark ? "#111827" : "#ffffff"
  const inkC    = isDark ? "#f3f4f6" : "#1d2a22"
  const bodyC   = isDark ? "#a8adb7" : "#5c5650"
  const mutedC  = isDark ? "#8b93a1" : "#8f877e"
  const accentC = isDark ? "#4ade80" : DG
  const roseC   = isDark ? "#F4A9C2" : "#C2416F"
  const ruleC   = isDark ? "#2d3748" : "#e8e0d2"
  const night   = isDark ? "#27324a" : "#DDE3EE"
  const day     = isDark ? "#5e5333" : "#F6E1AE"
  const evening = isDark ? "#5a3546" : "#F2C4D2"

  const themeVars = {
    "--wc-ink": inkC,
    "--wc-muted": mutedC,
    "--wc-accent": accentC,
    "--wc-rose": roseC,
    "--wc-rule": ruleC,
    "--wc-bg": pageBg,
    "--wc-face": isDark ? "#1a2332" : "#FCFAF5",
  }

  const ph = timeParts(PH_TZ, now)
  const phTime = to12h(ph.h, ph.m)
  const shop = shopStatus(now)
  const others = COUNTRIES.filter(c => region === "All" || c.region === region)

  return (
    <div className="min-h-screen" style={{ backgroundColor: pageBg, ...themeVars }}>
      <style>{`
        @keyframes pageRise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
        @keyframes wcPing{0%{transform:scale(1);opacity:.5}100%{transform:scale(2.6);opacity:0}}

        .wc-serif{font-family:${SERIF};font-optical-sizing:auto;letter-spacing:-0.01em}
        .wc-h em{font-style:italic;font-weight:400;color:var(--wc-rose)}
        .wc-clock{filter:drop-shadow(0 14px 24px rgba(60,40,20,${isDark ? "0.35" : "0.12"}))}

        .wc-tabs{scrollbar-width:none}
        .wc-tabs::-webkit-scrollbar{display:none}
        .wc-tab{position:relative;padding:0 0 12px;font-size:14px;white-space:nowrap;color:var(--wc-muted);transition:color .2s ease;cursor:pointer}
        .wc-tab:hover{color:var(--wc-ink)}
        .wc-tab::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:2px;border-radius:2px;background:var(--wc-accent);transform:scaleX(0);transition:transform .3s cubic-bezier(.22,1,.36,1)}
        .wc-tab.is-on{color:var(--wc-ink);font-weight:600}
        .wc-tab.is-on::after{transform:scaleX(1)}

        .wc-row{position:relative;animation:pageRise .5s ease both}
        .wc-city{color:var(--wc-ink)}

        .wc-strip{background:linear-gradient(to right,${night} 0%,${night} 22%,${day} 28%,${day} 69%,${evening} 73.5%,${evening} 85%,${night} 90%,${night} 100%)}
        .wc-marker{background:var(--wc-accent);box-shadow:0 0 0 3px var(--wc-bg);transform:translate(-50%,-50%);transition:transform .3s cubic-bezier(.22,1,.36,1)}
        .wc-row:hover .wc-marker{transform:translate(-50%,-50%) scale(1.3)}

        .wc-dot{position:relative;width:8px;height:8px;border-radius:9999px;flex-shrink:0}
        .wc-dot.is-open::after{content:"";position:absolute;inset:0;border-radius:9999px;background:inherit;animation:wcPing 1.8s ease-out infinite}

        @media (prefers-reduced-motion: reduce){
          .wc-row{animation:none}
          .wc-marker,.wc-tab::after{transition:none}
          .wc-dot.is-open::after{animation:none;opacity:0}
        }
      `}</style>

      <PageHero
        eyebrow="Help Center"
        title={<>World <em>clock</em></>}
        subtitle="Sending flowers to a loved one abroad? Check the local time at their destination so your arrangement arrives at just the right moment."
      />

      {/* Manila */}
      <section className="max-w-6xl mx-auto px-6 sm:px-10 pt-16 sm:pt-20 pb-16">
        <div className="grid md:grid-cols-[auto_1fr] gap-10 md:gap-16 items-center" style={{ animation:"pageRise 0.6s ease 0.16s both" }}>
          <div className="mx-auto md:mx-0 w-[180px] sm:w-[210px]">
            <AnalogClock h={ph.h} m={ph.m} s={ph.s} label={`Manila time ${phTime.hm} ${phTime.ap}`}/>
          </div>
          <div className="text-center md:text-left">
            <p className="wc-serif italic text-lg mb-2" style={{ color: accentC }}>Here in Manila</p>
            <p className="wc-serif leading-none" style={{ color: inkC }}>
              <span className="text-[64px] sm:text-[84px] font-medium tabular-nums">{phTime.hm}</span>
              <span className="italic text-[26px] sm:text-[32px] ml-2" style={{ color: roseC }}>{phTime.ap}</span>
            </p>
            <p className="text-[15.5px] mt-4" style={{ color: bodyC }}>
              {ph.weekday}, {ph.month} {ph.day}
              <span className="hidden sm:inline" style={{ color: mutedC }}> · </span>
              <br className="sm:hidden"/>
              <span style={{ color: mutedC }}>Philippine Standard Time, UTC+8</span>
            </p>
            <p className="flex items-center justify-center md:justify-start gap-2 mt-5 text-[15px]" style={{ color: bodyC }}>
              <span className={`wc-dot ${shop.open ? "is-open" : ""}`} style={{ background: shop.open ? (isDark ? "#4ade80" : G) : mutedC }}/>
              <span>
                Our Manila shop is{" "}
                <span className="font-semibold" style={{ color: shop.open ? accentC : inkC }}>{shop.open ? "open" : "closed"}</span>
                {shop.open ? ` ${shop.note}.` : ` and ${shop.note}.`}
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* Around the world */}
      <section className="max-w-6xl mx-auto px-6 sm:px-10 pb-24">
        <hr className="m-0 border-0 border-t" style={{ borderColor: ruleC }}/>

        <div className="pt-16 mb-8">
          <p className="wc-serif italic text-lg mb-2" style={{ color: accentC }}>Around the world</p>
          <h2 className="wc-serif wc-h text-[34px] sm:text-[40px] font-medium leading-[1.1]" style={{ color: inkC }}>
            Local times <em>abroad</em>
          </h2>
        </div>

        <div className="wc-tabs flex gap-6 sm:gap-7 overflow-x-auto" role="tablist" style={{ borderBottom:`1px solid ${ruleC}` }}>
          {REGIONS.map(r => (
            <button key={r} role="tab" aria-selected={region === r} onClick={() => setRegion(r)}
              className={`wc-tab ${region === r ? "is-on" : ""}`}>
              {r}
            </button>
          ))}
        </div>

        {/* Column labels (desktop) */}
        <div className={`hidden md:grid ${ROW_COLS} gap-x-6 pt-6 pb-3 text-[12px]`} style={{ color: mutedC }}>
          <span>City</span>
          <span>Local time</span>
          <span className="relative h-4">
            {SCALE.map(([t, at], i) => (
              <span key={i} className="absolute top-0 whitespace-nowrap"
                style={{ left:`${at}%`, transform: at === 0 ? "none" : at === 100 ? "translateX(-100%)" : "translateX(-50%)" }}>
                {t}
              </span>
            ))}
          </span>
          <span className="text-right">From Manila</span>
        </div>

        <ul key={region} className="m-0 p-0 list-none" style={{ borderBottom:`1px solid ${ruleC}` }}>
          {others.map((c, i) => {
            const p = timeParts(c.tz, now)
            const t = to12h(p.h, p.m)
            const diff = getOffset(c.tz, now)
            const phase = PHASE[phaseOf(p.h)]
            const Icon = phase.Icon
            const dayNote = p.dateKey === ph.dateKey ? "" : (diff && diff.ahead ? ", tomorrow" : ", yesterday")
            const offsetText = diff ? `${diff.label} ${diff.ahead ? "ahead" : "behind"}` : "Same time"
            return (
              <li key={c.tz + c.city} className={`wc-row grid ${ROW_COLS} items-center gap-x-6 gap-y-3 py-5`}
                style={{ borderTop:`1px solid ${ruleC}`, animationDelay:`${Math.min(i, 10) * 0.04}s` }}>
                <div className="flex items-center gap-3 min-w-0">
                  <Flag code={c.code}/>
                  <div className="min-w-0">
                    <p className="wc-city wc-serif text-[19px] leading-tight truncate">{c.city}</p>
                    <p className="text-[13px] truncate mt-0.5" style={{ color: mutedC }}>
                      {c.name}<span className="md:hidden">{` · ${offsetText}`}</span>
                    </p>
                  </div>
                </div>

                <div className="text-right md:text-left">
                  <p className="leading-none whitespace-nowrap" style={{ color: inkC }}>
                    <span className="text-[22px] font-semibold tabular-nums">{t.hm}</span>
                    <span className="text-[12.5px] font-semibold ml-1" style={{ color: mutedC }}>{t.ap}</span>
                  </p>
                  <p className="text-[12.5px] mt-1.5 inline-flex items-center gap-1.5" style={{ color: mutedC }}>
                    <Icon/>{phase.label}{dayNote}
                  </p>
                </div>

                <div className="col-span-2 md:col-span-1">
                  <DayStrip h={p.h} m={p.m}/>
                </div>

                <p className="hidden md:block text-right text-[14px] m-0" style={{ color: bodyC }}>{offsetText}</p>
              </li>
            )
          })}
        </ul>

        <p className="text-[13px] mt-6" style={{ color: mutedC }}>
          Times update live and follow each location's daylight saving automatically. Offsets are relative to Manila.
        </p>
      </section>

      <Footer onNavigate={onNavigate}/>
    </div>
  )
}
