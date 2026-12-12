import { useState, useEffect, useRef, useCallback } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { CurrencyProvider } from "./context/CuurencyContext";
import { ThemeProvider, useTheme } from "./context/ThemeContext";
import { BranchProvider } from "./context/BranchContext";

import { api } from "./services/api";
import Navbar from "./components/Navbar";
import Home from "./pages/customer/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import TermsAndConditions from "./pages/customer/TermsAndConditions";
import DataPrivacyPolicy from "./pages/customer/DataPrivacyPolicy";
import OrderingAndFulfillment from "./pages/customer/OrderingAndFulfillment";
import CookiePolicy from "./pages/customer/CookiePolicy";
import AdminDashboard from "./pages/admin/AdminDashboard";
import ActivateStaff from "./pages/admin/ActivateStaff";
import Cart from "./pages/customer/Cart";
import Checkout from "./pages/customer/Checkout";
import Confirmation from "./pages/Confirmation";
import AccountPage from "./pages/customer/AccountPage";
import Orders from "./pages/customer/Orders";
import Wishlist from "./pages/customer/Wishlist";
import Settings from "./pages/customer/Settings";
import AboutUs from "./pages/customer/AboutUs";
import ContactUs from "./pages/customer/ContactUs";
import Shop from "./pages/customer/Shop";
import MakeItPersonal from "./pages/customer/MakeItPersonal";
import MixAndMatch from "./pages/customer/MixAndMatch";
import DescribeArrangement from "./pages/customer/DescribeArrangement";
import FAQ from "./pages/customer/FAQ";
import AIGalleryPage from "./pages/customer/AIGalleryPage";
import ChatWidget from "./components/ChatWidget";
import PageReveal from "./components/PageReveal.jsx";
import CookieConsent from "./components/CookieConsent";
import AdPopup from "./components/AdPopup";
import TestingDisclaimerBanner, { TESTING_DISCLAIMER_SESSION_KEY } from "./components/TestingDisclaimerBanner";
import { FlowerMark } from "./components/FlowerLoader";
import WorldClock from "./pages/customer/WorldClock";
import WriteReviewPage from "./pages/customer/WriteReviewPage";
import Profile from "./pages/customer/Profile";
import OAuthCallback from "./context/OAuthCallback";


const DARK_CSS = `
  [data-theme="dark"] body { background: #0f172a; color: #e5e7eb; }
  [data-theme="dark"] .bg-white { background-color: #1e293b !important; }
  [data-theme="dark"] .bg-gray-50 { background-color: #162032 !important; }
  [data-theme="dark"] .min-h-screen { background-color: #0f172a !important; }
`;

const AUTH_PAGES = ["login", "register", "forgot-password", "terms", "activate-staff"];
const POLICY_PAGES = ["terms", "privacy", "cookie-policy", "ordering-fulfillment"];
const isPreview = new URLSearchParams(window.location.search).get("preview") === "true";

