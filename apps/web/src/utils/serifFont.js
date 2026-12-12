// Serif display font used by the info pages' headers and the About Us page.
export const SERIF_FONT = "'Fraunces', Georgia, 'Times New Roman', serif"

const HREF = "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,400;1,9..144,500&display=swap"

// Adds the font stylesheet to <head> the first time a page needs it.
export function loadSerifFont() {
  if (typeof document === "undefined" || document.getElementById("font-fraunces")) return
  const link = document.createElement("link")
  link.id = "font-fraunces"
  link.rel = "stylesheet"
  link.href = HREF
  document.head.appendChild(link)
}
