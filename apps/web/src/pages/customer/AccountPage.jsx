import { useState, useRef, useEffect } from "react"
import { useTheme } from "../../context/ThemeContext"
import { useAuth } from "../../context/AuthContext"
import Footer from "../../components/Footer"

import { api } from "../../services/api.js"
import { API_BASE } from "../../config/api.js"
import { regions, getProvinces } from "../../utils/philippines"
import { SERIF_FONT, loadSerifFont } from "../../utils/serifFont"
import { VIBER_DISPLAY, VIBER_URL, openSiteChat } from "../../utils/shopContact"
import { prepareAvatarFile } from "../../utils/avatarImage"
import pageBg5 from "../../assets/PageBG5.webp"
import SkeletonImage, { ensureSkeletonStyles } from "../../components/SkeletonImage"
import rosesEucalyptus from "../../assets/decor/roses-eucalyptus.webp"
import tulipsOrange from "../../assets/decor/tulips-orange.webp"
import blossomsPink from "../../assets/decor/blossoms-pink.webp"
import tulipsPink from "../../assets/decor/tulips-pink.webp"
import tulipsMixed from "../../assets/decor/tulips-mixed.webp"
import rosesPurple from "../../assets/decor/roses-purple.webp"
import Orders from "./Orders"

const G   = "#2E8B34"
const DG  = "#0C573E"

// Icon paths (Heroicons outline) for each part of the account.
const ICONS = {
  overview: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6",
  orders:   "M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z",
  details:  "M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z",
  address:  "M15 10.5a3 3 0 11-6 0 3 3 0 016 0z M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z",
  password: "M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z",
  settings: "M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75",
  wishlist: "M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z",
  logout:   "M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9",
  arrow:    "M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3",
  plus:     "M12 4.5v15m7.5-7.5h-15",
  check:    "M4.5 12.75l6 6 9-13.5",
  camera:   "M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z",
  mail:     "M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75",
  phone:    "M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3",
  tag:      "M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z M6 6h.008v.008H6V6z",
  truck:    "M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12",
  shield:   "M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z",
  warn:     "M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z",
  trash:    "M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0",
  chat:     "M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z",
}

// Each part of the account has its own flower color, used for its menu item,
// its panel header and its accents. Buttons stay brand green everywhere.
const SECTIONS = {
  overview: { label: "Overview",         short: "Overview",    eyebrow: "Your account",          light: { c: "#0C573E", tint: "#E9F4EC", line: "#CFE6D6" }, dark: { c: "#6fcf8a", tint: "rgba(111,207,138,0.09)", line: "rgba(111,207,138,0.22)" } },
  orders:   { label: "My Orders",        short: "Orders",      eyebrow: "From our shop to you",  light: { c: "#B45309", tint: "#FDF3E1", line: "#F6DDB0" }, dark: { c: "#fbbf24", tint: "rgba(251,191,36,0.08)",  line: "rgba(251,191,36,0.22)" } },
  details:  { label: "Personal Details", short: "Details",     eyebrow: "About you",             light: { c: "#BE185D", tint: "#FCEBF2", line: "#F6CADC" }, dark: { c: "#f472b6", tint: "rgba(244,114,182,0.09)", line: "rgba(244,114,182,0.24)" } },
  address:  { label: "Address Book",     short: "Addresses",   eyebrow: "Where we deliver",      light: { c: "#0F766E", tint: "#E1F4F1", line: "#BDE5DE" }, dark: { c: "#2dd4bf", tint: "rgba(45,212,191,0.08)",  line: "rgba(45,212,191,0.22)" } },
  password: { label: "Change Password",  short: "Password",    eyebrow: "Keep it safe",          light: { c: "#C2410C", tint: "#FDEEE4", line: "#F8D3BC" }, dark: { c: "#fb923c", tint: "rgba(251,146,60,0.09)",  line: "rgba(251,146,60,0.24)" } },
  settings: { label: "Preferences",      short: "Preferences", eyebrow: "How we reach you",      light: { c: "#6D4FC2", tint: "#F0ECFB", line: "#DCD2F5" }, dark: { c: "#a78bfa", tint: "rgba(167,139,250,0.10)", line: "rgba(167,139,250,0.26)" } },
  wishlist: { label: "Wishlist",         short: "Wishlist",    eyebrow: "Saved for later",       light: { c: "#C0263C", tint: "#FDECEE", line: "#F7CCD3" }, dark: { c: "#fb7185", tint: "rgba(251,113,133,0.09)", line: "rgba(251,113,133,0.24)" } },
}
const MENU_ITEMS = ["overview", "orders", "details", "address", "password", "settings"]

const tone = (id, isDark) => SECTIONS[id][isDark ? "dark" : "light"]

// Neutral colors shared by every panel.
const pal = isDark => isDark ? {
  page: "#0f172a", card: "#131d30", cardBdr: "#22304a", ink: "#f1f5f9", body: "#cbd5e1", muted: "#8f9bb0", faint: "#64738b",
  field: "#0f172a", fieldBdr: "#2c3b56", fieldRO: "#18233a", rule: "#22304a", soft: "#18233a",
} : {
  page: "#ffffff", card: "#ffffff", cardBdr: "#E8ECE8", ink: "#15231b", body: "#3f4a44", muted: "#69736d", faint: "#9aa39d",
  field: "#ffffff", fieldBdr: "#DCE3DD", fieldRO: "#F5F7F5", rule: "#EDF0ED", soft: "#F7F9F7",
}

// ── Shared building blocks ───────────────────────────────────────────────────
function Icon({ d, className = "w-4 h-4", strokeWidth = 1.8, style }) {
  return (
    <svg className={className} style={style} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={strokeWidth} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d={d}/>
    </svg>
  )
}

// A real flower photo for each section, picked to match its color.
const SECTION_PHOTOS = {
  overview: rosesEucalyptus,
  orders:   tulipsOrange,
  details:  blossomsPink,
  address:  tulipsPink,
  password: tulipsMixed,
  settings: rosesPurple,
  wishlist: blossomsPink,
}

function Avatar({ user, size = 64, ring, fontSize = 22 }) {
  const url = user?.profilePictureUrl || user?.profile_picture_url
  const initials = `${user?.firstName?.[0] || ""}${user?.lastName?.[0] || ""}`.toUpperCase() || "U"
  return (
    <div className="rounded-full flex items-center justify-center font-semibold flex-shrink-0 overflow-hidden acc-serif"
      style={{ width: size, height: size, fontSize, background: url ? "transparent" : "#F6CEDB", color: DG, boxShadow: ring ? `0 0 0 4px ${ring}` : "none" }}>
      {url ? <img src={url} alt="Profile" className="w-full h-full object-cover"/> : initials}
    </div>
  )
}

function PanelShell({ id, isDark, title, description, action, children }) {
  const t = tone(id, isDark), p = pal(isDark), s = SECTIONS[id]
  return (
    <section className="rounded-[22px] overflow-hidden"
      style={{ backgroundColor: p.card, border: `1px solid ${p.cardBdr}`, boxShadow: isDark ? "none" : "0 1px 2px rgba(16,24,20,0.04), 0 12px 32px -18px rgba(16,24,20,0.16)" }}>
      <header className="relative overflow-hidden" style={{ backgroundColor: t.tint, borderBottom: `1px solid ${t.line}` }}>
        {/* Section flowers: a strip on top on phones, fading in from the right on larger screens */}
        <div className="acc-photo-top sm:hidden h-[92px]" aria-hidden="true">
          <img src={SECTION_PHOTOS[id]} alt="" className="w-full h-full object-cover" draggable={false} style={{ opacity: isDark ? 0.8 : 1 }}/>
        </div>
        <div className="acc-photo-side hidden sm:block absolute inset-y-0 right-0 w-[44%] max-w-[420px] pointer-events-none" aria-hidden="true">
          <img src={SECTION_PHOTOS[id]} alt="" className="w-full h-full object-cover" draggable={false} style={{ opacity: isDark ? 0.8 : 1 }}/>
        </div>
        <div className="relative px-5 sm:px-8 pt-3 sm:pt-7 pb-5 sm:pb-6 sm:pr-[46%] lg:pr-[40%]">
          <p className="flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-[0.14em] mb-2" style={{ color: t.c }}>
            <Icon d={ICONS[id]} className="w-4 h-4" strokeWidth={2}/>
            {s.eyebrow}
          </p>
          <h2 className="acc-serif text-[27px] sm:text-[32px] font-medium leading-[1.08]" style={{ color: p.ink }}>{title}</h2>
          {description && <p className="text-[14px] leading-relaxed mt-1.5 max-w-xl" style={{ color: p.body }}>{description}</p>}
          {action && <div className="mt-4">{action}</div>}
        </div>
      </header>
      <div className="px-5 sm:px-8 py-6 sm:py-8">{children}</div>
    </section>
  )
}

