import { addDays, fromIso, toIso, type IsoDate } from '../data/dates'
import type { Flight } from '../data/flights'
import { lowestFare } from '../data/prices'
import type { Place } from '../data/places'
import { DESTINATIONS, type Destination, type Tag } from './destinations'

/**
 * Versão simulada do Nimbo Assistant (reserva quando o Gemini não responde).
 * Tudo por regras, com os dados do app.
 */

/** Palavras que viram gostos. Inglês, português e espanhol básicos. */
const KEYWORDS: [RegExp, Tag][] = [
  [/beach|sea\b|seaside|coast|swim|praia|mar\b|playa/i, 'beach'],
  [/mountain|montanha|monta[ñn]a|alps|volcano|vulc/i, 'mountains'],
  [/cos[yi]|small town|village|cidadezinha|vilarejo|aconchegante|charming|pueblo/i, 'cosy'],
  [/restaurant|dinner|food|night|evening|jantar|restaurante|noite|comida/i, 'evenings'],
  [/romantic|rom[aâ]ntic|boyfriend|girlfriend|partner|husband|wife|honeymoon|namorad|marido|esposa|lua de mel|couple|casal/i, 'romantic'],
  [/history|museum|culture|old town|hist[oó]ri|museu|cultura/i, 'culture'],
  [/hik|walk|trail|nature|trilha|natureza|caminhada/i, 'hiking'],
  [/party|nightlife|club|bar\b|bars|balada|festa/i, 'nightlife'],
  [/\bcity\b|big city|cidade grande|urban/i, 'city'],
]

export function tagsFromText(text: string): Tag[] {
  return [...new Set(KEYWORDS.filter(([re]) => re.test(text)).map(([, t]) => t))]
}

export type Match = { destination: Destination; matched: Tag[]; inSeason: boolean }

/** Os destinos que mais combinam: gostos em comum, e boa época se a pessoa escolheu o mês. */
export function rankDestinations(tags: Tag[], month: number | null, skip: string[] = [], limit = 3): Match[] {
  return DESTINATIONS.filter((d) => !skip.includes(d.id))
    .map((d) => {
      const matched = tags.filter((t) => d.tags.includes(t))
      const inSeason = month === null || d.months.includes(month)
      return { destination: d, matched, inSeason, score: matched.length * 2 + (inSeason ? 1.5 : 0) }
    })
    .sort((a, b) => b.score - a.score || a.destination.name.localeCompare(b.destination.name))
    .slice(0, limit)
    .map(({ destination, matched, inSeason }) => ({ destination, matched, inSeason }))
}

/** Próximos meses (1 a 12) a partir de hoje, para os botões. */
export function nextMonths(today: IsoDate, count = 6) {
  const d = fromIso(today)
  return Array.from({ length: count }, (_, i) => {
    const m = new Date(d.getFullYear(), d.getMonth() + i, 1)
    return { month: m.getMonth() + 1, year: m.getFullYear(), label: m.toLocaleDateString('en-GB', { month: 'long' }) }
  })
}

/** Uma data de ida sugerida dentro do mês (dia 15, ou daqui a 3 semanas se o mês é o atual). */
export function departInMonth(month: number, year: number, today: IsoDate): IsoDate {
  const mid = toIso(new Date(year, month - 1, 15))
  const soon = addDays(today, 21)
  return mid < soon ? soon : mid
}

/** Ida e volta mais barata por pessoa, olhando alguns dias em volta da data. */
export function cheapestDays(from: Place, to: Place, depart: IsoDate, nights: number, today: IsoDate, spread = 3) {
  const options: { depart: IsoDate; ret: IsoDate; price: number }[] = []
  for (let i = -spread; i <= spread; i++) {
    const d = addDays(depart, i)
    if (d <= today) continue
    const r = addDays(d, nights)
    options.push({ depart: d, ret: r, price: lowestFare(from, to, d, today) + lowestFare(to, from, r, today) })
  }
  return options.sort((a, b) => a.price - b.price || a.depart.localeCompare(b.depart))
}

/** Conexão apertada: menos de 75 minutos para trocar de avião. */
export const TIGHT_MINUTES = 75

export type Comparison = {
  cheapest: Flight
  fastest: Flight
  balance: Flight
  tight: Flight[]
  direct: number
  total: number
}

export function compareFlights(flights: Flight[]): Comparison | null {
  if (!flights.length) return null
  const by = (key: (f: Flight) => number) => [...flights].sort((a, b) => key(a) - key(b))[0]
  const minP = Math.min(...flights.map((f) => f.price))
  const minT = Math.min(...flights.map((f) => f.minutes))
  return {
    cheapest: by((f) => f.price * 10000 + f.minutes),
    fastest: by((f) => f.minutes * 10000 + f.price),
    balance: by((f) => f.price / minP + (0.7 * f.minutes) / minT + 0.3 * f.stops),
    tight: flights.filter((f) => f.layovers.some((m) => m < TIGHT_MINUTES)),
    direct: flights.filter((f) => f.stops === 0).length,
    total: flights.length,
  }
}
