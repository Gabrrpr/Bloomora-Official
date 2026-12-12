import React, { useState, useRef, useEffect, useCallback, useMemo } from "react"
import { createPortal } from "react-dom"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../../context/AuthContext"
import { useTheme } from "../../context/ThemeContext"
import estingsLogo from "../../assets/EstingsLogo.svg"
import estingsText from "../../assets/Estings.svg"
import AdminChat from "../../components/admin/AdminChat"

import AdminOrders         from "./AdminOrders"
import AdminProducts       from "./AdminProducts"
import AdminInventory      from "./AdminInventory"
import AdminStaff          from "./AdminStaff"
import AdminCustomers      from "./AdminCustomers"

import AdminTransactions   from "./AdminTransactions"
import AdminDelivery       from "./AdminDelivery"
import AdminActivityLogs   from "./AdminActivityLogs"
import AdminSettings       from "./AdminSettings"
import AdminHero           from "./AdminHero"
import AdminAdvertisements from "./AdminAdvertisements"
import AdminCampaigns      from "./AdminCampaigns"
import AdminFAQ            from "./AdminFAQ"
import AdminFeaturedProducts from "./AdminFeaturedProducts"
import AdminPromotions     from "./AdminPromotions"
import AdminLegal          from "./AdminLegal"
import AdminMobileFeed     from "./AdminMobileFeed"

import { api } from "../../services/api.js"
import { chatWsUrl } from "../../config/api.js"
import { GreenCard, StatCard, WhiteCard, ComingSoon, BranchBadge, ExportCsvButton, PrintButton } from "./_adminShared"
import FlowerLoader from "../../components/FlowerLoader.jsx"
import SkeletonImage, { ensureSkeletonStyles } from "../../components/SkeletonImage"
import { SERIF_FONT, loadSerifFont } from "../../utils/serifFont"
import { prepareAvatarFile } from "../../utils/avatarImage"
import pageBg5 from "../../assets/PageBG5.webp"

const DG = "#0C573E"
const G  = "#2E8B34"
const GREEN_FILTER = "brightness(0) saturate(100%) invert(38%) sepia(72%) saturate(500%) hue-rotate(90deg) brightness(90%)"

const SIDEBAR_MIN             = 60
const SIDEBAR_MAX             = 220
const SIDEBAR_SNAP_THRESHOLD = 120

const BRANCHES = [
  { key: "all",      label: "All Branches" },
  { key: "manila",   label: "Manila"       },
  { key: "pampanga", label: "Pampanga"     },
]