// Small uppercase heading inside a panel, with a short colored rule.
function SubHeading({ children, color, isDark, className = "" }) {
  const p = pal(isDark)
  return (
    <div className={`flex items-center gap-3 mb-4 ${className}`}>
      <span className="text-[11.5px] font-bold uppercase tracking-[0.14em] whitespace-nowrap" style={{ color: color || p.muted }}>{children}</span>
      <span className="h-px flex-1" style={{ backgroundColor: p.rule }}/>
    </div>
  )
}

const focusOn  = e => { e.target.style.borderColor = G; e.target.style.boxShadow = "0 0 0 3px rgba(46,139,52,0.16)" }
const focusOff = bdr => e => { e.target.style.borderColor = bdr; e.target.style.boxShadow = "none" }

function Field({ label, type = "text", value, onChange, placeholder, readOnly, isDark, autoFocus }) {
  const p = pal(isDark)
  const bg  = readOnly ? p.fieldRO : p.field
  const bdr = readOnly ? p.fieldRO : p.fieldBdr
  return (
    <div>
      <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: p.muted }}>{label}</label>
      <input type={type} value={value} onChange={onChange} placeholder={placeholder} readOnly={readOnly} autoFocus={autoFocus}
        className="w-full px-3.5 py-2.5 text-[14.5px] rounded-xl border outline-none transition-all"
        style={{ borderColor: bdr, backgroundColor: bg, color: p.ink, cursor: readOnly ? "default" : "text" }}
        onFocus={e => { if (!readOnly) focusOn(e) }}
        onBlur={focusOff(bdr)}/>
    </div>
  )
}

function SelectField({ label, value, onChange, disabled, children, required, isDark }) {
  const p = pal(isDark)
  return (
    <div>
      <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: p.muted }}>
        {label}{required && " *"}
      </label>
      <select value={value} onChange={onChange} disabled={disabled}
        className="w-full pl-3 pr-8 py-2.5 text-[14.5px] rounded-xl border outline-none transition-all appearance-auto disabled:opacity-50"
        style={{ borderColor: p.fieldBdr, backgroundColor: p.field, color: p.ink }}
        onFocus={e => { if (!disabled) focusOn(e) }}
        onBlur={focusOff(p.fieldBdr)}>
        {children}
      </select>
    </div>
  )
}

function PrimaryBtn({ children, onClick, type = "button", disabled, icon, className = "" }) {
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      className={`acc-btn acc-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      style={{ backgroundColor: DG }}>
      {icon && <Icon d={icon} className="w-4 h-4" strokeWidth={2.2}/>}
      {children}
    </button>
  )
}

function GhostBtn({ children, onClick, isDark, type = "button", disabled, className = "" }) {
  const p = pal(isDark)
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl border transition-colors disabled:opacity-50 ${className}`}
      style={{ borderColor: p.fieldBdr, color: p.body, backgroundColor: "transparent" }}
      onMouseEnter={e => { e.currentTarget.style.backgroundColor = p.soft }}
      onMouseLeave={e => { e.currentTarget.style.backgroundColor = "transparent" }}>
      {children}
    </button>
  )
}

function Toggle({ checked, onClick, color, isDark, label }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={onClick}
      className="relative flex-shrink-0 w-12 h-7 rounded-full transition-colors duration-200"
      style={{ backgroundColor: checked ? color : (isDark ? "#334155" : "#D5DBD6") }}>
      <span className="absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-all duration-200 flex items-center justify-center"
        style={{ left: checked ? "24px" : "4px" }}>
        {checked && <Icon d={ICONS.check} className="w-3 h-3" strokeWidth={3} style={{ color }}/>}
      </span>
    </button>
  )
}

function Notice({ kind = "info", isDark, children, className = "" }) {
  const k = {
    info:    isDark ? { bg: "rgba(111,207,138,0.10)", bd: "rgba(111,207,138,0.25)", c: "#86efac", d: ICONS.check } : { bg: "#EEF7F0", bd: "#CFE6D6", c: DG, d: ICONS.check },
    warn:    isDark ? { bg: "rgba(251,191,36,0.10)",  bd: "rgba(251,191,36,0.28)",  c: "#fbbf24", d: ICONS.warn }  : { bg: "#FFF8E6", bd: "#F8E0A6", c: "#92400E", d: ICONS.warn },
    error:   isDark ? { bg: "rgba(248,113,113,0.10)", bd: "rgba(248,113,113,0.28)", c: "#fca5a5", d: ICONS.warn }  : { bg: "#FEF1F1", bd: "#FBCFCF", c: "#B42318", d: ICONS.warn },
  }[kind]
  return (
    <div className={`flex items-start gap-2.5 px-4 py-3 rounded-xl text-[13px] leading-relaxed ${className}`}
      style={{ backgroundColor: k.bg, border: `1px solid ${k.bd}`, color: k.c }}>
      <Icon d={k.d} className="w-4 h-4 flex-shrink-0 mt-0.5" strokeWidth={2}/>
      <div>{children}</div>
    </div>
  )
}

