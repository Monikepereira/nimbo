import type { AirlineId } from '../data/airlines'
import { fromIso } from '../data/dates'
import type { Flight } from '../data/flights'
import { tripState, type Trip } from './trips'

/** Quantas horas antes do voo cada companhia abre o check-in (fictício, parecido com o real). */
export const CHECK_IN_OPENS_HOURS: Record<AirlineId, number> = {
  brisk: 24,
  pipit: 48,
  tidewing: 48,
  orla: 48,
  solenne: 72,
}
/** O check-in fecha 2 horas antes da partida, em todas. */
export const CHECK_IN_CLOSES_HOURS = 2

const HOUR = 3_600_000

/** Partida do voo como data (hora local do aeroporto lida como hora do aparelho: suficiente para o app). */
export const departure = (f: Flight) => new Date(fromIso(f.date).getTime() + f.segments[0].dep * 60_000)

export type CheckIn = {
  trip: Trip
  flight: Flight
  /** Primeira companhia do voo: é com ela que se faz o check-in. */
  airline: AirlineId
  opens: Date
  closes: Date
  status: 'soon' | 'open' | 'closed'
  /** Reserva segura e ainda não paga: precisa pagar antes. */
  unpaid: boolean
}

export function checkInFor(trip: Trip, flight: Flight, now = new Date()): CheckIn {
  const airline = flight.segments[0].airline
  const dep = departure(flight).getTime()
  const opens = new Date(dep - CHECK_IN_OPENS_HOURS[airline] * HOUR)
  const closes = new Date(dep - CHECK_IN_CLOSES_HOURS * HOUR)
  const status = now < opens ? 'soon' : now < closes ? 'open' : 'closed'
  return { trip, flight, airline, opens, closes, status, unpaid: tripState(trip, now) === 'held' }
}

/** Todos os voos que ainda não partiram, do mais próximo ao mais distante (sem reservas expiradas). */
export function upcomingCheckIns(trips: Trip[], now = new Date()): CheckIn[] {
  return trips
    .filter((t) => tripState(t, now) !== 'expired')
    .flatMap((t) => t.legs.map((f) => checkInFor(t, f, now)))
    .filter((c) => departure(c.flight) > now)
    .sort((a, b) => departure(a.flight).getTime() - departure(b.flight).getTime())
}

/** "Thu 14 May, 07:40" */
export const whenLabel = (d: Date) =>
  d.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
