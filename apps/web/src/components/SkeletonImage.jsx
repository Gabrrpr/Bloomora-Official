import { useLayoutEffect, useRef, useState } from "react"

/*
  SkeletonImage: a drop-in <img> that shows a soft shimmer while the photo
  loads, then fades the photo in. No wrapper element, so layouts and sizes
  stay exactly as they were.

  tone:
    "auto"  light paper shimmer, dark slate shimmer in dark mode (default)
    "light" always the light paper shimmer (prints, light cards)
    "dark"  transparent base with a faint white sweep (photos on dark bases)

  fallbackSrc: optional image to swap in once if the main one fails.
*/

const STYLE_ID = "sk-style"

const CSS = `
@keyframes skShimmer{0%{background-position:150% 0}100%{background-position:-50% 0}}
@keyframes skFade{from{opacity:0}}
.sk-loading{color:transparent;background-repeat:no-repeat;background-size:200% 100%;animation:skShimmer 1.4s ease-in-out infinite;
  background-color:#F1ECE4;background-image:linear-gradient(100deg,rgba(255,255,255,0) 34%,rgba(255,255,255,.75) 50%,rgba(255,255,255,0) 66%)}
[data-theme="dark"] .sk-loading.sk-tone-auto{background-color:#1f2937;
  background-image:linear-gradient(100deg,rgba(255,255,255,0) 34%,rgba(255,255,255,.08) 50%,rgba(255,255,255,0) 66%)}
.sk-loading.sk-tone-dark,[data-theme="dark"] .sk-loading.sk-tone-dark{background-color:rgba(255,255,255,.03);
  background-image:linear-gradient(100deg,rgba(255,255,255,0) 38%,rgba(255,255,255,.15) 50%,rgba(255,255,255,0) 62%)}
.sk-in{animation:skFade .3s ease-out both}
@media (prefers-reduced-motion: reduce){.sk-loading{animation:none}.sk-in{animation:none}}
`

export function ensureSkeletonStyles() {
  if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return
  const el = document.createElement("style")
  el.id = STYLE_ID
  el.textContent = CSS
  document.head.appendChild(el)
}

export default function SkeletonImage({
  src,
  alt = "",
  className = "",
  tone = "auto",
  fallbackSrc,
  onLoad,
  onError,
  ...rest
}) {
  const ref = useRef(null)
  const [doneSrc, setDoneSrc] = useState(null)
  const [instant, setInstant] = useState(false)
  const done = !src || doneSrc === src

  useLayoutEffect(() => {
    ensureSkeletonStyles()
    const img = ref.current
    if (img) img.removeAttribute("data-sk-fallback")
    // Already in the browser cache: show it straight away, no shimmer flash.
    if (src && img && img.complete && img.naturalWidth > 0) {
      setInstant(true)
      setDoneSrc(src)
    } else {
      setInstant(false)
    }
  }, [src])

  const handleLoad = (e) => {
    setDoneSrc(src)
    onLoad?.(e)
  }

  const handleError = (e) => {
    const img = e.currentTarget
    const before = img.getAttribute("src")
    onError?.(e)
    if (fallbackSrc && !img.getAttribute("data-sk-fallback") && img.getAttribute("src") === before) {
      img.setAttribute("data-sk-fallback", "1")
      img.src = fallbackSrc
    }
    // If a fallback was swapped in, keep shimmering until it loads.
    if (img.getAttribute("src") !== before) return
    setDoneSrc(src)
  }

  const state = done ? (instant ? "" : "sk-in") : `sk-loading sk-tone-${tone}`

  return (
    <img
      ref={ref}
      src={src}
      alt={alt}
      className={`${className} ${state}`.trim()}
      onLoad={handleLoad}
      onError={handleError}
      {...rest}
    />
  )
}