function EmptyState({ id, isDark, title, text, action }) {
  const t = tone(id, isDark), p = pal(isDark)
  return (
    <div className="flex flex-col items-center text-center py-10 px-4 rounded-2xl" style={{ backgroundColor: t.tint, border: `1px dashed ${t.line}` }}>
      <img src={SECTION_PHOTOS[id]} alt="" className="w-16 h-16 rounded-full object-cover mb-3" draggable={false}
        style={{ boxShadow: `0 0 0 4px ${isDark ? "#131d30" : "#ffffff"}, 0 0 0 5px ${t.line}` }}/>
      <p className="acc-serif text-[20px] font-medium" style={{ color: p.ink }}>{title}</p>
      <p className="text-[13.5px] mt-1 max-w-xs" style={{ color: p.body }}>{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

function useToast() {
  const [toast, setToast] = useState(null)
  const show = msg => { setToast(msg); setTimeout(() => setToast(null), 3000) }
  return [toast, show]
}

function Toast({ message }) {
  if (!message) return null
  return (
    <div className="fixed bottom-6 right-6 left-6 sm:left-auto z-[9998] flex items-center gap-3 pl-3 pr-5 py-3 rounded-2xl shadow-xl text-white text-sm font-medium"
      style={{ backgroundColor: DG, animation: "fadeUp 0.3s ease both" }}>
      <span className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: "#F6CEDB", color: DG }}>
        <Icon d={ICONS.check} className="w-4 h-4" strokeWidth={2.6}/>
      </span>
      {message}
    </div>
  )
}

// ── OverviewPanel ─────────────────────────────────────────────────────────────
const SHORTCUTS = [
  { id: "orders",   text: "Track deliveries and see past bouquets." },
  { id: "wishlist", text: "The flowers you saved for later.", page: "wishlist" },
  { id: "details",  text: "Your name, email, phone and photo." },
  { id: "address",  text: "Saved addresses for a faster checkout." },
  { id: "password", text: "Update your password with an email code." },
  { id: "settings", text: "Choose which updates you receive." },
]

function OverviewPanel({ user, setPanel, isDark, showToast, onNavigate }) {
  const { logout } = useAuth()
  const [showDelete, setShowDelete] = useState(false)
  const [deletePassword, setDeletePassword] = useState("")
  const [deleteConfirmName, setDeleteConfirmName] = useState("")
  const [deleteError, setDeleteError] = useState("")
  const [deleting, setDeleting] = useState(false)
  const p = pal(isDark)

  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(" ")

  const handleDeleteAccount = async (e) => {
    e.preventDefault()
    if (!deletePassword) { setDeleteError("Please enter your password to confirm."); return }
    if (!deleteConfirmName || deleteConfirmName.trim() !== fullName) {
      setDeleteError(`Please type your full name exactly as "${fullName}" to confirm deletion.`); return }
    setDeleting(true)
    setDeleteError("")
    try {
      await api.deleteAccount(deletePassword, deleteConfirmName.trim())
      showToast("Account deleted successfully.")
      logout()
      onNavigate?.("home")
      window.location.replace("/")
    } catch (err) {
      setDeleteError(err.message || "Failed to delete account.")
    } finally {
      setDeleting(false)
    }
  }

  const dangerInput = {
    borderColor: isDark ? "rgba(248,113,113,0.35)" : "#F6C5C5",
    backgroundColor: isDark ? "#1a1416" : "#ffffff",
    color: isDark ? "#fef2f2" : "#7f1d1d",
  }

  return (
    <PanelShell id="overview" isDark={isDark} title="Account Overview"
      description="Everything about your Esting's account in one place. Pick where you'd like to go.">

      <SubHeading isDark={isDark}>Shortcuts</SubHeading>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {SHORTCUTS.map(item => {
          const t = tone(item.id, isDark)
          return (
            <button key={item.id}
              onClick={() => item.page ? onNavigate?.(item.page) : setPanel(item.id)}
              className="acc-tile group text-left rounded-2xl p-4 sm:p-5 flex flex-col"
              style={{ backgroundColor: t.tint, border: `1px solid ${t.line}`, "--acc": t.c }}>
              <span className="w-full flex items-center justify-between mb-3" style={{ color: t.c }}>
                <Icon d={ICONS[item.id]} className="w-5 h-5" strokeWidth={1.9}/>
                <Icon d={ICONS.arrow} className="acc-tile-arrow w-4 h-4" strokeWidth={2}/>
              </span>
              <span className="acc-serif text-[19px] font-medium leading-tight" style={{ color: p.ink }}>{SECTIONS[item.id].label}</span>
              <span className="text-[13px] leading-snug mt-1" style={{ color: p.body }}>{item.text}</span>
            </button>
          )
        })}
      </div>

      {/* Help */}
      <div className="mt-6 rounded-2xl overflow-hidden flex flex-col sm:flex-row sm:items-center gap-4 p-5 sm:p-6"
        style={{ backgroundColor: isDark ? "rgba(244,114,182,0.08)" : "#FCEBF2", border: `1px solid ${isDark ? "rgba(244,114,182,0.22)" : "#F6CADC"}` }}>
        <div className="flex-1 min-w-0">
          <p className="acc-serif text-[20px] font-medium" style={{ color: p.ink }}>Need a hand with an order?</p>
          <p className="text-[13.5px] mt-1 leading-relaxed" style={{ color: p.body }}>
            Message our florists here on the site, or reach us on Viber at <span className="font-semibold whitespace-nowrap" style={{ color: p.ink }}>{VIBER_DISPLAY}</span>, where we reply fastest.
          </p>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <PrimaryBtn onClick={() => openSiteChat()} icon={ICONS.chat}>Message us</PrimaryBtn>
          <a href={VIBER_URL} className="acc-btn inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white rounded-xl no-underline"
            style={{ backgroundColor: "#7360F2" }}>
            Viber
          </a>
        </div>
      </div>

      {/* Delete account */}
      <div className="mt-8">
        <SubHeading isDark={isDark} color={isDark ? "#fca5a5" : "#B42318"}>Danger zone</SubHeading>
        <div className="p-5 sm:p-6 rounded-2xl" style={{ backgroundColor: isDark ? "rgba(239,68,68,0.07)" : "#FFF4F4", border: `1px solid ${isDark ? "rgba(239,68,68,0.25)" : "#F9D2D2"}` }}>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: isDark ? "rgba(239,68,68,0.16)" : "#FDE2E2", color: isDark ? "#fca5a5" : "#B42318" }}>
                <Icon d={ICONS.trash} className="w-[18px] h-[18px]"/>
              </span>
              <div>
                <p className="text-[15px] font-semibold" style={{ color: isDark ? "#fecaca" : "#7f1d1d" }}>Delete account</p>
                <p className="text-[13px] mt-0.5 leading-relaxed" style={{ color: isDark ? "#f8a5a5" : "#A4343A" }}>
                  Permanently remove your account, orders, and saved data. This action cannot be undone.
                </p>
              </div>
            </div>
            {!showDelete && (
              <button
                onClick={() => setShowDelete(true)}
                className="acc-btn self-start px-4 py-2 text-sm font-semibold text-white rounded-xl flex-shrink-0"
                style={{ backgroundColor: "#dc2626" }}>
                Delete Account
              </button>
            )}
          </div>
          {showDelete && (
            <form onSubmit={handleDeleteAccount} className="mt-5 grid sm:grid-cols-2 gap-3">
              {deleteError && <p className="sm:col-span-2 text-[13px] font-medium" style={{ color: isDark ? "#fca5a5" : "#B42318" }}>{deleteError}</p>}
              <input
                type="password"
                value={deletePassword}
                onChange={(e) => { setDeletePassword(e.target.value); setDeleteError("") }}
                placeholder="Enter your password to confirm"
                className="px-3.5 py-2.5 text-sm rounded-xl border outline-none"
                style={dangerInput}
              />
              <input
                type="text"
                value={deleteConfirmName}
                onChange={(e) => { setDeleteConfirmName(e.target.value); setDeleteError("") }}
                placeholder={`Type your full name "${fullName}" to confirm`}
                className="px-3.5 py-2.5 text-sm rounded-xl border outline-none"
                style={dangerInput}
              />
              <div className="sm:col-span-2 flex gap-2">
                <button type="submit" disabled={deleting} className="acc-btn px-4 py-2.5 text-sm font-semibold text-white rounded-xl disabled:opacity-50" style={{ backgroundColor: "#dc2626" }}>
                  {deleting ? "Deleting..." : "Confirm Delete"}
                </button>
                <button type="button" onClick={() => { setShowDelete(false); setDeletePassword(""); setDeleteConfirmName(""); setDeleteError("") }}
                  className="px-4 py-2.5 text-sm font-semibold rounded-xl border transition-colors"
                  style={{ borderColor: isDark ? "rgba(248,113,113,0.35)" : "#F6C5C5", color: isDark ? "#fca5a5" : "#B42318", backgroundColor: "transparent" }}>
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </PanelShell>
  )
}

// ── OrdersPanel ───────────────────────────────────────────────────────────────
function OrdersPanel({ onNavigate, isDark }) {
  const t = tone("orders", isDark)
  return (
    <PanelShell id="orders" isDark={isDark} title="My Orders" description="Track and manage your recent purchases."
      action={
        <button onClick={() => onNavigate?.("orders")}
          className="acc-btn inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl"
          style={{ color: isDark ? "#1c1305" : "#ffffff", backgroundColor: t.c }}>
          Open order tracker
          <Icon d={ICONS.arrow} className="w-4 h-4" strokeWidth={2.2}/>
        </button>
      }>
      <Orders onNavigate={onNavigate} embedded />
    </PanelShell>
  )
}

// ── DetailsPanel ──────────────────────────────────────────────────────────────
function DetailsPanel({ user, showToast, isDark }) {
  const { updateUserContext } = useAuth()
  const p = pal(isDark), t = tone("details", isDark)

  // Fields whose change forces password re-verification. Only email is present
  // in this panel (username/password live in the Change Password panel).
  const SENSITIVE_KEYS = ["email"]

  const initialForm = {
    firstName: user?.firstName || "",
    lastName:  user?.lastName  || "",
    email:     user?.email     || "",
    phone:     user?.phoneNumber || "",
  }

  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState(initialForm)
  // Snapshot of the last saved values, used to detect sensitive changes.
  const [savedForm, setSavedForm] = useState(initialForm)
  const [savingDetails, setSavingDetails] = useState(false)
  const fileRef = useRef(null)

  // Verification modal state
  const [showVerify, setShowVerify] = useState(false)
  const [verifyPassword, setVerifyPassword] = useState("")
  const [verifyError, setVerifyError] = useState("")
  const [verifying, setVerifying] = useState(false)

  const [avatar, setAvatar] = useState(user?.profilePictureUrl || user?.profile_picture_url || null)
  const [uploadingPic, setUploadingPic] = useState(false)

  useEffect(() => {
    setAvatar(user?.profilePictureUrl || user?.profile_picture_url || null)
  }, [user?.profilePictureUrl, user?.profile_picture_url])

  // Keep form in sync if the user object changes (e.g. after a save).
  useEffect(() => {
    const next = {
      firstName: user?.firstName || "",
      lastName:  user?.lastName  || "",
      email:     user?.email     || "",
      phone:     user?.phoneNumber || "",
    }
    setForm(next)
    setSavedForm(next)
  }, [user?.firstName, user?.lastName, user?.email, user?.phoneNumber])

  // Picking a photo saves it straight away: it is shrunk to a small JPEG first,
  // so large phone photos work, then uploaded and pushed to the navbar and header.
  const handleFileSelect = async (e) => {
    const picked = e.target.files?.[0]
    e.target.value = "" // lets the same file be picked again later
    if (!picked || uploadingPic) return
    let file
    try {
      file = await prepareAvatarFile(picked)
    } catch (err) {
      showToast(err.message)
      return
    }
    const preview = URL.createObjectURL(file)
    setAvatar(preview)
    setUploadingPic(true)
    try {
      const formData = new FormData()
      formData.append("file", file, file.name)
      const res = await api.uploadProfilePicture(formData)
      const url = res?.url || res?.profile_picture_url
      if (!url) throw new Error("The server didn't return the new photo.")
      updateUserContext?.({ profilePictureUrl: url })
      setAvatar(url)
      showToast("Profile photo updated")
    } catch (err) {
      setAvatar(user?.profilePictureUrl || user?.profile_picture_url || null)
      showToast(err?.message ? `Couldn't save your photo. ${err.message}` : "Couldn't save your photo. Please try again.")
    } finally {
      setUploadingPic(false)
      URL.revokeObjectURL(preview)
    }
  }

  const handleRemovePicture = async () => {
    if (!window.confirm("Remove your profile photo?")) return
    setUploadingPic(true)
    try {
      await api.removeProfilePicture()
      updateUserContext?.({ profilePictureUrl: null })
      setAvatar(null)
      showToast("Profile photo removed")
    } catch (err) {
      showToast(err?.message ? `Couldn't remove your photo. ${err.message}` : "Couldn't remove your photo.")
    } finally {
      setUploadingPic(false)
    }
  }

  // True when any sensitive field differs from the last saved value.
  const sensitiveChanged = () =>
    SENSITIVE_KEYS.some(k => (form[k] || "") !== (savedForm[k] || ""))

  // Actual save. Passes the re-entered current password when verifying a
  // sensitive change so the backend can confirm identity before applying it.
  const performSave = async (currentPassword) => {
    const res = await api.updateProfile({
      first_name:  form.firstName,
      last_name:   form.lastName,
      email:       form.email,
      phone_number: form.phone,
      // The server checks this password before it applies an email change.
      current_password: currentPassword || undefined,
    })
    const saved = res?.user
    const next = saved ? {
      firstName: saved.first_name || "",
      lastName:  saved.last_name  || "",
      email:     saved.email      || "",
      phone:     saved.phone_number || "",
    } : { ...form }
    // Push the new details into the signed-in session so the header and navbar update now.
    updateUserContext?.({ firstName: next.firstName, lastName: next.lastName, email: next.email, phoneNumber: next.phone })
    setForm(next)
    setSavedForm(next)
    setEditing(false)
    showToast("Details updated")
  }

  const handleSaveClick = async () => {
    // Sensitive field touched: require password confirmation first.
    if (sensitiveChanged()) {
      setVerifyPassword("")
      setVerifyError("")
      setShowVerify(true)
      return
    }
    // Only non-sensitive fields changed: save directly.
    setSavingDetails(true)
    try {
      await performSave()
    } catch (err) {
      showToast(err.message || "Failed to save details.")
    } finally {
      setSavingDetails(false)
    }
  }

  const handleConfirmVerify = async (e) => {
    e.preventDefault()
    if (!verifyPassword) {
      setVerifyError("Please enter your current password.")
      return
    }
    setVerifying(true)
    setVerifyError("")
    try {
      await performSave(verifyPassword)
      setShowVerify(false)
      setVerifyPassword("")
    } catch (err) {
      setVerifyError(err.message || "Incorrect password or save failed.")
    } finally {
      setVerifying(false)
    }
  }

  const handleCancelEdit = () => {
    setForm({ ...savedForm })
    setEditing(false)
  }

  const hasSavedPhoto = Boolean(user?.profilePictureUrl || user?.profile_picture_url)
  const linkBtn = "text-[13px] font-semibold px-3 py-1.5 rounded-lg transition-colors"

  return (
    <PanelShell id="details" isDark={isDark} title="Personal Details" description="Update your name, email, and contact information."
      action={!editing && <PrimaryBtn onClick={() => setEditing(true)} icon={ICONS.details}>Edit Details</PrimaryBtn>}>

      {/* Photo */}
      <SubHeading isDark={isDark} color={t.c}>Profile photo</SubHeading>
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 p-4 sm:p-5 rounded-2xl mb-8"
        style={{ backgroundColor: t.tint, border: `1px solid ${t.line}` }}>
        <div className="relative flex-shrink-0 self-start sm:self-auto">
          <Avatar user={{ ...user, profilePictureUrl: avatar, profile_picture_url: avatar }} size={84} fontSize={30} ring={isDark ? "#131d30" : "#ffffff"}/>
          {uploadingPic && (
            <span className="absolute inset-0 rounded-full flex items-center justify-center" style={{ backgroundColor: "rgba(0,0,0,0.35)" }} aria-label="Saving photo">
              <span className="acc-spin w-7 h-7 rounded-full border-[3px] border-white" style={{ borderRightColor: "transparent" }}/>
            </span>
          )}
          <button onClick={() => fileRef.current?.click()} disabled={uploadingPic} aria-label="Change photo"
            className="absolute -bottom-0.5 -right-0.5 w-8 h-8 rounded-full flex items-center justify-center text-white shadow-md"
            style={{ backgroundColor: t.c, border: `3px solid ${isDark ? "#131d30" : "#ffffff"}` }}>
            <Icon d={ICONS.camera} className="w-3.5 h-3.5" strokeWidth={2}/>
          </button>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/*" className="hidden" onChange={handleFileSelect} />
        </div>

        <div className="flex-1 min-w-0">
          <p className="acc-serif text-[20px] font-medium" style={{ color: p.ink }}>{user?.firstName} {user?.lastName}</p>

          <div className="mt-2 flex items-center gap-2 flex-wrap">
            <button onClick={() => fileRef.current?.click()} disabled={uploadingPic} className={`${linkBtn} disabled:opacity-60`}
              style={{ color: isDark ? "#1a0b12" : "#ffffff", backgroundColor: t.c }}>
              {uploadingPic ? "Saving photo..." : hasSavedPhoto ? "Change photo" : "Add a photo"}
            </button>
            {hasSavedPhoto && !uploadingPic && (
              <button onClick={handleRemovePicture} className={linkBtn}
                style={{ color: isDark ? "#fca5a5" : "#B42318", backgroundColor: isDark ? "rgba(248,113,113,0.12)" : "#ffffff", border: `1px solid ${isDark ? "rgba(248,113,113,0.3)" : "#F6C5C5"}` }}>
                Remove
              </button>
            )}
          </div>

          <p className="mt-3 flex items-start gap-1.5 text-[12px] leading-snug max-w-md" style={{ color: p.muted }}>
            <Icon d={ICONS.shield} className="w-3.5 h-3.5 flex-shrink-0 mt-px" strokeWidth={2}/>
            Your photo is securely stored to personalize your account and is only visible to you and our fulfillment team. You can remove it at any time.
          </p>
        </div>
      </div>

      {/* Contact details */}
      <SubHeading isDark={isDark} color={t.c}>Contact details</SubHeading>
      <div className="grid sm:grid-cols-2 gap-4 mb-6">
        <Field label="First Name"    value={form.firstName} onChange={e=>setForm({...form,firstName:e.target.value})} readOnly={!editing} isDark={isDark}/>
        <Field label="Last Name"     value={form.lastName}  onChange={e=>setForm({...form,lastName:e.target.value})}  readOnly={!editing} isDark={isDark}/>
        <div>
          <Field label="Email Address" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} readOnly={!editing} type="email" isDark={isDark}/>
          {editing && (
            <p className="text-[12px] mt-1.5 flex items-center gap-1" style={{ color: p.muted }}>
              <Icon d={ICONS.password} className="w-3 h-3 flex-shrink-0" strokeWidth={2}/>
              Changing your email requires your password.
            </p>
          )}
        </div>
        <Field label="Phone Number"  value={form.phone}     onChange={e=>setForm({...form,phone:e.target.value})}     readOnly={!editing} placeholder="+63 900 000 0000" isDark={isDark}/>
      </div>

      {editing && sensitiveChanged() && (
        <Notice kind="warn" isDark={isDark} className="mb-5">
          You changed your email address. We'll ask for your current password to confirm it's you.
        </Notice>
      )}

      {editing && (
        <div className="flex items-center gap-3 flex-wrap">
          <PrimaryBtn onClick={handleSaveClick} disabled={savingDetails}>{savingDetails ? "Saving..." : "Save Changes"}</PrimaryBtn>
          <GhostBtn onClick={handleCancelEdit} isDark={isDark}>Cancel</GhostBtn>
        </div>
      )}

      {/* Verify password modal (sensitive change) */}
      {showVerify && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4" style={{ backgroundColor: "rgba(8,20,14,0.5)" }}>
          <div className="rounded-[22px] shadow-2xl w-full max-w-sm overflow-hidden" style={{ backgroundColor: p.card, border: `1px solid ${p.cardBdr}` }}>
            <div className="flex items-start justify-between gap-3 px-5 sm:px-6 pt-5 pb-4" style={{ backgroundColor: t.tint, borderBottom: `1px solid ${t.line}` }}>
              <div>
                <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] mb-1" style={{ color: t.c }}>Security check</p>
                <h3 className="acc-serif text-[22px] font-medium" style={{ color: p.ink }}>Confirm it's you</h3>
              </div>
              <button onClick={() => setShowVerify(false)} aria-label="Close" className="mt-1 transition-opacity hover:opacity-70" style={{ color: p.muted }}>
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleConfirmVerify} className="px-5 sm:px-6 py-5 space-y-4">
              <p className="text-sm leading-relaxed" style={{ color: p.body }}>
                You're changing your email address. Enter your current password to save this change.
              </p>
              <div>
                <Field label="Current Password" type="password" autoFocus value={verifyPassword}
                  onChange={(e) => { setVerifyPassword(e.target.value); setVerifyError("") }}
                  placeholder="Enter your current password" isDark={isDark}/>
                {verifyError && <p className="text-[13px] font-medium mt-1.5" style={{ color: isDark ? "#fca5a5" : "#B42318" }}>{verifyError}</p>}
              </div>
              <div className="flex gap-3 pt-1">
                <PrimaryBtn type="submit" disabled={verifying}>{verifying ? "Verifying..." : "Confirm & Save"}</PrimaryBtn>
                <GhostBtn type="button" onClick={() => setShowVerify(false)} isDark={isDark}>Cancel</GhostBtn>
              </div>
            </form>
          </div>
        </div>
      )}
    </PanelShell>
  )
}

