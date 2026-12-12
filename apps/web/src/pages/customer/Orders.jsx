import { useState, useEffect, useMemo, useCallback, useRef } from "react"
import { api } from "../../services/api.js"
import { useTheme } from "../../context/ThemeContext"
import Footer from "../../components/Footer.jsx"
import SkeletonImage from "../../components/SkeletonImage.jsx"
import DeliveryRouteMap from "../../components/delivery/DeliveryRouteMap.jsx"
import { SERIF_FONT, loadSerifFont } from "../../utils/serifFont"

const TABS = ["All", "Pending", "Paid", "Confirmed", "Preparing", "Ready for Pickup", "Out for Delivery", "Delivered", "Completed", "Cancelled"]
const ORDERS_PAGE_SIZE = 8

const G  = "#2E8B34"
const DG = "#0C573E"

const STATUS_META = {
  delivered:        { color: "#2D5016", bg: "#EEF5E6", dark: "#86efac", label: "Delivered" },
  completed:        { color: "#2D5016", bg: "#EEF5E6", dark: "#86efac", label: "Completed" },
  confirmed:        { color: "#245B2A", bg: "#EAF7EC", dark: "#86efac", label: "Confirmed" },
  preparing:        { color: "#185FA5", bg: "#E8F0FA", dark: "#93c5fd", label: "Preparing" },
  ready_for_pickup: { color: "#5A3B9E", bg: "#F0EBF8", dark: "#c4b5fd", label: "Ready for Pickup" },
  pending:          { color: "#8A6020", bg: "#FDF4E3", dark: "#fcd34d", label: "Pending" },
  pending_payment:  { color: "#8A6020", bg: "#FDF4E3", dark: "#fcd34d", label: "Pending" },
  paid:             { color: "#166534", bg: "#DCFCE7", dark: "#86efac", label: "Paid" },
  processing:       { color: "#185FA5", bg: "#E8F0FA", dark: "#93c5fd", label: "Preparing" },
  out_for_delivery: { color: "#7A3B1E", bg: "#FAEAE4", dark: "#fdba74", label: "Out for Delivery" },
  cancelled:        { color: "#7A2020", bg: "#FAE8E8", dark: "#fca5a5", label: "Cancelled" },
  payment_failed:   { color: "#7A2020", bg: "#FAE8E8", dark: "#fca5a5", label: "Cancelled" },
}

const DEFAULT_STATUS = { color: "#8A6020", bg: "#FDF4E3", dark: "#fcd34d", label: "Pending" }

// Where each status sits on the progress line (0 = placed, 4 = done).
const STEP_INDEX = {
  pending: 0, pending_payment: 0,
  paid: 1, confirmed: 1,
  preparing: 2, processing: 2,
  out_for_delivery: 3, ready_for_pickup: 3,
  delivered: 4, completed: 4,
}
const DELIVERY_STEPS = ["Placed", "Confirmed", "Preparing", "On the way", "Delivered"]
const PICKUP_STEPS   = ["Placed", "Confirmed", "Preparing", "Ready", "Picked up"]

const FALLBACK_IMG = "https://images.unsplash.com/photo-1582794543139-8ac9cb0f7b11?q=80&w=200&auto=format&fit=crop"

function formatStatus(s) {
  if (!s) return "Pending"
  const key = String(s).toLowerCase()
  return (STATUS_META[key]?.label) || key.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())
}

function statusKey(status) {
  return String(status || "pending").toLowerCase()
}

function customerStatusLabel(status) {
  return formatStatus(statusKey(status))
}

