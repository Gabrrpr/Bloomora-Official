import { useEffect, useState } from "react"

// The Manila shop is open Monday to Saturday, 9:00 AM to 9:00 PM (closed Sundays and holidays).
export const SHOP_TZ = "Asia/Manila"
const OPEN_MIN = 9 * 60
const CLOSE_MIN = 21 * 60

const formatters = new Map()
function formatterFor(tz) {
  if (!formatters.has(tz)) {
    formatters.set(tz, new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hour: "numeric", minute: "numeric", second: "numeric", hour12: false,
      weekday: "long", month: "long", day: "numeric", year: "numeric",
    }))
  }
  return formatters.get(tz)
}

// Wall-clock parts of `date` in a time zone.
export function timeParts(tz, date = new Date()) {
  const o = {}
  for (const p of formatterFor(tz).formatToParts(date)) o[p.type] = p.value
  const h = +o.hour % 24
  return {
    h, m: +o.minute, s: +o.second,
    weekday: o.weekday, month: o.month, day: +o.day, year: +o.year,
    dateKey: `${o.year}-${o.month}-${o.day}`,
  }
}

// { open, note } for the Manila shop at `date`. Holidays are not known here.
export function shopStatus(date = new Date()) {
  const p = timeParts(SHOP_TZ, date)
  const mins = p.h * 60 + p.m
  const openDay = p.weekday !== "Sunday"
  if (openDay && mins >= OPEN_MIN && mins < CLOSE_MIN) return { open: true, note: "until 9:00 PM", sunday: false }
  if (openDay && mins < OPEN_MIN) return { open: false, note: "opens today at 9:00 AM", sunday: false }
  if (p.weekday === "Saturday") return { open: false, note: "opens Monday at 9:00 AM", sunday: false }
  return { open: false, note: "opens tomorrow at 9:00 AM", sunday: p.weekday === "Sunday" }
}

// Re-renders every `ms` with the current time.
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}
