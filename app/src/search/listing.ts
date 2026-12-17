import type { Flight } from '../data/flights'
import { dayPart } from './flightText'
import type { Filters, SortBy } from './SearchContext'

export function applyFilters(flights: Flight[], f: Filters) {
  return flights.filter(
    (x) =>
      (!f.directOnly || x.stops === 0) &&
      (!f.times.length || f.times.includes(dayPart(x))) &&
      (!f.airports.length ||
        f.airports.includes(x.segments[0].from) ||
        f.airports.includes(x.segments.at(-1)!.to)),
  )
}

/** Recommended: equilíbrio entre preço, tempo e escalas. */
export function sortFlights(flights: Flight[], by: SortBy) {
  const minP = Math.min(...flights.map((f) => f.price))
  const minT = Math.min(...flights.map((f) => f.minutes))
  const score = (f: Flight) => f.price / minP + (0.7 * f.minutes) / minT + 0.3 * f.stops
  const key: Record<SortBy, (f: Flight) => number> = {
    recommended: score,
    cheapest: (f) => f.price,
    fastest: (f) => f.minutes,
    earliest: (f) => f.segments[0].dep,
  }
  return [...flights].sort((a, b) => key[by](a) - key[by](b) || a.segments[0].dep - b.segments[0].dep)
}
