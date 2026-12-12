import { useEffect, useState } from "react";
import { useTheme } from "../../context/ThemeContext.jsx";
import { getCartCount, getCart, getCachedCart } from "../../utils/cart.js";
import { VIBER_URL, VIBER_DISPLAY, openSiteChat } from "../../utils/shopContact";
import { SERIF_FONT, loadSerifFont } from "../../utils/serifFont.js";
import { shopStatus } from "../../utils/shopHours.js";
import shopFeaturePhoto from "../../assets/hero/HeroBG3.webp";

// The navbar's hover and click panels (Shop, Help Center, cart, notifications,
// account). Kept deliberately quiet, like a florist's printed menu: a plain
// white card, serif headings, text links, and one real photo of our flowers.

const DG = "#0C573E";
const G = "#2E8B34";

function usePalette() {
  const { isDark } = useTheme();
  return {
    isDark,
    bg: isDark ? "#151e2b" : "#ffffff",
    border: isDark ? "rgba(255,255,255,0.09)" : "#e3e8e4",
    rule: isDark ? "rgba(255,255,255,0.07)" : "#eef1ee",
    ink: isDark ? "#f1f5f9" : "#1c2421",
    body: isDark ? "#cbd5e1" : "#4a5450",
    muted: isDark ? "#94a3b8" : "#7b8580",
    heading: isDark ? "#bbf7d0" : DG,
    link: isDark ? "#86efac" : G,
    hover: isDark ? "rgba(255,255,255,0.05)" : "#f4f7f5",
    well: isDark ? "#111925" : "#f7f9f7",
    shadow: isDark
      ? "0 22px 44px -20px rgba(0,0,0,0.8), 0 2px 8px rgba(0,0,0,0.35)"
      : "0 22px 44px -22px rgba(22,40,30,0.30), 0 2px 8px rgba(22,40,30,0.06)",
  };
}

export function NavPopoverStyles() {
  useEffect(() => { loadSerifFont(); }, []);
  return (
    <style>{`
      @keyframes npIn { from { opacity: 0; transform: translateY(4px) } to { opacity: 1; transform: none } }
      .np-pop { animation: npIn .16s ease-out both; }
      .np-link { transition: color .15s ease; text-decoration: none; }
      .np-link:hover, .np-link:focus-visible { text-decoration: underline; text-underline-offset: 4px; text-decoration-thickness: 1px; }
      .np-row { transition: background-color .15s ease; }
      .np-photo img { transition: transform .6s ease; }
      .np-photo:hover img { transform: scale(1.04); }
      .np-scroll { scrollbar-width: thin; }
      .np-clamp2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      @media (prefers-reduced-motion: reduce) { .np-pop { animation: none } .np-photo img { transition: none } }
    `}</style>
  );
}

function Panel({ children, width, style }) {
  const p = usePalette();
  return (
    <div
      className="np-pop overflow-hidden"
      style={{ width, backgroundColor: p.bg, border: `1px solid ${p.border}`, borderRadius: 14, boxShadow: p.shadow, ...style }}
    >
      {children}
    </div>
  );
}

const Serif = ({ as: Tag = "p", size = 17, color, className = "", children, style }) => (
  <Tag className={className} style={{ fontFamily: SERIF_FONT, fontSize: size, fontWeight: 500, letterSpacing: "-0.01em", lineHeight: 1.2, color, ...style }}>
    {children}
  </Tag>
);

