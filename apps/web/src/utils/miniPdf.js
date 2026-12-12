// A small, dependency-free PDF writer for admin reports.
//
// It covers what a tabular report needs: pages, Helvetica / Helvetica-Bold text
// (with real width metrics so text can be measured and truncated), filled and
// rounded rectangles, lines, circles and one or more JPEG images. Coordinates
// use a top-left origin (y grows downward) like the browser, and are converted
// to PDF space when written.

// Advance widths (per 1000 units) for character codes 32..126.
const HELVETICA = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
  1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
  333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
  556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
]
const HELVETICA_BOLD = [
  278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
  975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
  333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611,
  611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584,
]
const EXTRA_WIDTHS = {
  regular: { 128: 556, 133: 1000, 145: 222, 146: 222, 147: 333, 148: 333, 149: 350, 150: 556, 151: 1000, 183: 278 },
  bold: { 128: 556, 133: 1000, 145: 278, 146: 278, 147: 500, 148: 500, 149: 350, 150: 556, 151: 1000, 183: 278 },
}
// Unicode characters outside Latin-1 that WinAnsiEncoding still has.
const CP1252 = { 0x20ac: 128, 0x2026: 133, 0x2018: 145, 0x2019: 146, 0x201c: 147, 0x201d: 148, 0x2022: 149, 0x2013: 150, 0x2014: 151 }

// Turns a JS string into WinAnsi byte codes. The peso sign is spelled out.
export function toWinAnsi(input) {
  const str = String(input ?? "").replace(/₱\s?/g, "PHP ").replace(/[\r\n\t]+/g, " ")
  const out = []
  for (const ch of str) {
    const cp = ch.codePointAt(0)
    if (cp >= 32 && cp <= 126) out.push(cp)
    else if (CP1252[cp]) out.push(CP1252[cp])
    else if (cp >= 160 && cp <= 255) out.push(cp)
    else out.push(63) // "?"
  }
  return out
}

function charWidth(code, bold) {
  if (code >= 32 && code <= 126) return (bold ? HELVETICA_BOLD : HELVETICA)[code - 32]
  return EXTRA_WIDTHS[bold ? "bold" : "regular"][code] ?? 556
}

export function textWidth(str, size, bold = false) {
  let units = 0
  for (const code of toWinAnsi(str)) units += charWidth(code, bold)
  return (units * size) / 1000
}

// Shortens text with "..." so it fits inside maxWidth.
export function fitText(str, maxWidth, size, bold = false) {
  const text = String(str ?? "")
  if (textWidth(text, size, bold) <= maxWidth) return text
  const chars = Array.from(text)
  let lo = 0, hi = chars.length
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2)
    if (textWidth(chars.slice(0, mid).join("").trimEnd() + "...", size, bold) <= maxWidth) lo = mid
    else hi = mid - 1
  }
  return lo > 0 ? chars.slice(0, lo).join("").trimEnd() + "..." : ""
}

// Splits text into lines no wider than maxWidth (word wrap).
export function wrapText(str, maxWidth, size, bold = false) {
  const words = String(str ?? "").split(/\s+/).filter(Boolean)
  const lines = []
  let line = ""
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (textWidth(next, size, bold) <= maxWidth || !line) line = next
    else { lines.push(line); line = word }
  }
  if (line) lines.push(line)
  return lines.map(l => fitText(l, maxWidth, size, bold))
}

function num(n) {
  const v = Math.round(n * 100) / 100
  return Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/0+$/, "").replace(/\.$/, "")
}

function rgb(hex) {
  const h = String(hex || "#000000").replace("#", "")
  const full = h.length === 3 ? h.split("").map(c => c + c).join("") : h.padEnd(6, "0")
  const r = parseInt(full.slice(0, 2), 16) / 255
  const g = parseInt(full.slice(2, 4), 16) / 255
  const b = parseInt(full.slice(4, 6), 16) / 255
  return `${num(r)} ${num(g)} ${num(b)}`
}