function formatDate(value) {
  if (!value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" })
}

function peso(n) {
  return `₱${(+n || 0).toLocaleString()}`
}

function ProgressLine({ steps, current, done }) {
  const pct = (current / (steps.length - 1)) * 100
  return (
    <div className="op-progress relative grid grid-cols-5" role="img" aria-label={`Order progress: ${steps[current]}`}>
      <div className="absolute top-[7px] left-[10%] right-[10%] h-[2px] rounded-full" style={{ background: "var(--op-track)" }}>
        <div className="op-fill h-full rounded-full" style={{ width: `${pct}%`, background: "var(--op-accent)" }}/>
      </div>
      {steps.map((label, i) => {
        const reached = i <= current
        const isCurrent = i === current && !done
        return (
          <div key={label} className="relative flex flex-col items-center text-center px-0.5">
            <span className={`op-dot relative z-10 w-4 h-4 rounded-full flex items-center justify-center ${isCurrent ? "is-current" : ""}`}
              style={{
                background: reached ? "var(--op-accent)" : "var(--op-card)",
                border: `2px solid ${reached ? "var(--op-accent)" : "var(--op-track)"}`,
                animationDelay: `${0.25 + i * 0.12}s`,
              }}>
              {reached && !isCurrent && (
                <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={4} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/>
                </svg>
              )}
            </span>
            <span className="mt-2 text-[11px] sm:text-xs leading-tight"
              style={{ color: reached ? "var(--op-ink)" : "var(--op-muted)", fontWeight: i === current ? 600 : 400 }}>
              {label}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function OrderCard({ order, onNavigate, idx = 0, stacked = false }) {
  const currentStatusKey = statusKey(order.status)
  const meta = STATUS_META[currentStatusKey] || DEFAULT_STATUS

  const isPending = customerStatusLabel(order.status) === "Pending"
  const isDelivered = ["delivered", "completed"].includes(currentStatusKey)
  const isCancelled = ["cancelled", "payment_failed"].includes(currentStatusKey)
  const isPickup = order.fulfillment_method === "pickup" || currentStatusKey === "ready_for_pickup"
  const step = STEP_INDEX[currentStatusKey] ?? 0
  const tracking = order.delivery_tracking || {}
  const rider = tracking.rider
  const vehicle = tracking.vehicle
  const [trackingExpanded, setTrackingExpanded] = useState(false)
  const [trackingLoading, setTrackingLoading] = useState(false)
  const [trackingError, setTrackingError] = useState("")
  const [routePreview, setRoutePreview] = useState(null)
  const [streetPhotos, setStreetPhotos] = useState([])

  const openTracking = async () => {
    const nextOpen = !trackingExpanded
    setTrackingExpanded(nextOpen)
    if (!nextOpen || tracking.mode === "external" || !tracking.delivery_id || routePreview) return
    setTrackingLoading(true)
    setTrackingError("")
    const [routeResult, photosResult] = await Promise.allSettled([
      api.get(`/deliveries/${encodeURIComponent(tracking.delivery_id)}/route`),
      api.get(`/deliveries/${encodeURIComponent(tracking.delivery_id)}/street-photos`),
    ])
    if (routeResult.status === "fulfilled") setRoutePreview(routeResult.value)
    else setTrackingError(routeResult.reason?.message || "The planned route is temporarily unavailable.")
    if (photosResult.status === "fulfilled") setStreetPhotos(photosResult.value?.photos || [])
    setTrackingLoading(false)
  }

  const { isDark } = useTheme()
  const pillColor = isDark ? meta.dark : meta.color
  const pillBg    = isDark ? "rgba(255,255,255,0.06)" : meta.bg

  const placedOn = formatDate(order.created_at)
  const firstItem = order.items?.[0]
  // product_name already reads "X + N more" for multi-item orders, and quantity is the
  // total across items, so a per-unit price only makes sense for single-item orders.
  const singleItem = (order.items?.length || 0) <= 1
  const unitPrice = order.unit_price ?? (singleItem ? firstItem?.unit_price : undefined)
  const courierLink = tracking.tracking_url || tracking.lalamove_share_link

  return (
    <article className="op-card rounded-2xl mb-5 overflow-hidden"
      style={{ animation: `ordersRise 0.4s ease ${Math.min(0.24, idx * 0.05)}s both` }}>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 sm:px-7 pt-5">
        <div className="min-w-0 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <span className="text-sm font-semibold tracking-wide" style={{ color: "var(--op-ink)" }}>
            #{order.order_number}
          </span>
          <span className="text-[13px]" style={{ color: "var(--op-muted)" }}>
            {[placedOn && `Placed ${placedOn}`, order.fulfillment_method && (isPickup ? "Store pickup" : "Delivery")].filter(Boolean).join(" · ")}
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full" style={{ color: pillColor, background: pillBg }}>
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: pillColor }}/>
          {meta.label}
        </span>
      </div>

      {/* Item + progress */}
      <div className={`px-5 sm:px-7 pt-5 pb-6 grid gap-6 ${stacked ? "" : "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-10 lg:items-center"}`}>
        <div className="flex items-start gap-4 sm:gap-5 min-w-0">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden flex-shrink-0" style={{ background: "var(--op-tile)" }}>
            <SkeletonImage
              src={order.image_url || FALLBACK_IMG}
              alt={order.product_name}
              className="w-full h-full object-cover"
              onError={e => { e.target.src = FALLBACK_IMG }}
            />
          </div>
          <div className="flex-1 min-w-0 pt-0.5">
            {order.is_custom && (
              <span className="op-serif inline-block italic text-[13px] mb-1" style={{ color: "var(--op-rose)" }}>
                Custom arrangement
              </span>
            )}
            <p className="text-[15px] sm:text-base font-medium line-clamp-2 leading-snug mb-1.5" style={{ color: "var(--op-ink)" }}>
              {order.product_name}
            </p>
            <p className="text-[13px]" style={{ color: "var(--op-muted)" }}>
              {unitPrice != null ? `${peso(unitPrice)} × ${order.quantity}` : `${order.quantity} item${order.quantity === 1 ? "" : "s"}`}
            </p>
          </div>
        </div>

        {isCancelled ? (
          <div className="flex items-center gap-3 rounded-xl px-4 py-3 text-[13px]" style={{ background: "var(--op-tile)", color: "var(--op-body)" }}>
            <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke={pillColor} strokeWidth={1.8} aria-hidden="true">
              <circle cx="12" cy="12" r="9"/><path strokeLinecap="round" d="M9 9l6 6M15 9l-6 6"/>
            </svg>
            {currentStatusKey === "payment_failed"
              ? "The payment did not go through, so this order was cancelled."
              : "This order was cancelled."}
          </div>
        ) : (
          <ProgressLine steps={isPickup ? PICKUP_STEPS : DELIVERY_STEPS} current={step} done={isDelivered}/>
        )}
      </div>

      {/* Footer */}
      <div className="px-5 sm:px-7 py-4" style={{ borderTop: "1px solid var(--op-rule)", background: "var(--op-foot)" }}>
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(180px,1fr)_auto] gap-3 lg:gap-4 lg:items-center">
          <div className="flex items-baseline gap-2.5">
            <span className="text-[13px]" style={{ color: "var(--op-muted)" }}>Total</span>
            <span className="op-serif text-[22px] font-medium" style={{ color: "var(--op-ink)" }}>
              {peso(order.total_amount)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            {isDelivered && order.has_reviewed && (
              <span className="text-[13px] flex items-center gap-1 font-medium flex-shrink-0 mr-1" style={{ color: "var(--op-accent)" }}>
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
                Reviewed
              </span>
            )}

            {isPending && (
              <button className="op-btn op-btn-danger">Cancel order</button>
            )}

            <button className="op-btn op-btn-ghost">Contact shop</button>

            {(tracking.status || tracking.delivery_id || tracking.mode === "external") && (
              <button onClick={() => void openTracking()} className="op-btn op-btn-ghost" aria-expanded={trackingExpanded}>
                {trackingExpanded ? "Hide details" : "Tracking details"}
                <svg className={`op-chev w-3.5 h-3.5 ${trackingExpanded ? "is-open" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7"/>
                </svg>
              </button>
            )}

            {courierLink && (
              <button
                onClick={() => {
                  window.open(courierLink, "_blank", "noopener,noreferrer")
                }}
                className="op-btn op-btn-primary"
              >
                Track order
              </button>
            )}

            {isDelivered && (
              <>
                <button onClick={() => onNavigate("shop")} className="op-btn op-btn-ghost">
                  Buy again
                </button>
                {!order.has_reviewed && (
                  <button onClick={() => onNavigate("write-review", order.id)} className="op-btn op-btn-primary">
                    Write a review
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {(courierLink || rider || vehicle || tracking.lalamove_status || tracking.status) && (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 text-[13px]">
            {(tracking.lalamove_status || tracking.status) && (
              <div className="op-info">
                <span style={{ color: "var(--op-muted)" }}>Delivery status</span>
                <p className="font-semibold" style={{ color: "var(--op-ink)" }}>{formatStatus(tracking.lalamove_status || tracking.status)}</p>
              </div>
            )}
            {rider && (
              <div className="op-info">
                <span style={{ color: "var(--op-muted)" }}>Rider</span>
                <p className="font-semibold" style={{ color: "var(--op-ink)" }}>{rider.name}</p>
                {rider.phone && <p style={{ color: "var(--op-body)" }}>{rider.phone}</p>}
              </div>
            )}
            {vehicle && (
              <div className="op-info">
                <span style={{ color: "var(--op-muted)" }}>Vehicle</span>
                <p className="font-semibold" style={{ color: "var(--op-ink)" }}>
                  {[vehicle.color, vehicle.brand, vehicle.model].filter(Boolean).join(" ") || vehicle.vehicle_type}
                </p>
                {vehicle.plate_number && <p style={{ color: "var(--op-body)" }}>{vehicle.plate_number}</p>}
              </div>
            )}
            {courierLink && (
              <a href={courierLink} target="_blank" rel="noreferrer" className="op-info op-courier font-semibold flex items-center justify-between gap-2" style={{ color: "var(--op-accent)" }}>
                Open official courier tracking
                <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H18v4.5M18 6l-7.5 7.5M10 6H7a1 1 0 00-1 1v10a1 1 0 001 1h10a1 1 0 001-1v-3"/>
                </svg>
              </a>
            )}
          </div>
        )}

        {trackingExpanded && (
          <div className="op-panel mt-4 space-y-4 rounded-xl p-4 sm:p-5">
            <div>
              <p className="font-semibold" style={{ color: "var(--op-ink)" }}>{tracking.mode === "external" ? `${tracking.provider_name || formatStatus(tracking.provider)} shipment` : "In-house delivery"}</p>
              <p className="mt-1 text-xs" style={{ color: "var(--op-muted)" }}>{tracking.mode === "external" ? `Reference: ${tracking.external_reference || "Awaiting booking"}` : "Planned route, not the rider's live location"}</p>
            </div>
            {tracking.events?.length > 0 && (
              <ol className="grid gap-2 sm:grid-cols-2">
                {tracking.events.map((event, eventIndex) => (
                  <li key={`${event.status}-${eventIndex}`} className="rounded-lg px-3 py-2 text-xs" style={{ background: "var(--op-tile)" }}>
                    <p className="font-semibold" style={{ color: "var(--op-ink)" }}>{formatStatus(event.status)}</p>
                    <p style={{ color: "var(--op-muted)" }}>{event.createdAt ? new Date(event.createdAt).toLocaleString("en-PH") : "Status recorded"}</p>
                  </li>
                ))}
              </ol>
            )}
            {tracking.intervention_required && <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">The courier reported an exception. Esting&apos;s staff will review or rebook this delivery.</div>}
            {trackingLoading && <p className="py-8 text-center text-sm" style={{ color: "var(--op-muted)" }}>Loading planned route…</p>}
            {trackingError && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{trackingError}</p>}
            {routePreview && <><DeliveryRouteMap geometry={routePreview.geometry} markers={routePreview.markers || []} height={360} />{routePreview.available ? <p className="text-xs" style={{ color: "var(--op-muted)" }}>{`${((routePreview.distanceM || 0) / 1000).toFixed(1)} km · about ${Math.round((routePreview.durationS || 0) / 60)} minutes planned driving time`}</p> : publicRouteAvailabilityReason(routePreview.availabilityReason) ? <p className="text-xs" style={{ color: "var(--op-muted)" }}>{publicRouteAvailabilityReason(routePreview.availabilityReason)}</p> : null}</>}
            {tracking.mode !== "external" && (
              <div>
                <p className="mb-2 text-sm font-semibold" style={{ color: "var(--op-ink)" }}>Nearby street photos</p>
                {streetPhotos.length ? (
                  <div className="flex gap-3 overflow-x-auto pb-2">
                    {streetPhotos.map((photo) => (
                      <figure key={photo.id} className="w-56 flex-none overflow-hidden rounded-lg" style={{ border: "1px solid var(--op-rule)" }}>
                        <img src={photo.imageUrl} alt="Nearby KartaView street imagery" className="h-32 w-full object-cover" />
                        <figcaption className="p-2 text-[10px]" style={{ color: "var(--op-muted)" }}>{photo.capturedAt ? `Captured ${new Date(photo.capturedAt).toLocaleDateString()}` : "Nearby KartaView imagery"}</figcaption>
                      </figure>
                    ))}
                  </div>
                ) : <p className="text-xs" style={{ color: "var(--op-muted)" }}>No street photos are available near this destination.</p>}
                <p className="mt-2 text-[10px]" style={{ color: "var(--op-muted)" }}>Nearby imagery © KartaView contributors · May not show the exact property.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  )
}

function publicRouteAvailabilityReason(reason) {
  return reason === "Route service is not configured. Pins remain available." ? null : reason;
}

export default function Orders({ onNavigate, embedded = false }) {
  const { isDark } = useTheme()
  useEffect(loadSerifFont, [])

  // ── color tokens (shared with the cards through CSS variables) ─────────────
  const pageBg  = isDark ? "#111827" : "#ffffff"
  const inkC    = isDark ? "#f3f4f6" : "#1d2a22"
  const bodyC   = isDark ? "#a8adb7" : "#5c5650"
  const mutedC  = isDark ? "#8b93a1" : "#8f877e"
  const accentC = isDark ? "#4ade80" : DG
  const roseC   = isDark ? "#F4A9C2" : "#C2416F"
  const ruleC   = isDark ? "#2d3748" : "#ece6dc"
  const themeVars = {
    "--op-ink":    inkC,
    "--op-body":   bodyC,
    "--op-muted":  mutedC,
    "--op-accent": accentC,
    "--op-rose":   roseC,
    "--op-rule":   ruleC,
    "--op-card":   isDark ? "#1a2332" : "#ffffff",
    "--op-foot":   isDark ? "#162032" : "#FCFAF7",
    "--op-tile":   isDark ? "#111827" : "#F6F3EE",
    "--op-track":  isDark ? "#374151" : "#e4ddd1",
    "--op-hover":  isDark ? "#243042" : "#F6F3EE",
    "--op-shadow": isDark ? "0 10px 28px rgba(0,0,0,0.25)" : "0 10px 28px rgba(60,40,20,0.06)",
  }

  const [tab, setTab] = useState("All")
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [error, setError] = useState(null)
  const loadMoreRef = useRef(null)
  const nextOffsetRef = useRef(0)
  const loadingMoreRef = useRef(false)
  const hasMoreRef = useRef(true)

  const loadOrders = useCallback(async ({ reset = false } = {}) => {
    const offset = reset ? 0 : nextOffsetRef.current
    if (!reset && (loadingMoreRef.current || !hasMoreRef.current)) return

    if (reset) {
      setLoading(true)
      setError(null)
      setHasMore(true)
      hasMoreRef.current = true
      nextOffsetRef.current = 0
    } else {
      loadingMoreRef.current = true
      setLoadingMore(true)
    }

    try {
      const data = await api.getMyOrders(null, { limit: ORDERS_PAGE_SIZE, offset })
      const batch = Array.isArray(data) ? data : []

      setOrders(prev => reset ? batch : [...prev, ...batch])
      nextOffsetRef.current = offset + batch.length
      const more = batch.length === ORDERS_PAGE_SIZE
      setHasMore(more)
      hasMoreRef.current = more
    } catch (e) {
      setError(e.message || "Failed to load orders")
      if (reset) setOrders([])
    } finally {
      setLoading(false)
      setLoadingMore(false)
      loadingMoreRef.current = false
    }
  }, [])

  useEffect(() => {
    loadOrders({ reset: true })
  }, [loadOrders])

  const filtered = useMemo(
    () => tab === "All" ? orders : orders.filter(o => customerStatusLabel(o.status) === tab),
    [orders, tab]
  )

  useEffect(() => {
    const node = loadMoreRef.current
    if (!node || loading || loadingMore || !hasMore) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) loadOrders()
      },
      { rootMargin: "360px 0px" }
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [hasMore, loading, loadingMore, loadOrders, tab])

  const countLabel = loading ? "Loading your orders..." : `${filtered.length} ${filtered.length === 1 ? "order" : "orders"}${tab === "All" ? "" : ` in ${tab.toLowerCase()}`}`

  return (
    <div className={`${embedded ? "" : "min-h-screen"} orders-root`} style={{ ...themeVars, backgroundColor: embedded ? "transparent" : pageBg }}>
      <style>{`
        @keyframes ordersRise {
          from { opacity: 0; transform: translateY(14px); }
          to   { opacity: 1; transform: none; }
        }
        @keyframes ordersSwap {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: none; }
        }
        @keyframes opFill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
        @keyframes opPop  { 0% { transform: scale(0.4); opacity: 0; } 70% { transform: scale(1.15); opacity: 1; } 100% { transform: scale(1); } }
        @keyframes opPulse{ 0% { transform: scale(1); opacity: .45; } 100% { transform: scale(2.4); opacity: 0; } }

        .op-serif{font-family:${SERIF_FONT};font-optical-sizing:auto;letter-spacing:-0.01em}
        .op-h em{font-style:italic;font-weight:400;color:var(--op-rose)}

        .op-card{background:var(--op-card);border:1px solid var(--op-rule);transition:box-shadow .3s ease,border-color .3s ease}
        .op-card:hover{box-shadow:var(--op-shadow)}

        .op-fill{transform-origin:left center;animation:opFill 1s cubic-bezier(.22,1,.36,1) .2s both}
        .op-dot{animation:opPop .45s cubic-bezier(.22,1,.36,1) both}
        .op-dot.is-current::after{content:"";position:absolute;inset:-2px;border-radius:9999px;background:var(--op-accent);animation:opPulse 1.8s ease-out 1s infinite}

        .op-tabs{scrollbar-width:none}
        .op-tabs::-webkit-scrollbar{display:none}
        .op-tab{position:relative;padding:0 0 12px;font-size:14px;white-space:nowrap;color:var(--op-muted);transition:color .2s ease;cursor:pointer}
        .op-tab:hover{color:var(--op-ink)}
        .op-tab::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:2px;border-radius:2px;background:var(--op-accent);transform:scaleX(0);transition:transform .3s cubic-bezier(.22,1,.36,1)}
        .op-tab.is-on{color:var(--op-ink);font-weight:600}
        .op-tab.is-on::after{transform:scaleX(1)}

        .op-btn{display:inline-flex;align-items:center;gap:6px;flex-shrink:0;min-width:max-content;padding:8px 16px;border-radius:9999px;font-size:13px;font-weight:600;transition:background-color .2s ease,color .2s ease,border-color .2s ease;cursor:pointer}
        .op-btn-ghost{border:1px solid var(--op-rule);color:var(--op-ink);background:transparent}
        .op-btn-ghost:hover{background:var(--op-hover);border-color:var(--op-track)}
        .op-btn-primary{border:1px solid ${DG};color:#fff;background:${DG}}
        .op-btn-primary:hover{background:${G};border-color:${G}}
        .op-btn-danger{border:1px solid transparent;color:${isDark ? "#fca5a5" : "#A23B3B"};background:transparent;padding-left:6px;padding-right:6px}
        .op-btn-danger:hover{text-decoration:underline;text-underline-offset:4px}
        .op-chev{transition:transform .25s ease}
        .op-chev.is-open{transform:rotate(180deg)}

        .op-info{border-radius:12px;padding:10px 14px;background:var(--op-card);border:1px solid var(--op-rule)}
        .op-courier{transition:border-color .2s ease}
        .op-courier:hover{border-color:var(--op-accent)}
        .op-panel{background:var(--op-card);border:1px solid var(--op-rule);animation:ordersSwap .3s ease both}


        @media (prefers-reduced-motion: reduce){
          .op-fill,.op-dot,.op-panel{animation:none}
          .op-dot.is-current::after{animation:none;opacity:0}
          .op-tab::after,.op-chev{transition:none}
        }
      `}</style>

      <div className={embedded ? "max-w-5xl" : "max-w-6xl mx-auto px-6 sm:px-10 pt-10 sm:pt-12 pb-16"}>

        {/* Header */}
        {embedded ? (
          <p className="text-[13px] mb-4" style={{ color: mutedC }}>{countLabel}</p>
        ) : (
          <div className="mb-8" style={{ animation: "ordersRise 0.5s ease both" }}>
            <p className="op-serif italic text-[17px] mb-2" style={{ color: accentC }}>From our shop to your door</p>
            <h1 className="op-serif op-h text-[36px] sm:text-[44px] font-medium leading-[1.05]" style={{ color: inkC }}>
              Track my <em>order</em>
            </h1>
            <p className="text-sm mt-2" style={{ color: mutedC }}>{countLabel}</p>
          </div>
        )}

        {/* Tabs */}
        <div className="op-tabs flex gap-6 sm:gap-7 mb-8 overflow-x-auto" role="tablist"
          style={{ borderBottom: `1px solid ${ruleC}`, animation: "ordersRise 0.5s ease 0.08s both" }}>
          {TABS.map(t => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className={`op-tab ${tab === t ? "is-on" : ""}`}>
              {t}
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-xl px-4 py-3 text-[13px] mb-5"
            style={{ background: isDark ? "rgba(248,113,113,0.08)" : "#FBEFEF", color: isDark ? "#fca5a5" : "#7A2020", border: `1px solid ${isDark ? "rgba(248,113,113,0.25)" : "#F0D0D0"}` }}>
            {error}
          </div>
        )}

        <div key={tab} style={{ animation: "ordersSwap 0.35s ease both" }}>
        {loading ? (
          <div aria-label="Loading orders">
            {[0, 1].map(i => (
              <div key={i} className="op-card rounded-2xl mb-5 p-5 sm:p-7 animate-pulse">
                <div className="h-3.5 w-48 rounded mb-6" style={{ background: "var(--op-tile)" }}/>
                <div className="flex gap-5 items-center">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl flex-shrink-0" style={{ background: "var(--op-tile)" }}/>
                  <div className="flex-1">
                    <div className="h-4 w-3/5 rounded mb-3" style={{ background: "var(--op-tile)" }}/>
                    <div className="h-3 w-1/4 rounded" style={{ background: "var(--op-tile)" }}/>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 && !hasMore ? (
          <div className="py-14 sm:py-16 text-center max-w-md mx-auto">
            <svg className="w-24 h-24 mx-auto mb-5" viewBox="0 0 96 96" fill="none" aria-hidden="true">
              <path d="M27 46 C 18 42, 15 33, 19 27 C 26 31, 29 39, 27 46 Z M69 46 C 78 42, 81 33, 77 27 C 70 31, 67 39, 69 46 Z" fill={accentC} fillOpacity="0.15" stroke={accentC} strokeWidth="1.8" strokeLinejoin="round"/>
              <g fill={roseC} fillOpacity="0.14"><circle cx="39" cy="33" r="10"/><circle cx="63" cy="33" r="10"/><circle cx="51" cy="23" r="10"/></g>
              <g stroke={roseC} strokeWidth="2"><circle cx="36" cy="30" r="10"/><circle cx="60" cy="30" r="10"/><circle cx="48" cy="20" r="10"/></g>
              <g stroke={roseC} strokeWidth="1.6" strokeLinecap="round"><path d="M33 30 a3 3 0 1 1 3 3"/><path d="M57 30 a3 3 0 1 1 3 3"/><path d="M45 20 a3 3 0 1 1 3 3"/></g>
              <path d="M24 42 L48 86 L72 42 Q48 52 24 42 Z" fill={pageBg} stroke={inkC} strokeOpacity="0.6" strokeWidth="2" strokeLinejoin="round"/>
              <path d="M40 63 L56 63 M48 63 l-6 7 M48 63 l6 7" stroke={roseC} strokeWidth="1.8" strokeLinecap="round"/>
            </svg>
            <h2 className="op-serif op-h text-[28px] font-medium mb-3" style={{ color: inkC }}>
              {tab === "All" ? <>No orders <em>yet</em></> : <>Nothing <em>{tab.toLowerCase()}</em></>}
            </h2>
            <p className="text-[15px] leading-7 mb-8" style={{ color: bodyC }}>
              {tab === "All"
                ? "Once you place an order, you can follow it here from our workbench to your door."
                : `You don't have any ${tab.toLowerCase()} orders right now.`}
            </p>
            <button
              onClick={() => onNavigate("shop")}
              className="op-btn op-btn-primary"
              style={{ padding: "12px 24px", fontSize: 14 }}
            >
              Browse flowers
            </button>
          </div>
        ) : (
          filtered.map((order, idx) => (
            <OrderCard key={order.id} order={order} onNavigate={onNavigate} idx={idx} stacked={embedded} />
          ))
        )}
        </div>

        {!loading && (
          <div ref={loadMoreRef} className="py-5 text-center" style={{ color: mutedC }}>
            {loadingMore ? (
              <div className="text-[13px]">Loading more orders...</div>
            ) : hasMore ? (
              <button onClick={() => loadOrders()} className="op-btn op-btn-ghost">
                Load more orders
              </button>
            ) : orders.length > 0 ? (
              <div className="op-serif italic text-[15px]">That's every order so far.</div>
            ) : null}
          </div>
        )}

      </div>
      {!embedded && <Footer onNavigate={onNavigate} />}
    </div>
  )
}
