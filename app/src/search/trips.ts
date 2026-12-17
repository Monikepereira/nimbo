import type { CurrencyCode } from '../data/currency'
import { addDays, daysBetween, type IsoDate } from '../data/dates'
import type { PassengerType } from '../data/details'
import { airport, clock, type Flight } from '../data/flights'

/** Reserva guardada só no navegador (sem servidor). Nada do cartão é guardado. */
export type Trip = {
  ref: string
  createdAt: string
  status: 'paid' | 'held'
  heldUntil?: string
  total: number
  holdFee?: number
  insurance: boolean
  currency: CurrencyCode
  legs: Flight[]
  passengers: { name: string; type: PassengerType }[]
  email: string
}

const KEY = 'nimbo.trips'

export function loadTrips(): Trip[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]')
  } catch {
    return []
  }
}
export const findTrip = (ref: string) => loadTrips().find((t) => t.ref === ref)
export const saveTrip = (t: Trip) => localStorage.setItem(KEY, JSON.stringify([t, ...loadTrips()]))

const stamp = (date: IsoDate, min: number) => {
  const c = clock(min)
  return `${addDays(date, c.dayShift).replaceAll('-', '')}T${c.time.replace(':', '')}00`
}

/** Arquivo de calendário (.ics) com cada voo, na hora local de cada aeroporto. */
export function calendarFile(t: Trip) {
  const events = t.legs.flatMap((f) =>
    f.segments.map((s, i) =>
      [
        'BEGIN:VEVENT',
        `UID:${t.ref}-${f.id}-${i}@nimbo`,
        `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
        `DTSTART;TZID=${airport(s.from).tz}:${stamp(f.date, s.dep)}`,
        `DTEND;TZID=${airport(s.to).tz}:${stamp(f.date, s.arr)}`,
        `SUMMARY:Flight ${s.from} to ${s.to} (Nimbo ${t.ref})`,
        `LOCATION:${airport(s.from).name}`,
        `DESCRIPTION:Nimbo booking ${t.ref}`,
        'END:VEVENT',
      ].join('\r\n'),
    ),
  )
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nimbo//EN', ...events, 'END:VCALENDAR'].join('\r\n')
}

/* ---------- My trips ---------- */

export type TripState = 'paid' | 'held' | 'expired'

/** Primeiro e último dia da viagem (dia de partida de cada voo). */
export const tripStart = (t: Trip) => t.legs[0].date
export const tripEnd = (t: Trip) => t.legs.at(-1)!.date
/** Cidade de destino: chegada do primeiro voo. */
export const tripCity = (t: Trip) => airport(t.legs[0].segments.at(-1)!.to).city
export const tripFrom = (t: Trip) => t.legs[0].segments[0].from
export const tripTo = (t: Trip) => t.legs[0].segments.at(-1)!.to

/** Reserva segura que passou do prazo vira "expired". */
export const tripState = (t: Trip, now = new Date()): TripState =>
  t.status === 'held' && t.heldUntil && new Date(t.heldUntil) < now ? 'expired' : t.status

/** Próxima viagem em destaque, depois as outras futuras, depois as passadas (e as expiradas). */
export function groupTrips(trips: Trip[], today: IsoDate, now = new Date()) {
  const live = trips.filter((t) => tripEnd(t) >= today && tripState(t, now) !== 'expired')
  live.sort((a, b) => tripStart(a).localeCompare(tripStart(b)))
  const past = trips.filter((t) => !live.includes(t))
  past.sort((a, b) => tripStart(b).localeCompare(tripStart(a)))
  return { next: live[0] ?? null, upcoming: live.slice(1), past }
}

/** "in 12 days", "tomorrow", "today", ou "on your trip now". */
export function countdown(t: Trip, today: IsoDate) {
  const n = daysBetween(today, tripStart(t))
  if (n < 0) return 'You’re on this trip now'
  if (n === 0) return 'Today'
  if (n === 1) return 'Tomorrow'
  return `In ${n} days`
}

/** "2 adults, 1 child" */
export function travellersLabel(t: Trip) {
  const count = (type: PassengerType) => t.passengers.filter((p) => p.type === type).length
  const parts: [number, string][] = [
    [count('adult'), 'adult'],
    [count('child'), 'child'],
    [count('infant'), 'infant'],
  ]
  return parts
    .filter(([n]) => n > 0)
    .map(([n, w]) => `${n} ${n === 1 ? w : w === 'child' ? 'children' : `${w}s`}`)
    .join(', ')
}
