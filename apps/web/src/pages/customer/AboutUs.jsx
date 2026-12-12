import { useState, useEffect, useRef } from "react"
import { useTheme } from "../../context/ThemeContext"
import aboutImg1  from "../../assets/AboutUsImg1.webp"
import aboutImg2  from "../../assets/AboutUsImg2.webp"
import manilaImg  from "../../assets/homepage/ManilaBranch.webp"
import Footer     from "../../components/Footer"
import PageHero   from "../../components/PageHero"
import SkeletonImage from "../../components/SkeletonImage"
import { SERIF_FONT as SERIF } from "../../utils/serifFont"

const G  = "#2E8B34"
const DG = "#0C573E"

const STATS = [
  { value:67,   suffix:"",   label:"years in business" },
  { value:50,   suffix:"K+", label:"customers served" },
  { value:2,    suffix:"",   label:"branch locations" },
  { value:1000, suffix:"+",  label:"arrangements a month" },
]

const VALUES = [
  {
    title:"Freshness first",
    desc:"We work closely with local growers and trusted suppliers to make sure our flowers are fresh and long-lasting.",
  },
  {
    title:"A personal touch",
    desc:"Every arrangement is made by hand by our florists, with care and attention to every detail, whether it's a small order or something grand.",
  },
  {
    title:"Made with care",
    desc:"Each order is prepared thoughtfully by our team to ensure it meets our standards before it reaches you.",
  },
  {
    title:"Community",
    desc:"Proudly Filipino, we continue to support local growers and give back in our own way.",
  },
]

const STORY_SLIDES = [
  { img:aboutImg1, label:"Look closely and you'll spot Esting's, long before color." },
  { img:aboutImg2, label:"Old Railroad Crossing, Fields Avenue, early 70s, Balibago, Angeles City." },
]

// Petals drifting across the numbers band (negative delays so some are mid-flight on load).
const PETALS = [
  { top:"10%", delay:"0s",   dur:"19s", size:24, color:"#F9C6D6" },
  { top:"56%", delay:"-7s",  dur:"23s", size:18, color:"#F2A7BF" },
  { top:"30%", delay:"-12s", dur:"21s", size:21, color:"#FBD5E1" },
  { top:"70%", delay:"-16s", dur:"25s", size:16, color:"#F4B4C8" },
  { top:"18%", delay:"-4s",  dur:"27s", size:19, color:"#F2A7BF" },
]

// True once the element has scrolled into view (stays true after that).
function useInView(ref, threshold = 0.2) {
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || inView) return
    if (typeof IntersectionObserver === "undefined") { setInView(true); return }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setInView(true); io.disconnect() }
    }, { threshold })
    io.observe(el)
    return () => io.disconnect()
  }, [ref, threshold, inView])
  return inView
}

// Animates its element in when it scrolls into view.
// kind "rise" fades and lifts; kind "drop" sets a photo down onto the page.
function Reveal({ as: Tag = "div", kind = "rise", delay = 0, className = "", style, children }) {
  const ref = useRef(null)
  const shown = useInView(ref, 0.18)
  return (
    <Tag ref={ref} className={`au-${kind} ${shown ? "is-in" : ""} ${className}`}
      style={{ ...style, transitionDelay: shown ? `${delay}ms` : "0ms" }}>
      {children}
    </Tag>
  )
}