function AppContent() {
  const { user, loading } = useAuth();
  const { forceMode, clearForce } = useTheme();

  // 1. ALL HOOKS
  const [page, setPage] = useState(() => {
    const path = window.location.pathname;
    const hasCode = new URLSearchParams(window.location.search).has("code");
    
    if (path.includes("/oauth/callback") && hasCode) return "oauth-callback";
    if (path.includes("activate-staff")) return "activate-staff";
    if (path.includes("/confirmation")) return "confirmation";
    if (path.includes("/login")) return "login";
    if (path.includes("/register")) return "register";
    if (path.includes("/staff") || path.includes("/admin")) return "admin";
    
    return "home";
  });
  
  const [cartCount, setCartCount] = useState(0);
  // The page someone was on before opening the policies, so "Back" leaves the
  // policies even after hopping between several of them.
  const policyReturnRef = useRef("home");
  const pageRef = useRef(page);
  pageRef.current = page;
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [activeShopCategory, setActiveShopCategory] = useState("All");
  // null until the admin setting arrives, so the home page never flashes the
  // customization promo when the feature is switched off. Cached per tab.
  const [isCustomizationEnabled, setIsCustomizationEnabled] = useState(() => {
    const cached = sessionStorage.getItem("bloomora_customization_enabled");
    return cached === null ? null : cached === "1";
  });
  const [showCookieConsent, setShowCookieConsent] = useState(false);
  const [showAdPopup, setShowAdPopup] = useState(false);
  const [activeAdId, setActiveAdId] = useState("1");
  const [activeAdvertisement, setActiveAdvertisement] = useState(null);
  const [authTransition, setAuthTransition] = useState(null);
  // "Still in testing" notice, shown once per visit before the other popups.
  const [showTestingDisclaimer, setShowTestingDisclaimer] = useState(() =>
    !sessionStorage.getItem(TESTING_DISCLAIMER_SESSION_KEY)
  );
  const handleAcceptTestingDisclaimer = useCallback(() => {
    sessionStorage.setItem(TESTING_DISCLAIMER_SESSION_KEY, "1");
    setShowTestingDisclaimer(false);
  }, []);

  useEffect(() => {
    const handleAuthTransition = (event) => {
      const type = event.detail?.type || "auth"
      setAuthTransition(type)
      window.clearTimeout(window.__bloomoraAuthTransitionTimer)
      window.__bloomoraAuthTransitionTimer = window.setTimeout(() => setAuthTransition(null), 900)
    }
    window.addEventListener("bloomora:auth-transition", handleAuthTransition)
    return () => {
      window.removeEventListener("bloomora:auth-transition", handleAuthTransition)
      window.clearTimeout(window.__bloomoraAuthTransitionTimer)
    }
  }, [])

  useEffect(() => {
    api.getActiveAdvertisement()
      .then(data => {
        if (data.advertisement && !sessionStorage.getItem("bloomora_ad_seen")) {
          setActiveAdvertisement(data.advertisement)
          setActiveAdId(data.advertisement.id)
          setShowAdPopup(true)
        }
      })
      .catch(() => {})
  }, [])

  const handleCloseAd = () => {
    sessionStorage.setItem("bloomora_ad_seen", "1")
    setShowAdPopup(false)
  }

  useEffect(() => {
    const fetchGlobalSettings = async () => {
      try {
        const data = await api.isCustomizationEnabled();
        const enabled = data?.enabled !== false;
        sessionStorage.setItem("bloomora_customization_enabled", enabled ? "1" : "0");
        setIsCustomizationEnabled(enabled);
      } catch (err) {
        console.error("Failed to fetch AI Customization setting:", err);
        setIsCustomizationEnabled(prev => (prev === null ? true : prev));
      }
    };
    fetchGlobalSettings();

    const handleToggled = () => fetchGlobalSettings();
    window.addEventListener("customization-toggled", handleToggled);
    return () => window.removeEventListener("customization-toggled", handleToggled);
  }, []);

  useEffect(() => {
    const handleLocationChange = () => {
      const path = window.location.pathname;
      const hasCode = new URLSearchParams(window.location.search).has("code");
      if (path.includes("/oauth/callback") && hasCode) setPage("oauth-callback");
      else if (path.includes("/staff") || path.includes("admin")) {
        setPage("admin");
      } else if (path.includes("activate-staff")) setPage("activate-staff");
      else if (path.includes("/confirmation")) setPage("confirmation");
      else if (path === "/" || path === "") setPage("home");
      else {
        // Browser back/forward into or out of a policy page.
        const name = path.replace(/^\/+|\/+$/g, "");
        if (POLICY_PAGES.includes(name)) setPage(name);
        else if (POLICY_PAGES.includes(pageRef.current) && name) setPage(name);
      }
    };
    window.addEventListener("popstate", handleLocationChange);
    return () => window.removeEventListener("popstate", handleLocationChange);
  }, []);

  // 🚀 THE FIX: Role-based routing lock
  useEffect(() => {
    if (loading || isPreview || page === "activate-staff") return; 

    const safeRole = user?.role?.toLowerCase()?.trim();
    const isAdminOrStaff = safeRole === "admin" || safeRole === "staff";

    // 1. If an Admin/Staff logs in, force them to the dashboard
    if (user && isAdminOrStaff) {
      if (page !== "admin") {
        setPage("admin");
        window.history.pushState({}, "", "/admin");
      }
    }

    // 2. 🛡️ SECURITY: If someone tries to access the admin page but IS NOT an admin, kick them out
    if (page === "admin" && !isAdminOrStaff) {
      console.warn("Access Denied: You do not have admin privileges.");

      // If they aren't logged in at all, send them to login.
      // If they are logged in as a customer, send them home.
      const redirectPage = user ? "home" : "login";
      setPage(redirectPage);
      window.history.pushState({}, "", redirectPage === "home" ? "/" : `/${redirectPage}`);
    }
  }, [user, page, loading]);

  const navigate = (to, passedData = null) => {
    if (to === "shop") setActiveShopCategory(passedData || "All");
    if ((to === "orders" || to === "write-review") && passedData) setSelectedOrderId(passedData);

    // Smooth flower-loader transition when entering the auth pages from elsewhere.
    if ((to === "login" || to === "register") && page !== to) {
      window.dispatchEvent(new CustomEvent("bloomora:auth-transition", { detail: { type: "auth" } }));
    }

    if (POLICY_PAGES.includes(to) && !POLICY_PAGES.includes(page)) {
      policyReturnRef.current = page === "oauth-callback" ? "home" : page;
    }
    setPage(to);

    // 🚀 THE FIX: Force the browser address bar to update so refreshes work perfectly
    const newUrl = (to === "home" ? "/" : `/${to}`) + (isPreview ? "?preview=true" : "");
    window.history.pushState({}, "", newUrl);
    
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const leavePolicies = () => {
    const back = policyReturnRef.current || "home";
    navigate(back, back === "shop" ? activeShopCategory : null);
  };

  // 2. LOADING GUARD
  const protectedPages = ["admin", "profile", "checkout", "account", "orders"];
  const isProtectedPage = protectedPages.includes(page);

  if (loading && isProtectedPage) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-500 font-medium">Loading your profile...</p>
      </div>
    );
  }

  // 3. RENDER CONTENT
  const renderContent = () => {
    // 🚀 CRITICAL FIX: Return early for Admin/Staff so they don't get the customer Navbar!
    // (Not in preview mode: there an admin browses the storefront like a customer.)
    if (page === "admin" && !isPreview) {
      return <AdminDashboard onNavigate={navigate} />;
    }

    // Early return for auth pages so they don't get the customer Navbar either
    if (AUTH_PAGES.includes(page)) {
      if (page === "login") return <Login onNavigate={navigate} />;
      if (page === "register") return <Register onNavigate={navigate} />;
      if (page === "forgot-password") return <ForgotPassword onNavigate={navigate} />;
      if (page === "terms") return <TermsAndConditions onNavigate={navigate} onBack={leavePolicies} />;
      if (page === "activate-staff") return <ActivateStaff onNavigate={navigate} />;
    }

    // Standalone legal pages (their own back bar, no customer navbar) — like Terms.
    if (page === "privacy") return <DataPrivacyPolicy onNavigate={navigate} onBack={leavePolicies} />;
    if (page === "ordering-fulfillment") return <OrderingAndFulfillment onNavigate={navigate} onBack={leavePolicies} />;
    if (page === "cookie-policy") return <CookiePolicy onNavigate={navigate} onBack={leavePolicies} />;

    return (
      <>
        {/* Customer UI gets the Navbar */}
        <Navbar cartCount={cartCount} setCartCount={setCartCount} onNavigate={navigate} isCustomizationEnabled={isCustomizationEnabled !== false} />
        <PageReveal key={page}>
        {(() => {
          switch (page) {
            case "oauth-callback": return <OAuthCallback onNavigate={navigate} />;
            case "home": return <Home onNavigate={navigate} isCustomizationEnabled={isCustomizationEnabled} />;
            case "shop": return <Shop onNavigate={navigate} initialCategory={activeShopCategory} />;
            case "about": return <AboutUs onNavigate={navigate} />;
            case "contact": return <ContactUs onNavigate={navigate} />;
            case "faq": return <FAQ onNavigate={navigate} />;
            case "world-clock": return <WorldClock onNavigate={navigate} />;

            case "make-it-personal": return <MakeItPersonal onNavigate={navigate} />;
            case "mix-and-match": return <MixAndMatch onNavigate={navigate} />;
            case "describe-arrangement": return <DescribeArrangement onNavigate={navigate} />;
            case "ai-gallery": return <AIGalleryPage onNavigate={navigate} />;

            case "cart": return <Cart onNavigate={navigate} cartCount={cartCount} setCartCount={setCartCount} />;
            case "checkout": return <Checkout onNavigate={navigate} />;
            case "confirmation": return <Confirmation onNavigate={navigate} />;
            case "write-review": return <WriteReviewPage onNavigate={navigate} orderId={selectedOrderId} />;

            case "account": return <AccountPage onNavigate={navigate} />;
            case "orders": return <Orders onNavigate={navigate} selectedOrderId={selectedOrderId} />;
            case "wishlist": return <Wishlist onNavigate={navigate} />;
            case "settings": return <Settings onNavigate={navigate} />;
            case "profile": return <Profile onNavigate={navigate} />;

            default: return <Home onNavigate={navigate} isCustomizationEnabled={isCustomizationEnabled} />;
          }
        })()}
        </PageReveal>
        <ChatWidget />
      </>
    );
  };

  return (
    <>
      <style>{`
        @keyframes authOverlayFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .auth-overlay-enter {
          animation: authOverlayFadeIn 0.35s ease-out both;
        }
      `}</style>
      {authTransition && (
        <div
          className={`fixed inset-0 z-[99999] flex items-center justify-center bg-white/95 auth-overlay-enter`}
        >
          <div className="flex flex-col items-center gap-3">
            <FlowerMark size={96} />
            <p className="text-sm font-semibold" style={{ color: "#0C573E" }}>
              {authTransition === "logout" ? "Signing you out..." : "Just a moment..."}
            </p>
          </div>
        </div>
      )}
      {renderContent()}
      {isPreview && (
        <div className="fixed bottom-4 left-4 z-[9999] flex items-center gap-3 rounded-full px-4 py-2 text-xs font-semibold text-white shadow-lg"
          style={{ backgroundColor: "#0C573E" }}>
          <span>Admin preview</span>
          <a href="/admin" className="underline underline-offset-2 opacity-90 hover:opacity-100">Back to dashboard</a>
        </div>
      )}
      {!AUTH_PAGES.includes(page) && page !== "admin" && !isPreview && showTestingDisclaimer && (
        <TestingDisclaimerBanner modal onAccept={handleAcceptTestingDisclaimer} />
      )}
      {!AUTH_PAGES.includes(page) && page !== "admin" && !isPreview && !showTestingDisclaimer && (
        <>
          {showCookieConsent && <CookieConsent onAccept={handleAcceptCookies} />}
          {showAdPopup && <AdPopup advertisement={activeAdvertisement} adId={activeAdId} onClose={handleCloseAd} />}
        </>
      )}
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <CurrencyProvider>
          <BranchProvider>
            <AppContent />
          </BranchProvider>
        </CurrencyProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
