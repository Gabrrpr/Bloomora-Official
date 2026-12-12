import LegalLayout from "../../components/LegalLayout"
import { COOKIE_KEY, DEFAULT_COOKIE } from "../../config/legalContent"

// Copy is editable in Admin > Legal; the layout is shared by all four policies.
export default function CookiePolicy({ onNavigate, onBack }) {
  return (
    <LegalLayout
      storageKey={COOKIE_KEY}
      fallback={DEFAULT_COOKIE}
      currentPage="cookie-policy"
      onNavigate={onNavigate}
      onBack={onBack}
    />
  )
}
