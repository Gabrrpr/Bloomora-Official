import { useState, useEffect } from "react"
import { useTheme } from "../../context/ThemeContext"
import { useBranch } from "../../context/BranchContext" 
import { api } from "../../services/api.js"

import HeroCarousel from "../../components/HeroCarousel.jsx"
import OccasionsStrip from "../../components/OccasionsStrip.jsx"
import ChooseYourBloom from "../../components/ChooseYourBloom.jsx"
import DynamicFeaturedSections from "../../components/DynamicFeaturedSection.jsx" 
import RecommendedProducts from "../../components/Recommendations.jsx"
import CustomizeSection from "../../components/CustomizeSection.jsx"
import Testimonials from "../../components/Testimonials.jsx"
import MobileAppSection from "../../components/MobileAppSection.jsx"
import HomeFAQ from "../../components/HomeFAQ.jsx"
import Footer from "../../components/Footer.jsx"
import FallingRoses from "../../components/FallingRoses.jsx"
import FeaturesBar from "../../components/FeaturesBar.jsx"
import BackToTop from "../../components/BackToTop.jsx"
import ProductPreviewModal from "../../components/ProductPreviewModal.jsx" 
import GridCard from "../../components/GridCard.jsx"

function FlashCountdown({ endTime }) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  const diff = new Date(endTime) - now
  if (!endTime || isNaN(diff) || diff <= 0) return null

  const totalSec = Math.floor(diff / 1000)
  const days  = Math.floor(totalSec / 86400)
  const hours = Math.floor((totalSec % 86400) / 3600)
  const mins  = Math.floor((totalSec % 3600) / 60)
  const secs  = totalSec % 60
  const pad = n => String(n).padStart(2, "0")
  const parts = [...(days > 0 ? [`${days}d`] : []), pad(hours), pad(mins), pad(secs)]

  return (
    <div className="flex items-center gap-2" aria-label={`Sale ends in ${days > 0 ? `${days} days ` : ""}${hours} hours ${mins} minutes`}>
      <span className="text-[13px] font-semibold text-white/90">Ends in</span>
      <div className="flex items-center gap-1">
        {parts.map((part, i) => (
          <span key={i} className="flex items-center gap-1">
            {i > 0 && <span className="text-white font-bold text-sm leading-none">:</span>}
            <span className="min-w-[30px] text-center px-1.5 py-1 rounded-md text-sm font-bold tabular-nums text-white leading-none"
              style={{ backgroundColor: "#1c1917" }}>
              {part}
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}

export default function Home({ onNavigate, isCustomizationEnabled }) {
  const { isDark } = useTheme()
  const { branch = "Manila" } = useBranch() || {}

  const [previewProduct, setPreviewProduct] = useState(null)
  const [flashSales, setFlashSales] = useState([])
  const [wishlist, setWishlist] = useState([])

  useEffect(() => {
    api.get(`/products/flash-sales?branch=${encodeURIComponent(branch)}`)
      .then(data => setFlashSales(data))
      .catch(err => console.error("Error loading flash sales", err))
  }, [branch])

  useEffect(() => {
    if (!localStorage.getItem("access_token")) return
    api.getWishlist()
      .then(data => {
        const list = Array.isArray(data) ? data : (data?.wishlist || [])
        setWishlist(list.map(item => String(typeof item === "string" ? item : item?.id)).filter(Boolean))
      })
      .catch(err => console.error("Failed to load wishlist", err))
  }, [])

  const branchFlashSales = flashSales.filter(product =>
    product.branches?.includes(branch)
  )

  const flashEndsAt = branchFlashSales
    .map(p => p.limited_end_at)
    .filter(Boolean)
    .map(d => new Date(d))
    .filter(d => !isNaN(d) && d > new Date())
    .sort((a, b) => a - b)[0] || null

  // Biggest markdown in the current sale, for the "Up to X% off" line.
  const flashMaxOff = branchFlashSales.reduce((max, p) => {
    const price = Number(p.price) || 0
    const original = Number(p.original_price || p.original) || 0
    return original > price ? Math.max(max, Math.round((1 - price / original) * 100)) : max
  }, 0)

  const toggleWishlist = async (id) => {
    const productId = String(id)
    if (!localStorage.getItem("access_token")) {
      onNavigate("login")
      return
    }
    try {
      const response = await api.toggleWishlist(productId)
      if (Array.isArray(response?.wishlist)) setWishlist(response.wishlist.map(String))
      else setWishlist(previous => response?.action === "removed"
        ? previous.filter(item => item !== productId)
        : previous.includes(productId) ? previous : [...previous, productId])
    } catch (err) {
      console.error("Failed to update wishlist", err)
    }
  }

  // Handles category-aware navigation from featured sections.
  // Format: "shop:bouquet", "shop:vase", "shop:funeral", etc.
  // Plain targets like "shop" or "make-it-personal" pass through unchanged.
  const handleNavigate = (target) => {
    if (target && typeof target === "string" && target.startsWith("shop:")) {
      const category = target.replace("shop:", "").trim()
      localStorage.setItem("bloomora_active_category", category)
      onNavigate("shop")
      return
    }
    onNavigate(target)
  }

  return (
    <div style={{ backgroundColor: isDark ? "#0f172a" : "#ffffff" }}>
      <div className="relative overflow-hidden">
        <FallingRoses />
        <HeroCarousel onNavigate={onNavigate} hideCustomization={isCustomizationEnabled === false} />
      </div>

      <FeaturesBar />

      {branchFlashSales.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-2">
          <div className="rounded-xl overflow-hidden"
            style={{ border: `1px solid ${isDark ? "#4a2a17" : "#FAD3B4"}`, backgroundColor: isDark ? "#1a130e" : "#FFF6EF" }}>
            {/* Orange sale bar */}
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 sm:px-6 py-4"
              style={{ background: "linear-gradient(90deg, #E2520C 0%, #F97316 100%)" }}>
              <div className="flex items-center gap-3 min-w-0">
                <svg className="w-8 h-8 flex-shrink-0" viewBox="0 0 24 24" fill="#FFFFFF" aria-hidden="true">
                  <path d="M13.2 2 4.5 13.4c-.3.4 0 .9.5.9h5.6l-1.3 7.2c-.1.6.6.9 1 .4L19 10.6c.3-.4 0-.9-.5-.9h-5.6l1.3-7.2c.1-.6-.6-.9-1-.5Z" />
                </svg>
                <div className="min-w-0">
                  <h2 className="text-[26px] sm:text-[30px] font-extrabold uppercase italic leading-none tracking-wide text-white">
                    Flash Sale
                  </h2>
                  <p className="text-[13px] mt-1.5 text-white/90">
                    {flashMaxOff > 0 ? `Up to ${flashMaxOff}% off` : "Limited-time prices"} at our {branch} branch, while stocks last.
                  </p>
                </div>
              </div>
              {flashEndsAt && <FlashCountdown endTime={flashEndsAt} />}
            </div>
            {/* Deals */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 p-3 sm:p-5">
              {branchFlashSales.map(product => (
                <div key={product.id} className="min-w-0">
                  <GridCard
                    product={product}
                    wishlist={wishlist}
                    toggleWishlist={toggleWishlist}
                    onPreview={setPreviewProduct}
                    tone="sale"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <RecommendedProducts
          onNavigate={onNavigate}
          onPreview={setPreviewProduct}
          toggleWishlist={toggleWishlist}
          wishlist={wishlist}
        />
      </section>

      <OccasionsStrip onNavigate={onNavigate} />

      <ChooseYourBloom
        key={`carousel-${branch}`}
        branch={branch}
        onNavigate={onNavigate}
        onPreview={setPreviewProduct}
      />

      <MobileAppSection />

      <DynamicFeaturedSections
        key={`featured-${branch}`}
        branch={branch}
        onNavigate={handleNavigate}
        onPreview={setPreviewProduct}
      />

      {/* Promotes Make it Personal, so it only shows while the admin has customization switched on. */}
      {isCustomizationEnabled === true && <CustomizeSection onNavigate={onNavigate} />}
      <Testimonials />
      <HomeFAQ onNavigate={onNavigate} />
      <Footer onNavigate={onNavigate} />

      {previewProduct && (
        <ProductPreviewModal
          product={previewProduct}
          onClose={() => setPreviewProduct(null)}
          onNavigate={onNavigate}
        />
      )}

      <BackToTop />
    </div>
  )
}
