import { useEffect, useRef, useState } from "react"
import { useTheme } from "../../context/ThemeContext"
import Footer  from "../../components/Footer"
import PageHero from "../../components/PageHero"
import SkeletonImage, { ensureSkeletonStyles } from "../../components/SkeletonImage"
import manilaImg from "../../assets/homepage/ManilaBranch.webp"
import { SERIF_FONT as SERIF } from "../../utils/serifFont"
import { shopStatus, useNow } from "../../utils/shopHours"

const G  = "#2E8B34"
const DG = "#0C573E"

const MAP_URL = "https://maps.google.com/maps?q=Esting%27s+Flower+Shop+Laon-Laan+Dos+Castillas+Sampaloc+Manila&t=&z=17&ie=UTF8&iwloc=&output=embed"
const DIRECTIONS_URL = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent("Esting's Flower Shop, 1605 Laon-Laan corner Dos Castillas Street, Sampaloc, Manila")

const CONTACT_INFO = {
  phone:"+63 918 902 2401",
  email:"estings_manila@yahoo.com",
}

// A few petals drifting across the chat band, same as the About Us numbers band.
const PETALS = [
  { top:"14%", delay:"-3s",  dur:"21s", size:22, color:"#F9C6D6" },
  { top:"62%", delay:"-11s", dur:"25s", size:17, color:"#F2A7BF" },
  { top:"36%", delay:"-17s", dur:"23s", size:20, color:"#FBD5E1" },
]

function Arrow({ className = "w-4 h-4" }) {
  return (
    <svg className={`ct-arrow ${className}`} fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"/>
    </svg>
  )
}

// Small "Copy" text button that confirms for a moment after copying.
function CopyButton({ value, label }) {
  const [copied, setCopied] = useState(false)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 1600)
    } catch { /* clipboard blocked: the value is still a normal link */ }
  }
  return (
    <button type="button" onClick={copy} className={`ct-copy ${copied ? "is-done" : ""}`} aria-label={copied ? `${label} copied` : `Copy ${label}`}>
      {copied ? "Copied" : "Copy"}
    </button>
  )
}

