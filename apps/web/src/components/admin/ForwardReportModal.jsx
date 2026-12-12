import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { api } from "../../services/api.js"
import { useAuth } from "../../context/AuthContext"
import { PdfDocument, imageUrlToJpeg } from "../../utils/miniPdf.js"
import estingsLogo from "../../assets/Estings.svg"

// Forward the orders report to another branch by email.
//
// Browsers can't attach files to a mailto: link, so the report is built as a PDF
// right here and handed to the user's email app in the most direct way the device
// allows:
//   - phones, tablets and Macs: the system share sheet (Mail, Gmail, Outlook...)
//     opens a new email with the PDF and the message already in it;
//   - other computers: an email draft file (.eml) downloads, which opens in
//     Outlook or Mail with the address, subject, message and PDF filled in;
//   - "Use Gmail instead": opens Gmail's compose window with everything except the
//     attachment (the PDF downloads alongside so it can be dragged in).
// Either way a person still reviews the email and presses Send.

const DG = "#0C573E"
const G = "#2E8B34"
const DEFAULT_BRANCH_LABEL = "San Fernando, Pampanga"
const FALLBACK_BRANCH_EMAIL = "paulinemapoyph@gmail.com"
const MAX_REPORT_ORDERS = 1000
const FETCH_CHUNK = 100

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

// YYYY-MM-DD in the viewer's own time zone (toISOString would use UTC).
const localIsoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
const scopeLine = (parts, count) => [...(parts || []), `${count} order${count === 1 ? "" : "s"}`].join(" · ")

const money = (n) => `PHP ${(Number(n) || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const fileSize = (bytes) => bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`