// ── PasswordPanel ─────────────────────────────────────────────────────────────
function PasswordPanel({ user, showToast, isDark }) {
  const [step, setStep] = useState(1);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const p = pal(isDark), t = tone("password", isDark)

  const requestOTP = async () => {
    if (!user?.email) return setError("User email not found.");
    setLoading(true);
    setError("");
    try {
      await api.post("/auth/forgot-password/send-otp", { email: user.email });
      setStep(2);
      showToast(`A confirmation code was sent to ${user.email}`);
    } catch (err) {
      setError(err.message || "Failed to send code.");
    } finally {
      setLoading(false);
    }
  };

  const confirmAndChange = async (e) => {
    e.preventDefault();
    setError("");
    if (!otp) return setError("Please enter the confirmation code.");
    if (newPassword.length < 8) return setError("New password must be at least 8 characters.");
    if (newPassword !== confirmPassword) return setError("Passwords do not match.");

    setLoading(true);
    try {
      await api.post("/auth/forgot-password/reset", {
        email: user.email,
        otp: otp,
        new_password: newPassword
      });
      showToast("Password changed successfully!");
      setStep(1);
      setOtp("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err.message || "Invalid OTP or failed to change password.");
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    { n: 1, label: "Get a code", sub: "Sent to your email" },
    { n: 2, label: "Set a new password", sub: "At least 8 characters" },
  ]

  return (
    <PanelShell id="password" isDark={isDark} title="Change Password" description="Secure your account with an OTP confirmation.">
      {/* Steps */}
      <ol className="flex items-stretch gap-2 sm:gap-3 mb-7 max-w-xl">
        {steps.map(s => {
          const done = step > s.n, on = step === s.n
          return (
            <li key={s.n} className="flex-1 flex items-center gap-3 p-3 rounded-2xl"
              style={{ backgroundColor: on ? t.tint : "transparent", border: `1px solid ${on ? t.line : p.rule}` }}>
              <span className="w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-bold flex-shrink-0"
                style={{ backgroundColor: on || done ? t.c : (isDark ? "#1e293b" : "#EEF1EE"), color: on || done ? (isDark ? "#1c0f05" : "#ffffff") : p.muted }}>
                {done ? <Icon d={ICONS.check} className="w-4 h-4" strokeWidth={2.8}/> : s.n}
              </span>
              <span className="min-w-0">
                <span className="block text-[13.5px] font-semibold leading-tight" style={{ color: on ? p.ink : p.muted }}>{s.label}</span>
                <span className="hidden sm:block text-[12px] mt-0.5" style={{ color: p.muted }}>{s.sub}</span>
              </span>
            </li>
          )
        })}
      </ol>

      <div className="max-w-xl">
        {step === 1 ? (
          <div className="rounded-2xl p-5 sm:p-6" style={{ backgroundColor: p.soft, border: `1px solid ${p.rule}` }}>
            <div className="flex items-start gap-4">
              <span className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: t.tint, color: t.c, border: `1px solid ${t.line}` }}>
                <Icon d={ICONS.mail} className="w-5 h-5" strokeWidth={1.9}/>
              </span>
              <div className="min-w-0">
                <p className="text-[14.5px] leading-relaxed" style={{ color: p.body }}>
                  For your security, we will send a 6-digit confirmation code to
                </p>
                <p className="text-[15px] font-semibold mt-0.5 break-all" style={{ color: p.ink }}>{user?.email}</p>
                <p className="text-[13px] mt-1" style={{ color: p.muted }}>before allowing a password change.</p>
              </div>
            </div>
            {error && <Notice kind="error" isDark={isDark} className="mt-4">{error}</Notice>}
            <div className="mt-5">
              <PrimaryBtn onClick={requestOTP} disabled={loading} icon={ICONS.mail}>
                {loading ? "Sending..." : "Send Confirmation Code"}
              </PrimaryBtn>
            </div>
          </div>
        ) : (
          <form onSubmit={confirmAndChange} className="space-y-4">
            <Notice kind="info" isDark={isDark}>Code sent! Please check your email inbox (and spam folder).</Notice>

            <Field label="6-Digit OTP Code" type="text" value={otp} onChange={e=>setOtp(e.target.value)} placeholder="123456" isDark={isDark}/>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="New Password" type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="At least 8 characters" isDark={isDark}/>
              <Field label="Confirm New Password" type="password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Repeat new password" isDark={isDark}/>
            </div>

            {error && <Notice kind="error" isDark={isDark}>{error}</Notice>}

            <div className="flex gap-3 pt-2">
              <PrimaryBtn type="submit" disabled={loading}>
                {loading ? "Updating..." : "Verify & Update"}
              </PrimaryBtn>
              <GhostBtn type="button" onClick={() => setStep(1)} isDark={isDark}>Cancel</GhostBtn>
            </div>
          </form>
        )}
      </div>
    </PanelShell>
  )
}

