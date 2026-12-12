import { useState, useEffect, useRef } from "react"
import { useTheme } from "../context/ThemeContext"
import { api } from "../services/api"
import estingsLogo from "../assets/Estings.svg"
import privacyBouquet from "../assets/legal/privacy.webp"
import termsBouquet from "../assets/legal/terms.webp"
import cookieBouquet from "../assets/legal/cookie.webp"
import orderingBouquet from "../assets/legal/ordering.webp"
import { SETTINGS_PATH } from "../config/legalContent"
import { SERIF_FONT, loadSerifFont } from "../utils/serifFont"
import { VIBER_DISPLAY, VIBER_INTL, VIBER_URL } from "../utils/shopContact"

// The four policies linked in the footer. Each has its own color and bouquet so
// they are easy to tell apart, and they share everything else.
//   band:  hero background      deep: hero shade / dark mode band
//   accent: color for numbers, links and highlights on white
//   soft:  tinted surfaces       line: tinted borders
//   pop:   the italic word in the title and small highlights on the band
//   night: accent for dark mode
const POLICIES = [
  {
    page: "privacy", label: "Data Privacy Policy", short: "Privacy", blurb: "What we collect and why",
    band: "#0C573E", deep: "#073A29", accent: "#0C573E", soft: "#EEF7F1", line: "#CFE6D4", pop: "#F6B8CC", night: "#6FCF8A",
    img: privacyBouquet,
  },
  {
    page: "terms", label: "Terms & Conditions", short: "Terms", blurb: "Using the Esting's platform",
    band: "#8E1F4A", deep: "#5E1230", accent: "#9D2350", soft: "#FCEFF4", line: "#F3C9D8", pop: "#D9F99D", night: "#F49AC1",
    img: termsBouquet,
  },
  {
    page: "cookie-policy", label: "Cookie Policy", short: "Cookies", blurb: "Cookies and similar storage",
    band: "#A4471C", deep: "#6E2C0F", accent: "#B4532A", soft: "#FDF1E8", line: "#F5D3BC", pop: "#BFDBFE", night: "#FDBA74",
    img: cookieBouquet,
  },
  {
    page: "ordering-fulfillment", label: "Ordering & Fulfillment", short: "Ordering", blurb: "Payment, delivery and refunds",
    band: "#4A2C6D", deep: "#2E1A46", accent: "#5B3A86", soft: "#F4EFFA", line: "#DDD0EE", pop: "#FDE68A", night: "#C4B5FD",
    img: orderingBouquet,
  },
]

// "Data Privacy Policy" -> ["Data Privacy ", "Policy"], so the last word can be set in italic.
function splitLastWord(title) {
  const t = String(title || "").trim()
  const i = t.lastIndexOf(" ")
  return i > 0 ? [t.slice(0, i + 1), t.slice(i + 1)] : [t, ""]
}

// Converts "#RRGGBB" to "rgba(r,g,b,a)" for tinted surfaces in dark mode.
function alpha(hex, a) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}

// Loads the admin-edited version of a policy (Admin > Legal), keeping the
// bundled defaults until a saved copy arrives.
function useLegalDoc(storageKey, fallback) {
  const [doc, setDoc] = useState(fallback)

  useEffect(() => {
    let cancelled = false
    api.get(SETTINGS_PATH)
      .then(parsed => {
        if (cancelled) return
        const saved = parsed?.[storageKey]
        if (saved && typeof saved === "object" && Array.isArray(saved.sections) && saved.sections.length > 0) {
          setDoc({
            docTitle:      saved.docTitle      || fallback.docTitle,
            docSubtitle:   saved.docSubtitle   || fallback.docSubtitle,
            effectiveDate: saved.effectiveDate || fallback.effectiveDate,
            lastUpdated:   saved.lastUpdated   || fallback.lastUpdated,
            notice:        saved.notice        || fallback.notice,
            sections:      saved.sections.map(s => ({ title: s?.title || "", content: s?.content || "" })),
          })
        }
      })
      .catch(() => { /* keep fallback */ })
    return () => { cancelled = true }
  }, [storageKey, fallback])

  return doc
}

// "1. Account Registration" -> { num: "1", title: "Account Registration" }
function splitTitle(title, index) {
  const m = String(title || "").match(/^\s*(\d+)[.)]\s*(.+)$/)
  return m ? { num: m[1], title: m[2] } : { num: String(index + 1), title: String(title || "") }
}

