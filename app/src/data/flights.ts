import { AIRLINES, type AirlineId } from './airlines'
import { addDays, fromIso, type IsoDate } from './dates'
import { AIRPORTS, distanceKm, type Airport, type Place } from './places'
import { hash01, lowestFare } from './prices'

/** Um trecho de voo. Horários em minutos desde a meia-noite do dia da viagem, no fuso de cada aeroporto. */
export type Segment = {
  airline: AirlineId
  from: string
  to: string
  dep: number
  arr: number
  minutes: number
}
export type Flight = {
  id: string
  date: IsoDate
  segments: Segment[]
  /** Minutos de espera em cada conexão. */
  layovers: number[]
  minutes: number
  stops: number
  /** Menor preço por adulto (tarifa Basic), em euros. */
  price: number
}

const MAX_FLIGHTS = 12
const MAX_LEG_KM = 14000
const BY_CODE = new Map(AIRPORTS.map((a) => [a.code, a]))
export const airport = (code: string) => BY_CODE.get(code)!

// Cidades centrais para as escalas.
const EUROPE_HUBS = ['LHR', 'AMS', 'FRA', 'CDG', 'MAD', 'LIS', 'MUC', 'ZRH', 'CPH', 'VIE', 'FCO', 'IST', 'DUB', 'BCN', 'WAW', 'ATH']
const WORLD_HUBS = ['DXB', 'JFK', 'GRU', 'SIN']
const LONG_HAUL_GATEWAYS = new Set(['LHR', 'AMS', 'FRA', 'CDG', 'MAD', 'LIS', 'MUC', 'ZRH', 'FCO', 'IST', 'DUB', 'BCN'])

/** Fuso em minutos (ex.: +60) num dia. */
function tzOffset(tz: string, date: IsoDate) {
  const d = fromIso(date)
  d.setHours(12)
  const name = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'longOffset' })
    .formatToParts(d)
    .find((p) => p.type === 'timeZoneName')!.value
  const m = name.match(/GMT([+-])(\d{2}):(\d{2})/)
  return m ? (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : 0
}

/** Tempo de voo: 40 min de solo + ~780 km/h, arredondado para 5 min. */
export const flightMinutes = (km: number) => Math.round((40 + (km / 780) * 60) / 5) * 5

const isLong = (a: Airport, b: Airport) => a.region === 'world' || b.region === 'world'

/** Existe voo direto entre os dois aeroportos? (regra fixa, sempre a mesma resposta) */
function hasDirect(a: Airport, b: Airport) {
  const km = distanceKm(a, b)
  if (a.code === b.code || km < 150) return false
  const h = hash01([a.code, b.code].sort().join('-'))
  if (isLong(a, b)) {
    // Nenhum avião de linha faz muito mais que isso sem parar.
    if (km > MAX_LEG_KM) return false
    const eu = a.region === 'europe' ? a : b.region === 'europe' ? b : null
    if (!eu) return h < 0.5 && km < 12000
    return LONG_HAUL_GATEWAYS.has(eu.code) && a.size === 'large' && b.size === 'large' && h < 0.85
  }
  if (km > 4800) return false
  const big = Number(a.size === 'large') + Number(b.size === 'large')
  return h < [0.25, 0.6, 0.92][big]
}

function airlinesFor(a: Airport, b: Airport): AirlineId[] {
  if (isLong(a, b)) return ['orla', 'solenne']
  const list: AirlineId[] = ['brisk', 'pipit', 'orla', 'solenne']
  if (a.size === 'medium' || b.size === 'medium') list.push('tidewing')
  return list.filter((id, i) => hash01(`${a.code}${b.code}${id}`) < (i === 0 ? 0.75 : 0.55))
}

// Brisk voa cedo ou tarde da noite; as outras espalham pelo dia.
const SLOTS: Record<AirlineId, number[]> = {
  brisk: [6 * 60, 6 * 60 + 25, 21 * 60 + 30, 22 * 60 + 15],
  pipit: [7 * 60 + 10, 10 * 60 + 40, 14 * 60 + 5, 17 * 60 + 50],
  orla: [8 * 60 + 15, 11 * 60 + 30, 15 * 60 + 20, 19 * 60],
  solenne: [9 * 60, 13 * 60 + 20, 18 * 60 + 35],
  tidewing: [7 * 60 + 45, 12 * 60 + 15, 16 * 60 + 40],
}

function makeSegment(airline: AirlineId, a: Airport, b: Airport, dep: number, date: IsoDate): Segment {
  const minutes = flightMinutes(distanceKm(a, b))
  const arr = dep + minutes - tzOffset(a.tz, date) + tzOffset(b.tz, date)
  return { airline, from: a.code, to: b.code, dep, arr, minutes }
}

const jitter = (key: string, span: number) => Math.round((hash01(key) * span) / 5) * 5

/**
 * Voos fictícios de um lugar para outro num dia.
 * Real: aeroportos, distâncias, tempos e fusos. Fictício: companhias, horários e preços.
 * O mais barato custa exatamente o preço do calendário (lowestFare).
 */
