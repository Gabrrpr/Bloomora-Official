import { useEffect, useRef } from "react"
import { useTheme } from "../context/ThemeContext"
import { SERIF_FONT, loadSerifFont } from "../utils/serifFont"
import { VIBER_DISPLAY, VIBER_URL } from "../utils/shopContact"
import headerPhoto from "../assets/PageBG5.webp"
import estingsLogo from "../assets/Estings.svg"

export const TESTING_DISCLAIMER_SESSION_KEY = "bloomora_testing_disclaimer_ack"

const ROW_ICONS = {
  eye: "M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z M15 12a3 3 0 11-6 0 3 3 0 016 0z",
  cart: "M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z M3 3l18 18",
  chat: "M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z",
}

// Shown once per visit while the shop is still being tested, before the
// cookie and ad popups.
function TestingModal({ onAccept }) {
  const { isDark } = useTheme()
  const dialogRef = useRef(null)

  useEffect(loadSerifFont, [])
  useEffect(() => {
    // Move focus into the dialog for screen readers without ringing a button.
    dialogRef.current?.focus()
    const onKey = e => { if (e.key === "Escape") onAccept?.() }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [onAccept])

  const c = isDark
    ? { card: "#131d30", ink: "#f1f5f9", body: "#cbd5e1", line: "#22304a", foot: "#0f172a" }
    : { card: "#ffffff", ink: "#15231b", body: "#4a5550", line: "#EDF0ED", foot: "#F7F9F7" }

  const rows = [
    { icon: "eye", color: isDark ? "#6fcf8a" : "#0C573E", bg: isDark ? "rgba(111,207,138,0.12)" : "#E9F4EC",
      title: "Feel free to look around", text: "Browse our flowers, save favorites and try out the features." },
    { icon: "cart", color: isDark ? "#fb923c" : "#C2410C", bg: isDark ? "rgba(251,146,60,0.12)" : "#FDEEE4",
      title: "Please don't check out yet", text: "Orders and payments here aren't ready, so placing one could cause mix-ups." },
    { icon: "chat", color: isDark ? "#c4b5fd" : "#6D4FC2", bg: isDark ? "rgba(167,139,250,0.12)" : "#F0ECFB",
      title: "Want flowers today?", text: <>Message us on Viber at <strong className="whitespace-nowrap">{VIBER_DISPLAY}</strong> or visit one of our branches.</> },
  ]

  return (
    <div
      className="tdm-fade outline-none fixed inset-0 z-[100000] flex items-center justify-center px-4 py-6 overflow-y-auto"
      style={{ backgroundColor: "rgba(8, 20, 14, 0.62)", backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)" }}
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby="testing-disclaimer-title"
      aria-describedby="testing-disclaimer-text"
    >
      <style>{`
        @keyframes tdmFade{from{opacity:0}to{opacity:1}}
        @keyframes tdmRise{from{opacity:0;transform:translateY(16px) scale(.98)}to{opacity:1;transform:none}}
        .tdm-fade{animation:tdmFade .25s ease-out both}
        .tdm-rise{animation:tdmRise .4s cubic-bezier(.2,.7,.2,1) .05s both}
        .tdm-btn{transition:filter .15s ease,transform .15s ease}
        .tdm-btn:hover{filter:brightness(1.07);transform:translateY(-1px)}
        .tdm-btn:focus{outline:none}
        .tdm-btn:focus-visible{outline:2px solid #FDBA74;outline-offset:2px}
        @media (prefers-reduced-motion: reduce){.tdm-fade,.tdm-rise{animation:none}.tdm-btn{transition:none}}
      `}</style>
      <div className="tdm-rise w-full max-w-[460px] my-auto rounded-[24px] overflow-hidden"
        style={{ backgroundColor: c.card, boxShadow: "0 30px 80px -20px rgba(0,0,0,0.55)", border: isDark ? `1px solid ${c.line}` : "none" }}>

        {/* Flower photo header */}
        <div className="relative h-[150px] sm:h-[164px] overflow-hidden" style={{ backgroundColor: "#0C573E" }}>
          <img src={headerPhoto} alt="" aria-hidden="true" draggable={false}
            className="absolute inset-0 w-full h-full object-cover" style={{ objectPosition: "70% 45%" }} />
          <div className="absolute inset-0" aria-hidden="true"
            style={{ background: "linear-gradient(100deg, rgba(7,58,41,0.94) 0%, rgba(12,87,62,0.78) 48%, rgba(12,87,62,0.25) 100%)" }} />
          <div className="relative h-full flex flex-col justify-between px-6 pt-5 pb-5">
            <div className="flex items-center justify-between">
              <img src={estingsLogo} alt="Esting's" className="h-7" style={{ filter: "brightness(0) invert(1)" }} />
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] px-3 py-1.5 rounded-full"
                style={{ backgroundColor: "#FDBA74", color: "#6E2C0F" }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "#C2410C" }} />
                Testing mode
              </span>
            </div>
            <h2 id="testing-disclaimer-title" className="text-[26px] sm:text-[28px] leading-[1.1] font-medium text-white max-w-[300px]"
              style={{ fontFamily: SERIF_FONT, letterSpacing: "-0.012em" }}>
              Our website is still being built
            </h2>
          </div>
        </div>

        <div className="px-6 pt-5 pb-2">
          <p id="testing-disclaimer-text" className="text-[14px] leading-relaxed" style={{ color: c.body }}>
            We're still testing this site, so some parts may not work as expected yet. Thanks for your patience while we finish it.
          </p>
          <ul className="mt-4 space-y-2.5">
            {rows.map(row => (
              <li key={row.icon} className="flex items-start gap-3 rounded-2xl px-3.5 py-3" style={{ backgroundColor: row.bg }}>
                <span className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "#ffffff", color: row.color }}>
                  <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9} aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d={ROW_ICONS[row.icon]} />
                  </svg>
                </span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-bold" style={{ color: row.color }}>{row.title}</span>
                  <span className="block text-[13px] leading-snug mt-0.5" style={{ color: c.body }}>{row.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="px-6 pt-4 pb-6 flex flex-col-reverse sm:flex-row gap-2.5">
          <a href={VIBER_URL}
            className="tdm-btn flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold"
            style={{ color: isDark ? "#c4b5fd" : "#6D4FC2", boxShadow: `inset 0 0 0 1.5px ${isDark ? "rgba(167,139,250,0.45)" : "#DCD2F5"}` }}>
            Message us on Viber
          </a>
          <button
            type="button"
            onClick={onAccept}
            className="tdm-btn flex-1 rounded-xl px-4 py-3 text-sm font-bold text-white"
            style={{ background: "linear-gradient(135deg, #0C573E, #2E8B34)", boxShadow: "0 10px 22px -10px rgba(12,87,62,0.7)" }}
          >
            I understand
          </button>
        </div>
      </div>
    </div>
  )
}

export default function TestingDisclaimerBanner({ compact = false, modal = false, onAccept }) {
  if (modal) return <TestingModal onAccept={onAccept} />

  return (
    <div className={compact ? "px-4 sm:px-6 lg:px-8" : "w-full"}>
      <div
        className={`mx-auto ${compact ? "max-w-6xl rounded-2xl border" : "rounded-none border-y"} px-4 py-3`}
        style={{
          backgroundColor: "#fff7ed",
          borderColor: "#fed7aa",
          color: "#9a3412",
        }}
      >
        <div className="flex items-start gap-2.5 text-xs sm:text-sm leading-relaxed">
          <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          </svg>
          <p>
            <strong>Testing notice:</strong> This website is for demonstration and testing only. Please do not send real money or treat any order as a real transaction.
          </p>
        </div>
      </div>
    </div>
  )
}
