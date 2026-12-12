// Delivery fee by area, mirroring delivery_fee_for_address in
// apps/backend/app/api/v1/routes/commerce.py. The server always recalculates
// the fee when an order is placed; this only shows the customer the same number.

export function normalizeAreaName(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ")
}

// Returns { fee, area }: area is the matched name, or null for the default fee.
export function deliveryFeeForAddress(settings, { barangay, city, province, address } = {}) {
  const areas = (Array.isArray(settings?.area_fees) ? settings.area_fees : [])
    .map(entry => ({ needle: normalizeAreaName(entry?.area), fee: Math.max(0, Number(entry?.fee) || 0), label: String(entry?.area || "").trim() }))
    .filter(entry => entry.needle)
    .sort((a, b) => b.needle.length - a.needle.length)

  const match = (text, exact) => {
    const haystack = normalizeAreaName(text)
    if (!haystack) return null
    for (const { needle, fee, label } of areas) {
      if (exact) {
        if (haystack === needle) return { fee, area: label }
        continue
      }
      // "Metro Manila" names the region, not the city of Manila.
      const searchable = needle.includes("metro") ? haystack : haystack.replace(/metro manila/g, "metro region")
      if (` ${searchable} `.includes(` ${needle} `)) return { fee, area: label }
    }
    return null
  }

  const hasParts = [barangay, city, province].some(part => normalizeAreaName(part))
  const checks = hasParts ? [[barangay, false], [city, false], [province, true]] : [[address, false]]
  for (const [text, exact] of checks) {
    const found = match(text, exact)
    if (found) return found
  }
  return { fee: Math.max(0, Number(settings?.delivery_fee) || 0), area: null }
}
