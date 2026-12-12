import { useState, useEffect } from "react"
import { useTheme } from "../../context/ThemeContext"
import { getCart, setCart, getCartCount, getCachedCart } from "../../utils/cart.js"
import { ensureSkeletonStyles } from "../../components/SkeletonImage"
import { computeDiscount } from "../../utils/vouchers.js"
import { useAuth } from "../../context/AuthContext"
import { api } from "../../services/api.js"
import { useCurrency } from "../../context/CuurencyContext.jsx"
import { useBranch } from "../../context/BranchContext"

const G  = "#2E8B34"
const DG = "#0C573E"

const getItemAddOns = item => {
  const addOns = item?.addOns || item?.add_ons || item?.addons || []
  return Array.isArray(addOns) ? addOns.filter(Boolean) : []
}

function QtyControl({ qty, onDecrease, onIncrease, isDark }) {
  const bg  = isDark ? "#1e293b" : "white"
  const bdr = isDark ? "#334155" : "#e5e7eb"
  const tc  = isDark ? "#f1f5f9" : "#374151"
  const hov = isDark ? "#334155" : "#f3f4f6"
  const btn = { backgroundColor:bg, color:tc, border:"none", cursor:"pointer" }
  return (
    <div className="flex items-center rounded-lg overflow-hidden" style={{ border:`1px solid ${bdr}` }}>
      <button onClick={onDecrease} className="w-8 h-8 flex items-center justify-center text-lg leading-none transition-colors"
        style={btn} onMouseEnter={e=>e.currentTarget.style.backgroundColor=hov} onMouseLeave={e=>e.currentTarget.style.backgroundColor=bg}>−</button>
      <span className="w-8 text-center text-sm font-semibold" style={{ backgroundColor:bg, color:tc }}>{qty}</span>
      <button onClick={onIncrease} className="w-8 h-8 flex items-center justify-center text-lg leading-none transition-colors"
        style={btn} onMouseEnter={e=>e.currentTarget.style.backgroundColor=hov} onMouseLeave={e=>e.currentTarget.style.backgroundColor=bg}>+</button>
    </div>
  )
}

