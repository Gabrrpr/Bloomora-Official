import { useState, useEffect } from "react";
import { api } from "../services/api";
import GridCard from "./GridCard";
import { useTheme } from "../context/ThemeContext.jsx";
import { ensureSkeletonStyles } from "./SkeletonImage.jsx";
import rosesPhoto from "../assets/decor/roses-strip.webp";

function titleCase(value) {
  return String(value || "Recommended")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, char => char.toUpperCase());
}

function rowLabel(products, index) {
  const counts = products.reduce((acc, product) => {
    const category = titleCase(product.category || product.product_group || "")
    if (category) acc[category] = (acc[category] || 0) + 1
    return acc
  }, {})
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0]
  const lower = top ? top.toLowerCase() : ""
  if (index === 0) return top ? `Based on your ${lower} picks` : "Top picks for you"
  if (index === 1) return top ? `More ${lower} ideas` : "Similar favorites"
  return "You may also like"
}

export default function RecommendedProducts({ onPreview, wishlist = [], toggleWishlist, onNavigate }) {
  const { isDark } = useTheme();
  const [recommended, setRecommended] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    ensureSkeletonStyles();
    const fetchRecommendations = async () => {
      try {
        const data = await api.get("/recommendations/home?limit=15");
        setRecommended(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Could not load recommendations", error);
      } finally {
        setLoading(false);
      }
    };
    fetchRecommendations();
  }, []);

  if (!loading && recommended.length === 0) return null;
  const rows = [0, 1, 2].map(i => recommended.slice(i * 5, i * 5 + 5)).filter(row => row.length > 0);

  const panelBg = isDark ? "#0f1d16" : "#F1F8F2";
  const panelBdr = isDark ? "#1f3a2b" : "#CFE6D4";
  const rowTitle = isDark ? "#86efac" : "#0C573E";
  const rowRule = isDark ? "#1f3a2b" : "#CFE6D4";

  return (
    <section className="pt-12 pb-2">
      <style>{`.rec-photo{-webkit-mask-image:linear-gradient(to right,transparent 0%,rgba(0,0,0,.55) 30%,#000 62%);mask-image:linear-gradient(to right,transparent 0%,rgba(0,0,0,.55) 30%,#000 62%)}`}</style>
      <div className="rounded-xl overflow-hidden" style={{ backgroundColor: panelBg, border: `1px solid ${panelBdr}` }}>
        {/* Green header bar, the calm counterpart to the orange Flash Sale bar */}
        <div className="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 sm:px-6 py-4 overflow-hidden"
          style={{ background: "linear-gradient(90deg, #0C573E 0%, #2E8B34 100%)" }}>
          {/* Real roses and eucalyptus on the right, fading into the green */}
          <div className="rec-photo absolute inset-y-0 right-0 w-[46%] max-w-[560px] pointer-events-none hidden sm:block" aria-hidden="true">
            <img src={rosesPhoto} alt="" className="w-full h-full object-cover object-center" draggable={false} />
          </div>
          <div className="relative flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: "rgba(255,255,255,0.16)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.28)" }}>
              <svg className="w-[22px] h-[22px]" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
                <path d="M7.493 18.5c-.425 0-.82-.236-.975-.632A7.48 7.48 0 0 1 6 15.125c0-1.75.599-3.358 1.602-4.634.151-.192.373-.309.6-.397.473-.183.89-.514 1.212-.924a9.042 9.042 0 0 1 2.861-2.4c.723-.384 1.35-.956 1.653-1.715a4.498 4.498 0 0 0 .322-1.672V2.75A.75.75 0 0 1 15 2a2.25 2.25 0 0 1 2.25 2.25c0 1.152-.26 2.243-.723 3.218-.266.558.107 1.282.725 1.282h3.126c1.026 0 1.945.694 2.054 1.715.045.422.068.85.068 1.285a11.95 11.95 0 0 1-2.649 7.521c-.388.482-.987.729-1.605.729H14.23c-.483 0-.964-.078-1.423-.23l-3.114-1.04a4.501 4.501 0 0 0-1.423-.23h-.777ZM2.331 10.727a11.969 11.969 0 0 0-.831 4.398 12 12 0 0 0 .52 3.507C2.28 19.482 3.105 20 3.994 20H4.9c.445 0 .72-.498.523-.898a8.963 8.963 0 0 1-.924-3.977c0-1.708.476-3.305 1.302-4.666.245-.403-.028-.959-.5-.959H4.25c-.832 0-1.612.453-1.918 1.227Z"/>
              </svg>
            </span>
            <div className="min-w-0">
              <h2 className="text-[24px] sm:text-[28px] font-extrabold leading-none text-white">
                Recommended for you
              </h2>
              <p className="text-[13px] mt-1.5 text-white/85">
                Picked from what you've looked at and ordered before.
              </p>
            </div>
          </div>
          {onNavigate && (
            <button type="button" onClick={() => onNavigate("shop")}
              className="relative flex-shrink-0 px-4 py-2 rounded-lg text-[13px] font-bold cursor-pointer transition-transform hover:-translate-y-px"
              style={{ color: "#0C573E", backgroundColor: "#ffffff", boxShadow: "0 6px 16px -6px rgba(0,0,0,0.35)" }}>
              Browse the shop
            </button>
          )}
        </div>

        <div className="px-3 sm:px-5 pb-5">
          {loading ? (
            <div className="pt-5 space-y-8" aria-busy="true" aria-label="Loading recommendations">
              {[0, 1].map(row => (
                <div key={row}>
                  <div className="sk-loading h-4 w-48 rounded mb-4" />
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                    {[1, 2, 3, 4, 5].map(n => (
                      <div key={n} className={n > 2 ? "hidden md:block" : ""}>
                        <div className="sk-loading rounded-lg" style={{ aspectRatio: "1 / 1" }} />
                        <div className="sk-loading h-3.5 w-3/4 rounded mt-3" />
                        <div className="sk-loading h-3.5 w-1/3 rounded mt-2" />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            rows.map((row, rowIndex) => (
              <div key={rowIndex} className="pt-5">
                <div className="flex items-center gap-3 mb-3">
                  <h3 className="text-[15px] font-bold whitespace-nowrap" style={{ color: rowTitle }}>
                    {rowLabel(row, rowIndex)}
                  </h3>
                  <span className="h-px flex-1" style={{ backgroundColor: rowRule }} />
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                  {row.map(product => (
                    <div key={product.id} className="min-w-0">
                      <GridCard
                        product={product}
                        wishlist={wishlist}
                        toggleWishlist={toggleWishlist}
                        onPreview={onPreview}
                        sheen
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
