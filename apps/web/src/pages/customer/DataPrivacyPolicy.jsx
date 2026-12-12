import LegalLayout from "../../components/LegalLayout"
import { PRIVACY_KEY, DEFAULT_PRIVACY } from "../../config/legalContent"

// Copy is editable in Admin > Legal; the layout is shared by all four policies.
export default function DataPrivacyPolicy({ onNavigate, onBack }) {
  return (
    <LegalLayout
      storageKey={PRIVACY_KEY}
      fallback={DEFAULT_PRIVACY}
      currentPage="privacy"
      onNavigate={onNavigate}
      onBack={onBack}
    />
  )
}