export default function Cart({ onNavigate, cartCount, setCartCount }) {
  const { isDark } = useTheme()
  const { user } = useAuth()
  const { formatPrice } = useCurrency() || {}
  const { branch } = useBranch()
  const money = formatPrice || ((value) => new Intl.NumberFormat(undefined, { style: "currency", currency: "PHP" }).format(Number(value || 0)))
  // Start from the cart already in memory (if any) so returning to the page is
  // instant; otherwise show placeholders until the saved cart arrives.
  const [items, setItems]         = useState(() => {
    const cached = getCachedCart()
    return Array.isArray(cached) && cached.length ? cached.map(item => ({ ...item, checked: false })) : []
  })
  // The in-memory cart starts as an empty list, so only skip the placeholders when it already has items.
  const [loadingCart, setLoadingCart] = useState(() => !(Array.isArray(getCachedCart()) && getCachedCart().length))
  const [selectAll, setSelectAll] = useState(false)

  // ── Voucher ──────────────────────────────────────────────────────────────
  const [voucher, setVoucher]               = useState("")
  const [appliedVoucher, setAppliedVoucher] = useState(null)
  const [voucherMsg, setVoucherMsg]         = useState(null) // { type:"error"|"success", text }
  const [bundleQuote, setBundleQuote]       = useState(null)

  useEffect(ensureSkeletonStyles, [])

  useEffect(() => {
    let active = true
    getCart().then(nextItems => {
      if (!active) return
      const uncheckedItems = nextItems.map(item => ({ ...item, checked: false }))
      setItems(uncheckedItems)
      setCartCount(getCartCount(uncheckedItems))
      // Selection is page-local UI state. Do not replace the server cart while
      // entering the page; a stale navigation response could overwrite items
      // added in another tab or component.
    }).catch(error => console.error("Failed to load cart:", error))
      .finally(() => { if (active) setLoadingCart(false) })
    return () => { active = false }
  }, [setCartCount])

  const persist = async (newItems) => {
    setItems(newItems)
    const savedItems = await setCart(newItems)
    setItems(savedItems)
    setCartCount(getCartCount(savedItems))
  }
  const checkedItems = items.filter(i => i.checked)
  const subtotal     = checkedItems.reduce((s,i) => s+Number(i.totalPrice ?? i.price ?? 0)*(i.qty||1), 0)
  const quoteItems = checkedItems.map(item => ({
    id: item.id,
    qty: item.qty || 1,
    add_ons: getItemAddOns(item),
  }))
  const quoteSignature = JSON.stringify(quoteItems)

  useEffect(() => {
    let active = true
    if (!checkedItems.length) {
      setBundleQuote(null)
      return () => { active = false }
    }
    api.quoteOrder(quoteItems, branch)
      .then(quote => { if (active) setBundleQuote(quote) })
      .catch(() => { if (active) setBundleQuote(null) })
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quoteSignature, branch])

  const voucherDiscount = computeDiscount(appliedVoucher, subtotal)
  const bundleDiscount = Number(bundleQuote?.bundle_discount || 0)
  const totalDiscount = voucherDiscount + bundleDiscount
  const total = Math.max(0, subtotal - totalDiscount)

  const applyVoucher = async () => {
    if (!checkedItems.length) return setVoucherMsg({ type: "error", text: "Add products before applying a voucher." })
    try {
      const result = await api.post("/commerce/vouchers/validate", { code: voucher, subtotal })
      const next = {
        code: result.voucher.code,
        type: result.voucher.discount_type,
        value: Number(result.voucher.discount_value),
        minSpend: Number(result.voucher.min_spend || 0),
        discount: Number(result.discount || 0),
      }
      setAppliedVoucher(next)
      localStorage.setItem("bloomora_applied_voucher", JSON.stringify(next))
      setVoucherMsg({ type: "success", text: `Voucher applied — you saved ${money(Number(result.discount))}.` })
    } catch (error) {
      setAppliedVoucher(null)
      localStorage.removeItem("bloomora_applied_voucher")
      setVoucherMsg({ type: "error", text: error.message || "Voucher is invalid." })
    }
  }
  useEffect(() => {
    if (appliedVoucher?.code && checkedItems.length) void applyVoucher()
    // Revalidate only when the selected cart subtotal changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal])
  const removeVoucher = () => { setAppliedVoucher(null); setVoucher(""); setVoucherMsg(null); localStorage.removeItem("bloomora_applied_voucher") }

  const toggleItem   = (id,group) => persist(items.map(i => (i.id===id&&i.group===group)?{...i,checked:!i.checked}:i))
  const toggleAll    = () => { const n=!selectAll; setSelectAll(n); persist(items.map(i=>({...i,checked:n}))) }
  const handleQty    = (id,group,delta) => persist(items.map(i => (i.id===id&&i.group===group)?{...i,qty:Math.max(1,(i.qty||1)+delta)}:i))
  const handleRemove = (id,group) => persist(items.filter(i=>!(i.id===id&&i.group===group)))

  const groups = items.reduce((acc,item) => { const g=item.group||"Others"; if(!acc[g])acc[g]=[]; acc[g].push(item); return acc }, {})

  // ── DARK MODE TOKENS — aggressive, clearly readable ─────────────────────
  const pageBg   = isDark ? "#0f172a" : "#F7F8FA"

  // Cards
  const cardBg   = isDark ? "#1a2332" : "white"
  const cardBdr  = isDark ? "#1e293b" : "#e5e7eb"

  // Header bar inside card (group name row, select-all row)
  const hdrBg    = isDark ? "#111827" : "#fafbfc"
  const hdrBdr   = isDark ? "#1e293b" : "#f0f0f0"

  // ALL TEXT — much brighter in dark mode
  const headingC = isDark ? "#f1f5f9" : "#1e293b"     // page title
  const labelC   = isDark ? "#e2e8f0" : "#374151"     // item names, primary text
  const subC     = isDark ? "#94a3b8" : "#6b7280"     // secondary text

  // Product image placeholder
  const imgBg    = isDark ? "#1e293b" : "linear-gradient(to bottom right,#fdf2f8,#ffe4e6)"

  // Price — neon in dark
  const priceC   = isDark ? "#4ade80" : G

  // Summary card
  const sumBg    = isDark ? "#1a2332" : "white"
  const divC     = isDark ? "#1e293b" : "#f0f0f0"

  // Voucher input
  const inBg     = isDark ? "#111827" : "white"
  const inBdr    = isDark ? "#334155" : "#e5e7eb"
  const inTxt    = isDark ? "#f1f5f9" : "#374151"

  // Voucher feedback colours
  const okC      = isDark ? "#4ade80" : G
  const errC     = isDark ? "#f87171" : "#dc2626"

  // Delete/remove button hover colour
  const delHov   = "#f87171"

  return (
    <div className="min-h-screen" style={{ backgroundColor:pageBg }}>
      <style>{`@keyframes cartRise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}@keyframes cartSpin{to{transform:rotate(360deg)}}.cart-spin{animation:cartSpin .8s linear infinite}`}</style>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <h1 className="text-xl font-bold mb-6" style={{ color:headingC, animation:"cartRise 0.5s ease 0.05s both" }}>Shopping Cart</h1>

        <div className="grid lg:grid-cols-[1fr_300px] gap-5 items-start">

          {/* ── Left column ── */}
          <div className="space-y-3" style={{ animation:"cartRise 0.5s ease 0.15s both" }}>

            {/* Select all bar */}
            <div className="rounded-xl px-4 py-3 flex items-center justify-between"
              style={{ backgroundColor:cardBg, border:`1px solid ${cardBdr}` }}>
              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input type="checkbox" checked={selectAll} onChange={toggleAll}
                  className="w-4 h-4 rounded cursor-pointer" style={{ accentColor:G }}/>
                <span className="text-sm font-semibold" style={{ color:labelC }}>
                  SELECT ALL ({items.length} ITEM{items.length!==1?"S":""})
                </span>
              </label>
              <button onClick={() => persist(items.filter(i=>!i.checked))}
                className="flex items-center gap-1.5 text-sm font-semibold transition-colors"
                style={{ color:subC }}
                onMouseEnter={e => e.currentTarget.style.color=delHov}
                onMouseLeave={e => e.currentTarget.style.color=subC}>
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                </svg>
                DELETE
              </button>
            </div>

            {/* Item groups */}
            {Object.entries(groups).map(([groupName, groupItems]) => (
              <div key={groupName} className="rounded-xl overflow-hidden"
                style={{ backgroundColor:cardBg, border:`1px solid ${cardBdr}` }}>
                {/* Group header */}
                <div className="px-4 py-3 flex items-center gap-2.5"
                  style={{ borderBottom:`1px solid ${hdrBdr}`, backgroundColor:hdrBg }}>
                  <input type="checkbox"
                    checked={groupItems.every(i=>i.checked)}
                    onChange={() => {
                      const all=groupItems.every(i=>i.checked)
                      persist(items.map(i=>groupItems.find(g=>g.id===i.id&&g.group===i.group)?{...i,checked:!all}:i))
                    }}
                    className="w-4 h-4 rounded cursor-pointer" style={{ accentColor:G }}/>
                  <span className="text-sm font-semibold" style={{ color:labelC }}>{groupName}</span>
                </div>

                {/* Items */}
                {groupItems.map(item => (
                  <div key={`${item.id}-${item.group}`}
                    className="px-4 py-4"
                    style={{ borderBottom:`1px solid ${hdrBdr}` }}>

                    {/* Top row: checkbox + image + details + (desktop controls) + remove */}
                    <div className="flex items-start gap-3 sm:gap-4">
                      <input type="checkbox" checked={item.checked} onChange={() => toggleItem(item.id,item.group)}
                        className="w-4 h-4 mt-1 rounded cursor-pointer flex-shrink-0" style={{ accentColor:G }}/>

                      {/* Image */}
                      <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg flex-shrink-0 flex items-center justify-center overflow-hidden"
                        style={{ background:imgBg, border:`1px solid ${cardBdr}` }}>
                        {item.img
                          ? <img src={item.img} alt={item.name} className="w-full h-full object-cover"/>
                          : <span className="text-xs text-center px-1" style={{ color:subC }}>{item.name?.slice(0,10)||"Item"}</span>
                        }
                      </div>

                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold mb-0.5 truncate" style={{ color:labelC }}>{item.name}</p>
                        <p className="text-xs leading-relaxed line-clamp-2" style={{ color:subC }}>{item.desc}</p>
                        {getItemAddOns(item).length > 0 && (
                          <div className="mt-2 rounded-lg px-2.5 py-2 space-y-1"
                            style={{ backgroundColor:isDark ? "rgba(74,222,128,0.08)" : "#f0fdf4", border:`1px solid ${isDark ? "rgba(74,222,128,0.18)" : "#dcfce7"}` }}>
                            <p className="text-[10px] font-bold uppercase tracking-wide" style={{ color:isDark ? "#86efac" : DG }}>
                              Selected add-ons
                            </p>
                            {getItemAddOns(item).map((addOn, index) => {
                              const perProductQty = Math.max(1, Number(addOn.qty || addOn.quantity || 1))
                              const totalAddOnQty = perProductQty * Math.max(1, Number(item.qty || 1))
                              const totalAddOnPrice = Number(addOn.price || 0) * totalAddOnQty
                              return (
                                <div key={addOn.id || `${addOn.name}-${index}`} className="flex items-center justify-between gap-3 text-[11px]">
                                  <span className="min-w-0 truncate" style={{ color:labelC }}>
                                    {addOn.name || "Add-on"} <span style={{ color:subC }}>× {totalAddOnQty}</span>
                                  </span>
                                  <span className="font-semibold flex-shrink-0" style={{ color:priceC }}>
                                    +{money(totalAddOnPrice)}
                                  </span>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>

                      {/* Controls — desktop only (stacked at right) */}
                      <div className="hidden sm:flex flex-col items-end gap-2 flex-shrink-0">
                        <QtyControl qty={item.qty||1} onDecrease={()=>handleQty(item.id,item.group,-1)} onIncrease={()=>handleQty(item.id,item.group,1)} isDark={isDark}/>
                        <span className="text-sm font-bold" style={{ color:priceC }}>
                          {money(Number(item.totalPrice ?? item.price ?? 0)*(item.qty||1))}
                        </span>
                      </div>

                      {/* Remove */}
                      <button onClick={() => handleRemove(item.id,item.group)}
                        className="mt-0.5 flex-shrink-0 transition-colors"
                        style={{ color:subC }}
                        onMouseEnter={e => e.currentTarget.style.color=delHov}
                        onMouseLeave={e => e.currentTarget.style.color=subC}>
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
                        </svg>
                      </button>
                    </div>

                    {/* Controls — mobile only (full-width row below, so the name/desc keep the full width above) */}
                    <div className="flex sm:hidden items-center justify-between gap-3 mt-3">
                      <QtyControl qty={item.qty||1} onDecrease={()=>handleQty(item.id,item.group,-1)} onIncrease={()=>handleQty(item.id,item.group,1)} isDark={isDark}/>
                      <span className="text-sm font-bold" style={{ color:priceC }}>
                        {money(Number(item.totalPrice ?? item.price ?? 0)*(item.qty||1))}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ))}

            {/* Loading: placeholder rows shaped like the cart, never an empty message */}
            {loadingCart && items.length === 0 && (
              <div className="rounded-xl overflow-hidden" aria-busy="true" aria-label="Loading your cart"
                style={{ backgroundColor:cardBg, border:`1px solid ${cardBdr}` }}>
                <div className="px-4 py-3 flex items-center gap-2.5" style={{ borderBottom:`1px solid ${hdrBdr}`, backgroundColor:hdrBg }}>
                  <span className="w-4 h-4 rounded" style={{ border:`2px solid ${cardBdr}` }}/>
                  <span className="sk-loading sk-tone-auto h-3.5 w-28 rounded"/>
                  <span className="ml-auto flex items-center gap-2 text-xs font-medium" style={{ color:subC }}>
                    <span className="cart-spin inline-block w-3.5 h-3.5 rounded-full border-2" style={{ borderColor:G, borderRightColor:"transparent" }}/>
                    Loading your cart...
                  </span>
                </div>
                {[0, 1, 2].map(i => (
                  <div key={i} className="px-4 py-4 flex items-start gap-3 sm:gap-4" style={{ borderBottom: i < 2 ? `1px solid ${hdrBdr}` : "none" }}>
                    <span className="w-4 h-4 mt-1 rounded flex-shrink-0" style={{ border:`2px solid ${cardBdr}` }}/>
                    <span className="sk-loading sk-tone-auto w-14 h-14 sm:w-16 sm:h-16 rounded-lg flex-shrink-0"/>
                    <div className="flex-1 min-w-0 space-y-2 pt-0.5">
                      <span className="sk-loading sk-tone-auto block h-3.5 rounded" style={{ width: `${58 - i * 10}%` }}/>
                      <span className="sk-loading sk-tone-auto block h-3 rounded w-4/5"/>
                      <span className="sk-loading sk-tone-auto block h-3 rounded w-2/5"/>
                    </div>
                    <div className="hidden sm:flex flex-col items-end gap-2 flex-shrink-0">
                      <span className="sk-loading sk-tone-auto block h-8 w-24 rounded-lg"/>
                      <span className="sk-loading sk-tone-auto block h-3.5 w-16 rounded"/>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Empty */}
            {!loadingCart && items.length === 0 && (
              <div className="rounded-xl p-8 text-center"
                style={{ backgroundColor:cardBg, border:`1px solid ${cardBdr}` }}>
                <p className="text-sm mb-3" style={{ color:subC }}>Your cart is empty.</p>
                <button onClick={() => onNavigate("shop")}
                  className="px-4 py-2 text-sm font-bold text-white rounded-lg"
                  style={{ backgroundColor:G }}>
                  Start Shopping
                </button>
              </div>
            )}

          </div>

          {/* ── Right — Order Summary ── */}
          <div className="rounded-xl p-5 lg:sticky lg:top-24"
            style={{ backgroundColor:sumBg, border:`1px solid ${cardBdr}`, animation:"cartRise 0.5s ease 0.25s both" }}>
            <div className="flex items-center gap-2 mb-4">
              <svg className="w-4 h-4" style={{ color:subC }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
              </svg>
              <h2 className="text-sm font-bold" style={{ color:headingC }}>Order Summary</h2>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span style={{ color:subC }}>Subtotal ({checkedItems.length} item{checkedItems.length!==1?"s":""})</span>
                <span className="font-semibold" style={{ color:labelC }}>{money(subtotal)}</span>
              </div>
              {bundleDiscount > 0 && (
                <div className="flex justify-between">
                  <span style={{ color:okC }}>
                    Bundle discount ({Number(bundleQuote?.bundle_campaign?.discount_percent || 0)}% off)
                  </span>
                  <span className="font-semibold" style={{ color:okC }}>−{money(bundleDiscount)}</span>
                </div>
              )}
              {voucherDiscount > 0 && (
                <div className="flex justify-between">
                  <span style={{ color:okC }}>Voucher{appliedVoucher ? ` (${appliedVoucher.code})` : ""}</span>
                  <span className="font-semibold" style={{ color:okC }}>−{money(voucherDiscount)}</span>
                </div>
              )}
              <div className="h-px my-1" style={{ backgroundColor:divC }}/>
              <div className="flex justify-between font-bold text-sm">
                <span style={{ color:labelC }}>Order total</span>
                <span style={{ color:priceC }}>{money(total)}</span>
              </div>
              <p className="text-xs" style={{ color:subC }}>VAT included, where applicable</p>
            </div>

            {/* 🚀 UPDATED CHECKOUT BUTTON */}
            <button
              onClick={() => {
                if (!user) {
                  alert("Please log in or create an account to proceed to checkout.");
                  onNavigate("login"); 
                } else {
                  onNavigate("checkout");
                }
              }}
              disabled={checkedItems.length===0}
              className="w-full mt-5 py-2.5 text-sm font-bold text-white rounded-lg transition-all hover:brightness-105 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ backgroundColor:G }}>
              Proceed to checkout ({checkedItems.length})
            </button>

            {/* Voucher */}
            <div className="mt-4 pt-4" style={{ borderTop:`1px solid ${divC}` }}>
              <label className="block text-xs font-semibold mb-2" style={{ color:subC }}>Voucher Code</label>

              {appliedVoucher ? (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg"
                  style={{ border:`1px solid ${okC}`, backgroundColor:isDark?"rgba(74,222,128,0.08)":"#F0F7F1" }}>
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate" style={{ color:okC }}>{appliedVoucher.code}</p>
                    <p className="text-[11px]" style={{ color:subC }}>
                      {appliedVoucher.type==="percent" ? `${appliedVoucher.value}% off` : `${money(appliedVoucher.value)} off`} · −{money(voucherDiscount)}
                    </p>
                  </div>
                  <button onClick={removeVoucher}
                    className="text-xs font-bold flex-shrink-0 transition-colors"
                    style={{ color:subC }}
                    onMouseEnter={e => e.currentTarget.style.color=errC}
                    onMouseLeave={e => e.currentTarget.style.color=subC}>
                    REMOVE
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input placeholder="Enter voucher code"
                    value={voucher}
                    onChange={e => { setVoucher(e.target.value); if (voucherMsg) setVoucherMsg(null) }}
                    onKeyDown={e => { if (e.key==="Enter") applyVoucher() }}
                    className="flex-1 px-3 py-2 text-xs border rounded-lg outline-none transition-all uppercase placeholder:normal-case"
                    style={{ borderColor:inBdr, backgroundColor:inBg, color:inTxt }}
                    onFocus={e => { e.target.style.borderColor="#4ade80"; e.target.style.boxShadow="0 0 0 2px rgba(74,222,128,0.18)" }}
                    onBlur={e => { e.target.style.borderColor=inBdr; e.target.style.boxShadow="none" }}/>
                  <button onClick={applyVoucher}
                    className="px-3 py-2 text-xs font-bold rounded-lg border transition-all hover:opacity-80"
                    style={{ borderColor:isDark?"#4ade80":G, color:isDark?"#4ade80":G, backgroundColor:"transparent" }}>
                    APPLY
                  </button>
                </div>
              )}

              {voucherMsg && (
                <div className="mt-2 flex items-start gap-1.5 text-xs"
                  style={{ color: voucherMsg.type==="success" ? okC : errC }}>
                  {voucherMsg.type==="success" ? (
                    <svg className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>
                  ) : (
                    <svg className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                  )}
                  <span>{voucherMsg.text}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
