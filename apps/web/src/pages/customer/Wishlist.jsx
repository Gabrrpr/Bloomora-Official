import { useState, useEffect } from "react";
import { api } from "../../services/api.js";
import { useTheme } from "../../context/ThemeContext";
import Footer from "../../components/Footer.jsx";
import GridCard from "../../components/GridCard.jsx";
import ProductPreviewModal from "../../components/ProductPreviewModal.jsx";
import { ensureSkeletonStyles } from "../../components/SkeletonImage.jsx";
import { useBranch } from "../../context/BranchContext";
import { SERIF_FONT, loadSerifFont } from "../../utils/serifFont";

const G  = "#2E8B34";
const DG = "#0C573E";

// Mirrors GridCard's out-of-stock rule.
function isUnavailable(item) {
  const hasStock = item.stock !== undefined && item.stock !== null;
  return (hasStock && Number(item.stock) <= 0) || item.is_available === false || item.status === "inactive";
}

export default function Wishlist({ onNavigate }) {
  const { isDark } = useTheme();
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState(() => new Set());
  const [previewProduct, setPreviewProduct] = useState(null);
  const { branch = "Manila" } = useBranch() || {};

  useEffect(() => {
    loadWishlist();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branch]);

  useEffect(() => { loadSerifFont(); ensureSkeletonStyles(); }, []);

  const loadWishlist = async () => {
    setLoading(true);
    try {
      const data = await api.getWishlist(branch);
      // If 'data' is the array itself, use it. If it's an object, check for a 'wishlist' key.
      const list = Array.isArray(data) ? data : (data.wishlist || []);
      setWishlist(list);
    } catch (error) {
      console.error("Failed to load wishlist:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (id) => {
    // Optimistic UI update: instantly remove it from the screen
    setWishlist(prev => prev.filter(item => String(item.id) !== String(id)));

    try {
      // Tell the backend to toggle (remove) it
      await api.toggleWishlist(id);
    } catch (error) {
      console.error("Failed to remove item:", error);
      loadWishlist(); // Revert the UI if the API call fails
    }
  };

  // Let the card fade out before it leaves the grid.
  const removeWithFade = (id) => {
    setRemoving(prev => new Set(prev).add(id));
    setTimeout(() => {
      setRemoving(prev => { const next = new Set(prev); next.delete(id); return next; });
      handleRemove(id);
    }, 260);
  };

  const handleClearAll = async () => {
    if (wishlist.length === 0) return;
    if (!window.confirm("Are you sure you want to remove all items from your wishlist?")) return;

    const itemsToClear = [...wishlist];
    setWishlist([]); // Optimistically clear the UI

    try {
      // Loop through and remove them all from the database
      await Promise.all(itemsToClear.map(item => api.toggleWishlist(item.id)));
    } catch (error) {
      console.error("Failed to clear wishlist:", error);
      loadWishlist(); // Revert if something fails
    }
  };

  const savedIds = wishlist.map(item => String(item.id));

  // ── color tokens ──────────────────────────────────────────────────────────
  const pageBg  = isDark ? "#111827" : "#ffffff";
  const inkC    = isDark ? "#f3f4f6" : "#1d2a22";
  const bodyC   = isDark ? "#a8adb7" : "#5c5650";
  const mutedC  = isDark ? "#6b7280" : "#9a9087";
  const accentC = isDark ? "#4ade80" : DG;
  const roseC   = isDark ? "#F4A9C2" : "#C2416F";
  const ruleC   = isDark ? "#2d3748" : "#ece6dc";

  return (
    <div className="min-h-screen" style={{ backgroundColor: pageBg, "--wl-rose": roseC, "--wl-accent": accentC }}>
      <style>{`
        @keyframes pageRise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
        .wl-serif{font-family:${SERIF_FONT};font-optical-sizing:auto;letter-spacing:-0.01em}
        .wl-h em{font-style:italic;font-weight:400;color:var(--wl-rose)}

        .wl-card{transition:opacity .26s ease,transform .26s ease}
        .wl-card.is-removing{opacity:0;transform:scale(.96)}
        .wl-clear:hover{color:#c0392b !important}
        @media (prefers-reduced-motion: reduce){ .wl-card{transition:none} }
      `}</style>

      <div className="max-w-6xl mx-auto px-6 sm:px-10 pt-8 pb-20">

        {/* Back */}
        <button onClick={() => onNavigate("home")} style={{ color: mutedC, animation:"pageRise 0.5s ease 0.05s both" }}
          className="flex items-center gap-1.5 text-sm mb-8 transition hover:opacity-70 cursor-pointer">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          Back
        </button>

        {/* Header */}
        <div className="flex items-end justify-between gap-4 pb-6 mb-10" style={{ borderBottom:`1px solid ${ruleC}`, animation:"pageRise 0.5s ease 0.12s both" }}>
          <div>
            <p className="wl-serif italic text-[17px] mb-2" style={{ color: accentC }}>Saved for later</p>
            <h1 className="wl-serif wl-h text-[36px] sm:text-[44px] font-medium leading-[1.05]" style={{ color: inkC }}>
              My <em>wishlist</em>
            </h1>
            <p className="text-sm mt-2" style={{ color: mutedC }}>
              {loading ? "Loading your saved items..." : `${wishlist.length} saved item${wishlist.length === 1 ? "" : "s"}`}
            </p>
          </div>
          {wishlist.length > 0 && (
            <button onClick={handleClearAll} className="wl-clear text-sm font-medium transition cursor-pointer pb-1" style={{ color: mutedC }}>
              Clear all
            </button>
          )}
        </div>

        {/* Content */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3" aria-busy="true" aria-label="Loading your wishlist">
            {[0, 1, 2, 3].map(i => (
              <div key={i} className="rounded-lg overflow-hidden" style={{ border: `1px solid ${isDark ? "#2d3748" : "#e5e7eb"}`, backgroundColor: isDark ? "#1a2332" : "#ffffff" }}>
                <div className="sk-loading" style={{ aspectRatio: "1 / 1" }} />
                <div className="p-3">
                  <div className="sk-loading h-4 w-1/3 rounded mb-2.5" />
                  <div className="sk-loading h-3.5 w-4/5 rounded mb-2" />
                  <div className="sk-loading h-3 w-1/2 rounded mb-4" />
                  <div className="sk-loading h-9 w-full rounded-md" />
                </div>
              </div>
            ))}
          </div>
        ) : wishlist.length === 0 ? (
          <div className="py-16 sm:py-20 text-center max-w-md mx-auto" style={{ animation:"pageRise 0.5s ease 0.2s both" }}>
            <svg className="w-20 h-20 mx-auto mb-6" viewBox="0 0 80 80" fill="none" aria-hidden="true">
              <path d="M44 70 C 26 58, 16 47, 16 35 C 16 26, 23 20, 31 20 C 37 20, 41 23, 44 28 C 47 23, 51 20, 57 20 C 65 20, 72 26, 72 35 C 72 47, 62 58, 44 70 Z"
                fill={roseC} fillOpacity="0.14"/>
              <path d="M40 66 C 22 54, 12 43, 12 31 C 12 22, 19 16, 27 16 C 33 16, 37 19, 40 24 C 43 19, 47 16, 53 16 C 61 16, 68 22, 68 31 C 68 43, 58 54, 40 66 Z"
                stroke={roseC} strokeWidth="2" strokeLinejoin="round"/>
              <path d="M22 30 C 22 25, 25 22, 29 22" stroke={roseC} strokeOpacity="0.5" strokeWidth="1.8" strokeLinecap="round"/>
            </svg>
            <h2 className="wl-serif wl-h text-[28px] font-medium mb-3" style={{ color: inkC }}>Nothing saved <em>yet</em></h2>
            <p className="text-[15px] leading-7 mb-8" style={{ color: bodyC }}>
              Tap the heart on any arrangement in the shop and it will wait for you here.
            </p>
            <button onClick={() => onNavigate("shop")}
              className="rounded-full px-6 py-3 text-sm font-semibold text-white transition cursor-pointer"
              style={{ backgroundColor: DG }}
              onMouseEnter={e => e.currentTarget.style.backgroundColor = G}
              onMouseLeave={e => e.currentTarget.style.backgroundColor = DG}>
              Browse the shop
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3" style={{ alignItems: "stretch" }}>
            {wishlist.map(item => (
              <div key={item.id} className={`wl-card min-w-0 ${removing.has(item.id) ? "is-removing" : ""}`}>
                <GridCard
                  product={item}
                  wishlist={savedIds}
                  toggleWishlist={id => removeWithFade(String(id))}
                  onPreview={setPreviewProduct}
                />
                {isUnavailable(item) && (
                  // The out-of-stock overlay covers the heart, so offer removal here.
                  <button type="button" onClick={() => removeWithFade(String(item.id))}
                    className="wl-clear mt-2 text-xs font-medium cursor-pointer" style={{ color: mutedC }}>
                    Remove from wishlist
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <Footer onNavigate={onNavigate}/>

      {previewProduct && (
        <ProductPreviewModal
          product={previewProduct}
          onClose={() => setPreviewProduct(null)}
          onNavigate={onNavigate}
        />
      )}
    </div>
  );
}