// ── Shop ──────────────────────────────────────────────────────────────────────
export function ShopMegaMenu({ categories = [], onNavigate, onClose }) {
  const p = usePalette();
  const go = (page, param) => { onNavigate?.(page, param); onClose?.(); };
  const cols = Math.min(Math.max(categories.length, 1), 4);
  return (
    <Panel width="max-content">
      <div className="flex gap-7 p-6 xl:pr-4">
        <div className="grid gap-x-7 gap-y-5" style={{ gridTemplateColumns: `repeat(${cols}, 156px)` }}>
          {categories.map(cat => (
            <div key={cat.heading} className="min-w-0">
              <button
                onClick={(e) => { e.stopPropagation(); go(cat.headingPage || "shop", cat.headingParam || cat.heading); }}
                className="np-link block text-left"
                style={{ color: p.heading }}
              >
                <Serif as="span" size={18} color={p.heading}>{cat.heading}</Serif>
              </button>
              <span aria-hidden="true" className="block mt-2.5 mb-2" style={{ width: 22, height: 1, backgroundColor: p.link, opacity: 0.6 }} />
              <ul className="space-y-0.5">
                {cat.items.map(item => (
                  <li key={item.label}>
                    <button
                      onClick={(e) => { e.stopPropagation(); go(item.page, item.param); }}
                      className="np-link block w-full text-left py-1 text-[14px] capitalize truncate"
                      style={{ color: p.body }}
                      onMouseEnter={(e) => { e.currentTarget.style.color = p.link; }}
                      onMouseLeave={(e) => { e.currentTarget.style.color = p.body; }}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {/* Without room for the photo, a plain link to everything. */}
          <button
            onClick={(e) => { e.stopPropagation(); go("shop", "All"); }}
            className="np-link xl:hidden text-left text-[13px] font-semibold"
            style={{ color: p.link, gridColumn: "1 / -1" }}
          >
            Shop all flowers
          </button>
        </div>

        <button
          onClick={(e) => { e.stopPropagation(); go("shop", "All"); }}
          className="np-photo relative flex-shrink-0 overflow-hidden text-left hidden xl:block"
          style={{ width: 232, minHeight: 232, borderRadius: 10 }}
        >
          <img src={shopFeaturePhoto} alt="" className="absolute inset-0 w-full h-full object-cover" style={{ objectPosition: "60% 50%" }} />
          <span aria-hidden="true" className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(10,25,18,0) 35%, rgba(10,25,18,0.72) 100%)" }} />
          <span className="absolute left-4 right-4 bottom-4 text-white">
            <Serif as="span" size={19} color="#ffffff" className="block">The full collection</Serif>
            <span className="block text-[12.5px] mt-1 opacity-90">Every bouquet, vase and gift</span>
            <span className="inline-block text-[12.5px] font-semibold mt-2.5 pb-0.5" style={{ borderBottom: "1px solid rgba(255,255,255,0.7)" }}>Shop all flowers</span>
          </span>
        </button>
      </div>
    </Panel>
  );
}

// ── Help Center ───────────────────────────────────────────────────────────────
const HELP_DESC = {
  faq: "Answers about orders, delivery and payment",
  orders: "Check where your order is",
  "ordering-fulfillment": "Cut-off times, delivery and pickup",
  "world-clock": "Plan a delivery across time zones",
};

export function HelpMenu({ items = [], onNavigate, onClose }) {
  const p = usePalette();
  const status = shopStatus();
  const go = (item) => {
    if (item.occasion) { localStorage.setItem("bloomora_active_occasion", item.occasion); onNavigate?.("shop"); }
    else if (item.page) onNavigate?.(item.page, item.param);
    onClose?.();
  };
  return (
    <Panel width={330}>
      <div className="px-2 pt-2 pb-1">
        {items.map(item => (
          <button
            key={item.label}
            onClick={(e) => { e.stopPropagation(); go(item); }}
            className="np-row block w-full text-left px-4 py-2.5 rounded-lg"
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = p.hover; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; }}
          >
            <span className="block text-[14.5px] font-medium" style={{ color: p.ink }}>{item.label}</span>
            {HELP_DESC[item.page] && <span className="block text-[12.5px] mt-0.5" style={{ color: p.muted }}>{HELP_DESC[item.page]}</span>}
          </button>
        ))}
      </div>

      <div className="mx-6 mt-1 mb-4 pt-4" style={{ borderTop: `1px solid ${p.rule}` }}>
        <Serif size={16} color={p.ink}>Talk to a florist</Serif>
        <p className="flex items-center gap-1.5 text-[12.5px] mt-1" style={{ color: p.muted }}>
          <span aria-hidden="true" className="inline-block w-1.5 h-1.5 rounded-full" style={{ backgroundColor: status.open ? (p.isDark ? "#4ade80" : G) : p.muted }} />
          {status.open ? "Open now" : "Closed now"}, {status.note}
        </p>
        <div className="flex items-center gap-4 mt-3 text-[13px] font-semibold">
          <button
            onClick={(e) => { e.stopPropagation(); onClose?.(); openSiteChat(); }}
            className="np-link"
            style={{ color: p.link }}
          >
            Chat with us
          </button>
          <span aria-hidden="true" style={{ color: p.rule }}>|</span>
          <a href={VIBER_URL} onClick={(e) => e.stopPropagation()} className="np-link" style={{ color: p.link }}>
            Viber {VIBER_DISPLAY}
          </a>
        </div>
      </div>
    </Panel>
  );
}

// ── Cart preview ──────────────────────────────────────────────────────────────
export function CartPreview({ onNavigate, navBottom }) {
  const p = usePalette();
  const [cartItems, setCartItems] = useState(getCachedCart());
  useEffect(() => {
    let active = true;
    getCart().then(items => active && setCartItems(items)).catch(() => {});
    const update = event => setCartItems(event.detail?.items || getCachedCart());
    window.addEventListener("bloomora:cart-updated", update);
    return () => { active = false; window.removeEventListener("bloomora:cart-updated", update); };
  }, []);
  // Count from the loaded items, so a stale parent count can't disagree with the list.
  const count = getCartCount(cartItems);
  const lineTotal = (i) => Number(i.totalPrice ?? i.price ?? 0) * (i.qty || 1);
  const subtotal = cartItems.reduce((s, i) => s + lineTotal(i), 0);
  const peso = (n) => `₱${Number(n || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div className="np-cart z-[100001]" style={{ "--nav-bottom": `${navBottom}px` }}>
      <style>{`
        .np-cart { position: fixed; top: calc(var(--nav-bottom) + 8px); left: 1rem; right: 1rem; max-width: 360px; margin-left: auto; }
        @media (min-width: 640px) { .np-cart { position: absolute; top: 100%; margin-top: .6rem; left: auto; right: -8px; width: 340px; } }
      `}</style>
      <Panel width="100%">
        <div className="flex items-baseline justify-between px-5 pt-4 pb-3" style={{ borderBottom: `1px solid ${p.rule}` }}>
          <Serif size={18} color={p.ink}>Your cart</Serif>
          <span className="text-[12.5px]" style={{ color: p.muted }}>{count} item{count === 1 ? "" : "s"}</span>
        </div>

        {count === 0 ? (
          <div className="px-5 py-7 text-center">
            <p className="text-[14px] font-medium" style={{ color: p.ink }}>Nothing in your cart yet</p>
            <p className="text-[12.5px] mt-1" style={{ color: p.muted }}>Our bouquets are made fresh to order.</p>
            <button
              onClick={(e) => { e.stopPropagation(); onNavigate?.("shop"); }}
              className="np-link text-[13px] font-semibold mt-3"
              style={{ color: p.link }}
            >
              Browse the shop
            </button>
          </div>
        ) : (
          <>
            <ul className="np-scroll max-h-[260px] overflow-y-auto px-5">
              {cartItems.slice(0, 4).map((item, idx) => (
                <li key={`${item.id}-${idx}`} className="flex items-center gap-3.5 py-3" style={{ borderTop: idx ? `1px solid ${p.rule}` : "none" }}>
                  <div className="w-14 h-14 rounded-lg overflow-hidden flex-shrink-0" style={{ backgroundColor: p.well }}>
                    {item.img ? <img src={item.img} alt="" className="w-full h-full object-cover" /> : null}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="np-clamp2 text-[13.5px] font-medium leading-snug" style={{ color: p.ink }}>{item.name}</p>
                    <p className="text-[12px] mt-0.5" style={{ color: p.muted }}>Qty {item.qty || 1}</p>
                  </div>
                  <span className="text-[13.5px] font-semibold flex-shrink-0 tabular-nums" style={{ color: p.ink }}>{peso(lineTotal(item))}</span>
                </li>
              ))}
              {cartItems.length > 4 && (
                <li className="pb-3 text-[12px]" style={{ color: p.muted }}>and {cartItems.length - 4} more</li>
              )}
            </ul>
            <div className="px-5 pt-3.5 pb-5" style={{ borderTop: `1px solid ${p.rule}` }}>
              <div className="flex items-baseline justify-between">
                <span className="text-[13px]" style={{ color: p.body }}>Subtotal</span>
                <span className="text-[16px] font-semibold tabular-nums" style={{ color: p.ink }}>{peso(subtotal)}</span>
              </div>
              <p className="text-[12px] mt-0.5" style={{ color: p.muted }}>Delivery fee is added at checkout.</p>
              <button
                onClick={(e) => { e.stopPropagation(); onNavigate?.("cart"); }}
                className="w-full mt-4 py-2.5 text-[14px] font-semibold text-white rounded-lg transition-colors"
                style={{ backgroundColor: DG }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "#0a4a34"; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = DG; }}
              >
                View cart
              </button>
            </div>
          </>
        )}
      </Panel>
    </div>
  );
}

// ── Notifications ─────────────────────────────────────────────────────────────
function timeAgo(value) {
  const t = new Date(value).getTime();
  if (!t) return "";
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return "Just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return new Date(t).toLocaleDateString("en-PH", { month: "short", day: "numeric" });
}

export function NotificationsPanel({ notifications = [], loading, unreadCount = 0, onMarkAllRead, onItemClick }) {
  const p = usePalette();
  return (
    <Panel width="100%">
      <div className="flex items-baseline justify-between px-5 pt-4 pb-3" style={{ borderBottom: `1px solid ${p.rule}` }}>
        <Serif size={18} color={p.ink}>Notifications</Serif>
        {unreadCount > 0 && (
          <button onClick={(e) => { e.stopPropagation(); onMarkAllRead?.(); }} className="np-link text-[12.5px] font-semibold" style={{ color: p.link }}>
            Mark all as read
          </button>
        )}
      </div>
      <div className="np-scroll" style={{ maxHeight: 380, overflowY: "auto" }}>
        {loading ? (
          <div className="px-5 py-3 space-y-4" aria-label="Loading notifications">
            {[0, 1, 2].map(i => (
              <div key={i} className="animate-pulse space-y-2">
                <div className="h-2.5 rounded w-2/3" style={{ backgroundColor: p.well }} />
                <div className="h-2.5 rounded w-1/3" style={{ backgroundColor: p.well }} />
              </div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="px-5 py-8 text-center">
            <p className="text-[14px] font-medium" style={{ color: p.ink }}>You're all caught up</p>
            <p className="text-[12.5px] mt-1 leading-relaxed" style={{ color: p.muted }}>Order updates and news from the shop will appear here.</p>
          </div>
        ) : (
          <ul className="py-1.5">
            {notifications.map(n => (
              <li key={n.id}>
                <button
                  onClick={(e) => { e.stopPropagation(); onItemClick?.(n); }}
                  className="np-row w-full flex items-start gap-3 px-5 py-3 text-left"
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = p.hover; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; }}
                >
                  <span aria-hidden="true" className="mt-[7px] w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: n.is_read ? "transparent" : (p.isDark ? "#4ade80" : G) }} />
                  {n.image
                    ? <img src={n.image} alt="" className="w-9 h-9 rounded-md object-cover flex-shrink-0" />
                    : n.emoji
                      ? <span className="w-9 h-9 rounded-md flex items-center justify-center text-[17px] flex-shrink-0" style={{ backgroundColor: p.well }}>{n.emoji}</span>
                      : null}
                  <span className="flex-1 min-w-0">
                    <span className={`block text-[13.5px] leading-snug ${n.is_read ? "" : "font-semibold"}`} style={{ color: p.ink }}>{n.title}</span>
                    {n.message && <span className="np-clamp2 text-[12.5px] mt-0.5 leading-relaxed" style={{ color: p.body }}>{n.message}</span>}
                    <span className="block text-[11.5px] mt-1" style={{ color: p.muted }}>{timeAgo(n.created_at)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}

// ── Account ───────────────────────────────────────────────────────────────────
export function AccountMenu({ user, onNavigate, onLogout }) {
  const p = usePalette();
  const row = (label, onClick, color = p.body) => (
    <button
      key={label}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      className="np-row block w-full text-left px-5 py-2 text-[14px]"
      style={{ color }}
      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = p.hover; }}
      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; }}
    >
      {label}
    </button>
  );

  if (!user) {
    return (
      <div className="absolute top-full right-0 pt-2.5 z-50">
        <Panel width={250}>
          <div className="px-5 pt-4 pb-4">
            <Serif size={18} color={p.ink}>Welcome</Serif>
            <p className="text-[12.5px] mt-1" style={{ color: p.muted }}>Sign in to track orders and keep a wishlist.</p>
            <button
              onClick={(e) => { e.stopPropagation(); onNavigate?.("login"); }}
              className="w-full mt-4 py-2.5 text-[14px] font-semibold text-white rounded-lg"
              style={{ backgroundColor: DG }}
            >
              Log in
            </button>
            <p className="text-[12.5px] mt-3 text-center" style={{ color: p.muted }}>
              New here?{" "}
              <button onClick={(e) => { e.stopPropagation(); onNavigate?.("register"); }} className="np-link font-semibold" style={{ color: p.link }}>Create an account</button>
            </p>
          </div>
        </Panel>
      </div>
    );
  }

  return (
    <div className="absolute top-full right-0 pt-2.5 z-50">
      <Panel width={240}>
        <div className="px-5 pt-4 pb-3" style={{ borderBottom: `1px solid ${p.rule}` }}>
          <Serif size={17} color={p.ink} className="truncate">{user.firstName} {user.lastName}</Serif>
          {user.email && <p className="text-[12px] mt-0.5 truncate" style={{ color: p.muted }}>{user.email}</p>}
        </div>
        <div className="py-1.5">
          {row("My account", () => onNavigate?.("account"))}
          {row("My orders", () => onNavigate?.("orders"))}
          {row("Wishlist", () => onNavigate?.("wishlist"))}
        </div>
        <div className="py-1.5" style={{ borderTop: `1px solid ${p.rule}` }}>
          {row("Log out", () => onLogout?.(), p.muted)}
        </div>
      </Panel>
    </div>
  );
}

// ── Make it Personal ──────────────────────────────────────────────────────────
// options: [{ page, label, desc }]; shown when online customization is on.
export function MakeItPersonalMenu({ options = [], onNavigate, onClose }) {
  const p = usePalette();
  return (
    <Panel width={300}>
      <div className="px-5 pt-4 pb-2">
        <Serif size={18} color={p.ink}>Make it personal</Serif>
        <p className="text-[12.5px] mt-1" style={{ color: p.muted }}>Three ways to get an arrangement made just for you.</p>
      </div>
      <div className="px-2 pb-2">
        {options.map(opt => (
          <button
            key={opt.page}
            onClick={(e) => { e.stopPropagation(); onNavigate?.(opt.page); onClose?.(); }}
            className="np-row block w-full text-left px-3 py-2.5 rounded-lg"
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = p.hover; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; }}
          >
            <span className="block text-[14.5px] font-medium" style={{ color: p.ink }}>{opt.label}</span>
            <span className="block text-[12.5px] mt-0.5 leading-snug" style={{ color: p.muted }}>{opt.desc}</span>
          </button>
        ))}
      </div>
    </Panel>
  );
}

// Shown on hover while online customization is switched off.
export function CustomizationComingSoon({ onMessage }) {
  const p = usePalette();
  return (
    <Panel width={300}>
      <div className="px-5 pt-4 pb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: p.isDark ? "#fcd34d" : "#a16207" }}>Coming soon</p>
        <Serif size={18} color={p.ink} className="mt-1.5">Online customization is on its way</Serif>
        <p className="text-[13px] mt-2 leading-relaxed" style={{ color: p.body }}>
          We still make custom bouquets. Message us here, or on Viber at{" "}
          <span className="font-semibold whitespace-nowrap" style={{ color: p.ink }}>{VIBER_DISPLAY}</span>, where we reply fastest.
        </p>
        <div className="flex items-center gap-4 mt-4">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onMessage?.(); }}
            className="px-4 py-2 rounded-lg text-[13px] font-semibold text-white"
            style={{ backgroundColor: DG }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "#0a4a34"; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = DG; }}
          >
            Message us
          </button>
          <a href={VIBER_URL} onClick={(e) => e.stopPropagation()} className="np-link text-[13px] font-semibold" style={{ color: p.isDark ? "#c4b5fd" : "#6d28d9" }}>
            Open Viber
          </a>
        </div>
      </div>
    </Panel>
  );
}
