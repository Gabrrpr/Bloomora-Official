// Shrinks a chosen photo to a small JPEG before upload, so phone photos of any
// size work and the server always receives a format it accepts (JPG, PNG, WEBP).
export async function prepareAvatarFile(file, max = 800) {
  if (!file || !String(file.type || "").startsWith("image/")) {
    throw new Error("Please choose a photo (JPG, PNG or WEBP).")
  }
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error("We couldn't open that photo. Please choose a JPG or PNG."))
      el.src = url
    })
    const scale = Math.min(1, max / Math.max(img.naturalWidth || 1, img.naturalHeight || 1))
    const w = Math.max(1, Math.round(img.naturalWidth * scale))
    const h = Math.max(1, Math.round(img.naturalHeight * scale))
    const canvas = document.createElement("canvas")
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext("2d")
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(img, 0, 0, w, h)
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.88))
    if (!blob) throw new Error("We couldn't prepare that photo. Please try another one.")
    return new File([blob], "avatar.jpg", { type: "image/jpeg" })
  } finally {
    URL.revokeObjectURL(url)
  }
}