function escapePdfString(codes) {
  let s = ""
  for (const c of codes) {
    if (c === 40 || c === 41 || c === 92) s += "\\" + String.fromCharCode(c)
    else if (c < 32 || c > 126) s += "\\" + c.toString(8).padStart(3, "0")
    else s += String.fromCharCode(c)
  }
  return s
}

function bytesToBinaryString(bytes) {
  let s = ""
  const CHUNK = 0x8000
  for (let i = 0; i < bytes.length; i += CHUNK) {
    s += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK))
  }
  return s
}

const KAPPA = 0.5522847498

export class PdfDocument {
  constructor({ width = 595.28, height = 841.89, title = "Report", author = "" } = {}) {
    this.width = width
    this.height = height
    this.title = title
    this.author = author
    this.pages = []
    this.images = []
    this.page = null
  }

  addPage() {
    this.page = { ops: [] }
    this.pages.push(this.page)
    return this.page
  }

  get pageCount() { return this.pages.length }

  usePage(index) { this.page = this.pages[index] }

  _op(s) { this.page.ops.push(s) }
  _y(y) { return this.height - y }

  textWidth(str, size, bold = false) { return textWidth(str, size, bold) }
  fitText(str, maxWidth, size, bold = false) { return fitText(str, maxWidth, size, bold) }
  wrapText(str, maxWidth, size, bold = false) { return wrapText(str, maxWidth, size, bold) }

  // y is the text baseline, measured from the top of the page.
  text(str, x, y, { size = 10, bold = false, color = "#111827", align = "left", maxWidth } = {}) {
    let value = String(str ?? "")
    if (maxWidth) value = fitText(value, maxWidth, size, bold)
    if (!value) return
    const w = textWidth(value, size, bold)
    const dx = align === "right" ? x - w : align === "center" ? x - w / 2 : x
    this._op(`BT /${bold ? "F2" : "F1"} ${num(size)} Tf ${rgb(color)} rg ${num(dx)} ${num(this._y(y))} Td (${escapePdfString(toWinAnsi(value))}) Tj ET`)
  }

  rect(x, y, w, h, { fill, stroke, lineWidth = 1, radius = 0 } = {}) {
    const parts = []
    if (fill) parts.push(`${rgb(fill)} rg`)
    if (stroke) parts.push(`${rgb(stroke)} RG ${num(lineWidth)} w`)
    const r = Math.min(radius, w / 2, h / 2)
    if (r > 0) {
      const x0 = x, x1 = x + w, top = this._y(y), bot = this._y(y + h), k = r * KAPPA
      parts.push(
        `${num(x0 + r)} ${num(top)} m`,
        `${num(x1 - r)} ${num(top)} l`,
        `${num(x1 - r + k)} ${num(top)} ${num(x1)} ${num(top - r + k)} ${num(x1)} ${num(top - r)} c`,
        `${num(x1)} ${num(bot + r)} l`,
        `${num(x1)} ${num(bot + r - k)} ${num(x1 - r + k)} ${num(bot)} ${num(x1 - r)} ${num(bot)} c`,
        `${num(x0 + r)} ${num(bot)} l`,
        `${num(x0 + r - k)} ${num(bot)} ${num(x0)} ${num(bot + r - k)} ${num(x0)} ${num(bot + r)} c`,
        `${num(x0)} ${num(top - r)} l`,
        `${num(x0)} ${num(top - r + k)} ${num(x0 + r - k)} ${num(top)} ${num(x0 + r)} ${num(top)} c`,
        "h",
      )
    } else {
      parts.push(`${num(x)} ${num(this._y(y + h))} ${num(w)} ${num(h)} re`)
    }
    parts.push(fill && stroke ? "B" : fill ? "f" : "S")
    this._op(parts.join(" "))
  }

