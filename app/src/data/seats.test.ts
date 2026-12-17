import { describe, expect, it } from 'vitest'
import { generateFlights } from './flights'
import { placeById } from './places'
import { seatMap, seatPrice, seatSteps } from './seats'

const flights = generateFlights(placeById('DUB')!, placeById('city:London|GB')!, '2027-03-12', '2026-12-13')
const f = flights[0]

describe('assentos', () => {
  it('30 filas de 6, sempre o mesmo mapa', () => {
    const m = seatMap(f, 0)
    expect(m).toHaveLength(30)
    expect(m[11].map((s) => s.id)).toEqual(['12A', '12B', '12C', '12D', '12E', '12F'])
    expect(seatMap(f, 0)).toEqual(m)
  })
  it('tem assentos livres e ocupados', () => {
    const all = seatMap(f, 0).flat()
    const taken = all.filter((s) => s.taken).length
    expect(taken).toBeGreaterThan(20)
    expect(taken).toBeLessThan(120)
  })
  it('Solenne inclui o assento; Tidewing cobra €8 o padrão (como no Figma)', () => {
    const seg = { ...f.segments[0], airline: 'solenne' as const }
    expect(seatPrice(seg, 'standard')).toBe(0)
    expect(seatPrice({ ...seg, airline: 'tidewing' }, 'standard')).toBe(8)
  })
  it('voo com escala tem um passo de assento por trecho', () => {
    const withStop = flights.find((x) => x.stops === 1) ?? f
    expect(seatSteps([withStop, f])).toHaveLength(withStop.segments.length + f.segments.length)
  })
})