// Counts from 0 up to `value` once `start` turns true.
function CountUp({ value, start }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!start) return
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setN(value); return }
    let raf
    let t0
    const duration = 1600
    const step = t => {
      if (t0 === undefined) t0 = t
      const p = Math.min((t - t0) / duration, 1)
      setN(Math.round(value * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [start, value])
  return n.toLocaleString("en-US")
}

// A photo printed on paper: white border, caption strip, a slight tilt and a bit of tape.
function Print({ src, caption, rotate = 0, tape = "center", onOpen }) {
  const img = <SkeletonImage src={src} alt={caption} tone="light" className="w-full h-full object-cover" draggable={false}/>
  return (
    <figure className="au-print" style={{ "--r": `${rotate}deg` }}>
      {tape === "center" && <span aria-hidden="true" className="au-tape au-tape-center"/>}
      {tape === "corners" && <>
        <span aria-hidden="true" className="au-tape au-tape-tl"/>
        <span aria-hidden="true" className="au-tape au-tape-tr"/>
      </>}
      {onOpen ? (
        <button type="button" onClick={onOpen} aria-label={`Enlarge photo: ${caption}`}
          className="block w-full aspect-square overflow-hidden cursor-zoom-in">
          {img}
        </button>
      ) : (
        <div className="w-full aspect-square overflow-hidden">{img}</div>
      )}
      <figcaption className="au-print-caption">{caption}</figcaption>
    </figure>
  )
}

export default function AboutUs({ onNavigate }) {
  const { isDark } = useTheme()
  const [slideIdx, setSlideIdx] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const statsRef = useRef(null)
  const statsInView = useInView(statsRef, 0.4)

  const prevSlide = () => setSlideIdx(i => (i-1+STORY_SLIDES.length)%STORY_SLIDES.length)
  const nextSlide = () => setSlideIdx(i => (i+1)%STORY_SLIDES.length)
  const openPhoto = i => { setSlideIdx(i); setLightboxOpen(true) }

  // Lightbox: Escape closes, arrow keys switch photos, page scroll is locked.
  useEffect(() => {
    if (!lightboxOpen) return
    const onKey = e => {
      if (e.key === "Escape") setLightboxOpen(false)
      else if (e.key === "ArrowLeft") prevSlide()
      else if (e.key === "ArrowRight") nextSlide()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [lightboxOpen])

  // ── color tokens ──────────────────────────────────────────────────────────
  const pageBg   = isDark ? "#111827" : "white"
  const inkC     = isDark ? "#f3f4f6" : "#1d2a22"
  const bodyC    = isDark ? "#a8adb7" : "#5c5650"
  const accentC  = isDark ? "#4ade80" : DG
  const roseC    = isDark ? "#F4A9C2" : "#C2416F"
  const ruleC    = isDark ? "#2d3748" : "#e8e0d2"
  const bandBg   = isDark ? "#0b3f2d" : DG

  const themeVars = {
    "--au-rose": roseC,
    "--au-ink": inkC,
    "--au-print-bg": isDark ? "#f1ece2" : "#FCFAF5",
    "--au-caption": "#6b5e4e",
    "--au-tape": isDark ? "rgba(214,200,168,0.55)" : "rgba(226,212,180,0.78)",
    "--au-shadow": isDark
      ? "0 1px 2px rgba(0,0,0,0.3), 0 16px 34px -10px rgba(0,0,0,0.65)"
      : "0 1px 2px rgba(60,40,20,0.08), 0 16px 34px -10px rgba(60,40,20,0.28)",
    "--au-shadow-lift": isDark
      ? "0 2px 4px rgba(0,0,0,0.3), 0 26px 48px -12px rgba(0,0,0,0.75)"
      : "0 2px 4px rgba(60,40,20,0.08), 0 26px 48px -12px rgba(60,40,20,0.34)",
  }

  const current = STORY_SLIDES[slideIdx]

  return (
    <div className="min-h-screen" style={{ backgroundColor: pageBg, ...themeVars }}>
      <style>{`
        @keyframes pageRise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
        @keyframes lbFade{from{opacity:0}to{opacity:1}}
        @keyframes lbZoom{from{opacity:0;transform:scale(0.88)}to{opacity:1;transform:scale(1)}}
        @keyframes auDrift{
          0%{transform:translate3d(-60px,0,0) rotate(0deg)}
          25%{transform:translate3d(25vw,18px,0) rotate(130deg)}
          50%{transform:translate3d(50vw,-8px,0) rotate(250deg)}
          75%{transform:translate3d(75vw,20px,0) rotate(390deg)}
          100%{transform:translate3d(calc(100vw + 60px),6px,0) rotate(520deg)}
        }

        .au-serif{font-family:${SERIF};font-optical-sizing:auto;letter-spacing:-0.01em}
        .au-h em{font-style:italic;font-weight:400;color:var(--au-rose)}

        /* scroll-in animations */
        .au-rise{opacity:0;transform:translateY(22px);transition:opacity .7s ease,transform .8s cubic-bezier(.22,1,.36,1)}
        .au-rise.is-in{opacity:1;transform:none}
        .au-drop{opacity:0;transform:translateY(-40px) rotate(var(--tilt,-7deg)) scale(1.05);
          transition:opacity .45s ease,transform 1.05s cubic-bezier(.34,1.4,.55,1)}
        .au-drop.is-in{opacity:1;transform:none}

        /* hand-drawn underline under an accent word */
        .au-squiggle-wrap{position:relative;display:inline-block;white-space:nowrap}
        .au-squiggle{position:absolute;left:-3%;bottom:-0.22em;width:106%;height:auto;overflow:visible;pointer-events:none}
        .au-squiggle path{fill:none;stroke:var(--au-rose);stroke-width:2.4;stroke-linecap:round;
          stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset 1.1s cubic-bezier(.65,0,.35,1) .6s}
        .is-in .au-squiggle path{stroke-dashoffset:0}

        .au-dropcap::first-letter{
          font-family:${SERIF};float:left;font-size:4.3em;line-height:.8;font-weight:500;
          padding:.07em .09em 0 0;color:var(--au-rose);
        }

        .au-print{
          position:relative;margin:0;padding:10px 10px 0;background:var(--au-print-bg);
          transform:rotate(var(--r));box-shadow:var(--au-shadow);
          transition:transform .45s cubic-bezier(.22,1,.36,1),box-shadow .45s ease;
        }
        .au-print:hover{transform:rotate(0deg) translateY(-6px) scale(1.015);box-shadow:var(--au-shadow-lift);z-index:3}
        .au-print-caption{
          font-family:${SERIF};font-style:italic;font-size:13.5px;line-height:1.4;
          color:var(--au-caption);padding:11px 4px 14px;
        }
        .au-tape{position:absolute;z-index:2;width:92px;height:24px;background:var(--au-tape);box-shadow:0 1px 1px rgba(0,0,0,0.06)}
        .au-tape-center{top:-12px;left:50%;transform:translateX(-50%) rotate(-3deg)}
        .au-tape-tl{top:-6px;left:-26px;width:84px;transform:rotate(-36deg)}
        .au-tape-tr{top:-6px;right:-26px;width:84px;transform:rotate(36deg)}

        /* petals over the numbers band */
        .au-petal{position:absolute;left:0;pointer-events:none;opacity:.85;
          animation:auDrift var(--dur) linear var(--delay) infinite;will-change:transform}

        /* values: plain rows with a quiet gray divider */
        .au-vrow dt{color:var(--au-ink)}

        .au-btn{transition:background-color .2s ease,color .2s ease,border-color .2s ease,transform .2s ease}
        .au-btn:hover{transform:translateY(-1px)}
        .au-btn .au-arrow{transition:transform .25s cubic-bezier(.22,1,.36,1)}
        .au-btn:hover .au-arrow{transform:translateX(4px)}

        @media (prefers-reduced-motion: reduce){
          .au-rise,.au-drop{opacity:1;transform:none;transition:none}
          .au-squiggle path{stroke-dashoffset:0;transition:none}
          .au-petal{display:none}
          .au-print,.au-btn,.au-btn .au-arrow{transition:none}
          .au-print:hover{transform:rotate(var(--r))}
        }
      `}</style>

      <PageHero
        eyebrow="About Esting's"
        title={<>Where every bloom<br/>tells a <em>story</em></>}
        subtitle="We create floral arrangements that help you say what words sometimes can't. Simple, thoughtful, and made with care."
      />

      {/* Story, with the archive photos laid out like an album page */}
      {/* overflow-x: clip keeps the tilted photos and their tape from widening the page on phones */}
      <section style={{ backgroundColor: pageBg, overflowX: "clip" }}>
        <div className="max-w-6xl mx-auto px-6 sm:px-10 py-20 sm:py-24">
          <div className="grid md:grid-cols-[1fr_0.92fr] gap-16 lg:gap-20 items-center">

            <Reveal>
              <p className="au-serif italic text-lg mb-4" style={{ color: accentC }}>Est. 1959, San Fernando, Pampanga</p>
              <h2 className="au-serif au-h text-[34px] sm:text-[42px] font-medium leading-[1.1] mb-8" style={{ color: inkC }}>
                From a small flower shop to a name people{" "}
                <span className="au-squiggle-wrap">
                  <em>trust</em>
                  <svg className="au-squiggle" viewBox="0 0 120 14" aria-hidden="true">
                    <path d="M3 9 C 18 3, 30 13, 46 8 S 74 3, 90 8 S 110 11, 117 6" pathLength="1"/>
                  </svg>
                </span>
              </h2>
              <div className="space-y-5">
                <p className="au-dropcap text-[17px] leading-8" style={{ color: inkC }}>
                  Esting's Flower International Inc. started in 1959 in San Fernando, Pampanga, with a simple goal of bringing fresh, meaningful flowers to life's everyday moments.
                </p>
                <p className="text-[15.5px] leading-7" style={{ color: bodyC }}>
                  Over the years, we were able to serve as concessionaires at the US bases in Clark and Subic, which helped us grow and reach more people. As the business expanded, we also had branches in Angeles and Dolores, along with San Fernando and Manila, each one carrying the same care and dedication that started in our very first shop.
                </p>
                <p className="text-[15.5px] leading-7" style={{ color: bodyC }}>
                  Today, the business is being carried forward by the children of the original owners, continuing what was built with love and consistency through the years. Every arrangement is still made by our team with the same attention and care we've always had: fresh flowers, honest craftsmanship, and service people can rely on.
                </p>
              </div>
            </Reveal>

            <div className="flex flex-col gap-10 md:gap-0 pt-4">
              <Reveal kind="drop" delay={150} className="w-[84%] md:w-[72%] self-end" style={{ "--tilt":"8deg" }}>
                <Print src={STORY_SLIDES[0].img} caption={STORY_SLIDES[0].label} rotate={2.2} onOpen={() => openPhoto(0)}/>
              </Reveal>
              <Reveal kind="drop" delay={380} className="w-[84%] md:w-[72%] self-start md:mt-5" style={{ "--tilt":"-9deg" }}>
                <Print src={STORY_SLIDES[1].img} caption={STORY_SLIDES[1].label} rotate={-3} onOpen={() => openPhoto(1)}/>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* Numbers */}
      <section className="relative overflow-hidden" style={{ backgroundColor: bandBg }}>
        {PETALS.map((p, i) => (
          <svg key={i} aria-hidden="true" viewBox="0 0 20 20" className="au-petal"
            style={{ top: p.top, width: p.size, height: p.size, "--dur": p.dur, "--delay": p.delay }}>
            <path d="M10 1.5 C 16 5.5, 16.5 12.5, 10 18.5 C 3.5 12.5, 4 5.5, 10 1.5 Z" fill={p.color}/>
            <path d="M10 4 C 10.6 8, 10.6 12, 10 16" fill="none" stroke="rgba(194,65,111,0.35)" strokeWidth="0.8" strokeLinecap="round"/>
          </svg>
        ))}
        <dl ref={statsRef} className="relative max-w-6xl mx-auto px-6 sm:px-10 py-12 sm:py-14 grid grid-cols-2 lg:grid-cols-4 gap-y-10">
          {STATS.map(({ value, suffix, label }, i) => (
            <Reveal key={label} delay={i * 110}
              className={`flex flex-col ${i % 2 === 1 ? "border-l pl-6" : ""} ${i > 0 ? "lg:border-l lg:pl-8" : ""}`}
              style={{ borderColor:"rgba(255,255,255,0.16)" }}>
              <dt className="text-sm mt-2" style={{ color:"rgba(236,253,243,0.7)" }}>{label}</dt>
              <dd className="au-serif order-first m-0 text-[44px] sm:text-[54px] leading-none tabular-nums" style={{ color:"#F6F1E7" }}
                aria-label={`${value.toLocaleString("en-US")}${suffix}`}>
                <span aria-hidden="true">
                  <CountUp value={value} start={statsInView}/>
                  {suffix && <span className="italic" style={{ color:"#F2C4D3" }}>{suffix}</span>}
                </span>
              </dd>
            </Reveal>
          ))}
        </dl>
      </section>

      {/* Values */}
      <section style={{ backgroundColor: pageBg }}>
        <div className="max-w-6xl mx-auto px-6 sm:px-10 py-20 sm:py-24">
          <div className="grid md:grid-cols-12 gap-x-12 gap-y-10">
            <Reveal className="md:col-span-4">
              <p className="au-serif italic text-lg mb-3" style={{ color: accentC }}>What we stand for</p>
              <h2 className="au-serif au-h text-[34px] sm:text-[40px] font-medium leading-[1.1]" style={{ color: inkC }}>
                Our <em>values</em>
              </h2>
            </Reveal>
            <dl className="md:col-span-8 m-0" style={{ borderBottom:`1px solid ${ruleC}` }}>
              {VALUES.map(({ title, desc }, i) => (
                <Reveal key={title} delay={i * 100}
                  className="au-vrow grid sm:grid-cols-[190px_1fr] gap-x-8 gap-y-2 py-7"
                  style={{ borderTop:`1px solid ${ruleC}` }}>
                  <dt className="au-serif text-[21px] leading-snug">{title}</dt>
                  <dd className="m-0 text-[15.5px] leading-7" style={{ color: bodyC }}>{desc}</dd>
                </Reveal>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Visit: the Manila shop today */}
      <section style={{ backgroundColor: pageBg, overflowX: "clip" }}>
        <div className="max-w-6xl mx-auto px-6 sm:px-10">
          <hr className="m-0 border-0 border-t" style={{ borderColor: ruleC }}/>
        </div>
        <div className="max-w-6xl mx-auto px-6 sm:px-10 py-20 sm:py-24">
          <div className="grid md:grid-cols-2 gap-14 lg:gap-20 items-center">
            <Reveal kind="drop" className="w-[90%] sm:w-[80%] md:w-full max-w-[440px] mx-auto md:mx-0" style={{ "--tilt":"-8deg" }}>
              <Print src={manilaImg} caption="Our Manila branch today, on Laon-Laan in Sampaloc." rotate={-1.5} tape="corners"/>
            </Reveal>

            <Reveal delay={150}>
              <p className="au-serif italic text-lg mb-3" style={{ color: accentC }}>Visit us</p>
              <h2 className="au-serif au-h text-[34px] sm:text-[40px] font-medium leading-[1.1] mb-6" style={{ color: inkC }}>
                Drop by the <em>shop</em>
              </h2>
              <p className="text-[15.5px] leading-7" style={{ color: bodyC }}>
                1605 Laon-Laan corner Dos Castillas Street,<br className="hidden sm:inline"/> Sampaloc, Manila
              </p>
              <p className="text-[15.5px] leading-7 mb-8" style={{ color: bodyC }}>
                Monday to Saturday, 9:00 AM to 9:00 PM
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => onNavigate?.("shop")}
                  className="au-btn inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white"
                  style={{ backgroundColor: DG }}
                  onMouseEnter={e => e.currentTarget.style.backgroundColor = G}
                  onMouseLeave={e => e.currentTarget.style.backgroundColor = DG}>
                  Shop arrangements
                  <svg className="au-arrow w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"/>
                  </svg>
                </button>
                <button type="button" onClick={() => onNavigate?.("contact")}
                  className="au-btn rounded-full px-6 py-3 text-sm font-semibold"
                  style={{ color: accentC, border:`1.5px solid ${accentC}` }}
                  onMouseEnter={e => { e.currentTarget.style.backgroundColor = accentC; e.currentTarget.style.color = isDark ? "#0b1a12" : "white" }}
                  onMouseLeave={e => { e.currentTarget.style.backgroundColor = "transparent"; e.currentTarget.style.color = accentC }}>
                  Get directions
                </button>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Enlarged image lightbox */}
      {lightboxOpen && (
        <div onClick={() => setLightboxOpen(false)} role="dialog" aria-modal="true" aria-label="Enlarged photo"
          style={{ position:"fixed", inset:0, zIndex:99999, background:"rgba(0,0,0,0.85)", backdropFilter:"blur(4px)", WebkitBackdropFilter:"blur(4px)", display:"flex", alignItems:"center", justifyContent:"center", padding:"clamp(16px,5vw,48px)", animation:"lbFade 0.25s ease" }}>
          <button onClick={(e) => { e.stopPropagation(); setLightboxOpen(false) }} aria-label="Close"
            style={{ position:"absolute", top:"clamp(12px,3vw,24px)", right:"clamp(12px,3vw,24px)", width:"44px", height:"44px", borderRadius:"9999px", background:"rgba(255,255,255,0.15)", border:"1px solid rgba(255,255,255,0.3)", color:"white", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", backdropFilter:"blur(4px)" }}
            onMouseEnter={e => e.currentTarget.style.background="rgba(255,255,255,0.3)"}
            onMouseLeave={e => e.currentTarget.style.background="rgba(255,255,255,0.15)"}>
            <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>

          {[["Previous photo", prevSlide, "M15 19l-7-7 7-7", { left:"clamp(8px,3vw,32px)" }],
            ["Next photo",     nextSlide, "M9 5l7 7-7 7",   { right:"clamp(8px,3vw,32px)" }]].map(([label, fn, d, pos]) => (
            <button key={label} aria-label={label} onClick={(e) => { e.stopPropagation(); fn() }}
              className="hover:bg-white/30 transition-colors"
              style={{ position:"absolute", top:"50%", transform:"translateY(-50%)", ...pos, width:"48px", height:"48px", borderRadius:"9999px", background:"rgba(255,255,255,0.15)", border:"1px solid rgba(255,255,255,0.3)", color:"white", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", zIndex:2 }}>
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d={d}/></svg>
            </button>
          ))}

          <figure key={slideIdx} onClick={e => e.stopPropagation()}
            style={{ margin:0, maxWidth:"min(900px,100%)", maxHeight:"100%", display:"flex", flexDirection:"column", alignItems:"center", animation:"lbZoom 0.3s cubic-bezier(0.22,1,0.36,1)" }}>
            <img src={current.img} alt={current.label}
              style={{ maxWidth:"100%", maxHeight:"80vh", objectFit:"contain", borderRadius:"12px", boxShadow:"0 20px 60px rgba(0,0,0,0.5)" }}/>
            <figcaption style={{ marginTop:"14px", color:"rgba(255,255,255,0.85)", fontSize:"13px", fontStyle:"italic", textAlign:"center", maxWidth:"600px", lineHeight:1.5 }}>
              {current.label}
            </figcaption>
          </figure>
        </div>
      )}

      <Footer onNavigate={onNavigate}/>
    </div>
  )
}