const NAV_MAIN = [
  { label: "Dashboard",     staff: true,  d: "M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" },
  { label: "Orders",        staff: true,  d: "M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" },
  { label: "Products",      staff: true,  d: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" },
  { label: "Inventory",     staff: true,  d: "M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" },
  { label: "Staffs",        staff: false, d: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" },
  { label: "Customers",     staff: false, d: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" },
  { label: "Messages",      staff: true,  badge: true, d: "M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" },
  { label: "Activity Logs", staff: false, d: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" },
  { label: "Transactions",  staff: true,  d: "M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" },
  { label: "Delivery",      staff: true,  d: "M8 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-2m-4-1v8m0 0l3-3m-3 3L9 8" },
]

const NAV_APPEARANCE = [
  { label: "Hero Section",      d: "M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" },
  { label: "Advertisements",    d: "M3 7h18M3 7a2 2 0 00-2 2v8a2 2 0 002 2h18a2 2 0 002-2V9a2 2 0 00-2-2M3 7V5a2 2 0 012-2h14a2 2 0 012 2v2M8 13h4m-4 3h8" },
  { label: "Promotions",        d: "M7 7h.01M7 3h5a1.99 1.99 0 011.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.99 1.99 0 013 12V7a4 4 0 014-4z" },
  { label: "Featured Products", d: "M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z" },
  { label: "FAQ",               d: "M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093M12 17h.01M21 12c0 4.97-4.03 9-9 9s-9-4.03-9-9 4.03-9 9-9 9 4.03 9 9z" },
  { label: "Legal",             d: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" },
  { label: "Preview Site",      d: "M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" },
  { label: "Campaigns", staff: true, d: "M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" },
  { label: "Mobile Feed", staff: true, d: "M9 17v-2m3 2v-4m3 4v-6M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z" },
]

const REVENUE_PERIODS = [
  { key:"week",  label:"Weekly",  labels:["Mon","Tue","Wed","Thu","Fri","Sat","Sun"], yAxis:["₱15k","₱10k","₱5k","₱0"], manila:[14,20,16,18,58,30,22], pampanga:[10,14,10,12,40,20,14] },
  { key:"month", label:"Monthly", labels:["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"], yAxis:["₱60k","₱40k","₱20k","₱0"], manila:[20,22,25,30,35,40,45,38,33,42,55,60], pampanga:[12,14,16,20,24,28,32,26,22,28,38,42] },
  { key:"year",  label:"Yearly",  labels:["2020","2021","2022","2023","2024","2025"], yAxis:["₱200k","₱150k","₱100k","₱0"], manila:[30,45,55,65,80,90], pampanga:[20,30,38,46,58,68] },
]

// ─────────────────────────────────────────────────────────────────────────────
// DESIGN TOKEN SYSTEM
// ─────────────────────────────────────────────────────────────────────────────
const getRollingWeekLabels = () => {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
  const labels = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    labels.push(days[d.getDay()])
  }
  return labels
}

const getRollingYearLabels = () => {
  const currentYear = new Date().getFullYear()
  return Array.from({ length: 6 }, (_, i) => String(currentYear - 5 + i))
}

const buildBranchRevenueSeries = (rows = [], periodKey = "week") => {
  const period = REVENUE_PERIODS.find(p => p.key === periodKey) || REVENUE_PERIODS[0]
  const labels = periodKey === "week"
    ? getRollingWeekLabels()
    : periodKey === "year"
      ? getRollingYearLabels()
      : period.labels

  const manila = Array(labels.length).fill(0)
  const pampanga = Array(labels.length).fill(0)
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  ;(Array.isArray(rows) ? rows : []).forEach(row => {
    const date = new Date(row.period)
    if (isNaN(date.getTime())) return

    let idx = -1
    if (periodKey === "week") {
      const rowDate = new Date(date)
      rowDate.setHours(0, 0, 0, 0)
      const diffDays = Math.round((today - rowDate) / (1000 * 60 * 60 * 24))
      if (diffDays >= 0 && diffDays <= 6) idx = 6 - diffDays
    } else if (periodKey === "month") {
      idx = date.getMonth()
    } else if (periodKey === "year") {
      idx = labels.indexOf(String(date.getFullYear()))
    }

    if (idx === -1 || idx >= labels.length) return

    const rowBranch = String(row.branch || "").trim().toLowerCase()
    const revenue = Number(row.revenue) || 0
    if (rowBranch === "pampanga") pampanga[idx] += revenue
    else manila[idx] += revenue
  })

  return { labels, manila, pampanga }
}

function useTokens(isDark) {
  if (isDark) return {
    // Page & surfaces
    pageBg:      "#0f172a",
    surfaceBg:   "#1e293b",
    surfaceAlt:  "#162032",
    cardBg:      "#1e293b",
    cardBorder:  "#334155",
    cardShadow:  "0 2px 8px rgba(0,0,0,0.4)",
    inputBg:     "#0f172a",
    inputBorder: "#475569",
    divider:     "#334155",
    hoverBg:     "#2d3f55",
    textPrimary:   "#f1f5f9",
    textSecondary: "#cbd5e1",
    textMuted:     "#94a3b8",
    sidebarBg:     "#111827",
    sidebarBorder: "#1e293b",
    navActive:     "rgba(74,222,128,0.12)",
    navHover:      "#1e2d3d",
    navTextActive: "#4ade80",
    navTextNormal: "#94a3b8",
    navTextHover:  "#e2e8f0",
    accentG:  "#4ade80",
    accentDG: "#22c55e",
    tableHead:   "#162032",
    tableBorder: "#2d3f55",
    overlayBg: "rgba(0,0,0,0.75)",
    badgeBg:   "#1a2d42",
    chartGrid: "#2d3f55",
    chartDash: "#2d3f55",
    iconBtnHover: "#1e293b",
    iconBtnBorder: "#334155",
  }

  // Light mode
  return {
    pageBg:      "#f3f5f8",
    surfaceBg:   "#ffffff",
    surfaceAlt:  "#fafbfc",
    cardBg:      "#ffffff",
    cardBorder:  "#e8edf2",
    cardShadow:  "0 1px 3px rgba(0,0,0,0.04)",
    inputBg:     "#f7f9fc",
    inputBorder: "#dde3ec",
    divider:     "#e8edf2",
    hoverBg:     "#f8faf9",
    textPrimary:   "#111827",
    textSecondary: "#6b7280",
    textMuted:     "#9ca3af",
    sidebarBg:     "#ffffff",
    sidebarBorder: "#e8edf2",
    navActive:     "#ecf9f1",
    navHover:      "#f8faf9",
    navTextActive: G,
    navTextNormal: "#6b7280",
    navTextHover:  "#374151",
    accentG:  G,
    accentDG: DG,
    tableHead:   "#fafbfc",
    tableBorder: "#f1f5f9",
    overlayBg: "rgba(15,23,42,0.4)",
    badgeBg:   "#f1f5f9",
    chartGrid: "#f1f5f9",
    chartDash: "#f1f5f9",
    iconBtnHover: "#f3f4f6",
    iconBtnBorder: "#e5e7eb",
  }
}

// ─── Dark Mode Toggle Button ──────────────────────────────────────────────────
function DarkModeToggle() {
  const { isDark, toggleDark } = useTheme()
  return (
    <button
      onClick={toggleDark}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className="flex items-center justify-center flex-shrink-0 relative overflow-hidden"
      style={{
        width: "34px", height: "34px",
        borderRadius: "10px",
        background: isDark
          ? "linear-gradient(135deg,#1e3a5f,#2d4a7a)"
          : "linear-gradient(135deg,#fef3c7,#fde68a)",
        border: isDark ? "1.5px solid #3b5fa0" : "1.5px solid #f59e0b",
        boxShadow: isDark
          ? "0 0 12px rgba(59,130,246,0.3)"
          : "0 0 12px rgba(245,158,11,0.3)",
        transition: "all 0.3s cubic-bezier(0.34,1.56,0.64,1)",
      }}
      onMouseEnter={e => e.currentTarget.style.transform = "scale(1.08)"}
      onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
    >
      <span style={{
        position: "absolute", inset: 0,
        display: "flex", alignItems: "center", justifyContent: "center",
        opacity: isDark ? 0 : 1,
        transform: isDark ? "rotate(90deg) scale(0.4)" : "rotate(0deg) scale(1)",
        transition: "all 0.3s cubic-bezier(0.34,1.56,0.64,1)",
      }}>
        <svg width="16" height="16" fill="none" stroke="#d97706" strokeWidth="2" strokeLinecap="round" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="4"/>
          <path d="M12 2v2M12 20v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M2 12h2M20 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
        </svg>
      </span>
      <span style={{
        position: "absolute", inset: 0,
        display: "flex", alignItems: "center", justifyContent: "center",
        opacity: isDark ? 1 : 0,
        transform: isDark ? "rotate(0deg) scale(1)" : "rotate(-90deg) scale(0.4)",
        transition: "all 0.3s cubic-bezier(0.34,1.56,0.64,1)",
      }}>
        <svg width="15" height="15" fill="#93c5fd" viewBox="0 0 24 24">
          <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>
        </svg>
      </span>
    </button>
  )
}

// ─── Topbar Icon Button ───────────────────────────────────────────────────────
function IconBtn({ onClick, active, title, badge, children, t }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className="relative flex items-center justify-center flex-shrink-0"
      style={{
        width: "34px", height: "34px",
        borderRadius: "10px",
        color: t.textSecondary,
        backgroundColor: active ? t.navActive : "transparent",
        border: `1px solid ${active ? t.cardBorder : "transparent"}`,
        transition: "all 0.15s ease",
      }}
      onMouseEnter={e => {
        if (!active) {
          e.currentTarget.style.backgroundColor = t.iconBtnHover
          e.currentTarget.style.borderColor = t.iconBtnBorder
        }
      }}
      onMouseLeave={e => {
        if (!active) {
          e.currentTarget.style.backgroundColor = "transparent"
          e.currentTarget.style.borderColor = "transparent"
        }
      }}
    >
      {children}
      {badge && (
        <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500"
          style={{ border: `2px solid ${t.surfaceBg}` }} />
      )}
    </button>
  )
}

function NavIcon({ d }) {
  return (
    <svg width="17" height="17" fill="none" viewBox="0 0 24 24" stroke="currentColor"
      strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <path d={d} />
    </svg>
  )
}

// ─── Branch Pill Toggle ───────────────────────────────────────────────────────
function BranchToggle({ value, onChange }) {
  const { isDark } = useTheme()
  const t = useTokens(isDark)
  return (
    <div className="flex items-center gap-1 p-1 rounded-lg"
      style={{ backgroundColor: t.badgeBg, border: `1px solid ${t.cardBorder}` }}>
      {BRANCHES.map(b => {
        const on = value === b.key
        return (
          <button key={b.key} onClick={() => onChange(b.key)}
            className="px-3 py-1 rounded-md text-xs font-semibold transition-all duration-150"
            style={{
              backgroundColor: on ? t.surfaceBg : "transparent",
              color: on ? (isDark ? "#4ade80" : DG) : t.textSecondary,
              boxShadow: on ? "0 1px 3px rgba(0,0,0,0.12)" : "none",
            }}>
            {b.label}
          </button>
        )
      })}
    </div>
  )
}

// ─── Revenue Chart ────────────────────────────────────────────────────────────
// ─── Revenue Chart ────────────────────────────────────────────────────────────
function RevenueChart({ branch }) {
  const { isDark } = useTheme();
  const t = useTokens(isDark);
  
  const [periodKey, setPeriodKey] = useState("week");
  const [chartData, setChartData] = useState(null);
  const [loading, setLoading] = useState(true);

  const staticPeriod = REVENUE_PERIODS.find(p => p.key === periodKey);

  const getRollingWeekLabels = () => {
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const labels = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      labels.push(days[d.getDay()]);
    }
    return labels;
  };

  const getRollingYearLabels = () => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 6 }, (_, i) => String(currentYear - 5 + i));
  };

  useEffect(() => {
    setLoading(true);

    const apiBranch = branch; 

    api.get(`/dashboard/revenue?period=${periodKey}&branch=${apiBranch}`)
      .then(rows => {
        const period = REVENUE_PERIODS.find(p => p.key === periodKey);
        
        const actualLabels = periodKey === "week" 
          ? getRollingWeekLabels() 
          : periodKey === "year" 
            ? getRollingYearLabels() 
            : period.labels;

        const manilaData = Array(actualLabels.length).fill(0);
        const pampangaData = Array(actualLabels.length).fill(0);

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (rows && rows.length > 0) {
          rows.forEach(row => {
            const date = new Date(row.period);
            if (isNaN(date.getTime())) return;
            
            let idx = -1;

            if (periodKey === "week") {
              const rowDate = new Date(date);
              rowDate.setHours(0, 0, 0, 0);
              const diffDays = Math.round((today - rowDate) / (1000 * 60 * 60 * 24));
              
              if (diffDays >= 0 && diffDays <= 6) {
                idx = 6 - diffDays; 
              }
            } else if (periodKey === "month") {
              idx = date.getMonth();
            } else if (periodKey === "year") {
              idx = actualLabels.indexOf(String(date.getFullYear()));
            }

            if (idx === -1 || idx >= actualLabels.length) return;

            const safeBranch = String(row.branch || "").trim().toLowerCase();
            const revenueNum = Number(row.revenue) || 0;

            if (safeBranch === "pampanga") {
              pampangaData[idx] += revenueNum;
            } else {
              manilaData[idx] += revenueNum;
            }
          });
        }

        const allValues = [...manilaData, ...pampangaData];
        const maxDataValue = Math.max(...allValues, 0); 

        let chartCeiling = 15000; 
        if (maxDataValue > 0) {
          if (maxDataValue <= 1500) chartCeiling = 1500;
          else if (maxDataValue <= 3000) chartCeiling = 3000;
          else if (maxDataValue <= 6000) chartCeiling = 6000;
          else chartCeiling = Math.ceil(maxDataValue / 3000) * 3000;
        }

        const formatLabel = (num) => {
          if (num >= 1000000) return `₱${(num / 1000000).toFixed(1).replace('.0', '')}M`;
          if (num >= 1000) return `₱${(num / 1000).toFixed(1).replace('.0', '')}k`;
          return `₱${num}`;
        };

        const dynamicYAxis = maxDataValue > 0 ? [
          formatLabel(chartCeiling),
          formatLabel((chartCeiling * 2) / 3),
          formatLabel(chartCeiling / 3),
          "₱0"
        ] : period.yAxis;

        const calculatedManila = manilaData.map(v => v > 0 ? Math.max(2, Math.round((v / chartCeiling) * 90)) : 0);
        const calculatedPampanga = pampangaData.map(v => v > 0 ? Math.max(2, Math.round((v / chartCeiling) * 90)) : 0);

        setChartData({
          labels: actualLabels,
          yAxis: dynamicYAxis, 
          manila: calculatedManila,
          pampanga: calculatedPampanga,
          raw: { manila: manilaData, pampanga: pampangaData },
        });
      })
      .catch(err => {
        console.error("❌ REVENUE FETCH ERROR:", err);
        setChartData(null); 
      })
      .finally(() => setLoading(false));
  }, [periodKey, branch]);

  const currentIdx = (() => {
    if (periodKey === "week") return 6; 
    if (periodKey === "year") return 5; 
    const d = new Date();
    if (periodKey === "month") return d.getMonth();
    return -1;
  })();

  const display = chartData || staticPeriod;
  const isLive = chartData !== null;
  return (
    <div className="rounded-xl p-5" style={{ backgroundColor: t.cardBg, border: `1px solid ${t.cardBorder}`, boxShadow: t.cardShadow }}>
      <div className="flex items-center justify-between mb-5 gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold" style={{ color: t.textPrimary }}>Revenue</p>
          {loading ? (
            <span className="text-[10px] px-2 py-0.5 rounded-full animate-pulse bg-gray-200 text-gray-500">Loading...</span>
          ) : isLive ? (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-100 text-green-700">Live Data</span>
          ) : (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-700">Static Data (No DB records)</span>
          )}
        </div>

        <div className="flex items-center gap-0.5 p-0.5 rounded-lg" style={{ backgroundColor: t.badgeBg, border: `1px solid ${t.cardBorder}` }}>
          {REVENUE_PERIODS.map((p) => {
            const on = p.key === periodKey
            return (
              <button
                key={p.key}
                onClick={() => setPeriodKey(p.key)}
                className="px-3 py-1 rounded-md text-xs font-semibold transition-all duration-200"
                style={{
                  backgroundColor: on ? t.surfaceBg : "transparent",
                  color: on ? (isDark ? "#4ade80" : "#0C573E") : t.textSecondary,
                  boxShadow: on ? "0 1px 3px rgba(0,0,0,0.12)" : "none",
                }}
              >
                {p.label}
              </button>
            )
          })}
        </div>
      </div> {/* 🚀 FIXED: This closing div is no longer swallowed! */}

      {false && branch === "all" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4 -mt-1">
          {[
            { name: "Manila", value: liveTotals.manila, color: "#2563eb", bg: isDark ? "rgba(37,99,235,0.12)" : "#eff6ff", border: isDark ? "rgba(96,165,250,0.28)" : "#bfdbfe" },
            { name: "Pampanga", value: liveTotals.pampanga, color: "#7c3aed", bg: isDark ? "rgba(124,58,237,0.13)" : "#f5f3ff", border: isDark ? "rgba(167,139,250,0.3)" : "#ddd6fe" },
          ].map(item => (
            <div
              key={item.name}
              className="flex items-center justify-between gap-3 rounded-lg px-3 py-2"
              style={{ backgroundColor: item.bg, border: `1px solid ${item.border}` }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-8 rounded-full flex-shrink-0" style={{ background: item.color }} />
                <div className="min-w-0">
                  <p className="text-xs font-bold leading-tight" style={{ color: t.textPrimary }}>{item.name}</p>
                  <p className="text-[10px] font-medium mt-0.5" style={{ color: t.textMuted }}>Branch sales</p>
                </div>
              </div>
              <p className="text-sm sm:text-base font-extrabold tabular-nums whitespace-nowrap" style={{ color: item.color }}>
                {isLive ? `PHP ${item.value.toLocaleString("en-PH", { maximumFractionDigits: 0 })}` : "--"}
              </p>
            </div>
          ))}
        </div>
      )}

      {false && branch === "all" && (
        <div className="flex flex-wrap items-center gap-3 mb-4 -mt-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: t.textSecondary }}>
            <span className="w-2.5 h-2.5 rounded-sm" style={{ background: "#2563eb" }} />
            Manila {isLive ? `â‚±${liveTotals.manila.toLocaleString("en-PH", { maximumFractionDigits: 0 })}` : ""}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: t.textSecondary }}>
            <span className="w-2.5 h-2.5 rounded-sm" style={{ background: "#7c3aed" }} />
            Pampanga {isLive ? `â‚±${liveTotals.pampanga.toLocaleString("en-PH", { maximumFractionDigits: 0 })}` : ""}
          </span>
        </div>
      )}

      <div className="flex gap-2" style={{ height: "184px", opacity: loading ? 0.35 : 1, transition: "opacity 0.4s ease" }}>
        <div className="flex flex-col justify-between flex-shrink-0 text-right" style={{ width: "40px", paddingBottom: "24px" }}>
          {display.yAxis.map((l, idx) => (
            <span key={`y-${l}-${idx}`} className="text-[10px] leading-none" style={{ color: t.textMuted }}>{l}</span>
          ))}
        </div>

        <div className="flex-1 flex flex-col">
          <div className="flex-1 relative flex items-stretch gap-1" style={{ borderLeft: `1px solid ${t.chartGrid}`, borderBottom: `1px solid ${t.chartGrid}`, paddingLeft: "4px", paddingRight: "4px" }}>
            {[1, 2, 3].map(i => (
              <div key={`grid-${i}`} className="absolute left-0 right-0 pointer-events-none" style={{ top: `${(i / 4) * 100}%`, borderTop: `1px dashed ${t.chartDash}` }} />
            ))}
            
            {display.labels.map((lbl, i) => {
              const isCurrent = i === currentIdx;
              
              if (branch === "all") {
                return (
                  <div key={`bar-all-${lbl}-${i}`} className="flex-1 flex items-end gap-0.5 group h-full" style={{ minWidth: 0 }}
                    title={isLive ? `Manila: ₱${(chartData.raw?.manila[i] || 0).toLocaleString()} | Pampanga: ₱${(chartData.raw?.pampanga[i] || 0).toLocaleString()}` : ""}>
                    <div className="flex-1 rounded-t-sm transition-all duration-500 hover:opacity-80"
                      style={{ height: `${display.manila[i]}%`, background: isCurrent ? "linear-gradient(180deg,#3b82f6,#1d4ed8)" : isDark ? "#1d3a5f" : "#bfdbfe", minHeight: "3px" }} />
                    <div className="flex-1 rounded-t-sm transition-all duration-500 hover:opacity-80"
                      style={{ height: `${display.pampanga[i]}%`, background: isCurrent ? "linear-gradient(180deg,#a78bfa,#6d28d9)" : isDark ? "#2e1a4a" : "#ddd6fe", minHeight: "3px" }} />
                  </div>
                );
              }

              const isManila = branch === "manila";
              const h = isManila ? display.manila[i] : display.pampanga[i];
              const rawVal = isLive ? (isManila ? chartData.raw?.manila[i] : chartData.raw?.pampanga[i]) || 0 : 0;
              const bg = isManila
                ? isCurrent ? "linear-gradient(180deg,#3b82f6,#1d4ed8)" : isDark ? "#1d3a5f" : "#bfdbfe"
                : isCurrent ? "linear-gradient(180deg,#a78bfa,#6d28d9)" : isDark ? "#2e1a4a" : "#ddd6fe";

              return (
                <div key={`bar-single-${lbl}-${i}`} className="flex-1 flex items-end group h-full" style={{ minWidth: 0 }}
                  title={isLive ? `₱${rawVal.toLocaleString()}` : ""}>
                  <div className="w-full rounded-t-sm transition-all duration-500 hover:opacity-80"
                    style={{ height: `${h}%`, background: bg, minHeight: "3px" }} />
                </div>
              );
            })}
          </div>

          <div className="flex gap-1 pt-1.5" style={{ paddingLeft: "4px", paddingRight: "4px" }}>
            {display.labels.map((lbl, i) => (
              <div key={`label-${lbl}-${i}`} className="flex-1 flex justify-center" style={{ minWidth: 0 }}>
                <span className="text-[9px] font-medium truncate" style={{ color: i === currentIdx ? (isDark ? "#4ade80" : "#0C573E") : t.textMuted }}>
                  {periodKey === "year" ? lbl.slice(2) : lbl}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Recent Orders Card ───────────────────────────────────────────────────────
function RecentOrdersCard({ branch, t, orders, loading, onViewAll }) {
  const navigate = useNavigate(); // Ensuring the hook is ready here or passed via onViewAll. We'll use the passed prop onViewAll to be safe.
  return (
    <div className="rounded-xl overflow-hidden h-full flex flex-col"
      style={{ backgroundColor: t.cardBg, border: `1px solid ${t.cardBorder}`, boxShadow: t.cardShadow }}>
      <div className="flex items-center justify-between px-5 py-3.5"
        style={{ borderBottom: `1px solid ${t.tableBorder}`, backgroundColor: t.tableHead }}>
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold" style={{ color: t.textPrimary }}>Recent Orders</p>
          <BranchBadge branch={branch} />
        </div>
        
        <button 
          onClick={onViewAll} 
          className="text-xs font-semibold px-2.5 py-1 rounded-md border transition-all hover:opacity-80 active:scale-95"
          style={{ borderColor: t.cardBorder, color: t.textSecondary }}>
          View All
        </button>
      </div>
      
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-sm">
          <thead style={{ borderBottom: `1px solid ${t.tableBorder}` }}>
            <tr style={{ backgroundColor: t.tableHead }}>
              {["Order ID", "Customer", "Branch", "Status", "Total"].map(h => (
                <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold uppercase tracking-wider whitespace-nowrap"
                  style={{ color: t.textMuted }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-sm" style={{ color: t.textMuted }}>
                  Loading recent orders...
                </td>
              </tr>
            ) : !orders || orders.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-sm" style={{ color: t.textMuted }}>
                  No recent orders yet
                </td>
              </tr>
            ) : (
              orders.map((o, idx) => (
                <tr
                  key={o.id || idx}
                  style={{ backgroundColor: idx % 2 === 0 ? t.cardBg : t.surfaceAlt }}
                >
                  <td className="px-4 py-3" style={{ color: t.textSecondary }}>
                    <span className="font-mono text-xs">{o.order_number || "—"}</span>
                  </td>
                  <td className="px-4 py-3" style={{ color: t.textPrimary }}>
                    <span className="font-medium whitespace-nowrap">{o.customer_name || "—"}</span>
                  </td>
                  <td className="px-4 py-3">
                    <BranchBadge branch={String(o.branch || o.branch_name || "manila").toLowerCase()} />
                  </td>
                  <td className="px-4 py-3" style={{ color: t.textSecondary }}>
                    <span className="text-xs font-semibold" style={{ color: t.textSecondary }}>
                      {String(o.status || "").replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold" style={{ color: t.textPrimary }}>
                    ₱{Number(o.total_amount || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── Low Stock Card ───────────────────────────────────────────────────────────
function LowStockCard({ branch, lowStock, t, isDark, onManage }) {
  return (
    <div className="rounded-xl overflow-hidden h-full"
      style={{ backgroundColor: t.cardBg, border: `1px solid ${t.cardBorder}`, boxShadow: t.cardShadow }}>
      <div className="flex items-center justify-between px-4 py-3.5"
        style={{ borderBottom: `1px solid ${t.tableBorder}`, backgroundColor: t.tableHead }}>
        <div className="flex items-center gap-2 min-w-0">
          <p className="text-sm font-semibold flex-shrink-0" style={{ color: t.textPrimary }}>Low Stock List</p>
          <BranchBadge branch={branch} />
        </div>
        <button onClick={onManage} className="flex-shrink-0 text-xs font-semibold px-2.5 py-1 rounded-md text-white transition-all hover:opacity-90"
          style={{ background: `linear-gradient(135deg,${DG},${G})` }}>
          Manage
        </button>
      </div>
      <div className="grid px-4 py-2"
        style={{ gridTemplateColumns: "minmax(0,2fr) minmax(70px,1fr) 64px 72px", borderBottom: `1px solid ${t.tableBorder}`, gap: "6px" }}>
        {["Product", "Category", "Reorder", "Stock"].map((h, i) => (
          <span key={h} className={`text-xs font-semibold uppercase tracking-wider${i === 3 ? " text-right" : ""}`}
            style={{ color: t.textMuted }}>{h}</span>
        ))}
      </div>
      {lowStock.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
            style={{ backgroundColor: isDark ? "rgba(34,197,94,0.1)" : "#f0fdf4", border: `1px solid ${isDark ? "rgba(34,197,94,0.2)" : "#bbf7d0"}` }}>
            <svg className="w-5 h-5" style={{ color: isDark ? "#4ade80" : "#16a34a" }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7"/>
            </svg>
          </div>
          <p className="text-sm font-medium" style={{ color: t.textSecondary }}>All stocked up!</p>
          <p className="text-xs mt-0.5" style={{ color: t.textMuted }}>No low stock items right now</p>
        </div>
      ) : (
        lowStock.slice(0, 8).map(item => (
          <div key={item.id} className="grid items-center px-4 py-2.5 border-b last:border-0 transition-colors"
            style={{ gridTemplateColumns: "minmax(0,2fr) minmax(70px,1fr) 64px 72px", gap: "6px", borderColor: t.tableBorder }}
            onMouseEnter={e => e.currentTarget.style.backgroundColor = t.hoverBg}
            onMouseLeave={e => e.currentTarget.style.backgroundColor = "transparent"}>
            <div className="flex items-center gap-2 min-w-0">
              
              <div className="w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center overflow-hidden"
                style={{ backgroundColor: isDark ? "#1e293b" : "#f1f5f9", border: `1px solid ${isDark ? "#334155" : "#e2e8f0"}` }}>
                {item.image_url || item.image ? (
                  <img 
                    src={item.image_url || item.image} 
                    alt={item.name} 
                    className="w-full h-full object-cover" 
                  />
                ) : (
                  <svg className="w-4 h-4 opacity-40" style={{ color: t.textSecondary }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                )}
              </div>

              <p className="text-sm font-medium truncate" style={{ color: t.textPrimary }}>{item.name}</p>
            </div>
            <p className="text-xs truncate" style={{ color: t.textSecondary }}>{item.category || "—"}</p>
            <p className="text-xs text-center" style={{ color: t.textSecondary }}>{item.reorder_point ?? "—"}</p>
            <div className="flex justify-end">
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap"
                style={item.stock === 0
                  ? { backgroundColor: isDark ? "rgba(239,68,68,0.15)" : "#fef2f2", color: "#f87171" }
                  : { backgroundColor: isDark ? "rgba(249,115,22,0.15)" : "#fff7ed", color: "#fb923c" }}>
                {item.stock === 0 ? "Out" : `${item.stock} left`}
              </span>
            </div>
          </div>
        ))
      )}
    </div>
  )
}

function TrendingProductsCard({ branch, trending, t, isDark }) {
  const hasCurrentSma = item => item.forecast_method === "three_period_simple_moving_average"
    && Array.isArray(item.weekly_actuals)
    && item.weekly_actuals.length === 3
  const demandValue = item => hasCurrentSma(item) ? Number(item.forecast_next_7_days ?? 0) : 0
  const maxDemand = trending.length > 0 ? Math.max(...trending.map(demandValue), 1) : 1;

  return (
    <div className="rounded-xl overflow-hidden h-full flex flex-col"
      style={{ backgroundColor: t.cardBg, border: `1px solid ${t.cardBorder}`, boxShadow: t.cardShadow }}>
      <div className="flex items-center justify-between px-4 py-3.5"
        style={{ borderBottom: `1px solid ${t.tableBorder}`, backgroundColor: t.tableHead }}>
        <div className="flex items-center gap-2 min-w-0">
          <p className="text-sm font-semibold flex-shrink-0" style={{ color: t.textPrimary }}>Demand Forecast</p>
          <BranchBadge branch={branch} />
        </div>
        <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md" 
          style={{ backgroundColor: isDark ? "rgba(59,130,246,0.15)" : "#eff6ff", color: isDark ? "#60a5fa" : "#2563eb" }}>
          3-week SMA
        </span>
      </div>
      
      <div className="flex-1 p-4 flex flex-col gap-4">
        {trending.length === 0 ? (
           <div className="flex flex-col items-center justify-center py-6 text-center">
             <p className="text-sm font-medium" style={{ color: t.textSecondary }}>No data yet</p>
             <p className="text-xs mt-0.5" style={{ color: t.textMuted }}>Waiting for paid sales to calculate demand.</p>
           </div>
        ) : (
          trending.slice(0, 5).map((item, idx) => {
            const pct = Math.max(5, (demandValue(item) / maxDemand) * 100);
            const hasSma = hasCurrentSma(item)
            const weeklyActuals = hasSma ? item.weekly_actuals : []
            return (
              <div key={item.id || idx} className="flex flex-col gap-1.5">
                <div className="flex justify-between items-end">
                  <p className="text-sm font-medium truncate" style={{ color: t.textPrimary }}>{item.name}</p>
                  <p className="text-xs font-bold whitespace-nowrap" style={{ color: t.textSecondary }}>
                    {hasSma ? `Supply ${item.forecast_next_7_days ?? 0} for the next 7 days` : "Forecast updating…"}
                  </p>
                </div>
                <p className="text-[11px]" style={{ color: t.textMuted }}>
                  {hasSma
                    ? `SMA: (${weeklyActuals.join(" + ")}) ÷ 3 = ${Number(item.simple_moving_average || 0).toFixed(2)}`
                    : "Waiting for the three-week SMA data from the server."}
                </p>
                <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: isDark ? "#334155" : "#f1f5f9" }}>
                  <div className="h-full rounded-full transition-all duration-700" 
                    style={{ 
                      width: `${pct}%`, 
                      background: idx === 0 
                        ? "linear-gradient(90deg, #3b82f6, #60a5fa)"
                        : (isDark ? "#475569" : "#cbd5e1") 
                    }} 
                  />
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

// ─── Draggable Panel Row ──────────────────────────────────────────────────────
function DraggablePanelRow({ branch, lowStock, recentOrders, recentLoading, trending, onManageInventory, onViewOrders }) {
  const { isDark } = useTheme()
  const t = useTokens(isDark)
  const containerRef = useRef(null)
  const isDragging   = useRef(false)
  const startX       = useRef(0)
  const startPct     = useRef(0)
  const [leftPct,    setLeftPct]    = useState(58)
  const [hovHandle,  setHovHandle]  = useState(false)
  const MIN_PCT = 28; const MAX_PCT = 72

  const onMouseDown = useCallback(e => {
    e.preventDefault()
    isDragging.current = true; startX.current = e.clientX; startPct.current = leftPct
    document.body.style.userSelect = "none"; document.body.style.cursor = "col-resize"
    const onMove = e => {
      if (!isDragging.current || !containerRef.current) return
      const totalW = containerRef.current.getBoundingClientRect().width
      setLeftPct(Math.min(MAX_PCT, Math.max(MIN_PCT, startPct.current + ((e.clientX - startX.current) / totalW) * 100)))
    }
    const onUp = () => {
      isDragging.current = false; document.body.style.userSelect = ""; document.body.style.cursor = ""
      window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp)
    }
    window.addEventListener("mousemove", onMove); window.addEventListener("mouseup", onUp)
  }, [leftPct])

  return (
    <>
      <div className="flex flex-col gap-4 xl:hidden">
        <RecentOrdersCard branch={branch} t={t} orders={recentOrders} loading={recentLoading} onViewAll={onViewOrders} />
        <TrendingProductsCard branch={branch} trending={trending} t={t} isDark={isDark} />
        <LowStockCard branch={branch} lowStock={lowStock} t={t} isDark={isDark} onManage={onManageInventory} />
      </div>
      <div ref={containerRef} className="hidden xl:flex items-stretch gap-0" style={{ position: "relative" }}>
        <div style={{ width: `${leftPct}%`, minWidth: 0, flexShrink: 0 }}>
          <RecentOrdersCard 
            branch={branch} 
            t={t} 
            orders={recentOrders} 
            loading={recentLoading} 
            onViewAll={onViewOrders}
          />
        </div>
        <div
          onMouseDown={onMouseDown}
          onMouseEnter={() => setHovHandle(true)}
          onMouseLeave={() => setHovHandle(false)}
          style={{ width: "12px", flexShrink: 0, cursor: "col-resize", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 5 }}>
          <div style={{ width: "1px", height: "100%", background: hovHandle ? "#2E8B34" : t.divider, opacity: hovHandle ? 0.8 : 0.5, transition: "background 0.2s" }} />
        </div>
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ flex: 1 }}>
             <TrendingProductsCard branch={branch} trending={trending} t={t} isDark={isDark} />
          </div>
          <div style={{ flex: 1 }}>
            <LowStockCard branch={branch} lowStock={lowStock} t={t} isDark={isDark} onManage={onManageInventory} />
          </div>
        </div>
      </div>
    </>
  )
}

// ─── Dashboard Panel ──────────────────────────────────────────────────────────
// ─── Deliveries-today reminder (Dashboard home) ─────────────────────────────
function DeliveriesTodayBanner({ onNavigate, t, isDark }) {
  const [data, setData] = useState(null)
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    let alive = true
    const load = () => api.getDeliveriesToday?.()
      .then(res => {
        if (!alive || !res) return
        setData(res)
        try { setHidden(sessionStorage.getItem("bloomora_deliveries_banner") === res.date) } catch { /* ignore */ }
      })
      .catch(() => {})
    load()
    const timer = setInterval(load, 5 * 60 * 1000)
    return () => { alive = false; clearInterval(timer) }
  }, [])

  if (!data || !data.count || hidden) return null

  const shown = (data.orders || []).slice(0, 3)
  const more = data.count - shown.length
  const accent = isDark ? "#38bdf8" : "#0e7490"

  return (
    <div className="rounded-xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center gap-3"
      style={{ backgroundColor: t.cardBg, border: `1px solid ${t.cardBorder}`, borderLeft: `3px solid ${accent}` }}>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold" style={{ color: t.textPrimary }}>
          {data.count === 1 ? "1 delivery goes out today" : `${data.count} deliveries go out today`}
        </p>
        <p className="text-xs mt-1 leading-relaxed" style={{ color: t.textSecondary }}>
          {shown.map((o, i) => (
            <span key={o.id}>
              {i > 0 && <span style={{ color: t.textMuted }}>{"  /  "}</span>}
              <span className="font-mono">{o.order_number}</span>
              {" "}{o.recipient_name || o.customer_name}
              {o.time_slot && o.time_slot !== "anytime" ? `, ${o.time_slot}` : ""}
              {o.branch ? ` (${o.branch})` : ""}
            </span>
          ))}
          {more > 0 && <span style={{ color: t.textMuted }}>{`  and ${more} more`}</span>}
        </p>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <button type="button" onClick={() => onNavigate("Delivery")}
          className="px-3.5 py-2 rounded-lg text-xs font-semibold text-white"
          style={{ backgroundColor: DG }}>
          Open Delivery
        </button>
        <button type="button"
          onClick={() => { setHidden(true); try { sessionStorage.setItem("bloomora_deliveries_banner", data.date) } catch { /* ignore */ } }}
          className="px-2.5 py-2 rounded-lg text-xs font-medium"
          style={{ color: t.textMuted }}>
          Hide for today
        </button>
      </div>
    </div>
  )
}

// ─── Live admin alerts (new orders, urgent chat, delivery reminders) ────────
const ALERT_TARGETS = {
  order: "Orders",
  chat_urgent: "Messages",
  delivery_reminder: "Delivery",
}

function alertTarget(type) {
  return ALERT_TARGETS[String(type || "").toLowerCase()] || null
}

function playAlertChime(urgent = false) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    playAlertChime.ctx = playAlertChime.ctx || new Ctx()
    const ctx = playAlertChime.ctx
    if (ctx.state === "suspended") ctx.resume()
    const notes = urgent ? [880, 660, 880, 660] : [660, 990]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const start = ctx.currentTime + i * 0.17
      osc.type = "sine"
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.16, start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.3)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.32)
    })
  } catch { /* audio is optional */ }
}

function AdminAlertStack({ alerts, onOpen, onDismiss, t, isDark }) {
  if (!alerts.length) return null
  return createPortal(
    <div className="fixed z-[90] flex flex-col gap-2" style={{ top: 66, right: 16, width: "min(340px, calc(100vw - 32px))" }}>
      <style>{`@keyframes adminAlertIn { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }`}</style>
      {alerts.map(alert => {
        const urgent = alert.type === "chat_urgent"
        const meta = notificationMeta(alert.type)
        const tone = urgent ? "#dc2626" : meta.tone
        return (
          <div key={alert.id} role="status"
            className="rounded-xl px-3.5 py-3 flex gap-3"
            style={{
              backgroundColor: t.cardBg,
              border: `1px solid ${t.cardBorder}`,
              borderLeft: `3px solid ${tone}`,
              boxShadow: isDark ? "0 12px 32px rgba(0,0,0,0.45)" : "0 12px 32px rgba(15,23,42,0.14)",
              animation: "adminAlertIn .25s ease-out both",
            }}>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: tone }}>
                {urgent ? "Wants to talk now" : meta.label}
              </p>
              <p className="text-sm font-semibold mt-0.5" style={{ color: t.textPrimary }}>{alert.title}</p>
              <p className="text-xs mt-0.5 leading-snug" style={{ color: t.textSecondary }}>{alert.message}</p>
              <div className="flex items-center gap-3 mt-2">
                {alertTarget(alert.type) && (
                  <button type="button" onClick={() => onOpen(alert)} className="text-xs font-semibold" style={{ color: isDark ? "#4ade80" : DG }}>
                    {urgent ? "Reply now" : `Open ${alertTarget(alert.type)}`}
                  </button>
                )}
                <button type="button" onClick={() => onDismiss(alert.id)} className="text-xs" style={{ color: t.textMuted }}>Dismiss</button>
              </div>
            </div>
          </div>
        )
      })}
    </div>,
    document.body
  )
}

function DashboardPanel({ user, onNavigate }) {
  const { isDark } = useTheme();
  const t = useTokens(isDark);
  
  const [branch, setBranch] = useState("all");
  const [initialLoading, setInitialLoading] = useState(true);
  const [entered, setEntered] = useState(false);

  const [lowStock, setLowStock] = useState([]);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [ordersToday, setOrdersToday] = useState(0);
  const [pendingOrders, setPendingOrders] = useState(0);
  const [revenueToday, setRevenueToday] = useState(0);
  const [recentOrders, setRecentOrders] = useState([]);
  const [recentLoading, setRecentLoading] = useState(true);
  const [trending, setTrending] = useState([]);
  const [salesByBranch, setSalesByBranch] = useState(() => buildBranchRevenueSeries([], "week"));

  useEffect(() => {
    const branchParam = branch === "all" ? "All Branches" : branch;

    const pSummary = api.get(`/dashboard/summary?branch=${branch}`)
      .then(d => {
        setRevenueToday(d?.revenue_today || 0);
        setOrdersToday(d?.orders_today || 0);
        setPendingOrders(d?.pending_orders || 0);
      })
      .catch(err => console.error("Summary Fetch Error:", err));

    setRecentLoading(true);
    const pRecent = api.get(`/dashboard/recent-orders?branch=${encodeURIComponent(branchParam)}&limit=5`)
      .then(data => {
        setRecentOrders(Array.isArray(data) ? data.slice(0, 5) : []);
      })
      .catch(err => console.error("Recent Orders Fetch Error:", err))
      .finally(() => setRecentLoading(false));

    const pLow = api.get(`/products/low-stock?branch=${branchParam}`)
      .then(d => {
        setLowStock(d || []);
        setLowStockCount(d?.length || 0);
      })
      .catch(() => {});

    const pTrending = api.get(`/dashboard/trending?branch=${branchParam}&days=21`)
      .then(data => setTrending(Array.isArray(data) ? data : []))
      .catch(err => {
        console.error("Demand Forecast Fetch Error:", err)
        setTrending([])
      });

    const pRevenue = api.get(`/dashboard/revenue?period=week&branch=${encodeURIComponent(branchParam)}`)
      .then(data => setSalesByBranch(buildBranchRevenueSeries(data, "week")))
      .catch(err => {
        console.error("Sales by Branch Fetch Error:", err)
        setSalesByBranch(buildBranchRevenueSeries([], "week"))
      });

    Promise.allSettled([pSummary, pRecent, pLow, pTrending, pRevenue])
      .finally(() => setInitialLoading(false));

  }, [branch]);

  useEffect(() => {
    if (initialLoading) return;
    const t = setTimeout(() => setEntered(true), 1300);
    return () => clearTimeout(t);
  }, [initialLoading]);

  const branchLabel = branch === "all" ? "All Branches" : branch.charAt(0).toUpperCase() + branch.slice(1);
  const salesMax = Math.max(...salesByBranch.manila, ...salesByBranch.pampanga, 1)
  const manilaSalesTotal = salesByBranch.manila.reduce((sum, value) => sum + value, 0)
  const pampangaSalesTotal = salesByBranch.pampanga.reduce((sum, value) => sum + value, 0)
  const totalBranchSales = manilaSalesTotal + pampangaSalesTotal

  const handlePrint = () => window.print()
  const printDate   = new Date().toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" })
  const printTime   = new Date().toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit" })
  const csvDate     = new Date().toISOString().slice(0, 10)

  const outCount     = lowStock.filter(i => (parseInt(i.stock ?? 0) || 0) <= 0).length
  const lowOnlyCount = Math.max(0, lowStock.length - outCount)
  const pct = n => (lowStock.length ? (n / lowStock.length) * 100 : 0)

  const printLowStock = [...lowStock].sort(
    (a, b) => (parseInt(a.stock ?? 0) || 0) - (parseInt(b.stock ?? 0) || 0)
  )

  const printScope = [
    `Branch: ${branchLabel}`,
    "Sales and demand analytics",
    `${lowStock.length} low-stock item${lowStock.length === 1 ? "" : "s"}`,
  ].join("   ·   ")

  const csvCell = value => {
    const safe = value === null || value === undefined ? "" : String(value)
    return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
  }

  const handleCsvExport = () => {
    const stockByProductId = new Map(lowStock.map(item => [String(item.id), item]))
    const stockByProductName = new Map(lowStock.map(item => [String(item.name || "").toLowerCase(), item]))
    const headers = [
      "Section",
      "Branch",
      "Metric or Item",
      "Category",
      "Units Sold Last 21 Days",
      "3-Week Simple Moving Average",
      "Forecast Next 7 Days",
      "Current Stock",
      "Reorder Point",
      "Suggested Action",
      "Value",
      "Notes",
    ]

    const rows = [
      ["Sales Summary", branchLabel, "Total Revenue Today", "", "", "", "", "", "", "Review today's sales performance", revenueToday.toFixed(2), "Total revenue shown on the dashboard"],
      ["Sales Summary", branchLabel, "Orders Today", "", "", "", "", "", "", "Monitor daily order volume", ordersToday, "Number of orders placed today"],
      ["Sales Summary", branchLabel, "Pending Orders", "", "", "", "", "", "", "Follow up pending orders", pendingOrders, "Orders that still require attention"],
      ["Sales Summary", branchLabel, "Low Stock Items", "", "", "", "", "", "", "Prepare restocking plan", lowStockCount, "Items at or below reorder threshold"],
    ]

    salesByBranch.labels.forEach((label, index) => {
      rows.push([
        "Sales by Branch",
        branchLabel,
        `${label} Manila Sales`,
        "",
        "",
        "",
        "",
        "",
        "",
        "Compare branch sales contribution",
        Number(salesByBranch.manila[index] || 0).toFixed(2),
        "Revenue from Manila branch for this chart period",
      ])
      rows.push([
        "Sales by Branch",
        branchLabel,
        `${label} Pampanga Sales`,
        "",
        "",
        "",
        "",
        "",
        "",
        "Compare branch sales contribution",
        Number(salesByBranch.pampanga[index] || 0).toFixed(2),
        "Revenue from Pampanga branch for this chart period",
      ])
    })

    trending.slice(0, 10).forEach((item, index) => {
      const matchedStock = stockByProductId.get(String(item.id)) || stockByProductName.get(String(item.name || "").toLowerCase())
      const stock = matchedStock ? Number(matchedStock.stock ?? 0) : ""
      const reorderPoint = matchedStock ? Number(matchedStock.reorder_point ?? 0) : ""
      const forecast = Number(item.forecast_next_7_days ?? 0)
      const sold = Number(item.sold ?? 0)
      const sma = Number(item.simple_moving_average ?? 0)
      const weeks = item.weekly_actuals || [0, 0, 0]
      const action = matchedStock
        ? `Stock up soon; forecast says about ${forecast} unit(s) may sell in the next 7 days and current stock is ${stock}.`
        : `Trending product; prepare inventory for about ${forecast} possible sale(s) in the next 7 days.`

      rows.push([
        "Demand Forecast",
        branchLabel,
        `${index + 1}. ${item.name}`,
        matchedStock?.category || "",
        sold,
        sma.toFixed(2),
        forecast,
        stock,
        reorderPoint,
        action,
        "",
        `Exact 3-period SMA: (${weeks[0]} + ${weeks[1]} + ${weeks[2]}) / 3 = ${sma.toFixed(2)}; supply recommendation is rounded up to ${forecast}`,
      ])
    })

    printLowStock.forEach((item, index) => {
      const stock = Number(item.stock ?? 0)
      const reorderPoint = Number(item.reorder_point ?? 0)
      const status = stock <= 0 ? "Out of stock" : "Low stock"
      rows.push([
        "Restock Preparation",
        branchLabel,
        `${index + 1}. ${item.name}`,
        item.category || "",
        "",
        "",
        "",
        stock,
        reorderPoint,
        stock <= 0 ? "Restock immediately" : "Restock before stock reaches zero",
        "",
        `${status}; included so staff know which items should be restocked to prepare for sales demand.`,
      ])
    })

    const csv = [headers, ...rows].map(row => row.map(csvCell).join(",")).join("\r\n")
    const blob = new Blob([`\ufeff${csv}`], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `dashboard_sales_demand_${branch}_${csvDate}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  if (initialLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: t.textPrimary }}>Dashboard Overview</h1>
          <p className="text-sm mt-1" style={{ color: t.textSecondary }}>
            Welcome back, {user?.firstName || "Admin"}.
          </p>
        </div>
        <FlowerLoader message="Loading dashboard..." isDark={isDark} />
      </div>
    )
  }

  return (
    <div>
      <style>{`
        .print-only { display: none; }
        @keyframes dashRise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
        .dash-rise { animation: dashRise 0.85s ease-out both; }
        @media print {
          @page { margin: 12mm 10mm; }
          body * { visibility: hidden !important; }
          #dashboard-print-area, #dashboard-print-area * { visibility: visible !important; }
          #dashboard-print-area {
            position: absolute; top: 0; left: 0; width: 100%;
            font-family: "Helvetica Neue", Arial, sans-serif; color: #1f2937;
          }
          .no-print { display: none !important; }
          .print-only { display: block !important; }
          .print-letterhead, .print-doc-title, .print-summary, .print-health { break-inside: avoid; page-break-inside: avoid; }
          .print-letterhead {
            display: flex !important; align-items: center; justify-content: space-between; gap: 16px;
            padding: 13px 18px; border-radius: 12px;
            background: linear-gradient(135deg,#0C573E 0%,#15724B 55%,#2E8B34 100%) !important;
            -webkit-print-color-adjust: exact; print-color-adjust: exact;
          }
          .print-logo-word {
            height: 34px; width: auto; max-width: 240px; display: block;
            object-fit: contain; filter: brightness(0) invert(1);
          }
          .print-tagline {
            margin: 5px 0 0; font-size: 8px; font-weight: 700;
            letter-spacing: 0.3em; text-transform: uppercase; color: rgba(255,255,255,0.82) !important;
          }
          .print-meta { text-align: right; flex-shrink: 0; }
          .print-meta .ref {
            display: inline-block; margin: 0; padding: 3px 10px; border-radius: 9999px;
            border: 1px solid rgba(255,255,255,0.35); background: rgba(255,255,255,0.12) !important;
            color: #ffffff !important; font-size: 8.5px; font-weight: 700;
            letter-spacing: 0.12em; text-transform: uppercase;
            -webkit-print-color-adjust: exact; print-color-adjust: exact;
          }
          .print-meta .gen { margin: 6px 0 0; font-size: 9px; color: rgba(255,255,255,0.85) !important; }
          .print-meta .gen strong { color: #ffffff !important; font-weight: 700; }
          .print-doc-title { display: flex !important; flex-direction: column; align-items: center; margin: 16px 0 2px; }
          .print-doc-title .t {
            margin: 0; font-size: 15px; font-weight: 800;
            letter-spacing: 0.08em; text-transform: uppercase; color: #0C573E !important;
          }
          .print-doc-title .rule {
            width: 54px; height: 3px; border-radius: 9999px; margin: 7px 0 6px;
            background: linear-gradient(90deg,#0C573E,#2E8B34) !important;
            -webkit-print-color-adjust: exact; print-color-adjust: exact;
          }
          .print-doc-title .scope { margin: 0; font-size: 9px; color: #6b7280 !important; letter-spacing: 0.02em; text-align: center; }
          .print-summary { display: grid !important; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 14px 0 0; }
          .print-summary-card {
            border: 1px solid #e5e7eb; border-top-width: 3px; border-radius: 9px; padding: 9px 12px 10px;
            background: #ffffff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact;
          }
          .print-summary-card.c-total { border-top-color: #0C573E !important; }
          .print-summary-card.c-value { border-top-color: #2E8B34 !important; }
          .print-summary-card.c-low   { border-top-color: #d97706 !important; }
          .print-summary-card.c-out   { border-top-color: #dc2626 !important; }
          .print-summary-card .label { margin: 0; font-size: 8.5px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #9ca3af !important; }
          .print-summary-card .value { margin: 3px 0 0; font-size: 19px; font-weight: 800; color: #111827 !important; }
          .print-summary-card .value.green { color: #16a34a !important; }
          .print-summary-card .value.amber { color: #d97706 !important; }
          .print-summary-card .value.red   { color: #dc2626 !important; }
          .print-summary-card .cap { margin: 3px 0 0; font-size: 8px; color: #9ca3af !important; }
          .print-sales-chart {
            margin: 12px 0 0; border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 12px 11px;
            background: #ffffff !important; break-inside: avoid; page-break-inside: avoid;
            -webkit-print-color-adjust: exact; print-color-adjust: exact;
          }
          .print-sales-chart .top {
            display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; margin-bottom: 9px;
          }
          .print-sales-chart .title { margin: 0; font-size: 10.5px; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase; color: #0C573E !important; }
          .print-sales-chart .sub { margin: 2px 0 0; font-size: 8.5px; color: #9ca3af !important; }
          .print-sales-chart .totals { display: flex; gap: 12px; align-items: center; justify-content: flex-end; flex-wrap: wrap; }
          .print-sales-chart .legend-item { display: flex; align-items: center; gap: 5px; font-size: 8.5px; font-weight: 700; color: #374151 !important; white-space: nowrap; }
          .print-sales-chart .swatch { width: 9px; height: 9px; border-radius: 2px; display: inline-block; }
          .print-sales-chart .swatch.manila { background: #2563eb !important; }
          .print-sales-chart .swatch.pampanga { background: #7c3aed !important; }
          .print-chart-area { display: grid; grid-template-columns: 36px 1fr; gap: 7px; align-items: stretch; }
          .print-chart-axis { display: flex; flex-direction: column; justify-content: space-between; padding-bottom: 17px; text-align: right; font-size: 8px; color: #9ca3af !important; }
          .print-chart-plot {
            min-height: 126px; display: flex; align-items: stretch; gap: 7px; padding: 4px 5px 0;
            border-left: 1px solid #dbe3df; border-bottom: 1px solid #dbe3df;
            background: repeating-linear-gradient(to top, transparent 0, transparent 30px, #edf2f7 31px) !important;
            -webkit-print-color-adjust: exact; print-color-adjust: exact;
          }
          .print-chart-group { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 4px; }
          .print-chart-bars { height: 104px; display: flex; align-items: flex-end; gap: 3px; }
          .print-chart-bar { width: 10px; min-height: 2px; border-radius: 3px 3px 0 0; display: block; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .print-chart-bar.manila { background: #2563eb !important; }
          .print-chart-bar.pampanga { background: #7c3aed !important; }
          .print-chart-label { font-size: 8px; color: #6b7280 !important; line-height: 1; }
          .print-health {
            margin: 10px 0 0; border: 1px solid #e5e7eb; border-radius: 9px; padding: 10px 12px 11px;
            background: #ffffff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact;
          }
          .print-health .head { display: flex; align-items: baseline; justify-content: space-between; margin: 0 0 7px; }
          .print-health .hk { margin: 0; font-size: 8.5px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #9ca3af !important; }
          .print-health .hv { margin: 0; font-size: 8.5px; color: #6b7280 !important; }
          .print-health .bar {
            display: flex; height: 10px; border-radius: 9999px; overflow: hidden;
            background: #f1f5f9 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact;
          }
          .print-health .seg { display: block; height: 100%; }
          .print-health .s-low { background: #f59e0b !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .print-health .s-out { background: #ef4444 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .print-health .legend { display: flex; flex-wrap: wrap; gap: 16px; margin: 7px 0 0; }
          .print-health .li { display: flex; align-items: center; gap: 5px; font-size: 8.5px; color: #374151 !important; }
          .print-health .dot { width: 7px; height: 7px; border-radius: 9999px; flex-shrink: 0; }
          .print-detail { display: block !important; margin-top: 14px; }
          .print-section-head { display: flex; align-items: baseline; justify-content: space-between; margin: 0 0 7px; padding: 0 2px; }
          .print-section-title { margin: 0; font-size: 10.5px; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase; color: #0C573E !important; }
          .print-section-sub { margin: 0; font-size: 8.5px; color: #9ca3af !important; }
          .print-detail .twrap { border: 1px solid #dbe3df; border-radius: 10px; overflow: hidden; }
          .print-detail table { width: 100%; max-width: 100%; border-collapse: collapse; table-layout: fixed; }
          .print-detail thead { display: table-header-group; }
          .print-detail tr { page-break-inside: avoid; }
          .print-detail th {
            background: #0C573E !important; color: #ffffff !important;
            -webkit-print-color-adjust: exact; print-color-adjust: exact;
            border: none; padding: 7px; text-align: left;
            font-size: 8.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.01em; line-height: 1.25;
          }
          .print-detail th.col-idx    { width: 5%; }
          .print-detail th.col-name   { width: 28%; }
          .print-detail th.col-cat    { width: 16%; }
          .print-detail th.col-reo    { width: 10%; }
          .print-detail th.col-stock  { width: 10%; }
          .print-detail th.col-status { width: 13%; }
          .print-detail th.col-action { width: 18%; }
          .print-detail th.ro-id     { width: 16%; }
          .print-detail th.ro-cust   { width: 30%; }
          .print-detail th.ro-branch { width: 13%; }
          .print-detail th.ro-status { width: 19%; }
          .print-detail th.ro-total  { width: 17%; }
          .print-detail th.tr-rank { width: 7%; }
          .print-detail th.tr-name { width: 29%; }
          .print-detail th.tr-sold { width: 11%; }
          .print-detail th.tr-avg { width: 13%; }
          .print-detail th.tr-next { width: 12%; }
          .print-detail th.tr-action { width: 28%; }
          .print-detail .mono { font-family: "Courier New", Courier, monospace; font-size: 8.5px; }
          .print-detail .cap { text-transform: capitalize; }
          .print-detail td {
            border-bottom: 1px solid #eef1f4; padding: 6.5px 7px;
            font-size: 9.5px; color: #1f2937 !important; vertical-align: top;
            word-break: break-word; overflow-wrap: anywhere;
          }
          .print-detail .num { text-align: right; }
          .print-detail .center { text-align: center; }
          .print-detail .nowrap { white-space: nowrap !important; }
          .print-detail .muted { color: #6b7280 !important; }
          .print-detail .item-name { font-weight: 600; color: #0f172a !important; line-height: 1.3; }
          .print-detail tr.alt td { background: #f7faf8 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .print-detail tbody tr:last-child td { border-bottom: none; }
          .print-detail .stk { font-weight: 700; }
          .print-detail .stk.low { color: #b45309 !important; }
          .print-detail .stk.out { color: #b91c1c !important; }
          .print-pill {
            display: inline-block !important; padding: 2px 8px; border-radius: 9999px;
            font-size: 8.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em;
            white-space: nowrap; -webkit-print-color-adjust: exact; print-color-adjust: exact;
          }
          .print-pill.low { background: #fef3c7 !important; color: #b45309 !important; }
          .print-pill.out { background: #fee2e2 !important; color: #b91c1c !important; }
          .print-footer {
            display: flex !important; align-items: flex-end; justify-content: space-between; gap: 24px;
            margin-top: 20px; padding-top: 11px; border-top: 2px solid #e5e7eb;
          }
          .print-footer .note { margin: 0; font-size: 8.5px; color: #9ca3af !important; max-width: 46%; line-height: 1.55; }
          .print-footer .note strong { color: #6b7280 !important; }
          .print-signs { display: flex; gap: 34px; }
          .print-sign { text-align: center; }
          .print-sign .line { width: 170px; border-top: 1px solid #6b7280; margin: 20px 0 5px; }
          .print-sign .cap { margin: 0; font-size: 8.5px; color: #6b7280 !important; text-transform: uppercase; letter-spacing: 0.1em; }
        }
      `}</style>

      <div className="no-print space-y-6">
        <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${entered ? "" : "dash-rise"}`}>
          <div>
            <h1 className="text-2xl font-bold" style={{ color: t.textPrimary }}>Dashboard Overview</h1>
            <p className="text-sm mt-1" style={{ color: t.textSecondary }}>
              Welcome back, {user?.firstName || "Admin"}. Here's what's happening today.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <select
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="text-sm rounded-lg px-3 py-2 outline-none cursor-pointer transition-all"
              style={{ backgroundColor: t.surfaceBg, color: t.textPrimary, border: `1px solid ${t.cardBorder}` }}
            >
              <option value="all">All Branches</option>
              <option value="manila">Manila Branch</option>
              <option value="pampanga">Pampanga Branch</option>
            </select>
            <ExportCsvButton onClick={handleCsvExport} title="Export sales, demand forecast, and restock analytics as CSV" />
            <PrintButton onClick={handlePrint} />
          </div>
        </div>

        <DeliveriesTodayBanner onNavigate={onNavigate} t={t} isDark={isDark} />

        <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 ${entered ? "" : "dash-rise"}`} style={{ animationDelay: "0.18s" }}>
          <GreenCard 
            label="Total Revenue Today" 
            value={`₱${revenueToday.toLocaleString("en-PH", { minimumFractionDigits: 2 })}`} 
            sub={`Live · ${branchLabel}`} 
          />
          <StatCard 
            label="Orders Today" 
            value={ordersToday} 
            sub={`Live · ${branchLabel}`} 
            trend="up" 
            trendValue="12%" 
          />
          <StatCard 
            label="Pending Orders" 
            value={pendingOrders} 
            sub="Requires attention" 
            alert={pendingOrders > 0} 
          />
          <StatCard 
            label="Low Stock Items" 
            value={lowStockCount} 
            sub="Below threshold" 
            alert={lowStockCount > 0} 
          />
        </div>

        <div className={`space-y-6 ${entered ? "" : "dash-rise"}`} style={{ animationDelay: "0.36s" }}>
          <RevenueChart branch={branch} />
          
          <DraggablePanelRow 
            branch={branch} 
            lowStock={lowStock} 
            recentOrders={recentOrders}   
            recentLoading={recentLoading}  
            trending={trending}
            onManageInventory={() => onNavigate("Inventory")}
            onViewOrders={() => onNavigate("Orders")}
          />
        </div>
      </div>

      <div id="dashboard-print-area">
        <div className="print-only print-letterhead">
          <div>
            <img className="print-logo-word" src={estingsText} alt="Esting's Flower International Inc." />
            <p className="print-tagline">Flower International Inc.</p>
          </div>
          <div className="print-meta">
            <p className="ref">Ref: DSH-{new Date().toISOString().slice(0,10).replace(/-/g,"")}</p>
            <p className="gen">Generated <strong>{printDate}</strong> at <strong>{printTime}</strong></p>
          </div>
        </div>

        <div className="print-only print-doc-title">
          <p className="t">Sales and Demand Analytics Report</p>
          <span className="rule" />
          <p className="scope">{printScope}</p>
        </div>

        <div className="print-only print-summary">
          <div className="print-summary-card c-value">
            <p className="label">Sales Revenue Today</p>
            <p className="value green">₱{revenueToday.toLocaleString("en-PH", { minimumFractionDigits: 2 })}</p>
            <p className="cap">{branchLabel}</p>
          </div>
          <div className="print-summary-card c-total">
            <p className="label">Sales Orders Today</p>
            <p className="value">{ordersToday}</p>
            <p className="cap">Placed today · {branchLabel}</p>
          </div>
          <div className="print-summary-card c-low">
            <p className="label">Pending Sales Orders</p>
            <p className="value amber">{pendingOrders}</p>
            <p className="cap">Requires attention</p>
          </div>
          <div className="print-summary-card c-out">
            <p className="label">Items Needing Restock</p>
            <p className="value red">{lowStockCount}</p>
            <p className="cap">Company-wide · at or below reorder point</p>
          </div>
        </div>

        <div className="print-only print-sales-chart">
          <div className="top">
            <div>
              <p className="title">Sales by Branch</p>
              <p className="sub">Last 7 days - Manila vs Pampanga - {branchLabel}</p>
            </div>
            <div className="totals">
              <span className="legend-item"><span className="swatch manila" />Manila PHP {manilaSalesTotal.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              <span className="legend-item"><span className="swatch pampanga" />Pampanga PHP {pampangaSalesTotal.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
          </div>
          <div className="print-chart-area">
            <div className="print-chart-axis">
              <span>PHP {salesMax.toLocaleString("en-PH", { maximumFractionDigits: 0 })}</span>
              <span>PHP {Math.round(salesMax / 2).toLocaleString("en-PH")}</span>
              <span>PHP 0</span>
            </div>
            <div className="print-chart-plot">
              {salesByBranch.labels.map((label, index) => {
                const manilaValue = Number(salesByBranch.manila[index] || 0)
                const pampangaValue = Number(salesByBranch.pampanga[index] || 0)
                const manilaHeight = manilaValue > 0 ? Math.max(3, Math.round((manilaValue / salesMax) * 100)) : 0
                const pampangaHeight = pampangaValue > 0 ? Math.max(3, Math.round((pampangaValue / salesMax) * 100)) : 0

                return (
                  <div className="print-chart-group" key={`print-sales-${label}-${index}`}>
                    <div className="print-chart-bars">
                      <span className="print-chart-bar manila" style={{ height: `${manilaHeight}%` }} />
                      <span className="print-chart-bar pampanga" style={{ height: `${pampangaHeight}%` }} />
                    </div>
                    <span className="print-chart-label">{label}</span>
                  </div>
                )
              })}
            </div>
          </div>
          <p className="print-section-sub" style={{ margin: "7px 2px 0" }}>
            Total sales in chart period: PHP {totalBranchSales.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>

        {lowStock.length > 0 && (
          <div className="print-only print-health">
            <div className="head">
              <p className="hk">Restock Urgency</p>
              <p className="hv">{outCount} out of stock · {lowOnlyCount} running low</p>
            </div>
            <div className="bar">
              {outCount > 0 && <span className="seg s-out" style={{ width: `${pct(outCount)}%` }} />}
              {lowOnlyCount > 0 && <span className="seg s-low" style={{ width: `${pct(lowOnlyCount)}%` }} />}
            </div>
            <div className="legend">
              <span className="li"><span className="dot s-out" />Out of Stock · {outCount} ({pct(outCount).toFixed(0)}%)</span>
              <span className="li"><span className="dot s-low" />Low Stock · {lowOnlyCount} ({pct(lowOnlyCount).toFixed(0)}%)</span>
            </div>
          </div>
        )}

        <div className="print-only print-detail">
          <div className="print-section-head">
            <p className="print-section-title">Restock Preparation</p>
            <p className="print-section-sub">Company-wide · sorted by urgency, most depleted first</p>
          </div>
          <div className="twrap">
            <table>
              <thead>
                <tr>
                  <th className="col-idx num">#</th>
                  <th className="col-name">Product</th>
                  <th className="col-cat">Category</th>
                  <th className="col-reo num">Reorder Pt</th>
                  <th className="col-stock num">Current Stock</th>
                  <th className="col-status center">Status</th>
                  <th className="col-action">Suggested Action</th>
                </tr>
              </thead>
              <tbody>
                {printLowStock.length === 0 ? (
                  <tr><td colSpan={7} style={{ textAlign: "center", padding: "18px 8px" }}>No low-stock items. All products are above their reorder points.</td></tr>
                ) : printLowStock.map((item, i) => {
                  const isOut = (parseInt(item.stock ?? 0) || 0) <= 0
                  return (
                    <tr key={item.id || i} className={i % 2 === 1 ? "alt" : ""}>
                      <td className="num nowrap muted">{i + 1}</td>
                      <td><span className="item-name">{item.name}</span></td>
                      <td className="muted">{item.category || "—"}</td>
                      <td className="num nowrap muted">{item.reorder_point ?? "—"}</td>
                      <td className="num nowrap"><span className={`stk ${isOut ? "out" : "low"}`}>{item.stock ?? 0}</span></td>
                      <td className="center"><span className={`print-pill ${isOut ? "out" : "low"}`}>{isOut ? "Out of Stock" : "Low Stock"}</span></td>
                      <td className="muted">{isOut ? "Restock immediately" : "Restock before stock reaches zero"}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {false && recentOrders.length > 0 && (
          <div className="print-only print-detail" style={{ marginTop: "14px" }}>
            <div className="print-section-head">
              <p className="print-section-title">Recent Orders</p>
              <p className="print-section-sub">Latest {recentOrders.length} order{recentOrders.length === 1 ? "" : "s"} · {branchLabel}</p>
            </div>
            <div className="twrap">
              <table>
                <thead>
                  <tr>
                    <th className="col-idx num">#</th>
                    <th className="ro-id">Order ID</th>
                    <th className="ro-cust">Customer</th>
                    <th className="ro-branch">Branch</th>
                    <th className="ro-status">Status</th>
                    <th className="ro-total num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((o, i) => (
                    <tr key={o.id || i} className={i % 2 === 1 ? "alt" : ""}>
                      <td className="num nowrap muted">{i + 1}</td>
                      <td className="mono">{o.order_number || "—"}</td>
                      <td><span className="item-name">{o.customer_name || "—"}</span></td>
                      <td className="muted cap">{String(o.branch || o.branch_name || "—").toLowerCase()}</td>
                      <td className="muted cap">{String(o.status || "—").replace(/_/g, " ")}</td>
                      <td className="num nowrap">₱{Number(o.total_amount || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {trending.length > 0 && (
          <div className="print-only print-detail" style={{ marginTop: "14px" }}>
            <div className="print-section-head">
              <p className="print-section-title">Demand Forecast</p>
              <p className="print-section-sub">Top sellers by units sold · {branchLabel}</p>
            </div>
            <p className="print-section-sub" style={{ margin: "0 2px 7px" }}>
              Formula used: Three-period Simple Moving Average (SMA) = (oldest 7-day demand + middle 7-day demand + latest 7-day demand) ÷ 3. These are rolling periods ending now, not calendar-month weeks. The supply recommendation rounds the result up to a whole unit.
            </p>
            <div className="twrap">
              <table>
                <thead>
                  <tr>
                    <th className="tr-rank num">Rank</th>
                    <th className="tr-name">Product</th>
                    <th className="tr-sold num">Week 1</th>
                    <th className="tr-avg num">Week 2</th>
                    <th className="tr-avg num">Week 3</th>
                    <th className="tr-next num">3-Week SMA</th>
                    <th className="tr-next num">Supply</th>
                    <th className="tr-action">Stock-Up Recommendation</th>
                  </tr>
                </thead>
                <tbody>
                  {trending.slice(0, 5).map((item, i) => (
                    <tr key={item.id || i} className={i % 2 === 1 ? "alt" : ""}>
                      <td className="num nowrap muted">{i + 1}</td>
                      <td><span className="item-name">{item.name}</span></td>
                      <td className="num nowrap">{item.week_1_demand ?? 0}</td>
                      <td className="num nowrap">{item.week_2_demand ?? 0}</td>
                      <td className="num nowrap">{item.week_3_demand ?? 0}</td>
                      <td className="num nowrap">{Number(item.simple_moving_average || 0).toFixed(2)}</td>
                      <td className="num nowrap">{item.forecast_next_7_days ?? 0}</td>
                      <td className="muted">Prepare about {item.forecast_next_7_days ?? 0} unit{Number(item.forecast_next_7_days ?? 0) === 1 ? "" : "s"} for the next 7 days.</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="print-only print-footer">
          <p className="note">
            <strong>Esting's Flower International Inc.</strong> Confidential. This report is generated for internal sales and inventory planning. Demand forecast values use recent paid sales to estimate possible demand for the next 7 days, while the restock section identifies items staff should prepare or replenish.
          </p>
          <div className="print-signs">
            <div className="print-sign">
              <div className="line" />
              <p className="cap">Prepared by</p>
            </div>
            <div className="print-sign">
              <div className="line" />
              <p className="cap">Approved by</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── My Profile Panel ─────────────────────────────────────────────────────────
// Mirrors the customer My Account page: the blossoms-on-wood photo header,
// serif name, and panels with soft colored headers (one flower color each).
const AP_TONES = {
  details:  { light: { c: "#BE185D", tint: "#FCEBF2", line: "#F6CADC" }, dark: { c: "#f472b6", tint: "rgba(244,114,182,0.09)", line: "rgba(244,114,182,0.24)" } },
  work:     { light: { c: "#0C573E", tint: "#E9F4EC", line: "#CFE6D6" }, dark: { c: "#6fcf8a", tint: "rgba(111,207,138,0.09)", line: "rgba(111,207,138,0.22)" } },
  security: { light: { c: "#C2410C", tint: "#FDEEE4", line: "#F8D3BC" }, dark: { c: "#fb923c", tint: "rgba(251,146,60,0.09)", line: "rgba(251,146,60,0.24)" } },
}
const AP_ICONS = {
  details:  "M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z",
  work:     "M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0",
  security: "M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z",
  camera:   "M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z",
  mail:     "M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75",
  phone:    "M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3",
  shield:   "M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z",
  pin:      "M15 10.5a3 3 0 11-6 0 3 3 0 016 0z M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z",
  key:      "M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z",
  check:    "M4.5 12.75l6 6 9-13.5",
  warn:     "M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z",
  arrow:    "M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3",
  back:     "M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18",
}

function ApIcon({ d, className = "w-4 h-4", strokeWidth = 1.8, style }) {
  return (
    <svg className={className} style={style} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={strokeWidth} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d={d}/>
    </svg>
  )
}

function ApAvatar({ url, initials, size = 76, fontSize = 27, ring }) {
  return (
    <div className="ap-serif rounded-full flex items-center justify-center font-semibold flex-shrink-0 overflow-hidden"
      style={{ width: size, height: size, fontSize, background: url ? "transparent" : "#F6CEDB", color: DG, boxShadow: ring ? `0 0 0 4px ${ring}` : "none" }}>
      {url ? <img src={url} alt="Profile" className="w-full h-full object-cover"/> : initials}
    </div>
  )
}

function ApPanel({ tone, isDark, t, eyebrow, title, description, action, children, compact }) {
  const c = AP_TONES[tone][isDark ? "dark" : "light"]
  return (
    <section className="rounded-[22px] overflow-hidden"
      style={{ backgroundColor: t.cardBg, border: `1px solid ${t.cardBorder}`, boxShadow: isDark ? "none" : "0 1px 2px rgba(16,24,20,0.04), 0 12px 32px -18px rgba(16,24,20,0.16)" }}>
      <header style={{ backgroundColor: c.tint, borderBottom: `1px solid ${c.line}` }}>
        <div className={`${compact ? "px-5 pt-5 pb-4" : "px-5 sm:px-7 pt-5 sm:pt-6 pb-5"} flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3`}>
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] mb-1.5" style={{ color: c.c }}>
              <ApIcon d={AP_ICONS[tone]} className="w-4 h-4" strokeWidth={2}/>
              {eyebrow}
            </p>
            <h2 className={`ap-serif ${compact ? "text-[22px]" : "text-[26px] sm:text-[29px]"} font-medium leading-[1.1]`} style={{ color: t.textPrimary }}>{title}</h2>
            {description && <p className="text-[13.5px] leading-relaxed mt-1 max-w-xl" style={{ color: t.textSecondary }}>{description}</p>}
          </div>
          {action && <div className="flex-shrink-0">{action}</div>}
        </div>
      </header>
      <div className={compact ? "px-5 py-5" : "px-5 sm:px-7 py-6"}>{children}</div>
    </section>
  )
}

function ApSubHeading({ children, color, t }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <span className="text-[11px] font-bold uppercase tracking-[0.14em] whitespace-nowrap" style={{ color }}>{children}</span>
      <span className="h-px flex-1" style={{ backgroundColor: t.divider }}/>
    </div>
  )
}

function ApField({ label, value, onChange, type = "text", readOnly, placeholder, note, t }) {
  const bg  = readOnly ? t.surfaceAlt : t.inputBg
  const bdr = readOnly ? t.divider : t.inputBorder
  return (
    <div>
      <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: t.textMuted }}>{label}</label>
      <input type={type} value={value} placeholder={placeholder} readOnly={readOnly}
        onChange={e => onChange && onChange(e.target.value)}
        className="w-full px-3.5 py-2.5 text-[14px] rounded-xl border outline-none transition-all"
        style={{ borderColor: bdr, backgroundColor: bg, color: t.textPrimary, cursor: readOnly ? "default" : "text" }}
        onFocus={e => { if (!readOnly) { e.target.style.borderColor = G; e.target.style.boxShadow = "0 0 0 3px rgba(46,139,52,0.16)" } }}
        onBlur={e => { e.target.style.borderColor = bdr; e.target.style.boxShadow = "none" }} />
      {note && <p className="mt-1.5 text-[12px]" style={{ color: t.textMuted }}>{note}</p>}
    </div>
  )
}

function manilaGreetingAdmin() {
  try {
    const h = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Manila" }).format(new Date()))
    return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"
  } catch {
    return "Welcome back"
  }
}

function MyProfilePanel({ user, onBack, onOpenSettings }) {
  const { isDark } = useTheme()
  const { setUserFromToken, updateUserContext } = useAuth()
  const t = useTokens(isDark)
  const [editMode, setEditMode] = useState(false)
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phone: "" })
  const [avatarUrl, setAvatarUrl] = useState("")
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [notice, setNotice] = useState("")
  const [error, setError] = useState("")
  const fileRef = useRef(null)
  const s = k => v => setForm(p => ({ ...p, [k]: v }))

  useEffect(loadSerifFont, [])
  useEffect(ensureSkeletonStyles, [])

  useEffect(() => {
    if (editMode) return
    setForm({
      firstName: user?.firstName || "",
      lastName: user?.lastName || "",
      email: user?.email || "",
      phone: user?.phoneNumber || user?.phone || ""
    })
  }, [user, editMode])

  useEffect(() => {
    if (!uploading) setAvatarUrl(user?.profilePictureUrl || "")
  }, [user?.profilePictureUrl]) // eslint-disable-line react-hooks/exhaustive-deps

  const refreshCurrentUser = async () => {
    const token = localStorage.getItem("access_token")
    if (token) await setUserFromToken(token)
  }

  const handleSave = async () => {
    setSaving(true)
    setNotice("")
    setError("")
    try {
      await api.updateProfile({
        first_name: form.firstName.trim(),
        last_name: form.lastName.trim(),
        phone_number: form.phone.trim() || null
      })
      updateUserContext?.({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        phoneNumber: form.phone.trim() || null,
      })
      await refreshCurrentUser()
      setNotice("Profile updated.")
      setEditMode(false)
    } catch (err) {
      setError(err.message || "Failed to update profile")
    } finally {
      setSaving(false)
    }
  }

  // Picking a photo saves it straight away, like the customer account page:
  // it is shrunk to a small JPEG first so large phone photos work.
  const handleAvatarChange = async (e) => {
    const picked = e.target.files?.[0]
    e.target.value = ""
    if (!picked || uploading) return
    setNotice("")
    setError("")
    let file
    try {
      file = await prepareAvatarFile(picked)
    } catch (err) {
      setError(err.message || "That photo couldn't be used. Try a JPG or PNG.")
      return
    }
    const preview = URL.createObjectURL(file)
    const previous = avatarUrl
    setAvatarUrl(preview)
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append("file", file, file.name)
      const result = await api.uploadProfilePicture(fd)
      const nextAvatarUrl = result?.url || result?.profile_picture_url || ""
      if (!nextAvatarUrl) throw new Error("The server didn't return the new photo.")
      setAvatarUrl(nextAvatarUrl)
      updateUserContext?.({ profilePictureUrl: nextAvatarUrl })
      await refreshCurrentUser()
      setNotice("Profile photo updated.")
    } catch (err) {
      setAvatarUrl(previous)
      setError(err.message || "Failed to upload profile picture")
    } finally {
      setUploading(false)
      URL.revokeObjectURL(preview)
    }
  }

  const handleRemoveAvatar = async () => {
    if (!window.confirm("Remove your profile photo?")) return
    setUploading(true)
    setNotice("")
    setError("")
    try {
      await api.removeProfilePicture()
      setAvatarUrl("")
      updateUserContext?.({ profilePictureUrl: "" })
      await refreshCurrentUser()
      setNotice("Profile photo removed.")
    } catch (err) {
      setError(err.message || "Failed to remove profile picture")
    } finally {
      setUploading(false)
    }
  }

  const cancelEdit = () => { setEditMode(false); setNotice(""); setError("") }

  const initials = `${form.firstName?.[0] || ""}${form.lastName?.[0] || ""}`.trim().toUpperCase() || "A"
  const isStaff = user?.role === "staff"
  const roleLabel = isStaff ? "Staff" : user?.role === "admin" || !user?.role ? "Administrator" : user.role.charAt(0).toUpperCase() + user.role.slice(1)
  const branchLabel = user?.branch || (isStaff ? "Not assigned" : "All branches")
  const dt = AP_TONES.details[isDark ? "dark" : "light"]
  const wt = AP_TONES.work[isDark ? "dark" : "light"]
  const st = AP_TONES.security[isDark ? "dark" : "light"]
  const chip = { backgroundColor: "rgba(251,246,236,0.14)", color: "rgba(251,246,236,0.94)", boxShadow: "inset 0 0 0 1px rgba(251,246,236,0.16)" }
  const primaryBtn = "ap-btn inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
  const ghostBtn = "inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl border transition-colors"

  return (
    <div className="space-y-6">
      <style>{`
        .ap-serif{font-family:${SERIF_FONT};font-optical-sizing:auto;letter-spacing:-0.012em}
        .ap-btn{transition:filter .15s ease, transform .15s ease}
        .ap-btn:hover:not(:disabled){filter:brightness(1.08)}
        .ap-btn:active:not(:disabled){transform:scale(.98)}
        .ap-hero-shade{background:linear-gradient(to right,rgba(28,18,10,0.82) 0%,rgba(28,18,10,0.6) 42%,rgba(28,18,10,0.1) 72%,rgba(28,18,10,0) 100%)}
        @media (max-width: 767px){.ap-hero-shade{background:linear-gradient(to bottom,rgba(28,18,10,0.55) 0%,rgba(28,18,10,0.78) 100%)}}
        @keyframes apSpin{to{transform:rotate(360deg)}}
        .ap-spin{animation:apSpin .8s linear infinite}
        @keyframes apRise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
        .ap-rise{animation:apRise .5s ease both}
        @media (prefers-reduced-motion: reduce){.ap-rise{animation:none}}
      `}</style>

      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold" style={{ color: t.textPrimary }}>My Profile</h1>
          <p className="text-sm mt-0.5" style={{ color: t.textMuted }}>Your photo, name and contact details for the dashboard.</p>
        </div>
        <button onClick={onBack} className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold border rounded-xl transition-all flex-shrink-0"
          style={{ borderColor: t.cardBorder, color: t.textSecondary, backgroundColor: t.cardBg }}>
          <ApIcon d={AP_ICONS.back} className="w-4 h-4" strokeWidth={2}/>
          <span className="hidden sm:inline">Back to Dashboard</span><span className="sm:hidden">Back</span>
        </button>
      </div>

      {/* Header: the same blossoms-on-wood photo as the customer My Account page */}
      <section className="ap-rise relative rounded-[26px] overflow-hidden" style={{ backgroundColor: "#2a1d14" }}>
        <SkeletonImage src={pageBg5} alt="" tone="dark" className="absolute inset-0 w-full h-full object-cover object-[78%_center] md:object-right"/>
        <div className="ap-hero-shade absolute inset-0" aria-hidden="true"/>
        <div className="relative px-5 sm:px-10 py-8 sm:py-10 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 max-w-2xl">
          <div className="relative flex-shrink-0 self-start sm:self-auto">
            <ApAvatar url={avatarUrl} initials={initials} size={84} fontSize={30} ring="rgba(233,200,210,0.6)"/>
            {uploading && (
              <span className="absolute inset-0 rounded-full flex items-center justify-center" style={{ backgroundColor: "rgba(0,0,0,0.35)" }} aria-label="Saving photo">
                <span className="ap-spin w-7 h-7 rounded-full border-[3px] border-white" style={{ borderRightColor: "transparent" }}/>
              </span>
            )}
            <button onClick={() => fileRef.current?.click()} disabled={uploading} aria-label="Change photo"
              className="absolute -bottom-0.5 -right-0.5 w-8 h-8 rounded-full flex items-center justify-center shadow-md"
              style={{ backgroundColor: "#F6CEDB", color: DG, border: "3px solid #2a1d14" }}>
              <ApIcon d={AP_ICONS.camera} className="w-3.5 h-3.5" strokeWidth={2}/>
            </button>
          </div>
          <div className="min-w-0">
            <p className="ap-serif italic text-[16px] sm:text-[18px]" style={{ color: "#E9C8D2" }}>{manilaGreetingAdmin()},</p>
            <h2 className="ap-serif text-[30px] sm:text-[42px] font-medium leading-[1.05] truncate" style={{ color: "#FBF6EC" }}>
              {form.firstName || "there"} {form.lastName}
            </h2>
            <div className="flex flex-wrap gap-2 mt-3">
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold px-3 py-1 rounded-full" style={{ backgroundColor: "#F6CEDB", color: DG }}>
                <ApIcon d={AP_ICONS.shield} className="w-3.5 h-3.5" strokeWidth={2}/>
                {roleLabel}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[12.5px] px-3 py-1 rounded-full" style={chip}>
                <ApIcon d={AP_ICONS.pin} className="w-3.5 h-3.5" strokeWidth={2}/>
                {branchLabel}
              </span>
              {form.email && (
                <span className="inline-flex items-center gap-1.5 text-[12.5px] px-3 py-1 rounded-full max-w-full" style={chip}>
                  <ApIcon d={AP_ICONS.mail} className="w-3.5 h-3.5 flex-shrink-0" strokeWidth={2}/>
                  <span className="truncate">{form.email}</span>
                </span>
              )}
              {form.phone && (
                <span className="inline-flex items-center gap-1.5 text-[12.5px] px-3 py-1 rounded-full" style={chip}>
                  <ApIcon d={AP_ICONS.phone} className="w-3.5 h-3.5" strokeWidth={2}/>
                  {form.phone}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {(notice || error) && (
        <div role="status" className="flex items-start gap-2.5 px-4 py-3 rounded-xl text-[13px] font-medium leading-relaxed"
          style={error
            ? { color: isDark ? "#fca5a5" : "#B42318", backgroundColor: isDark ? "rgba(248,113,113,0.10)" : "#FEF1F1", border: `1px solid ${isDark ? "rgba(248,113,113,0.28)" : "#FBCFCF"}` }
            : { color: isDark ? "#86efac" : DG, backgroundColor: isDark ? "rgba(111,207,138,0.10)" : "#EEF7F0", border: `1px solid ${isDark ? "rgba(111,207,138,0.25)" : "#CFE6D6"}` }}>
          <ApIcon d={error ? AP_ICONS.warn : AP_ICONS.check} className="w-4 h-4 flex-shrink-0 mt-0.5" strokeWidth={2}/>
          <span>{error || notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
        <div className="ap-rise" style={{ animationDelay: "0.06s" }}>
          <ApPanel tone="details" isDark={isDark} t={t} eyebrow="About you" title="Personal Details"
            description="Your name and number as your team sees them."
            action={!editMode && (
              <button onClick={() => { setEditMode(true); setNotice(""); setError("") }} className={primaryBtn} style={{ backgroundColor: DG }}>
                <ApIcon d={AP_ICONS.details} className="w-4 h-4" strokeWidth={2.2}/>
                Edit Details
              </button>
            )}>

            <ApSubHeading color={dt.c} t={t}>Profile photo</ApSubHeading>
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 p-4 sm:p-5 rounded-2xl mb-7"
              style={{ backgroundColor: dt.tint, border: `1px solid ${dt.line}` }}>
              <div className="relative flex-shrink-0 self-start sm:self-auto">
                <ApAvatar url={avatarUrl} initials={initials} size={72} fontSize={26} ring={t.cardBg}/>
                {uploading && (
                  <span className="absolute inset-0 rounded-full flex items-center justify-center" style={{ backgroundColor: "rgba(0,0,0,0.35)" }}>
                    <span className="ap-spin w-6 h-6 rounded-full border-[3px] border-white" style={{ borderRightColor: "transparent" }}/>
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="ap-serif text-[19px] font-medium" style={{ color: t.textPrimary }}>{form.firstName} {form.lastName}</p>
                <div className="mt-2 flex items-center gap-2 flex-wrap">
                  <button onClick={() => fileRef.current?.click()} disabled={uploading}
                    className="text-[13px] font-semibold px-3 py-1.5 rounded-lg transition-colors disabled:opacity-60"
                    style={{ color: isDark ? "#1a0b12" : "#ffffff", backgroundColor: dt.c }}>
                    {uploading ? "Saving photo..." : avatarUrl ? "Change photo" : "Add a photo"}
                  </button>
                  {avatarUrl && !uploading && (
                    <button onClick={handleRemoveAvatar}
                      className="text-[13px] font-semibold px-3 py-1.5 rounded-lg transition-colors"
                      style={{ color: isDark ? "#fca5a5" : "#B42318", backgroundColor: isDark ? "rgba(248,113,113,0.12)" : "#ffffff", border: `1px solid ${isDark ? "rgba(248,113,113,0.3)" : "#F6C5C5"}` }}>
                      Remove
                    </button>
                  )}
                </div>
                <p className="mt-3 text-[12px] leading-snug max-w-md" style={{ color: t.textMuted }}>
                  Shows in the dashboard top bar. JPG, PNG or WEBP; large photos are resized for you.
                </p>
              </div>
              <input ref={fileRef} id="admin-profile-picture" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/*" className="hidden" onChange={handleAvatarChange} />
            </div>

            <ApSubHeading color={dt.c} t={t}>Contact details</ApSubHeading>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ApField label="First Name" value={form.firstName} onChange={s("firstName")} readOnly={!editMode} t={t} />
              <ApField label="Last Name"  value={form.lastName}  onChange={s("lastName")}  readOnly={!editMode} t={t} />
              <ApField label="Email Address" value={form.email} type="email" readOnly t={t}
                note={editMode ? "Your sign-in email can't be changed here." : ""} />
              <ApField label="Phone Number" value={form.phone} onChange={s("phone")} readOnly={!editMode} placeholder="+63 900 000 0000" t={t} />
            </div>

            {editMode && (
              <div className="flex items-center gap-3 flex-wrap mt-6">
                <button onClick={handleSave} disabled={saving || uploading} className={primaryBtn} style={{ backgroundColor: DG }}>
                  <ApIcon d={AP_ICONS.check} className="w-4 h-4" strokeWidth={2.4}/>
                  {saving ? "Saving..." : "Save Changes"}
                </button>
                <button onClick={cancelEdit} className={ghostBtn} style={{ borderColor: t.inputBorder, color: t.textSecondary }}>
                  Cancel
                </button>
              </div>
            )}
          </ApPanel>
        </div>

        <div className="space-y-6">
          <div className="ap-rise" style={{ animationDelay: "0.12s" }}>
            <ApPanel tone="work" isDark={isDark} t={t} eyebrow="Your role" title="Work Details" compact>
              <dl className="space-y-2.5">
                {[
                  { k: "Role", v: roleLabel, d: AP_ICONS.shield },
                  { k: "Branch", v: branchLabel, d: AP_ICONS.pin },
                  { k: "Access", v: isStaff ? "Staff pages" : "Every page and setting", d: AP_ICONS.key },
                ].map(row => (
                  <div key={row.k} className="flex items-center gap-3 px-3.5 py-3 rounded-xl" style={{ backgroundColor: wt.tint, border: `1px solid ${wt.line}` }}>
                    <span className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: wt.c, color: isDark ? "#0f172a" : "#ffffff" }}>
                      <ApIcon d={row.d} className="w-4 h-4" strokeWidth={2}/>
                    </span>
                    <div className="min-w-0">
                      <dt className="text-[11px] font-bold uppercase tracking-[0.12em]" style={{ color: wt.c }}>{row.k}</dt>
                      <dd className="text-[14px] font-semibold truncate" style={{ color: t.textPrimary }}>{row.v}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </ApPanel>
          </div>

          <div className="ap-rise" style={{ animationDelay: "0.18s" }}>
            <ApPanel tone="security" isDark={isDark} t={t} eyebrow="Keep it safe" title="Password" compact>
              <p className="text-[13.5px] leading-relaxed" style={{ color: t.textSecondary }}>
                Change your password from Account Security in Settings. We'll ask for your current password first.
              </p>
              {onOpenSettings && (
                <button onClick={onOpenSettings}
                  className="ap-btn mt-4 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl"
                  style={{ backgroundColor: st.tint, color: st.c, border: `1px solid ${st.line}` }}>
                  Open Settings
                  <ApIcon d={AP_ICONS.arrow} className="w-4 h-4" strokeWidth={2}/>
                </button>
              )}
            </ApPanel>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Notifications ────────────────────────────────────────────────────────────
const NOTIFICATION_FILTERS = [
  { key: "all", label: "All", types: [] },
  { key: "unread", label: "Unread", unreadOnly: true },
  { key: "orders", label: "Orders", types: ["order"] },
  { key: "inventory", label: "Inventory", types: ["inventory", "stock"] },
  { key: "messages", label: "Messages", types: ["message", "chat"] },
  { key: "system", label: "System", types: ["system", "delivery", "payment", "promotion"] },
]

function notificationTime(iso) {
  const timestamp = new Date(iso).getTime()
  return Number.isFinite(timestamp) ? timestamp : 0
}

function notificationAgeLabel(iso) {
  const timestamp = notificationTime(iso)
  if (!timestamp) return "Unknown time"
  const diff = Date.now() - timestamp
  const mins = Math.max(0, Math.floor(diff / 60000))
  if (mins < 1) return "Just now"
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

function notificationDayGroup(iso) {
  const timestamp = notificationTime(iso)
  if (!timestamp) return "Earlier"
  const created = new Date(timestamp)
  const today = new Date()
  const startToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()
  const startCreated = new Date(created.getFullYear(), created.getMonth(), created.getDate()).getTime()
  const dayDiff = Math.round((startToday - startCreated) / 86400000)
  if (dayDiff === 0) return "Today"
  if (dayDiff === 1) return "Yesterday"
  if (dayDiff < 7) return "This week"
  return "Earlier"
}

function notificationMeta(type = "") {
  const normalized = String(type || "system").toLowerCase()
  if (normalized.includes("order")) return { label: "Order", tone: "#2563eb", bg: "rgba(37,99,235,0.1)", d: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414A1 1 0 0119 9.414V19a2 2 0 01-2 2z" }
  if (normalized.includes("inventory") || normalized.includes("stock")) return { label: "Inventory", tone: "#d97706", bg: "rgba(217,119,6,0.12)", d: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" }
  if (normalized.includes("message") || normalized.includes("chat")) return { label: "Message", tone: "#7c3aed", bg: "rgba(124,58,237,0.1)", d: "M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" }
  if (normalized.includes("delivery")) return { label: "Delivery", tone: "#0891b2", bg: "rgba(8,145,178,0.1)", d: "M8 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-2m-4-1v8m0 0l3-3m-3 3L9 8" }
  return { label: "System", tone: G, bg: "rgba(46,139,52,0.1)", d: "M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" }
}

function organizeNotifications(notifications, activeFilter) {
  const filter = NOTIFICATION_FILTERS.find(item => item.key === activeFilter) || NOTIFICATION_FILTERS[0]
  const filtered = notifications
    .filter(notification => {
      const type = String(notification.type || "system").toLowerCase()
      if (filter.unreadOnly) return !notification.is_read
      if (!filter.types.length) return true
      return filter.types.some(allowed => type.includes(allowed))
    })
    .sort((a, b) => {
      if (Boolean(a.is_read) !== Boolean(b.is_read)) return a.is_read ? 1 : -1
      return notificationTime(b.created_at) - notificationTime(a.created_at)
    })

  return filtered.reduce((groups, notification) => {
    const label = notificationDayGroup(notification.created_at)
    const last = groups[groups.length - 1]
    if (last?.label === label) last.items.push(notification)
    else groups.push({ label, items: [notification] })
    return groups
  }, [])
}

function NotificationsPage({ notifications = [], onBack, onMarkAllRead }) {
  const { isDark } = useTheme()
  const t = useTokens(isDark)
  const [activeFilter, setActiveFilter] = useState("all")
  const groups = useMemo(() => organizeNotifications(notifications, activeFilter), [notifications, activeFilter])
  const unreadTotal = useMemo(() => notifications.filter(n => !n.is_read).length, [notifications])
  const counts = useMemo(() => NOTIFICATION_FILTERS.reduce((acc, filter) => {
    acc[filter.key] = filter.key === "all"
      ? notifications.length
      : organizeNotifications(notifications, filter.key).reduce((sum, group) => sum + group.items.length, 0)
    return acc
  }, {}), [notifications])

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: t.textPrimary }}>Notifications</h1>
          <p className="text-xs mt-1" style={{ color: t.textMuted }}>
            {notifications.length} total - {unreadTotal} unread - newest activity first
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={onMarkAllRead} disabled={unreadTotal === 0}
            className="text-xs font-semibold px-3 py-2 border rounded-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ borderColor: t.cardBorder, color: unreadTotal > 0 ? (isDark ? "#4ade80" : G) : t.textMuted }}>Mark all as read</button>
          <button onClick={onBack} className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold border rounded-md transition-all"
            style={{ borderColor: t.cardBorder, color: t.textSecondary }}>← Back</button>
        </div>
      </div>
      <div className="rounded-xl overflow-hidden" style={{ backgroundColor: t.cardBg, border: `1px solid ${t.cardBorder}`, boxShadow: t.cardShadow }}>
        <div className="flex gap-2 px-3 py-3 overflow-x-auto" style={{ borderBottom: `1px solid ${t.tableBorder}`, backgroundColor: t.tableHead }}>
          {NOTIFICATION_FILTERS.map(filter => (
            <button key={filter.key} onClick={() => setActiveFilter(filter.key)}
              className="flex items-center gap-2 px-3 py-2 text-xs font-bold rounded-md border transition-all whitespace-nowrap"
              style={{
                borderColor: activeFilter === filter.key ? (isDark ? "rgba(74,222,128,0.45)" : "#bbf7d0") : t.cardBorder,
                backgroundColor: activeFilter === filter.key ? (isDark ? "rgba(74,222,128,0.1)" : "#f0fdf4") : "transparent",
                color: activeFilter === filter.key ? (isDark ? "#4ade80" : G) : t.textMuted,
              }}>
              {filter.label}
              <span className="px-1.5 py-0.5 rounded-full text-[10px]" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "#eef2f7", color: t.textMuted }}>
                {counts[filter.key] || 0}
              </span>
            </button>
          ))}
        </div>
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center px-4">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4"
              style={{ background: "linear-gradient(135deg,#f0fdf4,#dcfce7)", border: "1px solid #bbf7d0" }}>
              <svg className="w-7 h-7" style={{ color: DG }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
              </svg>
            </div>
            <p className="text-sm font-semibold" style={{ color: t.textSecondary }}>All caught up!</p>
            <p className="text-xs mt-1 max-w-xs" style={{ color: t.textMuted }}>No notifications right now.</p>
          </div>
        ) : groups.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <p className="text-sm font-semibold" style={{ color: t.textSecondary }}>Nothing in this view</p>
            <p className="text-xs mt-1 max-w-xs" style={{ color: t.textMuted }}>Try another notification category.</p>
          </div>
        ) : (
          <div className="flex flex-col">
            {groups.map(group => (
              <div key={group.label}>
                <div className="px-5 py-2.5 text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: t.textMuted, backgroundColor: isDark ? "rgba(255,255,255,0.025)" : "#f8fafc", borderBottom: `1px solid ${t.tableBorder}` }}>
                  {group.label}
                </div>
                {group.items.map((n) => {
                  const meta = notificationMeta(n.type)
                  return (
                    <div key={n.id} className="px-5 py-4 border-b transition-colors"
                      style={{ borderColor: t.tableBorder, backgroundColor: n.is_read ? "transparent" : (isDark ? "rgba(74,222,128,0.06)" : "#f0fdf4") }}>
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: meta.bg, color: meta.tone }}>
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d={meta.d}/>
                          </svg>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-semibold truncate" style={{ color: t.textPrimary }}>{n.title || "Notification"}</span>
                            {!n.is_read && <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: isDark ? "#4ade80" : "#2E8B34" }} />}
                          </div>
                          {n.message && <p className="text-xs leading-relaxed line-clamp-3" style={{ color: t.textSecondary }}>{n.message}</p>}
                          <div className="flex items-center gap-2 mt-2 flex-wrap">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ color: meta.tone, backgroundColor: meta.bg }}>{meta.label}</span>
                            <span className="text-[10px] font-medium uppercase tracking-wider" style={{ color: t.textMuted }}>{notificationAgeLabel(n.created_at)}</span>
                            {n.order_id && <span className="text-[10px] font-medium" style={{ color: t.textMuted }}>Order linked</span>}
                            {n.delivery_id && <span className="text-[10px] font-medium" style={{ color: t.textMuted }}>Delivery linked</span>}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function NotificationPanel({ notifications, unreadCount, loading, onMarkAllRead, onViewAll, onNotificationClick }) {
  const { isDark } = useTheme()
  const t = useTokens(isDark)
  const organizedPreview = useMemo(() => [...notifications].sort((a, b) => {
    if (Boolean(a.is_read) !== Boolean(b.is_read)) return a.is_read ? 1 : -1
    return notificationTime(b.created_at) - notificationTime(a.created_at)
  }), [notifications])

  return (
    <div className="absolute right-0 top-full mt-2 rounded-xl overflow-hidden z-50"
      style={{ width: "360px", backgroundColor: t.cardBg, border: `1px solid ${t.cardBorder}`, boxShadow: isDark ? "0 16px 48px rgba(0,0,0,0.6)" : "0 16px 48px rgba(0,0,0,0.12)" }}>
      <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: `1px solid ${t.tableBorder}`, backgroundColor: t.tableHead }}>
        <div>
          <p className="text-sm font-bold" style={{ color: t.textPrimary }}>Notifications</p>
          <p className="text-xs" style={{ color: t.textMuted }}>{unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}</p>
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button onClick={onMarkAllRead} className="text-xs font-semibold hover:underline" style={{ color: isDark ? "#4ade80" : G }}>Mark all read</button>
          )}
          <button onClick={onViewAll} className="p-1 rounded-md transition-all" style={{ color: t.textMuted }}
            onMouseEnter={e => e.currentTarget.style.backgroundColor = t.hoverBg}
            onMouseLeave={e => e.currentTarget.style.backgroundColor = "transparent"}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"/>
            </svg>
          </button>
        </div>
      </div>
      <div className="overflow-y-auto" style={{ maxHeight: "360px" }}>
        {loading ? (
          <div className="flex flex-col items-center justify-center py-10">
            <div className="w-6 h-6 rounded-full border-2 animate-spin mb-2" style={{ borderColor: isDark ? "#334155" : "#dcfce7", borderTopColor: isDark ? "#4ade80" : "#16a34a" }} />
            <p className="text-xs" style={{ color: t.textMuted }}>Loading...</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center px-4">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ background: "linear-gradient(135deg,#f0fdf4,#dcfce7)" }}>
              <svg className="w-5 h-5" style={{ color: DG }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
              </svg>
            </div>
            <p className="text-sm font-medium" style={{ color: t.textSecondary }}>All caught up!</p>
            <p className="text-xs mt-0.5" style={{ color: t.textMuted }}>No new notifications right now</p>
          </div>
        ) : (
          <div className="flex flex-col">
            {organizedPreview.slice(0, 8).map((n) => {
              const meta = notificationMeta(n.type)
              return (
              <button
                key={n.id}
                onClick={() => onNotificationClick(n)}
                className="w-full text-left px-4 py-3 transition-all border-b last:border-b-0"
                style={{ borderColor: t.tableBorder, backgroundColor: n.is_read ? "transparent" : (isDark ? "rgba(74,222,128,0.06)" : "#f0fdf4") }}
                onMouseEnter={e => e.currentTarget.style.backgroundColor = t.hoverBg}
                onMouseLeave={e => e.currentTarget.style.backgroundColor = n.is_read ? "transparent" : (isDark ? "rgba(74,222,128,0.06)" : "#f0fdf4")}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: meta.bg, color: meta.tone }}>
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d={meta.d}/>
                    </svg>
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold truncate" style={{ color: t.textPrimary }}>{n.title || "Notification"}</p>
                    {n.message && <p className="text-xs mt-0.5 line-clamp-2" style={{ color: t.textMuted }}>{n.message}</p>}
                  </div>
                  <span className="text-[10px] flex-shrink-0 mt-0.5" style={{ color: t.textMuted }}>{notificationAgeLabel(n.created_at)}</span>
                </div>
              </button>
              )
            })}
          </div>
        )}
      </div>
      {notifications.length > 0 && (
        <div className="px-4 py-2.5 text-center" style={{ borderTop: `1px solid ${t.tableBorder}`, backgroundColor: t.tableHead }}>
          <button onClick={onViewAll} className="text-xs font-semibold hover:underline" style={{ color: isDark ? "#4ade80" : G }}>
            View all notifications →
          </button>
        </div>
      )}
    </div>
  )
}

function UserDropdown({ user, onLogout, onProfile, onSettings }) {
  const { isDark } = useTheme()
  const t = useTokens(isDark)
  return (
    <div className="absolute right-0 top-full mt-2 rounded-xl overflow-hidden z-50"
      style={{ width: "200px", backgroundColor: t.cardBg, border: `1px solid ${t.cardBorder}`, boxShadow: isDark ? "0 16px 48px rgba(0,0,0,0.6)" : "0 16px 48px rgba(0,0,0,0.12)" }}>
      <div className="px-4 py-3" style={{ borderBottom: `1px solid ${t.tableBorder}`, background: isDark ? "linear-gradient(135deg,rgba(74,222,128,0.08),transparent)" : "linear-gradient(135deg,#f0fdf4,#fafff8)" }}>
        <p className="text-xs font-bold" style={{ color: t.textPrimary }}>{user?.firstName || "Admin"} {user?.lastName || ""}</p>
        <p className="text-[11px] mt-0.5" style={{ color: t.textMuted }}>{user?.email || "admin@bloomora.com"}</p>
      </div>
      {[
        { label: "My Profile", d: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z", action: onProfile },
        { label: "Settings",   d: "M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z", action: onSettings },
      ].map(item => (
        <button key={item.label} onClick={item.action}
          className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm transition-all"
          style={{ color: t.textSecondary }}
          onMouseEnter={e => { e.currentTarget.style.backgroundColor = t.hoverBg; e.currentTarget.style.color = isDark ? "#4ade80" : G }}
          onMouseLeave={e => { e.currentTarget.style.backgroundColor = "transparent"; e.currentTarget.style.color = t.textSecondary }}>
          <svg className="w-4 h-4" style={{ color: t.textMuted }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.7} d={item.d}/>
          </svg>
          {item.label}
        </button>
      ))}
      <div style={{ borderTop: `1px solid ${t.tableBorder}` }}>
        <button onClick={onLogout} className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-400 transition-all"
          onMouseEnter={e => e.currentTarget.style.backgroundColor = isDark ? "rgba(239,68,68,0.1)" : "#fef2f2"}
          onMouseLeave={e => e.currentTarget.style.backgroundColor = "transparent"}>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.7} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
          </svg>
          Logout
        </button>
      </div>
    </div>
  )
}

// ─── Sidebar Nav Button ───────────────────────────────────────────────────────
function NavBtn({ item, active, setActive, collapsed, user }) {
  const { isDark } = useTheme()
  const t = useTokens(isDark)
  const on      = active === item.label
  const allowed = !user?.role || user.role !== "staff" || item.staff
  return (
    <button
      onClick={allowed ? () => setActive(item.label) : undefined}
      title={collapsed ? item.label : undefined}
      className={`w-full flex items-center gap-2.5 py-2 rounded-lg text-sm transition-all duration-150 relative group ${collapsed ? "justify-center px-2" : "px-3"} ${!allowed ? "opacity-40 cursor-not-allowed" : ""}`}
      style={{
        color: on ? t.navTextActive : allowed ? t.navTextNormal : t.textMuted,
        fontWeight: on ? 600 : 400,
        backgroundColor: on ? t.navActive : "transparent",
        borderLeft: on && !collapsed ? `3px solid ${t.navTextActive}` : "3px solid transparent",
      }}
      onMouseEnter={e => { if (!on && allowed) { e.currentTarget.style.backgroundColor = t.navHover; e.currentTarget.style.color = t.navTextHover } }}
      onMouseLeave={e => { if (!on && allowed) { e.currentTarget.style.backgroundColor = "transparent"; e.currentTarget.style.color = t.navTextNormal } }}>
      <span style={{ color: on ? t.navTextActive : allowed ? t.textMuted : t.textMuted }}>
        <NavIcon d={item.d}/>
      </span>
      {!collapsed && <span className="truncate">{item.label}</span>}
      {item.badge && !collapsed && <span className="ml-auto w-2 h-2 rounded-full bg-red-500 flex-shrink-0"/>}
      {item.badge &&  collapsed && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500"/>}

      {collapsed && allowed && (
  <span className="absolute left-full ml-2 px-2.5 py-1.5 text-xs font-semibold text-white rounded-md pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 whitespace-nowrap z-50"
    style={{ backgroundColor: "#0f172a", boxShadow: "0 4px 12px rgba(0,0,0,0.4)" }}>
    {item.label}
  </span>
)}
    </button>
  )
}

// ─── Appearance Flyout ────────────────────────────────────────────────────────
const APPEARANCE_FLYOUT_CSS = `
  @keyframes apNodeIn {
    from { opacity: 0; transform: translateX(-8px) scale(0.85); }
    to   { opacity: 1; transform: translateX(0) scale(1); }
  }
  .ap-node { animation: apNodeIn 0.34s cubic-bezier(0.34,1.56,0.64,1) both; transition: background-color .15s, border-color .15s, color .15s, transform .15s; transform-origin: left center; }
  @media (prefers-reduced-motion: reduce) {
    .ap-node { animation: none !important; }
  }
`

function AppearanceFlyout({ items, active, setActive, collapsed, user, t, isDark }) {
  const [open, setOpen] = useState(false)
  const [pinned, setPinned] = useState(false)
  const [coords, setCoords] = useState({ top: 0, left: 0 })
  const [isMobile, setIsMobile] = useState(false)
  const closeTimer = useRef(null)
  const wrapRef = useRef(null)
  const triggerRef = useRef(null)

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768)
    check()
    window.addEventListener("resize", check)
    return () => window.removeEventListener("resize", check)
  }, [])

  const measure = () => {
    const el = triggerRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const cx = (r.left + r.right) / 2 || 130
    const cy = (r.top + r.bottom) / 2 || 130
    setCoords({ top: cy, left: cx })
  }

  const show = () => {
    clearTimeout(closeTimer.current)
    requestAnimationFrame(measure)
    setOpen(true)
  }
  const scheduleHide = () => {
    clearTimeout(closeTimer.current)
    closeTimer.current = setTimeout(() => { if (!pinned) setOpen(false) }, 180)
  }

  const togglePin = () => {
    measure()
    setPinned(p => {
      const next = !p
      setOpen(next)
      return next
    })
  }

  useEffect(() => {
    if (!pinned) return
    const onDocClick = e => {
      if (
        wrapRef.current && !wrapRef.current.contains(e.target) &&
        !e.target.closest?.("[data-ap-panel]")
      ) {
        setPinned(false); setOpen(false)
      }
    }
    document.addEventListener("mousedown", onDocClick)
    return () => document.removeEventListener("mousedown", onDocClick)
  }, [pinned])

  useEffect(() => {
    if (!(open || pinned)) return
    const reposition = () => measure()
    window.addEventListener("resize", reposition)
    window.addEventListener("scroll", reposition, true)
    return () => {
      window.removeEventListener("resize", reposition)
      window.removeEventListener("scroll", reposition, true)
    }
  }, [open, pinned])

  useEffect(() => () => clearTimeout(closeTimer.current), [])

  const isOpen = open || pinned

  const pillBg      = isDark ? "#3b1f30" : "#fdf2f8"
  const pillBgHover = isDark ? "#4d2840" : "#fce7f3"
  const pillBorder  = isDark ? "#6d3a55" : "#f9cee4"
  const pillBorderH = isDark ? "#9d4f78" : "#f4a9cf"
  const pillText    = isDark ? "#fbcfe8" : "#9d2463"
  const chipBg      = isDark ? "#522c43" : "#ffffff"
  const pinkAccent  = isDark ? "#f472b6" : "#db2777"

  const renderItem = (item, i, { floating }) => {
    const allowed = !user?.role || user.role !== "staff" || item.staff
    const on = active === item.label
    const delay = Math.abs(i - (items.length - 1) / 2) * 22 + i * 14
    return (
      <button
        key={item.label}
        onMouseEnter={floating ? (e => { if (allowed && !on) { e.currentTarget.style.backgroundColor = pillBgHover; e.currentTarget.style.borderColor = pillBorderH; e.currentTarget.style.color = pinkAccent } e.currentTarget.style.transform = "translateX(4px)" }) : undefined}
        onMouseLeave={floating ? (e => { if (allowed && !on) { e.currentTarget.style.backgroundColor = pillBg; e.currentTarget.style.borderColor = pillBorder; e.currentTarget.style.color = pillText } e.currentTarget.style.transform = "translateX(0)" }) : undefined}
        onClick={allowed ? () => { setActive(item.label); setPinned(false); setOpen(false) } : undefined}
        disabled={!allowed}
        title={item.label}
        className={`ap-node ${allowed ? "" : "opacity-40 cursor-not-allowed"}`}
        style={{
          animationDelay: `${delay}ms`,
          display: "flex",
          alignItems: "center",
          gap: 9,
          whiteSpace: "nowrap",
          padding: "7px 16px 7px 8px",
          borderRadius: 9999,
          backgroundColor: on ? pinkAccent : pillBg,
          color: on ? "#ffffff" : pillText,
          border: `1px solid ${on ? pinkAccent : pillBorder}`,
          boxShadow: floating ? (isDark ? "0 8px 22px rgba(0,0,0,0.55)" : "0 8px 22px rgba(157,36,99,0.22)") : "none",
          fontSize: 13,
          fontWeight: 600,
          alignSelf: floating ? "flex-start" : "stretch",
          width: floating ? undefined : "100%",
        }}
      >
        <span
          className="flex items-center justify-center rounded-full flex-shrink-0 relative"
          style={{
            width: 30, height: 30,
            backgroundColor: on ? "rgba(255,255,255,0.25)" : chipBg,
            color: on ? "#ffffff" : pinkAccent,
          }}
        >
          <NavIcon d={item.d} />
          {item.badge && (
            <span style={{ position: "absolute", top: -1, right: -1, width: 9, height: 9, borderRadius: 9999, backgroundColor: "#ef4444", border: `2px solid ${on ? pinkAccent : chipBg}` }} />
          )}
        </span>
        <span>{item.label}</span>
      </button>
    )
  }

  return (
    <div
      ref={wrapRef}
      className="relative"
      onMouseEnter={isMobile ? undefined : show}
      onMouseLeave={isMobile ? undefined : scheduleHide}
    >
      <style>{APPEARANCE_FLYOUT_CSS}</style>

      <button
        ref={triggerRef}
        onClick={togglePin}
        title={collapsed ? "Appearance" : undefined}
        className={`w-full flex items-center gap-2.5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all duration-200 relative ${collapsed ? "justify-center px-2" : "px-3"}`}
        style={{
          background: `linear-gradient(135deg, ${DG}, ${G})`,
          boxShadow: isOpen
            ? (isDark ? "0 0 0 2px rgba(74,222,128,0.45), 0 8px 20px -6px rgba(12,87,62,0.6)" : "0 0 0 2px rgba(46,139,52,0.25), 0 8px 20px -6px rgba(12,87,62,0.5)")
            : "0 2px 8px -2px rgba(12,87,62,0.45)",
          transform: isOpen ? "translateY(-1px)" : "none",
        }}
        onMouseEnter={e => { e.currentTarget.style.filter = "brightness(1.06)"; e.currentTarget.style.transform = "translateY(-1px)" }}
        onMouseLeave={e => { e.currentTarget.style.filter = "none"; if (!isOpen) e.currentTarget.style.transform = "none" }}
      >
        <span style={{ color: "#ffffff" }}>
          <NavIcon d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </span>
        {!collapsed && <span className="truncate">Appearance</span>}
        {!collapsed && (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4}
            strokeLinecap="round" strokeLinejoin="round"
            className="ml-auto transition-transform duration-200"
            style={{ transform: isOpen ? "rotate(90deg)" : "rotate(0deg)", color: "rgba(255,255,255,0.9)" }}>
            <path d="M9 5l7 7-7 7" />
          </svg>
        )}
      </button>

      {isMobile && isOpen && (
        <div
          className="mt-2 pl-3 flex flex-col gap-1.5"
          style={{ borderLeft: `2px solid ${pillBorder}`, marginLeft: 8 }}
        >
          {items.map((item, i) => renderItem(item, i, { floating: false }))}
        </div>
      )}

      {!isMobile && isOpen && createPortal(
        <>
          <div
            onMouseEnter={show}
            onMouseLeave={scheduleHide}
            style={{ position: "fixed", top: coords.top - 30, left: coords.left, width: 160, height: 60, zIndex: 2147483646 }}
          />
          <div
            data-ap-panel
            onMouseEnter={show}
            onMouseLeave={scheduleHide}
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left + 150,
              transform: "translateY(-50%)",
              zIndex: 2147483647,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            {items.map((item, i) => renderItem(item, i, { floating: true }))}
          </div>
        </>,
        document.body
      )}
    </div>
  )
}

// ─── Sidebar Content ──────────────────────────────────────────────────────────
function SidebarContent({ active, setActive, collapsed, onLogout, user }) {
  const { isDark } = useTheme()
  const t = useTokens(isDark)
  const logoFilter = isDark ? "brightness(0) invert(1)" : GREEN_FILTER
  return (
    <>
      <div className={`flex items-center gap-3 py-4 ${collapsed ? "px-3 justify-center" : "px-4"}`}
        style={{ borderBottom: `1px solid ${t.sidebarBorder}` }}>
        <img src={estingsLogo} alt="" style={{ width: collapsed ? "28px" : "40px", height: collapsed ? "28px" : "40px", objectFit: "contain", flexShrink: 0 }} />
        {!collapsed && (
          <div>
            <img src={estingsText} alt="Esting's" style={{ height: "28px", objectFit: "contain", filter: logoFilter }} />
            <p className="text-[7.5px] font-normal uppercase tracking-widest leading-tight mt-0.5"
              style={{ color: isDark ? "rgba(255,255,255,0.85)" : G, opacity: 0.75 }}>
              Flower International Inc.
            </p>
          </div>
        )}
      </div>

      <nav className="flex-1 py-2 px-2 overflow-hidden">
        <div className="space-y-0.5">
          {NAV_MAIN
            .filter(item => !user?.role || user.role !== "staff" || item.staff)
            .map(item => (
              <NavBtn key={item.label} item={item} active={active} setActive={setActive} collapsed={collapsed} user={user} />
          ))}
        </div>
        <div className="space-y-0.5 mt-3">
          <AppearanceFlyout
            items={NAV_APPEARANCE.filter(item => !user?.role || user.role !== "staff" || item.staff !== false)}
            active={active}
            setActive={setActive}
            collapsed={collapsed}
            user={user}
            t={t}
            isDark={isDark}
          />
        </div>
      </nav>

      <div className="px-2 pb-3 pt-2 space-y-0.5" style={{ borderTop: `1px solid ${t.sidebarBorder}` }}>
        <button onClick={() => setActive("Settings")}
          className={`w-full flex items-center gap-2.5 py-2 rounded-lg text-sm transition-all ${collapsed ? "justify-center px-2" : "px-3"}`}
          style={{ color: active === "Settings" ? t.navTextActive : t.navTextNormal, fontWeight: active === "Settings" ? 600 : 400, backgroundColor: active === "Settings" ? t.navActive : "transparent", borderLeft: active === "Settings" && !collapsed ? `3px solid ${t.navTextActive}` : "3px solid transparent" }}
          onMouseEnter={e => { if (active !== "Settings") { e.currentTarget.style.backgroundColor = t.navHover; e.currentTarget.style.color = t.navTextHover } }}
          onMouseLeave={e => { if (active !== "Settings") { e.currentTarget.style.backgroundColor = "transparent"; e.currentTarget.style.color = t.navTextNormal } }}>
          <span style={{ color: active === "Settings" ? t.navTextActive : t.textMuted }}>
            <NavIcon d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </span>
          {!collapsed && "Settings"}
        </button>
        <button onClick={onLogout}
          className={`w-full flex items-center gap-2.5 py-2 rounded-lg text-sm transition-all ${collapsed ? "justify-center px-2" : "px-3"}`}
          title={collapsed ? "Logout" : undefined}
          style={{ color: t.navTextNormal }}
          onMouseEnter={e => { e.currentTarget.style.backgroundColor = isDark ? "rgba(239,68,68,0.1)" : "#fef2f2"; e.currentTarget.style.color = "#f87171" }}
          onMouseLeave={e => { e.currentTarget.style.backgroundColor = "transparent"; e.currentTarget.style.color = t.navTextNormal }}>
          <svg width="17" height="17" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={{ color: t.textMuted, flexShrink: 0 }}>
            <path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
          </svg>
          {!collapsed && "Logout"}
        </button>
      </div>
    </>
  )
}

// ─── Preview Site ─────────────────────────────────────────────────────────────
function PreviewSitePanel({ onBack }) {
  const { isDark } = useTheme()
  const t = useTokens(isDark)
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5"
        style={{ background: "linear-gradient(135deg,#f0fdf4,#dcfce7)", border: "1px solid #bbf7d0" }}>
        <svg className="w-7 h-7" style={{ color: DG }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
        </svg>
      </div>
      <p className="text-base font-semibold mb-1" style={{ color: t.textPrimary }}>Preview Site</p>
      <p className="text-sm mb-6 max-w-xs" style={{ color: t.textSecondary }}>Open the customer-facing storefront in a new tab.</p>
      <div className="flex items-center gap-3">
        <button type="button"
          onClick={() => {
            // Open the storefront on this same site (works locally and when deployed) in preview
            // mode, so the admin login doesn't bounce the tab straight back to the dashboard.
            const base = ((import.meta.env.VITE_WEB_URL || "").trim() || window.location.origin).replace(/\/+$/, "")
            window.open(`${base}/?preview=true`, "_blank", "noopener,noreferrer")
          }}
          className="px-5 py-2.5 text-sm font-semibold text-white rounded-lg hover:opacity-90 transition-all flex items-center gap-2"
          style={{ background: `linear-gradient(135deg,${DG},${G})` }}>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
          Open Storefront
        </button>
        <button onClick={onBack} className="px-5 py-2.5 text-sm font-semibold rounded-lg border transition-all"
          style={{ borderColor: t.cardBorder, color: t.textSecondary }}>
          Back to Dashboard
        </button>
      </div>
    </div>
  )
}

// ─── Resizable Sidebar ────────────────────────────────────────────────────────
function ResizableSidebar({ active, setActive, onLogout, user, sidebarWidth, setSidebarWidth }) {
  const { isDark } = useTheme()
  const t = useTokens(isDark)
  const isDragging = useRef(false)
  const startX     = useRef(0)
  const startWidth = useRef(0)
  const [hovering, setHovering] = useState(false)
  const collapsed  = sidebarWidth <= SIDEBAR_MIN + 10

  const onMouseDown = useCallback(e => {
    e.preventDefault()
    isDragging.current = true; startX.current = e.clientX; startWidth.current = sidebarWidth
    document.body.style.userSelect = "none"; document.body.style.cursor = "col-resize"
    const onMouseMove = e => {
      if (!isDragging.current) return
      setSidebarWidth(Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, startWidth.current + (e.clientX - startX.current))))
    }
    const onMouseUp = () => {
      if (!isDragging.current) return
      isDragging.current = false; document.body.style.userSelect = ""; document.body.style.cursor = ""
      setSidebarWidth(w => w < SIDEBAR_SNAP_THRESHOLD ? SIDEBAR_MIN : SIDEBAR_MAX)
      window.removeEventListener("mousemove", onMouseMove); window.removeEventListener("mouseup", onMouseUp)
    }
    window.addEventListener("mousemove", onMouseMove); window.addEventListener("mouseup", onMouseUp)
  }, [sidebarWidth, setSidebarWidth])

  return (
    <aside className="hidden lg:flex flex-col flex-shrink-0 min-h-screen relative"
      style={{ width: `${sidebarWidth}px`, height: "100vh", position: "sticky", top: 0, backgroundColor: t.sidebarBg, borderRight: `1px solid ${t.sidebarBorder}`, boxShadow: "1px 0 6px rgba(0,0,0,0.05)", transition: isDragging.current ? "none" : "width 0.25s cubic-bezier(0.4,0,0.2,1)", overflow: "hidden" }}>
      <SidebarContent active={active} setActive={setActive} collapsed={collapsed} onLogout={onLogout} user={user} />
      <div onMouseDown={onMouseDown} onMouseEnter={() => setHovering(true)} onMouseLeave={() => setHovering(false)}
        style={{ position: "absolute", top: 0, right: 0, width: "6px", height: "100%", cursor: "col-resize", zIndex: 10 }}>
        <div style={{ position: "absolute", top: 0, right: 0, width: "1px", height: "100%", background: hovering ? G : t.divider, opacity: hovering ? 0.7 : 0.4, transition: "background 0.2s" }} />
      </div>
    </aside>
  )
}

// Extra keywords so the admin search detects sections by what they contain.
const ADMIN_SEARCH_KEYWORDS = {
  "Dashboard": "home overview stats summary",
  "Orders": "orders purchases walk-in pos sales checkout",
  "Products": "products catalog items flowers bouquet add product",
  "Inventory": "inventory stock materials supplies",
  "Staffs": "staff employees accounts team members",
  "Customers": "customers clients buyers users",
  "Messages": "messages chat support inbox conversations",
  "Activity Logs": "activity logs history audit trail",
  "Transactions": "transactions payments sales revenue receipts",
  "Delivery": "delivery riders vehicles dispatch shipping",
  "Hero Section": "hero banner homepage landing",
  "Advertisements": "ads advertisements promo banners",
  "Promotions": "promotions discounts vouchers deals",
  "Featured Products": "featured products highlights",
  "FAQ": "faq questions help answers",
  "Legal": "legal terms privacy policy",
  "Preview Site": "preview site view storefront",
  "Campaigns": "campaigns marketing seasonal",
  "Mobile Feed": "mobile feed app posts banners",
};

// Functional admin top-nav search: suggests sections and jumps to them.
function AdminSearch({ user, onGo, t }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onDoc = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const role = user?.role;
  const candidates = [
    ...NAV_MAIN.filter(i => !role || role !== "staff" || i.staff),
    ...NAV_APPEARANCE.filter(i => !role || role !== "staff" || i.staff !== false),
  ].map(i => ({ label: i.label, keywords: ADMIN_SEARCH_KEYWORDS[i.label] || "" }));

  const query = q.trim().toLowerCase();
  const tokens = query.split(/\s+/).filter(Boolean);
  const results = query
    ? candidates
        .map(c => {
          const hay = `${c.label} ${c.keywords}`.toLowerCase();
          const matches = tokens.every(tk => hay.includes(tk));
          const label = c.label.toLowerCase();
          let score = 0;
          if (label === query) score = 4;
          else if (label.startsWith(query)) score = 3;
          else if (label.includes(query)) score = 2;
          else if (matches) score = 1;
          return { c, matches, score };
        })
        .filter(r => r.matches)
        .sort((a, b) => b.score - a.score)
        .map(r => r.c)
    : [];

  const go = (label) => { onGo(label); setOpen(false); setQ(""); };

  return (
    <div className="relative hidden sm:block" ref={ref}>
      <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: t.textMuted }}
        fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m21 21-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607Z"/>
      </svg>
      <input
        value={q}
        onChange={e => { setQ(e.target.value); setOpen(true); }}
        onFocus={e => { setOpen(true); e.target.style.width = "220px"; e.target.style.borderColor = G; e.target.style.boxShadow = `0 0 0 2px rgba(46,139,52,0.15)`; e.target.style.backgroundColor = t.surfaceBg }}
        onBlur={e => { e.target.style.width = "180px"; e.target.style.borderColor = t.inputBorder; e.target.style.boxShadow = "none"; e.target.style.backgroundColor = t.inputBg }}
        onKeyDown={e => { if (e.key === "Enter" && results[0]) go(results[0].label); if (e.key === "Escape") setOpen(false); }}
        placeholder="Search pages..."
        className="pl-9 pr-4 py-1.5 text-sm rounded-lg outline-none transition-all"
        style={{ width: "180px", border: `1px solid ${t.inputBorder}`, backgroundColor: t.inputBg, color: t.textPrimary }}
      />
      {open && query && (
        <div className="absolute right-0 mt-2 w-64 rounded-xl shadow-xl overflow-hidden" style={{ zIndex: 200, backgroundColor: t.surfaceBg, border: `1px solid ${t.cardBorder}` }}>
          {results.length ? (
            <div className="max-h-72 overflow-y-auto py-1">
              {results.map(c => (
                <button key={c.label} onMouseDown={() => go(c.label)}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-left transition-colors"
                  onMouseEnter={e => e.currentTarget.style.backgroundColor = t.hoverBg || (t.inputBg)}
                  onMouseLeave={e => e.currentTarget.style.backgroundColor = "transparent"}>
                  <span className="flex items-center justify-center w-7 h-7 rounded-lg flex-shrink-0" style={{ backgroundColor: "rgba(46,139,52,0.12)", color: G }}>
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7"/></svg>
                  </span>
                  <span className="text-sm font-medium" style={{ color: t.textPrimary }}>{c.label}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="px-4 py-5 text-center">
              <p className="text-sm font-semibold" style={{ color: t.textPrimary }}>No results found</p>
              <p className="text-xs mt-0.5" style={{ color: t.textMuted }}>We couldn't find a page matching “{q}”.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main Shell ───────────────────────────────────────────────────────────────
export default function AdminDashboard({ onNavigate }) {
  const { user, logout } = useAuth()
  const { isDark } = useTheme()
  const t = useTokens(isDark)

  const [active,        setActive]        = useState(() => {
    const params = new URLSearchParams(window.location.search)
    const section = String(params.get("section") || params.get("admin_section") || "").toLowerCase()
    return section === "orders" || params.has("pos_payment") ? "Orders" : "Dashboard"
  })
  const [overlay,       setOverlay]       = useState(null)
  const [visitedPanels, setVisitedPanels] = useState(() => new Set([active]))
  const [sidebarWidth, setSidebarWidth] = useState(SIDEBAR_MAX)
  const [mobileOpen,    setMobileOpen]   = useState(false)
  const [notifOpen,     setNotifOpen]    = useState(false)
  const [userOpen,      setUserOpen]     = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loadingNotifs, setLoadingNotifs] = useState(false)
  const notifRef = useRef(null)
  const userRef  = useRef(null)

  const loadNotifications = useCallback(async () => {
    setLoadingNotifs(true)
    try {
      const [list, count] = await Promise.all([
        api.getNotifications(),
        api.getUnreadNotificationCount(),
      ])
      setNotifications(Array.isArray(list) ? list : [])
      setUnreadCount(typeof count?.unread_count === 'number' ? count.unread_count : 0)

      if ((Array.isArray(list) ? list : []).length === 0) {
        try {
          await api.seedNotifications()
          const [seededList, seededCount] = await Promise.all([
            api.getNotifications(),
            api.getUnreadNotificationCount(),
          ])
          setNotifications(Array.isArray(seededList) ? seededList : [])
          setUnreadCount(typeof seededCount?.unread_count === 'number' ? seededCount.unread_count : 0)
        } catch (seedError) {
          console.error('Failed to seed notifications', seedError)
        }
      }
    } catch (e) {
      console.error('Failed to load notifications', e)
    } finally {
      setLoadingNotifs(false)
    }
  }, [])

  useEffect(() => {
    loadNotifications()
  }, [loadNotifications])

  // ── Live alerts: poll for new notifications and pop a toast + chime ──
  const [alerts, setAlerts] = useState([])
  const seenNotifIds = useRef(null)
  const alertTimers = useRef({})

  const dismissAlert = useCallback(id => {
    setAlerts(prev => prev.filter(a => a.id !== id))
    clearTimeout(alertTimers.current[id])
    delete alertTimers.current[id]
  }, [])

  const pollNotifications = useCallback(async () => {
    try {
      const [list, count] = await Promise.all([
        api.getNotifications(),
        api.getUnreadNotificationCount(),
      ])
      const items = Array.isArray(list) ? list : []
      setNotifications(items)
      setUnreadCount(typeof count?.unread_count === "number" ? count.unread_count : 0)

      if (!seenNotifIds.current) {
        // First pass only records what is already there, so old items never pop up.
        seenNotifIds.current = new Set(items.map(n => n.id))
        return
      }
      const fresh = items.filter(n => !seenNotifIds.current.has(n.id))
      fresh.forEach(n => seenNotifIds.current.add(n.id))
      const alertable = fresh.filter(n => !n.is_read && alertTarget(n.type))
      if (!alertable.length) return

      setAlerts(prev => [...alertable, ...prev.filter(p => !alertable.some(a => a.id === p.id))].slice(0, 4))
      alertable.forEach(n => {
        if (n.type !== "chat_urgent") {
          alertTimers.current[n.id] = setTimeout(() => dismissAlert(n.id), 15000)
        }
      })
      playAlertChime(alertable.some(n => n.type === "chat_urgent"))
    } catch {
      // Network hiccups are fine: the next poll catches up.
    }
  }, [dismissAlert])

  useEffect(() => {
    const first = setTimeout(pollNotifications, 1500)
    const timer = setInterval(pollNotifications, 15000)
    const onFocus = () => pollNotifications()
    window.addEventListener("focus", onFocus)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
      window.removeEventListener("focus", onFocus)
      Object.values(alertTimers.current).forEach(clearTimeout)
    }
  }, [pollNotifications])

  // Urgent "talk to someone now" requests arrive over the chat socket instantly.
  useEffect(() => {
    const token = user?.token || localStorage.getItem("access_token")
    if (!token) return
    let adminId = user?.id || user?.userId || user?._id
    if (!adminId) {
      try {
        const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")
        const payload = JSON.parse(window.atob(base64))
        adminId = payload.sub || payload.id
      } catch { return }
    }
    if (!adminId) return
    let socket
    try { socket = new WebSocket(chatWsUrl(adminId, token)) } catch { return }
    socket.onmessage = event => {
      try {
        const data = JSON.parse(event.data)
        if (data?.type === "urgent_request") pollNotifications()
      } catch { /* ignore */ }
    }
    return () => { try { socket.close() } catch { /* ignore */ } }
  }, [user, pollNotifications])

  // Show pending alerts in the browser tab title.
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\)\s*/, "")
    document.title = alerts.length ? `(${alerts.length}) ${base}` : base
  }, [alerts.length])

  const openAlert = useCallback(async alert => {
    dismissAlert(alert.id)
    const panel = alertTarget(alert.type)
    if (panel) { setActive(panel); setOverlay(null) }
    if (!alert.is_read) {
      try {
        await api.markNotificationRead(alert.id)
        setNotifications(prev => prev.map(n => n.id === alert.id ? { ...n, is_read: true } : n))
        setUnreadCount(c => Math.max(0, c - 1))
      } catch { /* ignore */ }
    }
  }, [dismissAlert])

  const handleMarkAllNotificationsRead = useCallback(async () => {
    await api.markAllNotificationsRead()
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
    setUnreadCount(0)
  }, [])

  const handleLogout  = () => { logout(); onNavigate("login") }
  const toggleSidebar = () => {
    if (window.innerWidth >= 1024) setSidebarWidth(w => w > SIDEBAR_MIN + 10 ? SIDEBAR_MIN : SIDEBAR_MAX)
    else setMobileOpen(p => !p)
  }

  useEffect(() => {
    const handler = e => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false)
      if (userRef.current  && !userRef.current.contains(e.target))  setUserOpen(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])

  const goTo = panel => { setActive(panel); setOverlay(null); setUserOpen(false); setNotifOpen(false) }

  useEffect(() => {
    setVisitedPanels(prev => {
      if (prev.has(active)) return prev
      const next = new Set(prev)
      next.add(active)
      return next
    })
  }, [active])

  const renderPanel = (panel) => {
    switch (panel) {
      case "Dashboard":         return <DashboardPanel user={user} onNavigate={goTo} />
      case "Orders":            return <AdminOrders />
      case "Products":          return <AdminProducts onNavigate={goTo} />
      case "Inventory":         return <AdminInventory />
      case "Staffs":            return <AdminStaff />
      case "Customers":         return <AdminCustomers onNavigate={onNavigate} />
      case "Messages":          return <AdminChat />
      case "Activity Logs":     return <AdminActivityLogs />
      case "Transactions":      return <AdminTransactions />
      case "Delivery":          return <AdminDelivery />
      case "Settings":          return <AdminSettings />
      case "Hero Section":      return <AdminHero />
      case "Advertisements":    return <AdminAdvertisements />
      case "Promotions":        return <AdminPromotions />
      case "Featured Products": return <AdminFeaturedProducts />
      case "FAQ":               return <AdminFAQ />
      case "Legal":             return <AdminLegal />
      case "Campaigns":         return <AdminCampaigns />
      case "Mobile Feed":       return <AdminMobileFeed />
      case "Preview Site":      return <PreviewSitePanel onBack={() => goTo("Dashboard")} />
      default:                  return <ComingSoon label={panel} />
    }
  }

  const renderMain = () => {
    if (overlay === "profile") return <MyProfilePanel user={user} onBack={() => setOverlay(null)} onOpenSettings={() => goTo("Settings")} />
    if (overlay === "notifications") return <NotificationsPage notifications={notifications} onBack={() => setOverlay(null)} onMarkAllRead={handleMarkAllNotificationsRead} />

    return Array.from(visitedPanels).map(panel => (
      <section key={panel} style={{ display: panel === active ? "block" : "none" }}>
        {renderPanel(panel)}
      </section>
    ))
  }


  return (
    <div className="h-screen flex overflow-hidden" style={{ backgroundColor: t.pageBg }}>
      <AdminAlertStack alerts={alerts} onOpen={openAlert} onDismiss={dismissAlert} t={t} isDark={isDark} />

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" style={{ backgroundColor: t.overlayBg, backdropFilter: "blur(2px)" }}
          onClick={() => setMobileOpen(false)} />
      )}

      {/* Mobile sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-60 flex flex-col transition-transform duration-300 lg:hidden ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}
        style={{ backgroundColor: t.sidebarBg, boxShadow: "4px 0 24px rgba(0,0,0,0.2)" }}>
        <SidebarContent active={active} setActive={l => { goTo(l); setMobileOpen(false) }} collapsed={false} onLogout={handleLogout} user={user} />
      </aside>

      <ResizableSidebar active={active} setActive={goTo} onLogout={handleLogout} user={user} sidebarWidth={sidebarWidth} setSidebarWidth={setSidebarWidth} />

      <div className="flex-1 flex flex-col min-h-0 min-w-0">

        {/* ─── Topbar ─── */}
        <header className="flex-shrink-0 flex items-center px-4 lg:px-6"
          style={{
            height: "56px",
            gap: "8px",                                    // base gap between groups
            backgroundColor: t.surfaceBg,
            borderBottom: `1px solid ${t.cardBorder}`,
            boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
          }}>

          {/* Hamburger */}
          <IconBtn onClick={toggleSidebar} t={t} title="Toggle sidebar">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16"/>
            </svg>
          </IconBtn>

          {/* Greeting */}
          <p className="text-sm flex-shrink-0 hidden sm:block" style={{ color: t.textSecondary, marginLeft: "4px" }}>
            Good day, <span className="font-semibold" style={{ color: t.textPrimary }}>{user?.firstName || "Administrator"}!</span>
          </p>

          <div className="flex-1" />

          {/* ── Right-side controls — wider gaps ── */}
          <div className="flex items-center" style={{ gap: "10px" }}>

            {/* Search */}
            <AdminSearch user={user} onGo={goTo} t={t} />

            {/* Divider */}
            <div className="hidden sm:block w-px h-5" style={{ backgroundColor: t.divider }} />

            {/* Dark mode toggle */}
            <DarkModeToggle />

             {/* Notification bell */}
             <div className="relative" ref={notifRef}>
               <IconBtn
                 onClick={() => { setNotifOpen(p => !p); setUserOpen(false) }}
                 active={notifOpen}
                 badge={unreadCount > 0}
                 title="Notifications"
                 t={t}
               >
                 <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                   <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
                 </svg>
               </IconBtn>
               {notifOpen && (
                 <NotificationPanel
                   notifications={notifications}
                   unreadCount={unreadCount}
                   loading={loadingNotifs}
                   onMarkAllRead={handleMarkAllNotificationsRead}
                   onViewAll={() => { setOverlay("notifications"); setNotifOpen(false) }}
                   onNotificationClick={async (notification) => {
                     if (!notification.is_read) {
                       await api.markNotificationRead(notification.id)
                       setNotifications(prev => prev.map(n => n.id === notification.id ? { ...n, is_read: true } : n))
                       setUnreadCount(c => Math.max(0, c - 1))
                     }
                     setOverlay("notifications")
                     setNotifOpen(false)
                   }}
                 />
               )}
             </div>

            {/* Divider */}
            <div className="hidden sm:block w-px h-5" style={{ backgroundColor: t.divider }} />

            {/* User menu */}
            <div className="relative" ref={userRef}>
              <button
                onClick={() => { setUserOpen(p => !p); setNotifOpen(false) }}
                className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-xl transition-all"
                style={{
                  border: `1px solid ${userOpen ? t.cardBorder : "transparent"}`,
                  backgroundColor: userOpen ? t.hoverBg : "transparent",
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = t.cardBorder; e.currentTarget.style.backgroundColor = t.hoverBg }}
                onMouseLeave={e => { if (!userOpen) { e.currentTarget.style.borderColor = "transparent"; e.currentTarget.style.backgroundColor = "transparent" } }}
              >
                {/* Profile Image / Initials */}
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0 overflow-hidden"
                  style={{ background: `linear-gradient(135deg,${DG},${G})` }}>
                  {user?.profilePictureUrl ? (
                    <img src={user.profilePictureUrl} alt="User" className="w-full h-full object-cover" />
                  ) : (
                    user?.firstName?.[0] || "A"
                  )}
                </div>
                
                <div className="hidden sm:block text-left">
                  <p className="text-[10px] leading-none" style={{ color: t.textMuted }}>Logged in as</p>
                  <p className="text-xs font-semibold leading-tight mt-0.5" style={{ color: t.textPrimary }}>
                    {user?.firstName || "Administrator"}
                  </p>
                </div>
                <svg className="w-3.5 h-3.5 hidden sm:block" style={{ color: t.textMuted }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="m19.5 8.25-7.5 7.5-7.5-7.5"/>
                </svg>
              </button>
              {userOpen && (
                <UserDropdown user={user} onLogout={handleLogout}
                  onProfile={() => { setOverlay("profile"); setUserOpen(false) }}
                  onSettings={() => goTo("Settings")} />
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 min-h-0 p-4 lg:p-6 overflow-y-auto">
          {renderMain()}
        </main>
      </div>
    </div>
  )
}
