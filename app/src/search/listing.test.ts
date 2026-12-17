import { describe, expect, it } from 'vitest'
import { generateFlights } from '../data/flights'
import { placeById } from '../data/places'
import { applyFilters, sortFlights } from './listing'
import { NO_FILTERS } from './SearchContext'

const flights = generateFlights(placeById('DUB')!, placeById('city:London|GB')!, '2027-03-12', '2026-12-13')

describe('lista de voos', () => {
  it('Direct only deixa só voos diretos', () => {
    const r = applyFilters(flights, { ...NO_FILTERS, directOnly: true })
    expect(r.length).toBeGreaterThan(0)
    expect(r.every((f) => f.stops === 0)).toBe(true)
  })
  it('filtro de aeroporto', () => {
    const r = applyFilters(flights, { ...NO_FILTERS, airports: ['LHR'] })
    expect(r.every((f) => f.segments.at(-1)!.to === 'LHR')).toBe(true)
  })
  it('Cheapest começa pelo mais barato', () => {
    const r = sortFlights(flights, 'cheapest')
    expect(r[0].price).toBe(Math.min(...flights.map((f) => f.price)))
  })
})