function canShareFiles() {
  try {
    if (typeof navigator === "undefined" || !navigator.canShare || !navigator.share) return false
    const probe = new File(["%PDF-1.4"], "probe.pdf", { type: "application/pdf" })
    return navigator.canShare({ files: [probe] })
  } catch {
    return false
  }
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

// Base64 for UTF-8 text and for binary data, wrapped at 76 characters for email.
function base64Utf8(text) {
  const bytes = new TextEncoder().encode(text)
  return base64Bytes(bytes)
}
function base64Bytes(bytes) {
  let bin = ""
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}
const wrap76 = (s) => s.replace(/(.{76})/g, "$1\r\n")

async function buildEmlDraft({ to, subject, body, pdfBlob, filename }) {
  const boundary = `esting-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  const pdfBytes = new Uint8Array(await pdfBlob.arrayBuffer())
  const lines = [
    `To: ${to}`,
    `Subject: =?UTF-8?B?${base64Utf8(subject)}?=`,
    "X-Unsent: 1",
    "MIME-Version: 1.0",
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    wrap76(base64Utf8(body.replace(/\r?\n/g, "\r\n"))),
    `--${boundary}`,
    `Content-Type: application/pdf; name="${filename}"`,
    `Content-Disposition: attachment; filename="${filename}"`,
    "Content-Transfer-Encoding: base64",
    "",
    wrap76(base64Bytes(pdfBytes)),
    `--${boundary}--`,
    "",
  ]
  return new Blob([lines.join("\r\n")], { type: "message/rfc822" })
}

// ── PDF layout ────────────────────────────────────────────────────────────────
const STATUS_COLORS = {
  Pending: "#d97706",
  Confirmed: "#2563eb",
  Preparing: "#7c3aed",
  "Ready for Pickup": "#0891b2",
  "Out for Delivery": "#0284c7",
  Delivered: G,
  Completed: DG,
  Cancelled: "#dc2626",
}

function paymentStyle(status) {
  const v = String(status || "pending").toLowerCase()
  if (["paid", "completed", "success", "successful"].includes(v)) return { fg: "#166534", bg: "#dcfce7" }
  if (["failed", "refunded", "declined", "cancelled", "payment_failed"].includes(v)) return { fg: "#b91c1c", bg: "#fee2e2" }
  return { fg: "#92400e", bg: "#fef3c7" }
}

function buildReportPdf({ orders, scope, preparedFor, generatedAt, statusOrder, formatStatus, formatBranch, logo, author }) {
  const doc = new PdfDocument({ title: "Orders Report", author })
  const logoImage = logo?.bytes ? doc.addJpeg(logo.bytes, logo.width, logo.height) : null
  const W = doc.width, H = doc.height, M = 40, CW = W - M * 2
  const BOTTOM = H - 58
  const dateLong = generatedAt.toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" })
  const timeShort = generatedAt.toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit" })
  const ref = `ORD-${localIsoDate(generatedAt).replace(/-/g, "")}`

  // Groups by status, in the same order as the printed report.
  const groupsMap = new Map()
  orders.forEach(o => {
    const key = formatStatus(o.status)
    if (!groupsMap.has(key)) groupsMap.set(key, [])
    groupsMap.get(key).push(o)
  })
  const rank = (k) => { const i = statusOrder.indexOf(k); return i === -1 ? 99 : i }
  const groups = Array.from(groupsMap.entries())
    .sort((a, b) => rank(a[0]) - rank(b[0]) || a[0].localeCompare(b[0]))
    .map(([label, items]) => ({ label, items, value: items.reduce((s, o) => s + (parseFloat(o.total_amount) || 0), 0) }))

  const count = (k) => groupsMap.get(k)?.length || 0
  const salesValue = orders.filter(o => formatStatus(o.status) !== "Cancelled").reduce((s, o) => s + (parseFloat(o.total_amount) || 0), 0)
  const openOrders = ["Pending", "Confirmed", "Preparing", "Ready for Pickup", "Out for Delivery"].reduce((s, k) => s + count(k), 0)
  const doneOrders = count("Delivered") + count("Completed")

  const columns = [
    { key: "idx", label: "#", w: 22 },
    { key: "id", label: "ORDER ID", w: 92 },
    { key: "cust", label: "CUSTOMER", w: 150 },
    { key: "branch", label: "BRANCH", w: 62 },
    { key: "pay", label: "PAYMENT", w: 58 },
    { key: "date", label: "ORDER DATE", w: 64 },
    { key: "total", label: "TOTAL", w: CW - (22 + 92 + 150 + 62 + 58 + 64), align: "right" },
  ]

  let y = 0
  const startPage = (first) => {
    doc.addPage()
    doc.rect(0, 0, W, 7, { fill: DG })
    doc.rect(0, 7, W, 2.5, { fill: G })
    doc.rect(W - 150, 7, 150, 2.5, { fill: "#f472b6" })
    if (first) return
    doc.text("Orders Report", M, 34, { size: 11, bold: true, color: DG })
    doc.text(`continued  ·  ${dateLong}`, M + doc.textWidth("Orders Report", 11, true) + 8, 34, { size: 8.5, color: "#6b7280" })
    doc.text("Esting's Flower International Inc.", W - M, 34, { size: 8.5, color: "#6b7280", align: "right" })
    doc.line(M, 44, W - M, 44, { color: "#e5e7eb" })
    y = 60
  }

  const tableHeader = () => {
    doc.rect(M, y, CW, 20, { fill: DG, radius: 4 })
    let x = M
    columns.forEach(c => {
      const pad = 7
      if (c.align === "right") doc.text(c.label, x + c.w - pad, y + 13.2, { size: 7, bold: true, color: "#ffffff", align: "right" })
      else doc.text(c.label, x + pad, y + 13.2, { size: 7, bold: true, color: "#ffffff" })
      x += c.w
    })
    y += 22
  }

  const sectionHead = (group, continued) => {
    const color = STATUS_COLORS[group.label] || "#64748b"
    doc.circle(M + 5, y + 7, 4, { fill: color })
    const title = continued ? `${group.label} (continued)` : group.label
    doc.text(title, M + 15, y + 11, { size: 12, bold: true, color: "#111827" })
    const meta = `${group.items.length} order${group.items.length === 1 ? "" : "s"}  ·  ${money(group.value)}`
    doc.text(meta, W - M, y + 11, { size: 8.5, color: "#6b7280", align: "right" })
    y += 20
  }

  // ── Page 1 header ──
  startPage(true)
  if (logoImage) {
    const h = 40, w = h * (logo.width / logo.height)
    doc.drawImage(logoImage, M, 26, w, h)
  } else {
    doc.text("Esting's", M, 56, { size: 26, bold: true, color: G })
  }
  doc.text("Flower International Inc.", M, 80, { size: 8.5, color: "#6b7280" })

  doc.text(preparedFor ? "FORWARDED REPORT" : "REPORT", W - M, 34, { size: 7.5, bold: true, color: "#db2777", align: "right" })
  doc.text("Orders Report", W - M, 56, { size: 21, bold: true, color: "#111827", align: "right" })
  if (preparedFor) doc.text(`For the ${preparedFor} branch`, W - M, 70, { size: 9, bold: true, color: G, align: "right", maxWidth: 300 })
  doc.text(`Generated ${dateLong} at ${timeShort}  ·  Ref: ${ref}`, W - M, 83, { size: 8, color: "#6b7280", align: "right" })

  doc.line(M, 96, W - M, 96, { color: "#e5e7eb" })

  // Scope strip
  doc.rect(M, 106, CW, 24, { fill: "#f0fdf4", radius: 6 })
  doc.text("COVERS", M + 10, 121, { size: 7, bold: true, color: G })
  doc.text(scope, M + 52, 121.2, { size: 8.5, color: DG, maxWidth: CW - 62 })

  // Summary cards
  const cards = [
    { label: "TOTAL ORDERS", value: String(orders.length), cap: `${groups.length} status group${groups.length === 1 ? "" : "s"}`, color: G, tint: "#f0fdf4" },
    { label: "SALES VALUE", value: money(salesValue), cap: "Excludes cancelled", color: DG, tint: "#ecfdf5" },
    { label: "OPEN ORDERS", value: String(openOrders), cap: "Pending to out for delivery", color: "#d97706", tint: "#fffbeb" },
    { label: "CANCELLED", value: String(count("Cancelled")), cap: `${doneOrders} delivered or completed`, color: "#dc2626", tint: "#fef2f2" },
  ]
  const gap = 10, cardW = (CW - gap * 3) / 4, cardY = 142, cardH = 62
  cards.forEach((c, i) => {
    const x = M + i * (cardW + gap)
    doc.rect(x, cardY, cardW, cardH, { fill: c.tint, radius: 7 })
    doc.rect(x, cardY + 10, 3, cardH - 20, { fill: c.color, radius: 1.5 })
    doc.text(c.label, x + 12, cardY + 17, { size: 6.8, bold: true, color: "#6b7280" })
    const valueSize = doc.textWidth(c.value, 16, true) > cardW - 20 ? 12.5 : 16
    doc.text(c.value, x + 12, cardY + 38, { size: valueSize, bold: true, color: c.color, maxWidth: cardW - 18 })
    doc.text(c.cap, x + 12, cardY + 52, { size: 7, color: "#6b7280", maxWidth: cardW - 18 })
  })
  y = cardY + cardH + 22

  // ── Order tables ──
  if (!orders.length) {
    doc.rect(M, y, CW, 60, { fill: "#f9fafb", radius: 8 })
    doc.text("No orders match this report's filters.", W / 2, y + 34, { size: 10, color: "#6b7280", align: "center" })
    y += 70
  }

  const ROW_H = 28
  groups.forEach(group => {
    if (y + 20 + 22 + ROW_H > BOTTOM) startPage(false)
    sectionHead(group, false)
    tableHeader()
    group.items.forEach((o, i) => {
      if (y + ROW_H > BOTTOM) {
        startPage(false)
        sectionHead(group, true)
        tableHeader()
      }
      if (i % 2 === 1) doc.rect(M, y, CW, ROW_H, { fill: "#f7faf8" })
      doc.line(M, y + ROW_H, M + CW, y + ROW_H, { color: "#edf1ee", width: 0.6 })

      let x = M
      const pad = 7
      const base = y + 12
      const cells = {
        idx: () => doc.text(String(i + 1), x + pad, base + 4, { size: 8, color: "#9ca3af" }),
        id: (c) => doc.text(o.order_number || String(o.id || "").slice(0, 8), x + pad, base + 4, { size: 8.5, bold: true, color: "#111827", maxWidth: c.w - pad * 2 }),
        cust: (c) => {
          const name = o.customer_name || "Walk-in customer"
          if (o.customer_email) {
            doc.text(name, x + pad, base, { size: 8.5, color: "#111827", maxWidth: c.w - pad * 2 })
            doc.text(o.customer_email, x + pad, base + 10, { size: 7, color: "#6b7280", maxWidth: c.w - pad * 2 })
          } else {
            doc.text(name, x + pad, base + 4, { size: 8.5, color: "#111827", maxWidth: c.w - pad * 2 })
          }
        },
        branch: (c) => doc.text(formatBranch(o), x + pad, base + 4, { size: 8, color: "#4b5563", maxWidth: c.w - pad * 2 }),
        pay: (c) => {
          const label = String(o.payment_status || "pending").replace(/_/g, " ")
          const pretty = label.charAt(0).toUpperCase() + label.slice(1)
          const st = paymentStyle(o.payment_status)
          const tw = Math.min(doc.textWidth(pretty, 7, true) + 12, c.w - pad * 2 + 4)
          doc.rect(x + pad - 2, y + 8, tw, 13, { fill: st.bg, radius: 6.5 })
          doc.text(pretty, x + pad + 4, y + 17.2, { size: 7, bold: true, color: st.fg, maxWidth: tw - 10 })
        },
        date: () => {
          const d = o.created_at ? new Date(o.created_at) : null
          const txt = d && !isNaN(d) ? d.toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" }) : "-"
          doc.text(txt, x + pad, base + 4, { size: 8, color: "#4b5563" })
        },
        total: (c) => doc.text(money(o.total_amount), x + c.w - pad, base + 4, { size: 8.5, bold: true, color: "#111827", align: "right" }),
      }
      columns.forEach(c => { cells[c.key](c); x += c.w })
      y += ROW_H
    })
    y += 16
  })

  // Grand total band
  if (orders.length) {
    if (y + 40 > BOTTOM) startPage(false)
    doc.rect(M, y, CW, 34, { fill: DG, radius: 8 })
    doc.text("Sales value (excludes cancelled)", M + 14, y + 21, { size: 9.5, bold: true, color: "#ffffff" })
    doc.text(`${orders.length} order${orders.length === 1 ? "" : "s"}`, M + 14 + doc.textWidth("Sales value (excludes cancelled)", 9.5, true) + 10, y + 21, { size: 8.5, color: "#bbf7d0" })
    doc.text(money(salesValue), W - M - 14, y + 21.5, { size: 12, bold: true, color: "#ffffff", align: "right" })
  }

  // Footers, now that the page count is known.
  const total = doc.pageCount
  for (let p = 0; p < total; p++) {
    doc.usePage(p)
    doc.line(M, H - 40, W - M, H - 40, { color: "#e5e7eb" })
    doc.text(`Esting's Flower International Inc.  ·  Orders Report  ·  ${ref}`, M, H - 26, { size: 7.5, color: "#9ca3af" })
    doc.text(`Page ${p + 1} of ${total}`, W - M, H - 26, { size: 7.5, bold: true, color: "#6b7280", align: "right" })
  }

  return { blob: doc.toBlob(), pages: total }
}

