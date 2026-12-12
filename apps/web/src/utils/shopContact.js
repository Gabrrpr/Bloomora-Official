// The shop's Viber line, used wherever we point customers to a person.
export const VIBER_DISPLAY = "0918 902 2401"
export const VIBER_INTL = "+639189022401"
export const VIBER_URL = `viber://chat?number=${encodeURIComponent(VIBER_INTL)}`

// Opens the site chat widget, optionally with a message already typed in.
export function openSiteChat(prefill) {
  window.dispatchEvent(new CustomEvent("bloomora:open-chat", { detail: prefill ? { prefill } : {} }))
}

// Shown wherever Make it Personal is switched off in the admin.
export const CUSTOMIZATION_SOON_TEXT =
  `Online customization is coming soon. We still make custom bouquets: message us here on the website, or on Viber at ${VIBER_DISPLAY}, where we reply fastest.`
export const CUSTOM_BOUQUET_PREFILL = "Hi! I'd like to order a custom bouquet."
