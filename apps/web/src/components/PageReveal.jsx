import { useLayoutEffect, useRef } from "react"

/*
  PageReveal: wraps a customer page so it eases in instead of snapping into place.

  - The whole page fades in on open.
  - The page's top-level sections rise in gently as they scroll into view.
  - Items inside grids and stacked lists (product cards, FAQ questions, rows) follow
    with a small stagger, including items that arrive later from the API.

  Everything is cleaned up once revealed, so hover effects and layout behave exactly as
  before. Elements that already run their own animation, fixed/absolute elements and
  anything marked data-no-reveal are left alone. Honors prefers-reduced-motion.
*/

const STYLE_ID = "page-reveal-style"
const CSS = `
@keyframes prPageIn{from{opacity:0}to{opacity:1}}
.pr-page{animation:prPageIn .35s ease-out both}
.pr-hide{opacity:0;transform:translate3d(0,var(--pr-shift,18px),0)}
.pr-hide.pr-in{opacity:1;transform:none;
  transition:opacity .55s ease-out,transform .7s cubic-bezier(.2,.7,.2,1);
  transition-delay:var(--pr-delay,0ms)}
@media (prefers-reduced-motion: reduce){
  .pr-page{animation:none}
  .pr-hide{opacity:1;transform:none}
}
`

const MAX_GRID_ITEMS = 60
const STAGGER_MS = 55
const MAX_STAGGER_STEPS = 7

function ensureStyles() {
  if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return
  const el = document.createElement("style")
  el.id = STYLE_ID
  el.textContent = CSS
  document.head.appendChild(el)
}

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
}

function skip(el) {
  if (!(el instanceof HTMLElement)) return true
  if (el.closest("[data-no-reveal]")) return true
  if (el.tagName === "STYLE" || el.tagName === "SCRIPT") return true
  const cs = getComputedStyle(el)
  if (cs.display === "none" || cs.visibility === "hidden") return true
  if (cs.position === "fixed" || cs.position === "absolute") return true
  // Already animating on its own (page-specific entrances, shimmers, spinners).
  if (cs.animationName && cs.animationName !== "none") return true
  if (parseFloat(cs.opacity) === 0) return true
  return false
}

// Walk down single-child wrappers until we reach the level that holds the page sections.
function sectionContainer(root) {
  let level = root
  for (let depth = 0; depth < 5; depth++) {
    const kids = Array.from(level.children).filter(k => k.tagName !== "STYLE" && k.tagName !== "SCRIPT")
    if (kids.length !== 1) return level
    level = kids[0]
  }
  return level
}

const LIST_SELECTOR = '.grid, [class*="space-y-"], .flex-col'
const MIN_ITEM_HEIGHT = 32

// Grids (product cards, tiles) and stacked lists (FAQ questions, rows) whose items
// should follow each other in. Tiny items such as lines of text are left alone.
function isRevealGrid(el) {
  if (!(el instanceof HTMLElement)) return false
  const cls = typeof el.className === "string" ? el.className : ""
  const isGrid = el.classList.contains("grid")
  const isStack = /(^|\s)(\w+:)?space-y-/.test(cls) ||
    (el.classList.contains("flex-col") && /(^|\s)(\w+:)?gap-/.test(cls))
  if (!isGrid && !isStack) return false
  const n = el.children.length
  return n >= 2 && n <= MAX_GRID_ITEMS
}

export default function PageReveal({ children }) {
  const ref = useRef(null)

  useLayoutEffect(() => {
    const root = ref.current
    if (!root || typeof IntersectionObserver === "undefined") return
    ensureStyles()
    if (reducedMotion()) return

    const tracked = new Set()
    let pending = []
    let frame = 0

    const finish = el => {
      el.classList.remove("pr-hide", "pr-in")
      el.style.removeProperty("--pr-delay")
      el.style.removeProperty("--pr-shift")
      tracked.delete(el)
    }

    const flush = () => {
      frame = 0
      // Reveal in reading order with a short stagger.
      const batch = pending.sort((a, b) =>
        a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
      )
      pending = []
      batch.forEach((el, i) => {
        el.style.setProperty("--pr-delay", `${Math.min(i, MAX_STAGGER_STEPS) * STAGGER_MS}ms`)
        el.classList.add("pr-in")
        const done = e => {
          if (e && e.target !== el) return
          el.removeEventListener("transitionend", done)
          finish(el)
        }
        el.addEventListener("transitionend", done)
        // Safety net in case transitionend never fires (tab hidden, element removed, etc.).
        setTimeout(() => { if (tracked.has(el)) done() }, 1400 + Math.min(i, MAX_STAGGER_STEPS) * STAGGER_MS)
      })
    }

    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return
        io.unobserve(entry.target)
        pending.push(entry.target)
      })
      if (pending.length && !frame) frame = requestAnimationFrame(flush)
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.01 })

    const hide = (el, shift) => {
      if (tracked.has(el) || skip(el)) return
      tracked.add(el)
      if (shift) el.style.setProperty("--pr-shift", shift)
      el.classList.add("pr-hide")
      io.observe(el)
    }

    const hideItem = item => {
      if (item instanceof HTMLElement && item.offsetHeight >= MIN_ITEM_HEIGHT) hide(item, "12px")
    }

    const hideGridItems = scope => {
      const grids = []
      if (isRevealGrid(scope)) grids.push(scope)
      scope.querySelectorAll?.(LIST_SELECTOR).forEach(g => { if (isRevealGrid(g)) grids.push(g) })
      grids.forEach(grid => Array.from(grid.children).forEach(hideItem))
    }

    const container = sectionContainer(root)
    Array.from(container.children).forEach(block => {
      hide(block)
      hideGridItems(block)
    })

    // Content that shows up later (API results replacing skeletons, filters, pagination).
    const mo = new MutationObserver(records => {
      records.forEach(record => {
        record.addedNodes.forEach(node => {
          if (!(node instanceof HTMLElement)) return
          const parent = node.parentElement
          if (!parent) return
          if (parent === container) {
            hide(node)
            hideGridItems(node)
          } else if (isRevealGrid(parent)) {
            hideItem(node)
            hideGridItems(node)
          } else {
            hideGridItems(node)
          }
        })
      })
    })
    mo.observe(root, { childList: true, subtree: true })

    return () => {
      mo.disconnect()
      io.disconnect()
      if (frame) cancelAnimationFrame(frame)
      tracked.forEach(el => el.classList.remove("pr-hide", "pr-in"))
      tracked.clear()
    }
  }, [])

  return (
    <div ref={ref} className="pr-page">
      {children}
    </div>
  )
}