// "User Profile - full name, ..." -> { term: "User Profile", text: "full name, ..." }
function splitTerm(part) {
  const m = String(part).match(/^\s*(?:and\s+)?([A-Z][^.;:]{1,48}?)\s+-\s+([\s\S]+)$/)
  return m ? { term: m[1].trim(), text: m[2].trim() } : null
}

// The copy is plain text edited in the admin. When a paragraph is really a list of
// "Label - description" items, show it as a list so it is easier to scan.
function parseParagraph(p) {
  const colon = p.indexOf(": ")
  const intro = colon > -1 ? p.slice(0, colon + 1) : ""
  const rest = colon > -1 ? p.slice(colon + 2) : p

  if (rest.includes("; ")) {
    const parts = rest.split(/;\s+/)
    let tail = ""
    const last = parts[parts.length - 1]
    const end = last.search(/\.\s+[A-Z]/)
    if (end > -1) {
      tail = last.slice(end + 1).trim()
      parts[parts.length - 1] = last.slice(0, end + 1)
    }
    const items = parts.map(splitTerm)
    if (items.length >= 2 && items.every(Boolean)) {
      return [
        intro && { type: "p", text: intro },
        { type: "list", items },
        tail && { type: "p", text: tail },
      ].filter(Boolean)
    }
  }

  const sentences = p.split(/(?<=\.)\s+(?=[A-Z])/)
  if (sentences.length >= 2) {
    const items = sentences.map(splitTerm)
    if (items.every(Boolean)) return [{ type: "list", items }]
  }

  return [{ type: "p", text: p }]
}

function parseContent(content) {
  return String(content || "")
    .split(/\n+/)
    .map(p => p.trim())
    .filter(Boolean)
    .flatMap(parseParagraph)
}

