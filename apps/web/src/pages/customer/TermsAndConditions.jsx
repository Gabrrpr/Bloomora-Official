import LegalLayout from "../../components/LegalLayout"
import { TERMS_KEY, DEFAULT_TERMS } from "../../config/legalContent"

// Copy is editable in Admin > Legal; the layout is shared by all four policies.
export default function TermsAndConditions({ onNavigate, onBack }) {
  return (
    <LegalLayout
      storageKey={TERMS_KEY}
      fallback={DEFAULT_TERMS}
      currentPage="terms"
      onNavigate={onNavigate}
      onBack={onBack}
    />
  )
}