// ── Modal ─────────────────────────────────────────────────────────────────────
export default function ForwardReportModal({
  isOpen,
  onClose,
  isDark,
  filters,          // { status, search, branch, dateRange } exactly as the orders page uses them
  scopeParts,       // the orders page's active filters, e.g. ["All Statuses", "Branch: Manila"]
  pageOrders,       // the orders already on screen
  totalOrders,      // total matching the filters
  statusOrder,      // status keys in report order
  formatStatus,
  formatBranch,
}) {
  const { user } = useAuth() || {}
  const [to, setTo] = useState("")
  const [savedTo, setSavedTo] = useState("")
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [report, setReport] = useState(null) // { file, url, pages, count }
  const [phase, setPhase] = useState("preparing") // preparing | ready | error
  const [error, setError] = useState("")
  const [result, setResult] = useState(null) // { kind, text }
  const [copied, setCopied] = useState(false)
  const dialogRef = useRef(null)
  const resultRef = useRef(null)
  const shareable = useMemo(() => canShareFiles(), [])

  const generatedAt = useMemo(() => new Date(), [isOpen]) // eslint-disable-line react-hooks/exhaustive-deps
  const dateLong = generatedAt.toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" })
  const timeShort = generatedAt.toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit" })
  const filename = `Estings-Orders-Report-${localIsoDate(generatedAt)}.pdf`
  const senderName = [user?.firstName, user?.lastName].filter(Boolean).join(" ")

  // Recipient: the saved branch address.
  useEffect(() => {
    if (!isOpen) return
    let alive = true
    setResult(null); setError(""); setCopied(false); setMessage("")
    api.getBranchEmail?.()
      .then(res => { if (!alive) return; const e = res?.email || FALLBACK_BRANCH_EMAIL; setTo(e); setSavedTo(e) })
      .catch(() => { if (alive) { setTo(FALLBACK_BRANCH_EMAIL); setSavedTo(FALLBACK_BRANCH_EMAIL) } })
    return () => { alive = false }
  }, [isOpen])

  // Build the PDF as soon as the dialog opens, so the email button works instantly.
  useEffect(() => {
    if (!isOpen) return
    let alive = true
    let objectUrl = null
    setPhase("preparing"); setReport(null)
    ;(async () => {
      try {
        let orders = Array.isArray(pageOrders) ? pageOrders : []
        const target = Math.min(Number(totalOrders) || 0, MAX_REPORT_ORDERS)
        if (target > orders.length) {
          const offsets = []
          for (let off = 0; off < target; off += FETCH_CHUNK) offsets.push(off)
          const chunks = await Promise.all(offsets.map(offset => api.getAdminOrders({
            status: filters?.status,
            search: filters?.search?.trim() || undefined,
            branch: filters?.branch,
            date_range: filters?.dateRange,
            limit: FETCH_CHUNK,
            offset,
            paginated: true,
          })))
          const seen = new Set()
          orders = chunks.flatMap(c => (Array.isArray(c?.items) ? c.items : [])).filter(o => {
            const k = o.id || o.order_number
            if (seen.has(k)) return false
            seen.add(k)
            return true
          })
        }
        let logo = null
        try {
          logo = await imageUrlToJpeg(estingsLogo, { width: 660 })
        } catch { logo = null }

        const { blob, pages } = buildReportPdf({
          orders, scope: scopeLine(scopeParts, orders.length), preparedFor: DEFAULT_BRANCH_LABEL, generatedAt,
          statusOrder, formatStatus, formatBranch, logo, author: senderName || "Esting's admin",
        })
        if (!alive) return
        const file = new File([blob], filename, { type: "application/pdf" })
        objectUrl = URL.createObjectURL(file)
        setReport({ file, url: objectUrl, pages, count: orders.length, capped: (Number(totalOrders) || 0) > MAX_REPORT_ORDERS })
        setPhase("ready")
      } catch (err) {
        console.error(err)
        if (!alive) return
        setError(err?.message || "Could not prepare the report.")
        setPhase("error")
      }
    })()
    return () => { alive = false; if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [isOpen]) // eslint-disable-line react-hooks/exhaustive-deps

  // Default subject and message (filled once per opening, then editable).
  useEffect(() => {
    if (!isOpen) return
    setSubject(`Esting's orders report for ${DEFAULT_BRANCH_LABEL} (${dateLong})`)
  }, [isOpen, dateLong])

  useEffect(() => {
    if (!isOpen || !report) return
    setMessage(prev => prev || [
      `Hi ${DEFAULT_BRANCH_LABEL} team,`,
      "",
      `Attached is the orders report from the Esting's admin, generated on ${dateLong} at ${timeShort}.`,
      "",
      `Report covers: ${scopeLine(scopeParts, report.count)}`,
      "",
      "Please check the attached PDF and let us know if anything needs follow-up.",
      "",
      "Thank you,",
      senderName || "Esting's Admin",
      "Esting's Flower International Inc.",
    ].join("\n"))
  }, [isOpen, report]) // eslint-disable-line react-hooks/exhaustive-deps

  // Escape closes; focus the dialog on open.
  useEffect(() => {
    if (!isOpen) return
    const onKey = (e) => { if (e.key === "Escape") onClose?.() }
    window.addEventListener("keydown", onKey)
    dialogRef.current?.focus()
    return () => window.removeEventListener("keydown", onKey)
  }, [isOpen, onClose])

  // Bring the "what to do next" note into view (it sits below the message on phones).
  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" })
  }, [result])

  const validTo = EMAIL_RE.test(to.trim())
  const ready = phase === "ready" && report && validTo

  const rememberRecipient = useCallback(() => {
    const next = to.trim()
    if (next && next !== savedTo && EMAIL_RE.test(next)) {
      api.setBranchEmail?.(next).then(() => setSavedTo(next)).catch(() => {})
    }
  }, [to, savedTo])

  const openEmail = async () => {
    if (!ready) return
    const recipient = to.trim()
    rememberRecipient()
    if (shareable) {
      // Copy the address first (no await, so the share keeps the click gesture).
      navigator.clipboard?.writeText(recipient).catch(() => {})
      try {
        await navigator.share({ files: [report.file], title: subject, text: message })
        setResult({ kind: "share", text: `Pick Mail, Gmail or Outlook from the menu. The PDF and message are already in the email. The address ${recipient} is copied: paste it into "To", then press Send.` })
      } catch (err) {
        if (err?.name === "AbortError") return
        // Share failed for another reason: fall back to the email draft file.
        await downloadDraft(recipient)
      }
      return
    }
    await downloadDraft(recipient)
  }

  const downloadDraft = async (recipient) => {
    const eml = await buildEmlDraft({ to: recipient, subject, body: message, pdfBlob: report.file, filename })
    downloadBlob(eml, `Email to ${DEFAULT_BRANCH_LABEL.split(",")[0]} branch.eml`)
    setResult({ kind: "eml", text: "An email draft just downloaded. Open it and it appears in Outlook or Mail with the address, subject, message and PDF already attached. Check it, then press Send." })
  }

  const openGmail = () => {
    if (!ready) return
    const recipient = to.trim()
    rememberRecipient()
    downloadBlob(report.file, filename)
    const url = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(recipient)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`
    window.open(url, "_blank", "noopener")
    setResult({ kind: "gmail", text: `Gmail opened in a new tab with the address, subject and message filled in. Gmail can't receive files from another site, so drag "${filename}" from your downloads into the email, then press Send.` })
  }

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(`${subject}\n\n${message}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch { /* clipboard blocked */ }
  }

  if (!isOpen) return null

  const t = isDark
    ? { bg: "#0f172a", card: "#111c2e", border: "#243247", text: "#f1f5f9", sub: "#94a3b8", input: "#0b1424", chip: "rgba(74,222,128,0.12)", chipText: "#86efac" }
    : { bg: "#ffffff", card: "#f8fbf9", border: "#e3e9e5", text: "#0f172a", sub: "#64748b", input: "#ffffff", chip: "#ecfdf3", chipText: DG }

  return (
    <div className="no-print fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4" style={{ backgroundColor: "rgba(4,24,16,0.55)", backdropFilter: "blur(4px)" }} onClick={onClose}>
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="fwd-title"
        className="frm-in w-full sm:max-w-xl max-h-[94vh] flex flex-col rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden outline-none"
        style={{ backgroundColor: t.bg, border: `1px solid ${t.border}` }}
        onClick={(e) => e.stopPropagation()}
      >
        <style>{`
          @keyframes frmIn { from { opacity: 0; transform: translateY(14px) scale(.98) } to { opacity: 1; transform: none } }
          .frm-in { animation: frmIn .28s cubic-bezier(.2,.8,.2,1) both }
          @keyframes frmSpin { to { transform: rotate(360deg) } }
          .frm-spin { animation: frmSpin .9s linear infinite }
          .frm-primary:not(:disabled):hover { filter: brightness(1.07); transform: translateY(-1px) }
          .frm-link:hover { text-decoration: underline; text-underline-offset: 3px }
          @media (prefers-reduced-motion: reduce) { .frm-in { animation: none } }
        `}</style>

        {/* Header */}
        <div className="relative px-5 sm:px-6 pt-5 pb-5 text-white flex-shrink-0" style={{ background: `linear-gradient(130deg, ${DG} 0%, ${G} 70%, #4ade80 130%)` }}>
          <div aria-hidden="true" className="absolute -right-6 -top-8 w-40 h-40 rounded-full" style={{ background: "radial-gradient(circle, rgba(244,114,182,0.35), transparent 70%)" }} />
          <div className="relative flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: "rgba(255,255,255,0.16)", border: "1px solid rgba(255,255,255,0.25)" }}>
              <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-green-100">Forward to branch</p>
              <h2 id="fwd-title" className="text-lg sm:text-xl font-bold leading-tight mt-0.5">Email this report to {DEFAULT_BRANCH_LABEL}</h2>
              <p className="text-xs sm:text-[13px] text-green-50/90 mt-1">Your email opens with the PDF and message ready. You check it and press Send.</p>
            </div>
            <button onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg hover:bg-white/15 transition-colors flex-shrink-0">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
          {/* Attachment card */}
          <div className="rounded-xl p-3.5 flex items-center gap-3.5" style={{ backgroundColor: t.card, border: `1px solid ${t.border}` }}>
            <div className="relative w-11 h-13 flex-shrink-0" style={{ height: 52 }}>
              <div className="absolute inset-0 rounded-md" style={{ background: "linear-gradient(160deg,#fff,#fdf2f8)", border: "1px solid #fbcfe8" }} />
              <div className="absolute left-1 right-1 bottom-1.5 rounded text-[9px] font-black text-white text-center py-0.5" style={{ backgroundColor: "#e11d48" }}>PDF</div>
              <div className="absolute left-2 right-2 top-2 space-y-1">
                <div className="h-[2px] rounded" style={{ backgroundColor: G }} />
                <div className="h-[2px] rounded bg-gray-300" />
                <div className="h-[2px] rounded bg-gray-300 w-2/3" />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate" style={{ color: t.text }}>{filename}</p>
              {phase === "preparing" && (
                <p className="text-xs mt-0.5 flex items-center gap-1.5" style={{ color: t.sub }}>
                  <span className="frm-spin inline-block w-3 h-3 rounded-full border-2" style={{ borderColor: `${G}55`, borderTopColor: G }} />
                  Preparing {Math.min(Number(totalOrders) || 0, MAX_REPORT_ORDERS) || ""} orders...
                </p>
              )}
              {phase === "ready" && report && (
                <p className="text-xs mt-0.5" style={{ color: t.sub }}>
                  {report.count} order{report.count === 1 ? "" : "s"} · {report.pages} page{report.pages === 1 ? "" : "s"} · {fileSize(report.file.size)}
                  {report.capped ? " · first 1,000 orders" : ""}
                </p>
              )}
              {phase === "error" && <p className="text-xs mt-0.5 text-red-500">{error}</p>}
            </div>
            {phase === "ready" && report && (
              <a href={report.url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold px-3 py-1.5 rounded-lg flex-shrink-0" style={{ backgroundColor: t.chip, color: t.chipText }}>
                Preview
              </a>
            )}
          </div>
          <p className="text-[11px] -mt-2 leading-relaxed" style={{ color: t.sub }}>
            <span className="font-semibold" style={{ color: t.text }}>Report covers:</span>{" "}
            {scopeLine(scopeParts, report ? report.count : Math.min(Number(totalOrders) || 0, MAX_REPORT_ORDERS))}
          </p>

          {/* To */}
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: t.text }}>To</span>
            <input
              type="email"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="branch@email.com"
              className="mt-1.5 w-full px-3 py-2.5 rounded-lg text-sm outline-none transition-shadow"
              style={{ backgroundColor: t.input, color: t.text, border: `1px solid ${to && !validTo ? "#f87171" : t.border}` }}
              onFocus={(e) => { e.target.style.boxShadow = `0 0 0 3px ${G}33` }}
              onBlur={(e) => { e.target.style.boxShadow = "none" }}
            />
            <span className="block text-[11px] mt-1" style={{ color: to && !validTo ? "#ef4444" : t.sub }}>
              {to && !validTo ? "Enter a valid email address." : to.trim() !== savedTo && savedTo ? "This new address will be saved for next time." : `${DEFAULT_BRANCH_LABEL} branch email (saved).`}
            </span>
          </label>

          {/* Subject */}
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: t.text }}>Subject</span>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-1.5 w-full px-3 py-2.5 rounded-lg text-sm outline-none"
              style={{ backgroundColor: t.input, color: t.text, border: `1px solid ${t.border}` }}
              onFocus={(e) => { e.target.style.boxShadow = `0 0 0 3px ${G}33` }}
              onBlur={(e) => { e.target.style.boxShadow = "none" }}
            />
          </label>

          {/* Message */}
          <label className="block">
            <span className="flex items-center justify-between">
              <span className="text-xs font-semibold" style={{ color: t.text }}>Message</span>
              <button type="button" onClick={copyMessage} className="frm-link text-[11px] font-semibold" style={{ color: t.chipText }}>
                {copied ? "Copied" : "Copy message"}
              </button>
            </span>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={8}
              placeholder={phase === "preparing" ? "Writing the message..." : ""}
              className="mt-1.5 w-full px-3 py-2.5 rounded-lg text-sm leading-relaxed outline-none resize-y"
              style={{ backgroundColor: t.input, color: t.text, border: `1px solid ${t.border}`, minHeight: 150 }}
              onFocus={(e) => { e.target.style.boxShadow = `0 0 0 3px ${G}33` }}
              onBlur={(e) => { e.target.style.boxShadow = "none" }}
            />
          </label>

          {result && (
            <div ref={resultRef} role="status" className="rounded-xl px-3.5 py-3 flex gap-2.5" style={{ backgroundColor: isDark ? "rgba(74,222,128,0.1)" : "#f0fdf4", border: `1px solid ${isDark ? "rgba(74,222,128,0.3)" : "#bbf7d0"}` }}>
              <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" stroke={G} strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              <p className="text-xs leading-relaxed" style={{ color: isDark ? "#bbf7d0" : "#14532d" }}>{result.text}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 px-5 sm:px-6 py-4 border-t space-y-3" style={{ borderColor: t.border, backgroundColor: isDark ? "#0b1424" : "#fbfdfc" }}>
          <button
            type="button"
            onClick={openEmail}
            disabled={!ready}
            className="frm-primary w-full py-3 rounded-xl text-white text-sm font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            style={{ background: `linear-gradient(135deg, ${DG}, ${G})`, boxShadow: ready ? "0 8px 20px -8px rgba(12,87,62,0.6)" : "none" }}
          >
            {phase === "preparing" ? (
              <><span className="frm-spin inline-block w-4 h-4 rounded-full border-2 border-white/40 border-t-white" /> Preparing the PDF...</>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" /></svg>
                Open email with report attached
              </>
            )}
          </button>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs">
            <button type="button" onClick={openGmail} disabled={!ready} className="frm-link font-semibold disabled:opacity-50 flex items-center gap-1.5" style={{ color: isDark ? "#fca5a5" : "#c2410c" }}>
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M2 6.5 12 13l10-6.5V18a2 2 0 0 1-2 2h-2V10l-6 4-6-4v10H4a2 2 0 0 1-2-2z" /><path fill="#FBBC04" d="M22 6.5V6a2 2 0 0 0-3.2-1.6L12 9.5 5.2 4.4A2 2 0 0 0 2 6v.5L12 13z" /></svg>
              Use Gmail instead
            </button>
            <span aria-hidden="true" style={{ color: t.border }}>|</span>
            <button type="button" onClick={() => report && downloadBlob(report.file, filename)} disabled={!report} className="frm-link font-semibold disabled:opacity-50" style={{ color: t.sub }}>
              Download PDF only
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