// Compact, non-interactive copy of the policy page for the admin Legal editor.
// It uses the same colors, bouquet, title treatment and section formatting as
// the live page, and renders whatever draft it is given.
export function LegalPreview({ doc, page, isDark = false }) {
  useEffect(loadSerifFont, [])
  const theme = POLICIES.find(p => p.page === page) || POLICIES[0]
  const c = isDark ? {
    page: "#0f172a", ink: "#f1f5f9", body: "#cbd5e1", muted: "#8f9bb0",
    band: theme.deep, accent: theme.night, soft: alpha(theme.night, 0.07), line: alpha(theme.night, 0.2), badge: theme.band,
  } : {
    page: "#ffffff", ink: "#1a221d", body: "#3f4944", muted: "#6b756f",
    band: theme.band, accent: theme.accent, soft: theme.soft, line: theme.line, badge: theme.accent,
  }
  const docSections = Array.isArray(doc?.sections) ? doc.sections : []
  const sections = docSections.map((s, i) => ({ ...splitTitle(s.title, i), blocks: parseContent(s.content) }))
  const [titleLead, titleLast] = splitLastWord(doc?.docTitle || "(document title)")
  const showNotice = Boolean(doc?.notice) && String(doc.notice).trim() !== String(docSections[0]?.content || "").trim()
  const words = [doc?.notice, ...docSections.map(s => s.content)].join(" ").split(/\s+/).filter(Boolean).length
  const minutes = Math.max(1, Math.round(words / 220))
  const chips = [
    doc?.effectiveDate && { k: "Effective", v: doc.effectiveDate },
    doc?.lastUpdated && { k: "Updated", v: doc.lastUpdated },
    { k: `${sections.length} sections`, v: `${minutes} min read` },
  ].filter(Boolean)
  const logoStyle = isDark ? { filter: "brightness(0) invert(1)" } : {}

  return (
    <div className="rounded-2xl overflow-hidden select-none" style={{ backgroundColor: c.page, color: c.body, boxShadow: `0 0 0 1px ${c.line}, 0 12px 32px -18px rgba(0,0,0,0.35)` }}>
      <style>{`.lgp-serif{font-family:${SERIF_FONT};font-optical-sizing:auto;letter-spacing:-0.012em}`}</style>

      {/* Top bar */}
      <div className="flex items-center justify-between px-4 h-11" style={{ boxShadow: `0 1px 0 ${c.line}` }}>
        <span className="flex items-center gap-1 text-[11px] font-semibold" style={{ color: c.accent }}>
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
          Back
        </span>
        <img src={estingsLogo} alt="Esting's" className="h-5" style={logoStyle} />
        <span className="text-[10.5px] font-semibold text-white rounded-full px-2.5 py-1" style={{ backgroundColor: theme.band }}>Back to Esting's</span>
      </div>

      {/* Hero band */}
      <div className="relative overflow-hidden" style={{ backgroundColor: c.band }}>
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true"
          style={{ background: `radial-gradient(ellipse 40% 70% at 82% 50%, rgba(255,255,255,0.18), rgba(255,255,255,0) 72%), linear-gradient(180deg, rgba(0,0,0,0) 40%, ${alpha(theme.deep, 0.55)} 100%)` }} />
        <img src={theme.img} alt="" aria-hidden="true" draggable={false}
          className="absolute right-[-6px] bottom-6 h-[176px] w-auto pointer-events-none"
          style={{ transform: "rotate(4deg)", transformOrigin: "50% 70%", filter: "drop-shadow(0 16px 18px rgba(0,0,0,0.38))" }} />
        <div className="relative px-5 pt-4 pb-10 pr-[38%]">
          <div className="flex flex-wrap gap-1 mb-5">
            {POLICIES.map(p => {
              const on = p.page === theme.page
              return (
                <span key={p.page} className="flex items-center gap-1 text-[10px] font-semibold px-2 py-[3px] rounded-full"
                  style={on
                    ? { backgroundColor: "#ffffff", color: theme.band }
                    : { backgroundColor: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.88)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.2)" }}>
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: on ? theme.band : p.pop }} />
                  {p.short}
                </span>
              )
            })}
          </div>
          <p className="lgp-serif italic text-[12.5px] mb-1.5" style={{ color: theme.pop }}>{doc?.docSubtitle || "(subtitle)"}</p>
          <h1 className="lgp-serif text-[30px] font-medium leading-[1.04]" style={{ color: "#FFFDF8" }}>
            {titleLead}
            {titleLast && <em className="font-normal" style={{ color: theme.pop }}>{titleLast}</em>}
          </h1>
          <div className="flex flex-wrap gap-1.5 mt-4">
            {chips.map(ch => (
              <span key={ch.k} className="inline-flex items-center gap-1.5 text-[10px] rounded-full px-2.5 py-1"
                style={{ backgroundColor: "rgba(255,255,255,0.12)", color: "rgba(255,255,255,0.92)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.14)" }}>
                <span className="font-semibold">{ch.k}</span>
                <span style={{ color: "rgba(255,255,255,0.72)" }}>{ch.v}</span>
              </span>
            ))}
          </div>
        </div>
        <svg className="absolute -bottom-px left-0 w-full h-[22px]" viewBox="0 0 1440 52" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 52h1440V20c-180 20-420 30-720 22C420 34 200 6 0 26z" fill={c.page} />
        </svg>
      </div>

      {/* Body */}
      <div className="px-5 pt-4 pb-6">
        {showNotice && (
          <div className="relative rounded-xl pl-4 pr-4 py-3.5 mb-6 overflow-hidden" style={{ backgroundColor: c.soft }}>
            <span className="absolute left-0 top-0 bottom-0 w-1" style={{ backgroundColor: c.accent }} />
            <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] mb-1.5" style={{ color: c.accent }}>In short</p>
            <p className="lgp-serif text-[14px] leading-[1.55]" style={{ color: c.ink }}>{doc.notice}</p>
          </div>
        )}
        {sections.length === 0 ? (
          <p className="text-sm text-center py-8" style={{ color: c.muted }}>Add a section to preview it here.</p>
        ) : sections.map((s, i) => (
          <section key={i} style={{ paddingTop: i === 0 ? 0 : 18, marginTop: i === 0 ? 0 : 18, borderTop: i === 0 ? "none" : `1px solid ${c.line}` }}>
            <h2 className="flex items-start gap-2.5 mb-2.5">
              <span className="lgp-serif w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center text-[12.5px] font-semibold"
                style={{ backgroundColor: c.badge, color: "#ffffff" }}>{s.num}</span>
              <span className="lgp-serif text-[17px] font-medium leading-tight pt-0.5" style={{ color: c.ink }}>{s.title || "(section heading)"}</span>
            </h2>
            <div className="space-y-2.5 text-[12.5px] leading-[1.7] pl-[38px]">
              {s.blocks.length === 0 && <p style={{ color: c.muted }}>(section body)</p>}
              {s.blocks.map((b, j) => b.type === "list" ? (
                <dl key={j} className="grid gap-2">
                  {b.items.map((item, k) => (
                    <div key={k} className="rounded-lg px-3 py-2.5" style={{ backgroundColor: c.soft, boxShadow: `inset 0 0 0 1px ${c.line}` }}>
                      <dt className="flex items-center gap-1.5 font-semibold text-[12px]" style={{ color: c.accent }}>
                        <span className="w-1 h-1 rounded-full flex-shrink-0" style={{ backgroundColor: c.accent }} />
                        {item.term}
                      </dt>
                      <dd className="mt-0.5 text-[12px] leading-[1.6]">{item.text.charAt(0).toUpperCase() + item.text.slice(1)}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p key={j}>{b.text}</p>
              ))}
            </div>
          </section>
        ))}

        {/* Questions card, as on the live page */}
        <div className="relative mt-7 rounded-2xl overflow-hidden px-4 py-4" style={{ backgroundColor: c.band }}>
          <div className="absolute inset-0 pointer-events-none" aria-hidden="true"
            style={{ background: "radial-gradient(ellipse 60% 120% at 100% 0%, rgba(255,255,255,0.16), rgba(255,255,255,0) 60%)" }} />
          <p className="relative lgp-serif italic text-[12px]" style={{ color: theme.pop }}>Still have questions?</p>
          <p className="relative lgp-serif text-[17px] leading-tight mt-0.5" style={{ color: "#FFFDF8" }}>We're happy to walk you through it.</p>
          <span className="relative inline-flex mt-3 rounded-full px-3 py-1.5 text-[10.5px] font-bold" style={{ backgroundColor: "#ffffff", color: theme.band }}>
            Message us on Viber
          </span>
        </div>
      </div>
    </div>
  )
}

// The admin Legal tabs use short ids; map them to the customer page names.
export const LEGAL_PAGE_FOR_TAB = { terms: "terms", privacy: "privacy", ordering: "ordering-fulfillment", cookie: "cookie-policy" }
export const LEGAL_POLICY_COLORS = Object.fromEntries(POLICIES.map(p => [p.page, { band: p.band, accent: p.accent, soft: p.soft, line: p.line, night: p.night }]))

export default function LegalLayout({ storageKey, fallback, currentPage, onNavigate, onBack }) {
  const { isDark } = useTheme()
  const doc = useLegalDoc(storageKey, fallback)
  const [activeIdx, setActiveIdx] = useState(0)
  const [progress, setProgress] = useState(0)
  const sectionRefs = useRef([])

  useEffect(loadSerifFont, [])
  useEffect(() => { window.scrollTo(0, 0) }, [currentPage])

  const sections = doc.sections.map((s, i) => ({ ...splitTitle(s.title, i), blocks: parseContent(s.content) }))
  const theme = POLICIES.find(p => p.page === currentPage) || POLICIES[0]
  const others = POLICIES.filter(p => p.page !== theme.page)

  // Track which section is being read (the last heading that has passed a line
  // just under the top bar) and how far down the page the reader is.
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const nodes = sectionRefs.current
      let current = 0
      for (let i = 0; i < nodes.length; i++) {
        if (nodes[i] && nodes[i].getBoundingClientRect().top <= 160) current = i
      }
      const max = document.documentElement.scrollHeight - window.innerHeight
      const atBottom = window.scrollY >= max - 4
      setActiveIdx(atBottom ? Math.max(0, nodes.filter(Boolean).length - 1) : current)
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0)
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [doc])

  const jumpTo = i => {
    const node = sectionRefs.current[i]
    if (!node) return
    const top = node.getBoundingClientRect().top + window.scrollY - 88
    window.scrollTo({ top, behavior: "smooth" })
  }

  const go = page => {
    if (onNavigate) onNavigate(page)
  }

  // Palette: neutrals plus the current policy's colors.
  const c = isDark ? {
    page: "#0f172a", bar: "#0f172a", ink: "#f1f5f9", body: "#cbd5e1", muted: "#8f9bb0", raised: "rgba(255,255,255,0.06)",
    band: theme.deep, accent: theme.night, soft: alpha(theme.night, 0.07), line: alpha(theme.night, 0.2), badge: theme.band,
  } : {
    page: "#ffffff", bar: "#ffffff", ink: "#1a221d", body: "#3f4944", muted: "#6b756f", raised: "#ffffff",
    band: theme.band, accent: theme.accent, soft: theme.soft, line: theme.line, badge: theme.accent,
  }
  const logoStyle = isDark ? { filter: "brightness(0) invert(1)" } : {}
  const [titleLead, titleLast] = splitLastWord(doc.docTitle)
  // Skip the intro when it only repeats the first section word for word.
  const showNotice = Boolean(doc.notice) && String(doc.notice).trim() !== String(doc.sections[0]?.content || "").trim()
  const words = [doc.notice, ...doc.sections.map(s => s.content)].join(" ").split(/\s+/).filter(Boolean).length
  const minutes = Math.max(1, Math.round(words / 220))
  const year = new Date().getFullYear()

  const chips = [
    doc.effectiveDate && { k: "Effective", v: doc.effectiveDate, d: "M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" },
    doc.lastUpdated && { k: "Updated", v: doc.lastUpdated, d: "M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" },
    { k: `${sections.length} sections`, v: `${minutes} min read`, d: "M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" },
  ].filter(Boolean)

  return (
    <div className="lg-page min-h-screen" style={{ backgroundColor: c.page, color: c.body }}>
      <style>{`
        .lg-serif{font-family:${SERIF_FONT};font-optical-sizing:auto;letter-spacing:-0.012em}
        .lg-rise{animation:lgRise .6s cubic-bezier(.2,.7,.2,1) both}
        @keyframes lgRise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
        .lg-bloom{transform:rotate(4deg);transform-origin:50% 70%;animation:lgBloom .9s cubic-bezier(.2,.7,.2,1) .15s both}
        @keyframes lgBloom{from{opacity:0;transform:translateY(28px) rotate(8deg)}to{opacity:1;transform:rotate(4deg)}}
        .lg-num{font-variant-numeric:tabular-nums}
        .lg-tab,.lg-toc-btn,.lg-back,.lg-cta{transition:background-color .18s ease,color .18s ease,box-shadow .18s ease,transform .18s ease}
        .lg-tab:hover{background-color:rgba(255,255,255,.2) !important}
        .lg-cta:hover{transform:translateY(-1px)}
        .lg-card{transition:transform .25s cubic-bezier(.2,.7,.2,1),box-shadow .25s ease}
        .lg-card:hover{transform:translateY(-4px);box-shadow:0 18px 34px -16px rgba(0,0,0,.45)}
        .lg-card-img{transform:rotate(7deg);transform-origin:50% 100%;transition:transform .35s cubic-bezier(.2,.7,.2,1)}
        .lg-card:hover .lg-card-img{transform:rotate(2deg) translateY(-8px)}
        .lg-card:hover .lg-card-arrow{transform:translateX(3px)}
        .lg-card-arrow{transition:transform .2s ease}
        @media (prefers-reduced-motion: reduce){ .lg-rise,.lg-bloom{animation:none} .lg-card,.lg-card-img{transition:none} }
        .lg-home{transition:filter .15s ease,transform .15s ease}
        .lg-home:hover{filter:brightness(1.08);transform:translateY(-1px)}
      `}</style>

      {/* Top bar with a reading progress line in the policy's color */}
      <div className="lg-noprint sticky top-0 z-30" style={{ backgroundColor: c.bar, boxShadow: `0 1px 0 ${c.line}` }}>
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack || (() => window.history.back())}
            className="lg-back flex items-center gap-1.5 text-sm font-semibold rounded-full pl-2 pr-3.5 py-1.5"
            style={{ color: c.accent }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = c.soft }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = "transparent" }}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>
          <button type="button" onClick={() => go("home")} aria-label="Esting's home" className="flex items-center">
            <img src={estingsLogo} alt="Esting's" className="h-7" style={logoStyle} />
          </button>
          <button
            type="button"
            onClick={() => go("home")}
            className="lg-home flex items-center gap-1.5 text-sm font-semibold rounded-full pl-3 pr-3.5 py-1.5 text-white"
            style={{ backgroundColor: theme.band, boxShadow: isDark ? `inset 0 0 0 1px ${alpha(theme.night, 0.35)}` : "none" }}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955a1.126 1.126 0 011.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
            </svg>
            <span className="sm:hidden">Home</span>
            <span className="hidden sm:inline">Back to Esting's</span>
          </button>
        </div>
        <div className="absolute left-0 bottom-0 h-[3px]" style={{ width: `${progress * 100}%`, backgroundColor: c.accent, transition: "width .12s linear" }} />
      </div>

      {/* Hero band in the policy's color, with its bouquet */}
      <header className="lg-hero relative overflow-hidden" style={{ backgroundColor: c.band }}>
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true"
          style={{ background: `radial-gradient(ellipse 34% 62% at 71% 46%, rgba(255,255,255,0.18), rgba(255,255,255,0) 72%), linear-gradient(180deg, rgba(0,0,0,0) 40%, ${alpha(theme.deep, 0.55)} 100%)` }} />
        <div className="relative max-w-6xl mx-auto px-5 sm:px-8 pt-8 sm:pt-10 pb-20 sm:pb-24 md:min-h-[430px] md:grid md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] md:gap-6 md:items-center">
          <div className="lg-rise">
            <nav className="lg-noprint flex flex-wrap gap-1.5 mb-10 sm:mb-12" aria-label="Policies">
              {POLICIES.map(p => {
                const on = p.page === theme.page
                return (
                  <button
                    key={p.page}
                    type="button"
                    onClick={() => { if (!on) go(p.page) }}
                    aria-current={on ? "page" : undefined}
                    className={`${on ? "" : "lg-tab"} flex items-center gap-1.5 text-[12.5px] font-semibold px-3.5 py-1.5 rounded-full`}
                    style={on
                      ? { backgroundColor: "#ffffff", color: theme.band }
                      : { backgroundColor: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.88)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.2)" }}
                  >
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: on ? theme.band : p.pop }} />
                    {p.short}
                  </button>
                )
              })}
            </nav>

            <p className="lg-serif italic text-[17px] mb-3" style={{ color: theme.pop }}>{doc.docSubtitle}</p>
            <h1 className="lg-serif text-[42px] sm:text-[58px] lg:text-[66px] font-medium leading-[1.02] max-w-[14ch]" style={{ color: "#FFFDF8" }}>
              {titleLead}
              {titleLast && <em className="font-normal" style={{ color: theme.pop }}>{titleLast}</em>}
            </h1>

            <div className="flex flex-wrap gap-2 mt-8">
              {chips.map(ch => (
                <span key={ch.k} className="inline-flex items-center gap-2 text-[12.5px] rounded-full pl-2.5 pr-3.5 py-1.5"
                  style={{ backgroundColor: "rgba(255,255,255,0.12)", color: "rgba(255,255,255,0.92)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.14)" }}>
                  <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke={theme.pop} strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d={ch.d} />
                  </svg>
                  <span className="font-semibold">{ch.k}</span>
                  <span style={{ color: "rgba(255,255,255,0.72)" }}>{ch.v}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="hidden md:flex items-center justify-center" aria-hidden="true">
            <img src={theme.img} alt="" className="lg-bloom h-[290px] lg:h-[330px] w-auto max-w-full object-contain pointer-events-none select-none"
              style={{ filter: "drop-shadow(0 26px 28px rgba(0,0,0,0.38))" }} draggable={false} />
          </div>
        </div>

        {/* Soft curved edge into the page */}
        <svg className="lg-wave absolute -bottom-px left-0 w-full h-[34px] sm:h-[52px]" viewBox="0 0 1440 52" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 52h1440V20c-180 20-420 30-720 22C420 34 200 6 0 26z" fill={c.page} />
        </svg>
      </header>

      <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-8 sm:pt-10 pb-20 lg:grid lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-14">

        {/* Contents: sticky on desktop */}
        <aside className="lg-noprint hidden lg:block">
          <nav className="sticky top-[92px] rounded-2xl p-4 lg-rise max-h-[calc(100vh-112px)] overflow-y-auto"
            style={{ backgroundColor: c.soft, boxShadow: `inset 0 0 0 1px ${c.line}`, animationDelay: ".1s" }} aria-label="Contents">
            <div className="flex items-center justify-between px-1 mb-2.5">
              <p className="text-[11.5px] font-bold uppercase tracking-[0.14em]" style={{ color: c.accent }}>In this policy</p>
              <span className="lg-num text-[11.5px] font-semibold" style={{ color: c.muted }}>{Math.min(activeIdx + 1, sections.length)}/{sections.length}</span>
            </div>
            <div className="h-1 rounded-full mx-1 mb-3 overflow-hidden" style={{ backgroundColor: c.line }}>
              <div className="h-full rounded-full" style={{ width: `${progress * 100}%`, backgroundColor: c.accent, transition: "width .12s linear" }} />
            </div>
            <ol className="space-y-0.5">
              {sections.map((s, i) => {
                const on = activeIdx === i
                return (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => jumpTo(i)}
                      className="lg-toc-btn flex items-start gap-2.5 text-left text-[13.5px] leading-snug w-full rounded-xl px-2 py-2"
                      style={{ color: on ? c.ink : c.body, fontWeight: on ? 600 : 400, backgroundColor: on ? c.raised : "transparent", boxShadow: on && !isDark ? "0 1px 3px rgba(0,0,0,0.06)" : "none" }}
                    >
                      <span className="lg-num w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-[11px] font-bold"
                        style={on
                          ? { backgroundColor: c.badge, color: "#ffffff" }
                          : { color: c.accent, boxShadow: `inset 0 0 0 1px ${c.line}` }}>
                        {s.num}
                      </span>
                      <span className="pt-0.5">{s.title}</span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </nav>
        </aside>

        <main className="min-w-0">
          {/* Contents: jump list on small screens */}
          <details className="lg-noprint lg:hidden mb-10 rounded-2xl overflow-hidden" style={{ backgroundColor: c.soft, boxShadow: `inset 0 0 0 1px ${c.line}` }}>
            <summary className="cursor-pointer select-none px-4 py-3.5 text-sm font-bold flex items-center justify-between" style={{ color: c.accent }}>
              In this policy
              <span className="text-xs font-semibold" style={{ color: c.muted }}>{sections.length} sections</span>
            </summary>
            <ol className="px-3 pb-3 space-y-0.5">
              {sections.map((s, i) => (
                <li key={i}>
                  <button type="button" onClick={() => jumpTo(i)} className="flex items-start gap-2.5 text-left text-sm w-full px-1 py-1.5" style={{ color: c.body }}>
                    <span className="lg-num w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-[11px] font-bold" style={{ color: c.accent, boxShadow: `inset 0 0 0 1px ${c.line}` }}>{s.num}</span>
                    <span className="pt-0.5">{s.title}</span>
                  </button>
                </li>
              ))}
            </ol>
          </details>

          <article className="max-w-[70ch]">
            {showNotice && (
              <div className="lg-rise relative rounded-2xl pl-6 pr-6 sm:pl-8 sm:pr-8 py-6 mb-14 overflow-hidden" style={{ backgroundColor: c.soft, animationDelay: ".12s" }}>
                <span className="absolute left-0 top-0 bottom-0 w-1.5" style={{ backgroundColor: c.accent }} />
                <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] mb-2.5" style={{ color: c.accent }}>In short</p>
                <p className="lg-serif text-[19px] sm:text-[21px] leading-[1.55]" style={{ color: c.ink }}>{doc.notice}</p>
              </div>
            )}

            {sections.map((s, i) => (
              <section
                key={i}
                ref={el => { sectionRefs.current[i] = el }}
                data-idx={i}
                className="lg-rise"
                style={{ animationDelay: `${Math.min(0.16 + i * 0.05, 0.42)}s`, paddingTop: i === 0 ? 0 : 40, marginTop: i === 0 ? 0 : 40, borderTop: i === 0 ? "none" : `1px solid ${c.line}` }}
              >
                <h2 className="flex items-start gap-4 mb-5">
                  <span className="lg-num lg-serif w-11 h-11 rounded-full flex-shrink-0 flex items-center justify-center text-[18px] font-semibold"
                    style={{ backgroundColor: c.badge, color: "#ffffff" }}>
                    {s.num}
                  </span>
                  <span className="lg-serif text-[24px] sm:text-[28px] font-medium leading-tight pt-1" style={{ color: c.ink }}>{s.title}</span>
                </h2>
                <div className="space-y-4 text-[15.5px] leading-[1.8] sm:pl-[60px]">
                  {s.blocks.map((b, j) => b.type === "list" ? (
                    <dl key={j} className="grid sm:grid-cols-2 gap-3">
                      {b.items.map((item, k) => (
                        <div key={k} className="rounded-xl px-4 py-3.5" style={{ backgroundColor: c.soft, boxShadow: `inset 0 0 0 1px ${c.line}` }}>
                          <dt className="flex items-center gap-2 font-semibold text-[14.5px]" style={{ color: c.accent }}>
                            <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: c.accent }} />
                            {item.term}
                          </dt>
                          <dd className="mt-1 text-[14.5px] leading-[1.7]">{item.text.charAt(0).toUpperCase() + item.text.slice(1)}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p key={j}>{b.text}</p>
                  ))}
                </div>
              </section>
            ))}
          </article>

          {/* Questions: a colored card that points to a real person */}
          <div className="lg-noprint relative mt-16 rounded-3xl overflow-hidden" style={{ backgroundColor: c.band }}>
            <div className="absolute inset-0 pointer-events-none" aria-hidden="true"
              style={{ background: "radial-gradient(ellipse 60% 120% at 100% 0%, rgba(255,255,255,0.16), rgba(255,255,255,0) 60%)" }} />
            <div className="relative px-6 sm:px-9 py-8 sm:py-9 flex flex-col md:flex-row md:items-center gap-6 md:justify-between">
              <div className="max-w-md">
                <p className="lg-serif italic text-[16px] mb-1.5" style={{ color: theme.pop }}>Still have questions?</p>
                <p className="lg-serif text-[26px] sm:text-[30px] leading-tight text-balance" style={{ color: "#FFFDF8" }}>We're happy to walk you through it.</p>
                <p className="text-sm mt-2.5 leading-relaxed" style={{ color: "rgba(255,255,255,0.78)" }}>
                  Our team replies fastest on Viber at{" "}
                  <a href={`tel:${VIBER_INTL}`} className="font-semibold whitespace-nowrap underline underline-offset-4" style={{ color: "#ffffff" }}>{VIBER_DISPLAY}</a>.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 md:grid-cols-1 gap-2.5 md:min-w-[232px]">
                <a href={VIBER_URL} className="lg-cta inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-bold no-underline"
                  style={{ backgroundColor: "#ffffff", color: theme.band }}>
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="#7360F2" aria-hidden="true">
                    <path d="M12 2C6.9 2 3 5.4 3 10.1c0 2.6 1.2 4.9 3.2 6.4V21l3.6-2.1c.7.1 1.4.2 2.2.2 5.1 0 9-3.4 9-8.1S17.1 2 12 2zm4.6 11.2c-.2.6-1.2 1.1-1.7 1.1-.4 0-.9.2-3-.7-2.5-1.1-4-3.6-4.1-3.8-.1-.2-1-1.3-1-2.5s.6-1.7.9-2c.2-.2.5-.3.6-.3h.5c.2 0 .4 0 .6.4l.8 1.9c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.5 1.9 1 .9 1.9 1.2 2.2 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.8.9c.3.1.4.2.5.3.1.2.1.6-.1 1.2z" />
                  </svg>
                  Message us on Viber
                </a>
                <button type="button" onClick={() => go("contact")} className="lg-cta rounded-full px-5 py-3 text-sm font-bold"
                  style={{ color: "#ffffff", boxShadow: "inset 0 0 0 1.5px rgba(255,255,255,0.55)" }}>
                  Contact page
                </button>
              </div>
            </div>
          </div>

          {/* Other policies, each in its own color */}
          <nav className="lg-noprint mt-16" aria-label="Other policies">
            <h3 className="lg-serif text-[26px] sm:text-[28px] font-medium mb-5" style={{ color: c.ink }}>
              Our other <em className="font-normal" style={{ color: c.accent }}>policies</em>
            </h3>
            <div className="grid sm:grid-cols-3 gap-4">
              {others.map(p => (
                <button
                  key={p.page}
                  type="button"
                  onClick={() => go(p.page)}
                  className="lg-card relative overflow-hidden rounded-2xl text-left p-5 pr-[92px] min-h-[190px] flex flex-col"
                  style={{ backgroundColor: isDark ? p.deep : p.band }}
                >
                  <span className="absolute inset-0 pointer-events-none" aria-hidden="true"
                    style={{ background: "radial-gradient(circle at 90% 85%, rgba(255,255,255,0.2), rgba(255,255,255,0) 55%)" }} />
                  <img src={p.img} alt="" className="lg-card-img absolute -right-3 -bottom-10 h-[200px] w-auto max-w-none pointer-events-none select-none"
                    style={{ filter: "drop-shadow(0 10px 12px rgba(0,0,0,0.3))" }} draggable={false} />
                  <span className="relative text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: p.pop }}>{p.short}</span>
                  <span className="relative lg-serif block text-[21px] leading-tight mt-2" style={{ color: "#FFFDF8" }}>{p.label}</span>
                  <span className="relative block text-[13px] mt-1.5 leading-snug" style={{ color: "rgba(255,255,255,0.78)" }}>{p.blurb}</span>
                  <span className="relative mt-auto pt-4 inline-flex items-center gap-1.5 text-[12.5px] font-bold" style={{ color: "#ffffff" }}>
                    Read policy
                    <svg className="lg-card-arrow w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                    </svg>
                  </span>
                </button>
              ))}
            </div>
          </nav>
        </main>
      </div>

      <footer style={{ backgroundColor: c.soft, boxShadow: `inset 0 1px 0 ${c.line}` }}>
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <img src={estingsLogo} alt="Esting's" className="h-5" style={logoStyle} />
          <p className="text-xs" style={{ color: c.muted }}>© {year} Esting's Flowers International Inc. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