export default function ContactUs({ onNavigate }) {
  const { isDark } = useTheme()
  const info = CONTACT_INFO
  const now = useNow(30000)
  const status = shopStatus(now)

  // Drop the shop photo in when it scrolls into view (it sits below the fold on desktop).
  const printRef = useRef(null)
  const [printIn, setPrintIn] = useState(false)
  // The map iframe shows a shimmer until Google Maps has loaded.
  const [mapLoaded, setMapLoaded] = useState(false)
  useEffect(ensureSkeletonStyles, [])
  useEffect(() => {
    const el = printRef.current
    if (!el || typeof IntersectionObserver === "undefined") { setPrintIn(true); return }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setPrintIn(true); io.disconnect() }
    }, { threshold: 0.4 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const openChat = () => window.dispatchEvent(new CustomEvent("bloomora:open-chat"))

  // ── color tokens ──────────────────────────────────────────────────────────
  const pageBg  = isDark ? "#111827" : "#ffffff"
  const inkC    = isDark ? "#f3f4f6" : "#1d2a22"
  const bodyC   = isDark ? "#a8adb7" : "#5c5650"
  const mutedC  = isDark ? "#8b93a1" : "#8f877e"
  const accentC = isDark ? "#4ade80" : DG
  const roseC   = isDark ? "#F4A9C2" : "#C2416F"
  const ruleC   = isDark ? "#2d3748" : "#e8e0d2"
  const bandBg  = isDark ? "#0b3f2d" : DG

  const themeVars = {
    "--ct-ink": inkC,
    "--ct-muted": mutedC,
    "--ct-accent": accentC,
    "--ct-rose": roseC,
    "--ct-rule": ruleC,
    "--ct-print-bg": isDark ? "#f1ece2" : "#FCFAF5",
    "--ct-tape": isDark ? "rgba(214,200,168,0.55)" : "rgba(226,212,180,0.78)",
    "--ct-shadow": isDark
      ? "0 1px 2px rgba(0,0,0,0.3), 0 16px 34px -10px rgba(0,0,0,0.65)"
      : "0 1px 2px rgba(60,40,20,0.08), 0 16px 34px -10px rgba(60,40,20,0.28)",
  }

  const weekdayRow = { color: status.sunday ? bodyC : inkC, fontWeight: status.sunday ? 400 : 600 }
  const sundayRow  = { color: status.sunday ? inkC : bodyC, fontWeight: status.sunday ? 600 : 400 }

  const rows = [
    {
      title: "Visit",
      body: (
        <>
          <p className="text-[16px] leading-7" style={{ color: inkC }}>
            1605 Laon-Laan corner Dos Castillas Street<br/>Sampaloc, Manila
          </p>
          <a href={DIRECTIONS_URL} target="_blank" rel="noreferrer" className="ct-link mt-2">
            Get directions <Arrow className="w-3.5 h-3.5"/>
          </a>
        </>
      ),
    },
    {
      title: "Call",
      body: (
        <>
          <div className="flex items-center gap-3 flex-wrap">
            <a href={`tel:${info.phone.replace(/\s/g, "")}`} className="ct-value">{info.phone}</a>
            <CopyButton value={info.phone} label="phone number"/>
          </div>
          <p className="text-[13.5px] mt-1" style={{ color: mutedC }}>During store hours</p>
        </>
      ),
    },
    {
      title: "Email",
      body: (
        <>
          <div className="flex items-center gap-3 flex-wrap">
            <a href={`mailto:${info.email}`} className="ct-value break-all">{info.email}</a>
            <CopyButton value={info.email} label="email address"/>
          </div>
          <p className="text-[13.5px] mt-1" style={{ color: mutedC }}>We reply within 24 hours</p>
        </>
      ),
    },
    {
      title: "Hours",
      body: (
        <>
          <div className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1.5 max-w-sm text-[15px]">
            <span style={weekdayRow}>Monday to Saturday</span>
            <span style={weekdayRow}>9:00 AM to 9:00 PM</span>
            <span style={sundayRow}>Sundays and holidays</span>
            <span style={sundayRow}>Closed</span>
          </div>
          <p className="flex items-center gap-2 text-[14px] mt-3" style={{ color: bodyC }}>
            <span className={`ct-dot ${status.open ? "is-open" : ""}`} style={{ background: status.open ? (isDark ? "#4ade80" : G) : mutedC }}/>
            <span>
              <span className="font-semibold" style={{ color: status.open ? accentC : inkC }}>{status.open ? "Open now" : "Closed now"}</span>
              {`, ${status.note}`}
            </span>
          </p>
        </>
      ),
    },
  ]

  return (
    <div className="min-h-screen" style={{ backgroundColor: pageBg, ...themeVars }}>
      <style>{`
        @keyframes pageRise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
        @keyframes ctPing{0%{transform:scale(1);opacity:.5}100%{transform:scale(2.6);opacity:0}}
        @keyframes ctDrift{
          0%{transform:translate3d(-60px,0,0) rotate(0deg)}
          25%{transform:translate3d(25vw,18px,0) rotate(130deg)}
          50%{transform:translate3d(50vw,-8px,0) rotate(250deg)}
          75%{transform:translate3d(75vw,20px,0) rotate(390deg)}
          100%{transform:translate3d(calc(100vw + 60px),6px,0) rotate(520deg)}
        }

        .ct-serif{font-family:${SERIF};font-optical-sizing:auto;letter-spacing:-0.01em}
        .ct-h em{font-style:italic;font-weight:400;color:var(--ct-rose)}
        .ct-band-h em{font-style:italic;font-weight:400;color:#F2C4D3}

        .ct-row dt{color:var(--ct-ink)}
        .ct-map-sk{transition:opacity .3s ease,visibility 0s linear 0s}
        .ct-map-sk.is-done{opacity:0;visibility:hidden;transition:opacity .3s ease,visibility 0s linear .3s}

        .ct-value{font-size:16px;font-weight:600;color:var(--ct-ink);text-decoration:underline;text-decoration-color:transparent;
          text-underline-offset:5px;text-decoration-thickness:1.5px;transition:color .2s ease,text-decoration-color .2s ease}
        .ct-value:hover{color:var(--ct-accent);text-decoration-color:currentColor}
        .ct-copy{font-size:12px;font-weight:600;color:var(--ct-muted);border:1px solid var(--ct-rule);border-radius:9999px;
          padding:2px 10px;transition:color .2s ease,border-color .2s ease;cursor:pointer}
        .ct-copy:hover,.ct-copy.is-done{color:var(--ct-accent);border-color:var(--ct-accent)}

        .ct-link{display:inline-flex;align-items:center;gap:6px;font-size:14px;font-weight:600;color:var(--ct-accent)}
        .ct-link:hover{text-decoration:underline;text-underline-offset:4px}
        .ct-arrow{transition:transform .25s cubic-bezier(.22,1,.36,1)}
        .ct-link:hover .ct-arrow,.ct-btn:hover .ct-arrow{transform:translateX(4px)}

        .ct-dot{position:relative;width:8px;height:8px;border-radius:9999px;flex-shrink:0}
        .ct-dot.is-open::after{content:"";position:absolute;inset:0;border-radius:9999px;background:inherit;animation:ctPing 1.8s ease-out infinite}

        .ct-print{margin:0;padding:8px 8px 0;background:var(--ct-print-bg);box-shadow:var(--ct-shadow);
          opacity:0;transform:translateY(-36px) rotate(-12deg);
          transition:opacity .45s ease,transform 1s cubic-bezier(.34,1.4,.55,1)}
        .ct-print.is-in{opacity:1;transform:rotate(-5deg)}
        .ct-print.is-in:hover{transform:rotate(0deg) translateY(-6px) scale(1.03);transition:transform .45s cubic-bezier(.22,1,.36,1)}
        .ct-print figcaption{font-family:${SERIF};font-style:italic;font-size:12.5px;color:#6b5e4e;padding:8px 2px 10px}
        .ct-tape{position:absolute;top:-11px;left:50%;width:76px;height:22px;transform:translateX(-50%) rotate(-3deg);
          background:var(--ct-tape);box-shadow:0 1px 1px rgba(0,0,0,0.06);z-index:2}

        .ct-btn{transition:background-color .2s ease,color .2s ease,transform .2s ease}
        .ct-btn:hover{transform:translateY(-1px)}
        .ct-petal{position:absolute;left:0;pointer-events:none;opacity:.8;animation:ctDrift var(--dur) linear var(--delay) infinite;will-change:transform}

        @media (prefers-reduced-motion: reduce){
          .ct-arrow,.ct-btn,.ct-print,.ct-map-sk{transition:none}
          .ct-print{opacity:1;transform:rotate(-5deg)}
          .ct-dot.is-open::after{animation:none;opacity:0}
          .ct-petal{display:none}
        }
      `}</style>

      <PageHero
        eyebrow="Contact Esting's"
        title={<>Get in <em>touch</em></>}
        subtitle="We're here to help. Visit us in store, give us a call, or shoot us an email. Two branches, one commitment to great service."
      />

      {/* Details + map */}
      <section className="max-w-6xl mx-auto px-6 sm:px-10 pt-16 sm:pt-20 pb-24">
        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] gap-14 lg:gap-16">

          <div style={{ animation:"pageRise 0.6s ease 0.16s both" }}>
            <p className="ct-serif italic text-lg mb-3" style={{ color: accentC }}>Manila branch</p>
            <h2 className="ct-serif ct-h text-[34px] sm:text-[40px] font-medium leading-[1.1] mb-5" style={{ color: inkC }}>
              Come say <em>hello</em>
            </h2>
            <p className="text-[15.5px] leading-7 mb-10 max-w-md" style={{ color: bodyC }}>
              Walk in to choose your blooms, call ahead for a custom arrangement, or drop us a note any time.
            </p>

            <dl className="m-0" style={{ borderBottom:`1px solid ${ruleC}` }}>
              {rows.map(({ title, body }) => (
                <div key={title} className="ct-row grid sm:grid-cols-[120px_1fr] gap-x-6 gap-y-2 py-6" style={{ borderTop:`1px solid ${ruleC}` }}>
                  <dt className="ct-serif text-[20px] leading-snug">{title}</dt>
                  <dd className="m-0">{body}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative flex flex-col" style={{ animation:"pageRise 0.6s ease 0.28s both" }}>
            <div className="relative flex-1 rounded-2xl overflow-hidden min-h-[360px] sm:min-h-[440px]"
              style={{ border:`1px solid ${ruleC}` }}>
              <iframe
                src={MAP_URL}
                className="absolute inset-0 w-full h-full"
                style={{ border:0, display:"block" }}
                allowFullScreen loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Manila Branch Location"
                onLoad={() => setMapLoaded(true)}
              />
              <div aria-hidden="true"
                className={`ct-map-sk sk-loading sk-tone-auto absolute inset-0 pointer-events-none ${mapLoaded ? "is-done" : ""}`}/>
            </div>
            <p className="ct-serif italic text-[15px] mt-4 sm:pl-[160px]" style={{ color: mutedC }}>
              On the corner of Laon-Laan and Dos Castillas, Sampaloc.
            </p>

            <figure ref={printRef} className={`ct-print ${printIn ? "is-in" : ""} hidden sm:block absolute left-[-14px] bottom-[-34px] w-[140px] z-10`}>
              <span aria-hidden="true" className="ct-tape"/>
              <SkeletonImage src={manilaImg} alt="The Esting's shop front in Sampaloc, Manila" tone="light" className="w-full aspect-square object-cover" draggable={false}/>
              <figcaption>The shop front</figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Chat band */}
      <section className="relative overflow-hidden" style={{ backgroundColor: bandBg }}>
        {PETALS.map((p, i) => (
          <svg key={i} aria-hidden="true" viewBox="0 0 20 20" className="ct-petal"
            style={{ top: p.top, width: p.size, height: p.size, "--dur": p.dur, "--delay": p.delay }}>
            <path d="M10 1.5 C 16 5.5, 16.5 12.5, 10 18.5 C 3.5 12.5, 4 5.5, 10 1.5 Z" fill={p.color}/>
            <path d="M10 4 C 10.6 8, 10.6 12, 10 16" fill="none" stroke="rgba(194,65,111,0.35)" strokeWidth="0.8" strokeLinecap="round"/>
          </svg>
        ))}
        <div className="relative max-w-6xl mx-auto px-6 sm:px-10 py-14 sm:py-16 flex flex-col md:flex-row md:items-center md:justify-between gap-8">
          <div className="max-w-xl">
            <h2 className="ct-serif ct-band-h text-[32px] sm:text-[38px] font-medium leading-[1.1] mb-3" style={{ color:"#F6F1E7" }}>
              Rather <em>chat</em>?
            </h2>
            <p className="text-[15.5px] leading-7" style={{ color:"rgba(236,253,243,0.75)" }}>
              Ask about availability, delivery or a custom order, and we'll get back to you right in the chat.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={openChat}
              className="ct-btn inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
              style={{ backgroundColor:"#ffffff", color: DG }}>
              Open chat <Arrow/>
            </button>
            <button type="button" onClick={() => onNavigate?.("faq")}
              className="ct-btn rounded-full px-6 py-3 text-sm font-semibold"
              style={{ color:"#F6F1E7", border:"1.5px solid rgba(246,241,231,0.45)" }}
              onMouseEnter={e => e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.1)"}
              onMouseLeave={e => e.currentTarget.style.backgroundColor = "transparent"}>
              Read the FAQ
            </button>
          </div>
        </div>
      </section>

      <Footer onNavigate={onNavigate}/>
    </div>
  )
}
