import { describe, expect, it } from 'vitest'
import { generateFlights } from '../data/flights'
import { placeById } from '../data/places'
import { DESTINATIONS } from './destinations'
import { cheapestDays, compareFlights, departInMonth, rankDestinations, tagsFromText, TIGHT_MINUTES } from './engine'

describe('Nimbo Assistant (simulated)', () => {
  it('every destination has a real airport in the app and a 3-part plan', () => {
    for (const d of DESTINATIONS) {
      expect(placeById(d.placeId), d.id).toBeTruthy()
      expect(d.plan).toHaveLength(3)
    }
  })

  it('understands a trip described in words (English and Portuguese)', () => {
    const pt = tagsFromText('praia com montanha, cidadezinha aconchegante, restaurantes a noite, romantico com meu namorado')
    expect(pt).toEqual(expect.arrayContaining(['beach', 'mountains', 'cosy', 'evenings', 'romantic']))
    expect(tagsFromText('A quiet beach and some hiking')).toEqual(['beach', 'hiking'])
  })

  it('ranks places that match everything first and respects the season', () => {
    const top = rankDestinations(['beach', 'mountains', 'cosy', 'evenings', 'romantic'], 7)
    expect(top).toHaveLength(3)
    for (const m of top) expect(m.matched).toHaveLength(5)
    const winter = rankDestinations(['beach', 'mountains'], 1)
    expect(winter[0].inSeason).toBe(true)
  })

  it('suggests dates in the future and finds the cheapest days', () => {
    expect(departInMonth(12, 2026, '2026-12-14')).toBe('2027-01-04')
    expect(departInMonth(3, 2027, '2026-12-14')).toBe('2027-03-15')
    const days = cheapestDays(placeById('DUB')!, placeById('PMI')!, '2027-03-15', 4, '2026-12-14')
    expect(days).toHaveLength(7)
    expect(days[0].price).toBeLessThanOrEqual(days[6].price)
  })

  it('compares flights: cheapest, fastest and tight connections', () => {
    const flights = generateFlights(placeById('DUB')!, placeById('JTR')!, '2027-03-15', '2026-12-14')
    const c = compareFlights(flights)!
    expect(c.cheapest.price).toBe(Math.min(...flights.map((f) => f.price)))
    expect(c.fastest.minutes).toBe(Math.min(...flights.map((f) => f.minutes)))
    for (const f of c.tight) expect(Math.min(...f.layovers)).toBeLessThan(TIGHT_MINUTES)
    expect(compareFlights([])).toBeNull()
  })
})