  circle(cx, cy, r, { fill = "#000000" } = {}) {
    const k = r * KAPPA, y = this._y(cy)
    this._op([
      `${rgb(fill)} rg`,
      `${num(cx + r)} ${num(y)} m`,
      `${num(cx + r)} ${num(y + k)} ${num(cx + k)} ${num(y + r)} ${num(cx)} ${num(y + r)} c`,
      `${num(cx - k)} ${num(y + r)} ${num(cx - r)} ${num(y + k)} ${num(cx - r)} ${num(y)} c`,
      `${num(cx - r)} ${num(y - k)} ${num(cx - k)} ${num(y - r)} ${num(cx)} ${num(y - r)} c`,
      `${num(cx + k)} ${num(y - r)} ${num(cx + r)} ${num(y - k)} ${num(cx + r)} ${num(y)} c`,
      "f",
    ].join(" "))
  }

  line(x1, y1, x2, y2, { color = "#e5e7eb", width = 0.75 } = {}) {
    this._op(`${rgb(color)} RG ${num(width)} w ${num(x1)} ${num(this._y(y1))} m ${num(x2)} ${num(this._y(y2))} l S`)
  }

  // Registers a JPEG (Uint8Array) and returns a handle for drawImage().
  addJpeg(bytes, pixelWidth, pixelHeight) {
    const name = `Im${this.images.length + 1}`
    this.images.push({ name, bytes, w: pixelWidth, h: pixelHeight })
    return name
  }

  drawImage(name, x, y, w, h) {
    this._op(`q ${num(w)} 0 0 ${num(h)} ${num(x)} ${num(this._y(y + h))} cm /${name} Do Q`)
  }

  toBytes() {
    const objects = [] // index 0 => object 1
    const add = (body) => { objects.push(body); return objects.length }

    const catalogId = add(null)
    const pagesId = add(null)
    const fontRegular = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>")
    const fontBold = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>")
    const imageRefs = this.images.map(img => {
      const data = bytesToBinaryString(img.bytes)
      const id = add(`<< /Type /XObject /Subtype /Image /Width ${img.w} /Height ${img.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${data.length} >>\nstream\n${data}\nendstream`)
      return `/${img.name} ${id} 0 R`
    })
    const xobjects = imageRefs.length ? ` /XObject << ${imageRefs.join(" ")} >>` : ""

    const pageIds = this.pages.map(page => {
      const content = page.ops.join("\n")
      const contentId = add(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`)
      return add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${num(this.width)} ${num(this.height)}] /Resources << /Font << /F1 ${fontRegular} 0 R /F2 ${fontBold} 0 R >>${xobjects} >> /Contents ${contentId} 0 R >>`)
    })
    objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`
    objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`
    const info = add(`<< /Title (${escapePdfString(toWinAnsi(this.title))}) /Author (${escapePdfString(toWinAnsi(this.author))}) /Producer (Esting's Admin) >>`)

    let out = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n"
    const offsets = []
    objects.forEach((body, i) => {
      offsets.push(out.length)
      out += `${i + 1} 0 obj\n${body}\nendobj\n`
    })
    const xrefAt = out.length
    out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
    offsets.forEach(o => { out += `${String(o).padStart(10, "0")} 00000 n \n` })
    out += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R /Info ${info} 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`

    const bytes = new Uint8Array(out.length)
    for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 0xff
    return bytes
  }

  toBlob() {
    return new Blob([this.toBytes()], { type: "application/pdf" })
  }
}

// Renders an image URL (SVG, PNG...) onto a white canvas and returns JPEG bytes.
export async function imageUrlToJpeg(url, { width = 660, background = "#ffffff", quality = 0.92 } = {}) {
  const img = new Image()
  img.decoding = "async"
  img.src = url
  await img.decode()
  const ratio = (img.naturalHeight || 1) / (img.naturalWidth || 1)
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = Math.max(1, Math.round(width * ratio))
  const ctx = canvas.getContext("2d")
  ctx.fillStyle = background
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise((resolve, reject) =>
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error("Could not render image"))), "image/jpeg", quality))
  return { bytes: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height }
}
