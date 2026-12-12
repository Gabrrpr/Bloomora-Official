import { useEffect } from "react"
import pageBg5 from "../assets/PageBG5.webp"
import SkeletonImage from "./SkeletonImage"
import { SERIF_FONT, loadSerifFont } from "../utils/serifFont"

// Shared top header for the info pages (About Us, Contact Us, FAQ, World Clock):
// the blossoms-on-wood photo in its own colors with a serif headline on the dark side.
// The text always sits in the same max-w-6xl container, so its left and right
// padding are identical on every page. Wrap one word of the title in <em> to set
// it in italic pink.
export default function PageHero({ eyebrow, title, subtitle }) {
  useEffect(loadSerifFont, [])

  return (
    <header className="ph-hero relative overflow-hidden max-w-[1920px] mx-auto flex items-center min-h-[300px] md:min-h-[360px]"
      style={{ backgroundColor:"#2a1d14", animation:"pageRise 0.6s ease 0.05s both" }}>
      <style>{`
        @keyframes pageRise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
        .ph-serif{font-family:${SERIF_FONT};font-optical-sizing:auto;letter-spacing:-0.01em}
        .ph-hero h1 em{font-style:italic;font-weight:400;color:#F2C4D3}
        .ph-shade{background:linear-gradient(to right,rgba(28,18,10,0.8) 0%,rgba(28,18,10,0.58) 40%,rgba(28,18,10,0.1) 68%,rgba(28,18,10,0) 100%)}
        @media (max-width: 767px){
          .ph-shade{background:linear-gradient(to bottom,rgba(28,18,10,0.58) 0%,rgba(28,18,10,0.74) 100%)}
        }
      `}</style>

      <SkeletonImage src={pageBg5} alt="" tone="dark" className="absolute inset-0 w-full h-full object-cover object-[72%_center] md:object-right"/>
      <div className="ph-shade absolute inset-0"/>

      <div className="relative z-10 w-full max-w-6xl mx-auto px-6 sm:px-10 py-14">
        <div className="max-w-xl">
          {eyebrow && (
            <p className="ph-serif italic text-[17px] mb-3" style={{ color:"#E9C8D2" }}>{eyebrow}</p>
          )}
          <h1 className="ph-serif text-[38px] sm:text-[50px] lg:text-[56px] font-medium leading-[1.04] mb-4" style={{ color:"#FBF6EC" }}>
            {title}
          </h1>
          {subtitle && (
            <p className="text-base sm:text-[17px] leading-relaxed max-w-lg" style={{ color:"rgba(251,246,236,0.82)" }}>
              {subtitle}
            </p>
          )}
        </div>
      </div>
    </header>
  )
}