// ── SettingsPanel ─────────────────────────────────────────────────────────────
function SettingsPanel({ showToast, isDark }) {
  // Saved on the server (notifications/preferences). Order status emails check
  // order_updates before they are sent; chat_messages is kept as it is.
  const [prefs, setPrefs] = useState(null)
  const [loadError, setLoadError] = useState(false)
  const [savingKey, setSavingKey] = useState(null)

  const load = () => {
    setLoadError(false)
    api.getNotificationPreferences()
      .then(res => setPrefs({
        order_updates: res?.order_updates !== false,
        promotions:    res?.promotions !== false,
        chat_messages: res?.chat_messages !== false,
      }))
      .catch(() => setLoadError(true))
  }
  useEffect(load, [])

  const toggle = async key => {
    if (!prefs || savingKey) return
    const before = prefs
    const next = { ...prefs, [key]: !prefs[key] }
    setPrefs(next)
    setSavingKey(key)
    try {
      await api.updateNotificationPreferences(next)
      showToast(next[key] ? "Turned on" : "Turned off")
    } catch (err) {
      setPrefs(before)
      showToast(err?.message ? `Couldn't save that change. ${err.message}` : "Couldn't save that change. Please try again.")
    } finally {
      setSavingKey(null)
    }
  }

  const rows = [
    { key:"order_updates", label:"Order updates by email", desc:"An email each time your order is confirmed, prepared, out for delivery or delivered", d: ICONS.truck },
    { key:"promotions",    label:"Promotions & offers",    desc:"Be the first to hear about flash sales, seasonal bouquets and new arrivals", d: ICONS.tag },
  ]
  const p = pal(isDark), t = tone("settings", isDark)
  return (
    <PanelShell id="settings" isDark={isDark} title="Preferences" description="Choose which emails you'd like to get from us.">
      <SubHeading isDark={isDark} color={t.c}>Email notifications</SubHeading>
      {loadError ? (
        <Notice kind="error" isDark={isDark}>
          We couldn't load your preferences.{" "}
          <button type="button" onClick={load} className="font-semibold underline underline-offset-2">Try again</button>
        </Notice>
      ) : (
        <div className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${p.rule}` }} aria-busy={!prefs}>
          {rows.map(({ key, label, desc, d }, i) => {
            const on = Boolean(prefs?.[key])
            return (
              <div key={key} className="flex items-center gap-4 px-4 sm:px-5 py-4"
                style={{ borderTop: i ? `1px solid ${p.rule}` : "none", backgroundColor: on ? t.tint : "transparent", transition: "background-color .2s ease" }}>
                <span className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: on ? t.c : (isDark ? "#1e293b" : "#F1F3F1"), color: on ? (isDark ? "#140d26" : "#ffffff") : p.muted, transition: "all .2s ease" }}>
                  <Icon d={d} className="w-5 h-5" strokeWidth={1.8}/>
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-[14.5px] font-semibold" style={{ color: p.ink }}>{label}</p>
                  <p className="text-[13px] mt-0.5 leading-snug" style={{ color: p.muted }}>{desc}</p>
                </div>
                {prefs ? (
                  <span style={{ opacity: savingKey === key ? 0.55 : 1, transition: "opacity .15s ease" }}>
                    <Toggle checked={on} onClick={() => toggle(key)} color={t.c} isDark={isDark} label={label}/>
                  </span>
                ) : (
                  <span className="sk-loading w-11 h-6 rounded-full flex-shrink-0" aria-hidden="true"/>
                )}
              </div>
            )
          })}
        </div>
      )}
      <p className="text-[12.5px] mt-3 flex items-center gap-1.5" style={{ color: p.muted }}>
        <Icon d={ICONS.check} className="w-3.5 h-3.5" strokeWidth={2.4}/>
        Saved to your account as soon as you flip a switch. Account and security emails, like password codes, always go out.
      </p>
    </PanelShell>
  )
}

// ── AddressPanel ──────────────────────────────────────────────────────────────
function AddressPanel({ showToast, isDark }) {
  const { user } = useAuth()
  const token = user?.token
  const [addresses, setAddresses] = useState([])
  const [loading, setLoading]     = useState(true)
  const [saving, setSaving]       = useState(false)
  const [showForm, setShowForm]   = useState(false)
  const [editingId, setEditingId] = useState(null)
  // regionId / provinceId drive the cascading dropdowns (like the register page);
  // province (text) is kept so the current backend payload keeps working.
  const emptyForm = { label:"", recipient_name:"", phone:"", regionId:"", provinceId:"", street:"", barangay:"", city:"", province:"", zip_code:"", is_default:false }
  const [form, setForm] = useState(emptyForm)
  const hdr = { "Content-Type":"application/json", Authorization:`Bearer ${token}` }
  const p = pal(isDark), t = tone("address", isDark)

  // Resolve readable names from the selected IDs.
  const regionName   = (rid) => regions.find(r => String(r.id) === String(rid))?.name || ""
  const provinceName = (rid, pid) => getProvinces(rid).find(p => String(p.id) === String(pid))?.name || ""

  useEffect(() => {
    if (!token) { setLoading(false); return }
    fetch(`${API_BASE}/addresses/`, { headers:hdr })
      .then(r=>r.json()).then(data=>setAddresses(data.addresses||[]))
      .catch(()=>showToast("Failed to load addresses")).finally(()=>setLoading(false))
  }, [token])

  const reset = () => { setForm(emptyForm); setEditingId(null); setShowForm(false) }

  const handleSave = async () => {
    if (!form.recipient_name || !form.street || !form.city || !form.regionId || !form.provinceId) {
      showToast("Please fill in all required fields"); return
    }
    setSaving(true)
    try {
      const rName = regionName(form.regionId)
      const pName = provinceName(form.regionId, form.provinceId)
      // Send the text payload the backend currently expects, PLUS the IDs and
      // resolved names so it can be wired either way later.
      // NOTE FOR BACKEND: pick region/province as IDs or names as needed.
      const payload = {
        label: form.label,
        recipient_name: form.recipient_name,
        phone: form.phone,
        street: form.street,
        barangay: form.barangay,
        city: form.city,
        province: pName || form.province,
        region: rName,
        region_id: form.regionId,
        province_id: form.provinceId,
        zip_code: form.zip_code,
        is_default: form.is_default,
      }
      const url  = editingId?`${API_BASE}/addresses/${editingId}`:`${API_BASE}/addresses/`
      const res  = await fetch(url, { method:editingId?"PATCH":"POST", headers:hdr, body:JSON.stringify(payload) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail||"Failed to save")
      if (editingId) setAddresses(p=>p.map(a=>a.id===editingId?data.address:a))
      else { if(form.is_default) setAddresses(p=>p.map(a=>({...a,is_default:false}))); setAddresses(p=>[...p,data.address]) }
      showToast(editingId?"Address updated":"Address saved"); reset()
    } catch (e) { showToast(e.message) } finally { setSaving(false) }
  }

  const handleEdit = addr => {
    // Map saved region/province (whether stored as id or name) back to IDs so
    // the dropdowns pre-select correctly.
    const rid = addr.region_id
      ? String(addr.region_id)
      : (regions.find(r => r.name === addr.region)?.id ?? "")
    const pid = addr.province_id
      ? String(addr.province_id)
      : (rid ? (getProvinces(rid).find(p => p.name === addr.province)?.id ?? "") : "")
    setForm({
      label:addr.label||"", recipient_name:addr.recipient_name||"", phone:addr.phone||"",
      regionId: rid ? String(rid) : "", provinceId: pid ? String(pid) : "",
      street:addr.street||"", barangay:addr.barangay||"", city:addr.city||"",
      province:addr.province||"", zip_code:addr.zip_code||"", is_default:addr.is_default||false
    })
    setEditingId(addr.id); setShowForm(true)
  }
  const handleRemove  = async id => { try { await fetch(`${API_BASE}/addresses/${id}`,{method:"DELETE",headers:hdr}); setAddresses(p=>p.filter(a=>a.id!==id)); showToast("Address removed") } catch { showToast("Failed to remove") } }
  const handleDefault = async id => { try { await fetch(`${API_BASE}/addresses/${id}/set-default`,{method:"PATCH",headers:hdr}); setAddresses(p=>p.map(a=>({...a,is_default:a.id===id}))); showToast("Default updated") } catch { showToast("Failed") } }

  const actionBtn = "text-[13px] font-semibold px-3 py-1.5 rounded-lg transition-colors"

  return (
    <PanelShell id="address" isDark={isDark} title="Address Book" description="Manage your saved delivery addresses."
      action={!showForm && <PrimaryBtn onClick={() => { reset(); setShowForm(true) }} icon={ICONS.plus}>Add Address</PrimaryBtn>}>

      {showForm && (
        <div className="mb-7 p-4 sm:p-6 rounded-2xl" style={{ border: `1px solid ${t.line}`, backgroundColor: t.tint }}>
          <div className="flex items-center gap-2 mb-5" style={{ color: t.c }}>
            <Icon d={editingId ? ICONS.details : ICONS.plus} className="w-4 h-4" strokeWidth={2.2}/>
            <p className="acc-serif text-[20px] font-medium" style={{ color: p.ink }}>{editingId ? "Edit Address" : "New Address"}</p>
          </div>

          {/* Label + Recipient + Phone */}
          <div className="grid sm:grid-cols-2 gap-3 mb-3">
            <Field label="Label" value={form.label} onChange={e=>setForm({...form,label:e.target.value})} placeholder="Home" isDark={isDark}/>
            <Field label="Recipient Name *" value={form.recipient_name} onChange={e=>setForm({...form,recipient_name:e.target.value})} placeholder="Juan dela Cruz" isDark={isDark}/>
            <Field label="Phone *" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="+63 900 000 0000" isDark={isDark}/>
            <Field label="Barangay" value={form.barangay} onChange={e=>setForm({...form,barangay:e.target.value})} placeholder="Barangay 1" isDark={isDark}/>
          </div>

          {/* Cascading Region -> Province (same as register) */}
          <div className="grid sm:grid-cols-2 gap-3 mb-3">
            <SelectField label="Region" required isDark={isDark}
              value={form.regionId}
              onChange={e => setForm(f => ({ ...f, regionId: e.target.value, provinceId: "" }))}>
              <option value="">Select Region</option>
              {regions.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
            </SelectField>
            <SelectField label="Province" required isDark={isDark}
              value={form.provinceId}
              disabled={!form.regionId}
              onChange={e => setForm(f => ({ ...f, provinceId: e.target.value }))}>
              <option value="">Select Province</option>
              {getProvinces(form.regionId).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </SelectField>
          </div>

          {/* City + ZIP */}
          <div className="grid sm:grid-cols-2 gap-3 mb-3">
            <Field label="City / Municipality *" value={form.city} onChange={e=>setForm({...form,city:e.target.value})} placeholder="Manila" isDark={isDark}/>
            <Field label="ZIP Code" value={form.zip_code} onChange={e=>setForm({...form,zip_code:e.target.value.replace(/\D/g,"").slice(0,4)})} placeholder="1000" isDark={isDark}/>
          </div>

          {/* Street */}
          <div className="mb-4">
            <Field label="Street Address *" value={form.street} onChange={e=>setForm({...form,street:e.target.value})} placeholder="123 Rizal St., Subdivision" isDark={isDark}/>
          </div>

          <label className="flex items-center gap-2.5 text-sm mb-5 cursor-pointer select-none" style={{ color: p.body }}>
            <input type="checkbox" checked={form.is_default} onChange={e=>setForm({...form,is_default:e.target.checked})} className="w-4 h-4 rounded" style={{ accentColor: t.c }}/>
            Set as default address
          </label>
          <div className="flex gap-3 flex-wrap">
            <PrimaryBtn onClick={handleSave} disabled={saving}>{saving?"Saving...":"Save Address"}</PrimaryBtn>
            <GhostBtn onClick={reset} isDark={isDark}>Cancel</GhostBtn>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid md:grid-cols-2 gap-3" aria-busy="true" aria-label="Loading addresses">
          {[0, 1].map(i => (
            <div key={i} className="rounded-2xl p-5 animate-pulse" style={{ border: `1px solid ${p.rule}` }}>
              <div className="h-3 w-16 rounded mb-3" style={{ backgroundColor: t.tint }}/>
              <div className="h-4 w-40 rounded mb-2" style={{ backgroundColor: p.fieldRO }}/>
              <div className="h-3 w-56 rounded mb-1.5" style={{ backgroundColor: p.fieldRO }}/>
              <div className="h-3 w-44 rounded" style={{ backgroundColor: p.fieldRO }}/>
            </div>
          ))}
        </div>
      ) : addresses.length===0&&!showForm ? (
        <EmptyState id="address" isDark={isDark} title="No saved addresses"
          text="Add a delivery address for faster checkout."
          action={<PrimaryBtn onClick={() => { reset(); setShowForm(true) }} icon={ICONS.plus}>Add your first address</PrimaryBtn>}/>
      ) : (
        <div className="grid md:grid-cols-2 gap-3">
          {addresses.map(addr => (
            <div key={addr.id} className="flex flex-col rounded-2xl overflow-hidden"
              style={{ border: `${addr.is_default ? 1.5 : 1}px solid ${addr.is_default ? t.c : p.cardBdr}`, backgroundColor: addr.is_default ? t.tint : p.card }}>
              <div className="flex-1 p-4 sm:p-5">
                <div className="flex items-center gap-2 mb-2.5 flex-wrap">
                  <span className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: addr.is_default ? t.c : t.tint, color: addr.is_default ? (isDark ? "#042f2b" : "#ffffff") : t.c }}>
                    <Icon d={ICONS.address} className="w-4 h-4" strokeWidth={2}/>
                  </span>
                  {addr.label && <span className="text-[11.5px] font-bold uppercase tracking-[0.12em]" style={{ color: t.c }}>{addr.label}</span>}
                  {addr.is_default && <span className="ml-auto text-[11px] px-2.5 py-0.5 rounded-full font-bold" style={{ backgroundColor: t.c, color: isDark ? "#042f2b" : "#ffffff" }}>Default</span>}
                </div>
                <p className="text-[15px] font-semibold" style={{ color: p.ink }}>{addr.recipient_name}</p>
                <p className="text-[13.5px]" style={{ color: p.muted }}>{addr.phone}</p>
                <p className="text-[13.5px] mt-1.5" style={{ color: p.body }}>{addr.street}{addr.barangay?`, ${addr.barangay}`:""}</p>
                <p className="text-[13.5px]" style={{ color: p.body }}>{addr.city}, {addr.province}{addr.zip_code?` ${addr.zip_code}`:""}</p>
              </div>
              <div className="flex items-center gap-1 px-3 py-2.5 flex-wrap" style={{ borderTop: `1px solid ${addr.is_default ? t.line : p.rule}` }}>
                <button onClick={() => handleEdit(addr)} className={actionBtn} style={{ color: t.c }}
                  onMouseEnter={e => { e.currentTarget.style.backgroundColor = t.tint }} onMouseLeave={e => { e.currentTarget.style.backgroundColor = "transparent" }}>Edit</button>
                {!addr.is_default && (
                  <button onClick={() => handleDefault(addr.id)} className={actionBtn} style={{ color: p.body }}
                    onMouseEnter={e => { e.currentTarget.style.backgroundColor = p.soft }} onMouseLeave={e => { e.currentTarget.style.backgroundColor = "transparent" }}>Set as default</button>
                )}
                <button onClick={() => handleRemove(addr.id)} className={`${actionBtn} ml-auto`} style={{ color: isDark ? "#fca5a5" : "#B42318" }}
                  onMouseEnter={e => { e.currentTarget.style.backgroundColor = isDark ? "rgba(248,113,113,0.12)" : "#FEF1F1" }} onMouseLeave={e => { e.currentTarget.style.backgroundColor = "transparent" }}>Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </PanelShell>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────
function manilaGreeting() {
  try {
    const h = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Manila" }).format(new Date()))
    return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"
  } catch {
    return "Welcome back"
  }
}

export default function AccountPage({ onNavigate }) {
  const { isDark } = useTheme()
  const { user, logout } = useAuth()
  const [panel, setPanel] = useState("overview")
  const [toast, showToast] = useToast()
  const handleLogout = () => { logout(); onNavigate("login") }
  const p = pal(isDark)

  useEffect(loadSerifFont, [])
  useEffect(ensureSkeletonStyles, [])

  const props = { isDark, showToast, onNavigate, user, setPanel }

  const renderPanel = () => {
    switch(panel) {
      case "overview": return <OverviewPanel {...props}/>
      case "orders":   return <OrdersPanel {...props}/>
      case "details":  return <DetailsPanel {...props}/>
      case "address":  return <AddressPanel {...props}/>
      case "password": return <PasswordPanel {...props}/>
      case "settings": return <SettingsPanel {...props}/>
      default:
        return <OverviewPanel {...props}/>
    }
  }

  const signOutC = isDark ? "#fca5a5" : "#B42318"

  return (
    <>
      <style>{`
        @keyframes fadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
        @keyframes pageRise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
        .acc-serif{font-family:${SERIF_FONT};font-optical-sizing:auto;letter-spacing:-0.012em}
        .acc-btn{transition:filter .15s ease, transform .15s ease}
        .acc-btn:hover:not(:disabled){filter:brightness(1.08)}
        .acc-btn:active:not(:disabled){transform:scale(.98)}
        [data-theme="dark"] .acc-primary{background-color:#1F7A44 !important}
        .acc-tile{transition:transform .18s ease, border-color .18s ease, box-shadow .18s ease}
        .acc-tile:hover{transform:translateY(-2px);border-color:var(--acc) !important;box-shadow:0 10px 24px -16px var(--acc)}
        .acc-tile-arrow{transition:transform .18s ease;opacity:.75}
        .acc-tile:hover .acc-tile-arrow{transform:translateX(3px);opacity:1}
        .acc-nav{transition:background-color .15s ease, color .15s ease}
        .acc-hero-shade{background:linear-gradient(to right,rgba(28,18,10,0.82) 0%,rgba(28,18,10,0.6) 42%,rgba(28,18,10,0.1) 72%,rgba(28,18,10,0) 100%)}
        @media (max-width: 767px){.acc-hero-shade{background:linear-gradient(to bottom,rgba(28,18,10,0.55) 0%,rgba(28,18,10,0.78) 100%)}}
        .acc-photo-side{-webkit-mask-image:linear-gradient(to right,transparent 0%,rgba(0,0,0,.6) 28%,#000 60%);mask-image:linear-gradient(to right,transparent 0%,rgba(0,0,0,.6) 28%,#000 60%)}
        .acc-photo-top{-webkit-mask-image:linear-gradient(to bottom,#000 35%,transparent 100%);mask-image:linear-gradient(to bottom,#000 35%,transparent 100%)}
        @keyframes accSpin{to{transform:rotate(360deg)}}
        .acc-spin{animation:accSpin .8s linear infinite}
        @media (prefers-reduced-motion: reduce){.acc-panel{animation:none !important}}
      `}</style>

      <div className="min-h-screen" style={{ backgroundColor: p.page }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-14">

          {/* Account header: the same blossoms-on-wood photo as the info pages */}
          <section className="acc-hero relative rounded-[28px] overflow-hidden mb-6 sm:mb-8" style={{ backgroundColor: "#2a1d14", animation: "pageRise 0.55s ease 0.05s both" }}>
            <SkeletonImage src={pageBg5} alt="" tone="dark" className="absolute inset-0 w-full h-full object-cover object-[78%_center] md:object-right"/>
            <div className="acc-hero-shade absolute inset-0" aria-hidden="true"/>

            <div className="relative px-5 sm:px-10 py-8 sm:py-11 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 max-w-2xl">
              <Avatar user={user} size={76} fontSize={27} ring="rgba(233,200,210,0.6)"/>
              <div className="min-w-0">
                <p className="acc-serif italic text-[16px] sm:text-[18px]" style={{ color: "#E9C8D2" }}>{manilaGreeting()},</p>
                <h1 className="acc-serif text-[32px] sm:text-[46px] font-medium leading-[1.04] truncate" style={{ color: "#FBF6EC" }}>
                  {user?.firstName || "there"} {user?.lastName || ""}
                </h1>
                <div className="flex flex-wrap gap-2 mt-3">
                  {user?.email && (
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] px-3 py-1 rounded-full max-w-full" style={{ backgroundColor: "rgba(251,246,236,0.14)", color: "rgba(251,246,236,0.94)", boxShadow: "inset 0 0 0 1px rgba(251,246,236,0.16)" }}>
                      <Icon d={ICONS.mail} className="w-3.5 h-3.5 flex-shrink-0" strokeWidth={2}/>
                      <span className="truncate">{user.email}</span>
                    </span>
                  )}
                  {user?.phoneNumber && (
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] px-3 py-1 rounded-full" style={{ backgroundColor: "rgba(251,246,236,0.14)", color: "rgba(251,246,236,0.94)", boxShadow: "inset 0 0 0 1px rgba(251,246,236,0.16)" }}>
                      <Icon d={ICONS.phone} className="w-3.5 h-3.5" strokeWidth={2}/>
                      {user.phoneNumber}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Mobile menu: a colored grid so every section is visible at once */}
          <nav className="md:hidden grid grid-cols-3 gap-2 mb-5" aria-label="Account sections" data-no-reveal
            style={{ animation: "pageRise 0.5s ease 0.1s both" }}>
            {MENU_ITEMS.map(id => {
              const t = tone(id, isDark), on = panel === id
              return (
                <button key={id} onClick={() => setPanel(id)} aria-current={on ? "page" : undefined}
                  className="acc-nav flex flex-col items-center justify-center gap-1.5 py-3 px-1 rounded-2xl text-[12px] font-semibold"
                  style={{ backgroundColor: on ? t.c : t.tint, color: on ? (isDark ? "#0f172a" : "#ffffff") : t.c, border: `1px solid ${on ? t.c : t.line}` }}>
                  <Icon d={ICONS[id]} className="w-5 h-5" strokeWidth={1.9}/>
                  {SECTIONS[id].short}
                </button>
              )
            })}
          </nav>

          <div className="flex gap-6 lg:gap-8 items-start">

            {/* Sidebar */}
            <aside className="w-60 flex-shrink-0 hidden md:block sticky top-28" style={{ animation: "pageRise 0.5s ease 0.1s both" }}>
              <nav className="rounded-[22px] p-2.5" aria-label="Account sections"
                style={{ backgroundColor: p.card, border: `1px solid ${p.cardBdr}`, boxShadow: isDark ? "none" : "0 1px 2px rgba(16,24,20,0.04), 0 12px 32px -18px rgba(16,24,20,0.16)" }}>
                <p className="px-3 pt-2 pb-2.5 text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: p.faint }}>My account</p>
                <div className="flex flex-col gap-0.5" data-no-reveal>
                  {MENU_ITEMS.map(id => {
                    const t = tone(id, isDark), on = panel === id
                    return (
                      <button key={id} onClick={() => setPanel(id)} aria-current={on ? "page" : undefined}
                        className="acc-nav relative w-full text-left flex items-center gap-3 px-2.5 py-2 text-[14px] rounded-xl"
                        style={{ color: on ? p.ink : p.body, fontWeight: on ? 600 : 500, backgroundColor: on ? t.tint : "transparent" }}
                        onMouseEnter={e => { if (!on) e.currentTarget.style.backgroundColor = p.soft }}
                        onMouseLeave={e => { if (!on) e.currentTarget.style.backgroundColor = "transparent" }}>
                        <span className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors"
                          style={{ backgroundColor: on ? t.c : t.tint, color: on ? (isDark ? "#0f172a" : "#ffffff") : t.c }}>
                          <Icon d={ICONS[id]} className="w-4 h-4" strokeWidth={1.9}/>
                        </span>
                        {SECTIONS[id].label}
                        {on && <span className="absolute right-3 w-1.5 h-1.5 rounded-full" style={{ backgroundColor: t.c }}/>}
                      </button>
                    )
                  })}
                </div>
                <div className="mt-2 pt-2" style={{ borderTop: `1px solid ${p.rule}` }}>
                  <button onClick={handleLogout}
                    className="acc-nav w-full text-left flex items-center gap-3 px-2.5 py-2 text-[14px] font-semibold rounded-xl"
                    style={{ color: signOutC }}
                    onMouseEnter={e => { e.currentTarget.style.backgroundColor = isDark ? "rgba(248,113,113,0.1)" : "#FEF1F1" }}
                    onMouseLeave={e => { e.currentTarget.style.backgroundColor = "transparent" }}>
                    <span className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: isDark ? "rgba(248,113,113,0.12)" : "#FDECEC" }}>
                      <Icon d={ICONS.logout} className="w-4 h-4" strokeWidth={1.9}/>
                    </span>
                    Sign out
                  </button>
                </div>
              </nav>
            </aside>

            {/* Content */}
            <main className="flex-1 min-w-0">
              <div key={panel} className="acc-panel" style={{ animation: "pageRise 0.45s ease 0.08s both" }}>
                {renderPanel()}
              </div>

              <button onClick={handleLogout}
                className="md:hidden mt-5 w-full flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-semibold"
                style={{ color: signOutC, border: `1px solid ${isDark ? "rgba(248,113,113,0.3)" : "#F6C5C5"}`, backgroundColor: isDark ? "rgba(248,113,113,0.06)" : "#FFF7F7" }}>
                <Icon d={ICONS.logout} className="w-4 h-4" strokeWidth={1.9}/>
                Sign out
              </button>
            </main>
          </div>
        </div>
      </div>
      <Footer onNavigate={onNavigate}/>
      <Toast message={toast}/>
    </>
  )
}
