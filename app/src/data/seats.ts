import type { AirlineId } from './airlines'
import type { Flight, Segment } from './flights'
import { hash01 } from './prices'

/** Figma telas 25 a 30: mapa 3-3 (A B C | D E F), preço em cada assento. */
export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'] as const
export const ROWS = 30
const FRONT_ROWS = [1, 2, 3, 4]
const LEGROOM_ROWS = [12, 13] // filas da saída de emergência

export type SeatKind = 'front' | 'legroom' | 'standard'
export type Seat = { id: string; row: number; letter: string; kind: SeatKind; price: number; taken: boolean }

const BASE: Record<SeatKind, number> = { standard: 8, front: 12, legroom: 16 }
// Mesma lógica das malas: Brisk cobra mais, Solenne inclui o assento.
const FACTOR: Record<AirlineId, number> = { brisk: 1.25, pipit: 1.1, tidewing: 1, orla: 0.9, solenne: 0 }

export const seatIncluded = (seg: Segment) => FACTOR[seg.airline] === 0

export function seatPrice(seg: Segment, kind: SeatKind) {
  return Math.round(BASE[kind] * FACTOR[seg.airline] * (seg.minutes > 6 * 60 ? 2 : 1))
}

export const seatPosition = (letter: string) =>
  letter === 'A' || letter === 'F' ? 'window' : letter === 'C' || letter === 'D' ? 'aisle' : 'middle'

/** Mapa de um trecho. Uns 30% dos assentos já estão ocupados (sempre os mesmos). */
export function seatMap(flight: Flight, segIndex: number): Seat[][] {
  const seg = flight.segments[segIndex]
  return Array.from({ length: ROWS }, (_, i) => {
    const row = i + 1
    const kind: SeatKind = FRONT_ROWS.includes(row) ? 'front' : LEGROOM_ROWS.includes(row) ? 'legroom' : 'standard'
    return LETTERS.map((letter) => ({
      id: `${row}${letter}`,
      row,
      letter,
      kind,
      price: seatPrice(seg, kind),
      taken: hash01(`${flight.id}#${segIndex}#${row}${letter}`) < (kind === 'standard' ? 0.3 : 0.45),
    }))
  })
}

/** Cada trecho de cada voo escolhido é um passo de assentos (voo com escala tem 2). */
export type SeatStep = { leg: 'outbound' | 'return'; legIndex: number; segIndex: number; flight: Flight; seg: Segment; count: number }
export function seatSteps(legs: Flight[]): SeatStep[] {
  return legs.flatMap((flight, legIndex) =>
    flight.segments.map((seg, segIndex) => ({
      leg: legIndex === 0 ? 'outbound' : 'return',
      legIndex,
      segIndex,
      flight,
      seg,
      count: flight.segments.length,
    })),
  )
}