export function generateFlights(from: Place, to: Place, date: IsoDate, today: IsoDate): Flight[] {
  const origins = from.codes.map(airport)
  const dests = to.codes.map(airport)
  const raw: Omit<Flight, 'price'>[] = []
  const add = (segments: Segment[], layovers: number[]) => {
    const real = segments.reduce((s, x) => s + x.minutes, 0) + layovers.reduce((s, x) => s + x, 0)
    raw.push({
      id: segments.map((s) => `${s.airline}-${s.from}${s.to}-${s.dep}`).join('_') + `@${date}`,
      date,
      segments,
      layovers,
      minutes: real,
      stops: segments.length - 1,
    })
  }

  for (const a of origins) {
    for (const b of dests) {
      if (hasDirect(a, b)) {
        for (const id of airlinesFor(a, b)) {
          const slots = SLOTS[id].filter((_, i) => hash01(`${a.code}${b.code}${id}${i}${date.slice(5, 7)}`) < 0.6)
          for (const s of slots.slice(0, isLong(a, b) ? 1 : 3)) {
            add([makeSegment(id, a, b, s + jitter(`${a.code}${b.code}${s}`, 30), date)], [])
          }
        }
      }
    }
  }

  // Com escala: pelas cidades centrais que menos desviam do caminho.
  const directCount = raw.length
  const a0 = origins[0]
  const b0 = dests[0]
  const straight = distanceKm(a0, b0)
  const long = isLong(a0, b0)
  const hubs = [...EUROPE_HUBS, ...(long ? WORLD_HUBS : [])]
    .map(airport)
    .filter((h) => !from.codes.includes(h.code) && !to.codes.includes(h.code))
    // Cada trecho também precisa caber num avião de verdade (até ~14.000 km).
    .filter((h) => distanceKm(a0, h) <= MAX_LEG_KM && distanceKm(h, b0) <= MAX_LEG_KM)
    .map((h) => ({ h, detour: (distanceKm(a0, h) + distanceKm(h, b0)) / Math.max(straight, 1) }))
    .sort((x, y) => x.detour - y.detour)
  const nearHubs = hubs.filter((x) => x.detour < (straight < 800 ? 2.2 : long ? 1.25 : 1.45))
  // Qualquer cidade para qualquer cidade: sem caminho bom, usa as 2 que menos desviam.
  const chosen = (nearHubs.length ? nearHubs : hubs).slice(0, directCount > 3 ? 2 : 4)

  for (const { h } of chosen) {
    const firstAirline: AirlineId = long ? (hash01(h.code + date) < 0.5 ? 'orla' : 'solenne') : 'pipit'
    const deps = long ? [9 * 60 + 40, 20 * 60 + 5] : [6 * 60 + 50, 12 * 60 + 35, 16 * 60 + 20]
    deps.forEach((d, i) => {
      if (hash01(`${a0.code}${h.code}${b0.code}${i}${date}`) > (directCount ? 0.7 : 0.9) && i > 0) return
      const seg1 = makeSegment(firstAirline, a0, h, d + jitter(`${h.code}${i}`, 40), date)
      // Pipit às vezes tem conexão apertada (40 min); Tidewing conecta com outra companhia.
      const tight = firstAirline === 'pipit' && hash01(`tight${h.code}${b0.code}${i}`) < 0.3
      const layover = tight ? 40 : 60 + jitter(`lay${h.code}${b0.code}${i}`, 120)
      const secondAirline: AirlineId =
        !long && (a0.size === 'medium' || b0.size === 'medium') && i === 1 ? 'tidewing' : firstAirline
      const seg2 = makeSegment(secondAirline, h, b0, seg1.arr + layover, date)
      add([seg1, seg2], [layover])
    })
  }

  // Preço: fator da companhia + horário + escala, ajustado para o mais barato = preço do calendário.
  const anchor = lowestFare(from, to, date, today)
  const scored = raw.map((f) => {
    const main = AIRLINES[f.segments[0].airline]
    const peak = f.segments[0].dep >= 7 * 60 && f.segments[0].dep <= 9 * 60 + 30 ? 1.12 : 1
    const stopFactor = f.stops ? 0.92 : 1
    return { f, raw: main.priceFactor * peak * stopFactor * (1 + hash01(f.id) * 0.3) }
  })
  const min = Math.min(...scored.map((s) => s.raw))
  const priced = scored
    .map(({ f, raw: r }) => ({ ...f, price: Math.round((anchor * r) / min) }))
    .sort((x, y) => x.price - y.price)
  // No máximo 12 voos por dia (como no Figma): os 3 mais baratos e os outros sorteados de forma fixa.
  const kept = [
    ...priced.slice(0, 3),
    ...priced.slice(3).sort((x, y) => hash01(`keep${x.id}`) - hash01(`keep${y.id}`)).slice(0, MAX_FLIGHTS - 3),
  ]
  return kept.sort((x, y) => x.segments[0].dep - y.segments[0].dep)
}

/** "07:05", e "+1" se chega no dia seguinte. */
export function clock(min: number) {
  const day = Math.floor(min / 1440)
  const m = ((min % 1440) + 1440) % 1440
  const hh = String(Math.floor(m / 60)).padStart(2, '0')
  const mm = String(m % 60).padStart(2, '0')
  return { time: `${hh}:${mm}`, dayShift: day }
}
export const durationLabel = (min: number) => `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, '0')}m`.replace(' 00m', '')

export const nextDay = (d: IsoDate) => addDays(d, 1)
