import { daysBetween, fromIso, type IsoDate } from './dates'
import { distanceKm, type Place } from './places'

/** Número fixo de 0 a 1 a partir de um texto (mesmo texto, mesmo número). */
export function hash01(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  // Mistura final (murmur3): textos quase iguais ("12A", "12B") dão números bem diferentes.
  h ^= h >>> 16
  h = Math.imul(h, 0x85ebca6b)
  h ^= h >>> 13
  h = Math.imul(h, 0xc2b2ae35)
  h ^= h >>> 16
  return (h >>> 0) / 4294967295
}

// Sex e dom mais caros, ter e qua mais baratos.
const DAY_FACTOR = [1.2, 0.95, 0.85, 0.85, 0.95, 1.25, 1.05] // dom..sáb

/**
 * Menor preço fictício por adulto, só ida, em euros, para um dia.
 * Regra: distância real + dia da semana + antecedência + variação fixa por rota e dia.
 */
export function lowestFare(from: Place, to: Place, date: IsoDate, today: IsoDate): number {
  const km = distanceKm(from, to)
  const base = km < 4000 ? 22 + km * 0.085 : 160 + km * 0.055
  const lead = daysBetween(today, date)
  const leadFactor = lead < 7 ? 1.45 : lead < 21 ? 1.2 : lead > 200 ? 0.95 : 1
  const noise = 0.7 + hash01(`${from.id}>${to.id}@${date}`) * 0.65
  return Math.max(19, Math.round(base * DAY_FACTOR[fromIso(date).getDay()] * leadFactor * noise))
}

/** Faixa de cada dia para a cor do calendário: terço mais barato, meio e mais caro. */
export function priceBands(prices: number[]) {
  const sorted = [...prices].sort((a, b) => a - b)
  const low = sorted[Math.floor(sorted.length / 3)]
  const high = sorted[Math.floor((sorted.length * 2) / 3)]
  return (p: number): 'low' | 'mid' | 'high' => (p <= low ? 'low' : p >= high ? 'high' : 'mid')
}
