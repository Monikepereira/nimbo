import { describe, expect, it } from 'vitest'
import { clock, durationLabel, flightMinutes, generateFlights } from './flights'
import { placeById } from './places'
import { lowestFare } from './prices'

const today = '2026-12-13'
const dub = placeById('DUB')!
const lon = placeById('city:London|GB')!

describe('gerador de voos', () => {
  const flights = generateFlights(dub, lon, '2027-03-12', today)

  it('Dublin para Londres tem vários voos, alguns diretos', () => {
    expect(flights.length).toBeGreaterThanOrEqual(5)
    expect(flights.some((f) => f.stops === 0)).toBe(true)
  })
  it('o mais barato custa o mesmo que o calendário', () => {
    expect(Math.min(...flights.map((f) => f.price))).toBe(lowestFare(dub, lon, '2027-03-12', today))
  })
  it('é sempre igual para a mesma busca', () => {
    expect(generateFlights(dub, lon, '2027-03-12', today)).toEqual(flights)
  })
  it('Dublin para Londres leva por volta de 1h15', () => {
    const direct = flights.find((f) => f.stops === 0 && f.segments[0].to === 'LHR')
    expect(flightMinutes(449)).toBe(75)
    if (direct) expect(direct.minutes).toBeLessThan(100)
  })
  it('chegada no fuso local: Lisboa para Madri ganha 1 hora no relógio', () => {
    const f = generateFlights(placeById('LIS')!, placeById('MAD')!, '2027-03-10', today).find((x) => x.stops === 0)!
    const s = f.segments[0]
    expect(s.arr - s.dep).toBe(s.minutes + 60)
  })
  it('voo longo existe e é feito por Orla ou Solenne', () => {
    const long = generateFlights(placeById('LIS')!, placeById('GRU')!, '2027-03-10', today)
    expect(long.length).toBeGreaterThan(0)
    expect(long.every((f) => f.segments.every((s) => ['orla', 'solenne'].includes(s.airline)))).toBe(true)
  })
  it('Dublin para Sydney sempre tem escala (longe demais para voo direto)', () => {
    const f = generateFlights(dub, placeById('SYD')!, '2027-02-10', today)
    expect(f.length).toBeGreaterThan(0)
    expect(f.every((x) => x.stops > 0)).toBe(true)
    expect(f.every((x) => x.segments.every((s) => s.minutes < 19 * 60))).toBe(true)
  })
  it('cidades pequenas também têm voos (com escala)', () => {
    expect(generateFlights(placeById('KOI')!, placeById('JTR')!, '2027-06-10', today).length).toBeGreaterThan(0)
  })
})

describe('textos de hora', () => {
  it('mostra hora e dia seguinte', () => {
    expect(clock(425)).toEqual({ time: '07:05', dayShift: 0 })
    expect(clock(1500).dayShift).toBe(1)
    expect(durationLabel(80)).toBe('1h 20m')
    expect(durationLabel(120)).toBe('2h')
  })
})
