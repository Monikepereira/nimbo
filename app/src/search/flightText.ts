import { AIRLINES } from '../data/airlines'
import { airport, clock, durationLabel, type Flight } from '../data/flights'
import { fromIso } from '../data/dates'

/** "London Gatwick Airport" → "Gatwick"; "Dublin Airport" → "Dublin"; "London City Airport" → "London City". */
export function shortAirportName(code: string) {
  const a = airport(code)
  const rest = a.name
    .replace(/\b(International|Airport|Intl\.?|Airfield)\b/gi, '')
    .replace(new RegExp(`\\b${a.city}\\b`, 'i'), '')
    .replace(/[–-]\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!rest || rest.length > 18) return a.city
  return rest === 'City' ? `${a.city} City` : rest
}

export const airlineNames = (f: Flight) => [...new Set(f.segments.map((s) => AIRLINES[s.airline].name))].join(' and ')

export const stopsLabel = (f: Flight) =>
  f.stops === 0 ? 'Direct' : `${f.stops} stop${f.stops > 1 ? 's' : ''} · ${f.segments.slice(0, -1).map((s) => s.to).join(', ')}`

export function times(f: Flight) {
  const dep = clock(f.segments[0].dep)
  const arr = clock(f.segments.at(-1)!.arr)
  return { dep: dep.time, arr: arr.time, dayShift: arr.dayShift, duration: durationLabel(f.minutes) }
}

export const dayPart = (f: Flight) => {
  const h = clock(f.segments[0].dep).time.slice(0, 2)
  const n = Number(h)
  return n < 12 ? 'morning' : n < 18 ? 'afternoon' : 'evening'
}

/** Para leitor de tela: "07:05 from Dublin, arrives 08:25 at Gatwick, 1h 20m, Direct". */
export function spokenFlight(f: Flight) {
  const t = times(f)
  const later = t.dayShift === 1 ? ' the next day' : t.dayShift > 1 ? ` ${t.dayShift} days later` : ''
  return `Departs ${t.dep} from ${shortAirportName(f.segments[0].from)}, arrives ${t.arr}${later} at ${shortAirportName(f.segments.at(-1)!.to)}. ${t.duration}, ${stopsLabel(f)}.`
}

export const weekdayLong = (iso: string) => fromIso(iso).toLocaleDateString('en-GB', { weekday: 'long' })
