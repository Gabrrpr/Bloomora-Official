import LegalLayout from "../../components/LegalLayout"
import { ORDERING_KEY, DEFAULT_ORDERING } from "../../config/legalContent"

// Copy is editable in Admin > Legal; the layout is shared by all four policies.
export default function OrderingAndFulfillment({ onNavigate, onBack }) {
  return (
    <LegalLayout
      storageKey={ORDERING_KEY}
      fallback={DEFAULT_ORDERING}
      currentPage="ordering-fulfillment"
      onNavigate={onNavigate}
      onBack={onBack}
    />
  )
}
