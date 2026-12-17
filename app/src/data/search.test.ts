import { describe, expect, it } from 'vitest'
import { monthGrid, rangeLabel, shortDate } from './dates'
import { CURRENCIES, formatPrice, formatPriceShort } from './currency'
import { placeById, samePlace, searchPlaces } from './places'
import { lowestFare, priceBands } from './prices'

describe('busca de lugares', () => {
  it('"Lon" traz London (All airports) primeiro', () => {
    const r = searchPlaces('Lon')
    expect(r[0].label).toBe('London (All airports)')
    expect(r[0].countryName).toBe('United Kingdom')
  })
  it('acha pelo código e sem acento', () => {
    expect(searchPlaces('dub')[0].label).toBe('Dublin (DUB)')
    expect(searchPlaces('malaga')[0].label).toBe('Málaga (AGP)')
  })
  it('London e LHR contam como o mesmo lugar', () => {
    expect(samePlace(placeById('city:London|GB')!, placeById('LHR')!)).toBe(true)
  })
})

describe('preços', () => {
  const dub = placeById('DUB')!
  const lon = placeById('city:London|GB')!
  it('são sempre iguais para a mesma rota e dia', () => {
    expect(lowestFare(dub, lon, '2027-03-12', '2026-12-13')).toBe(lowestFare(dub, lon, '2027-03-12', '2026-12-13'))
  })
  it('voo curto é barato, voo longo é caro', () => {
    expect(lowestFare(dub, lon, '2027-03-10', '2026-12-13')).toBeLessThan(150)
    expect(lowestFare(dub, placeById('SYD')!, '2027-03-10', '2026-12-13')).toBeGreaterThan(500)
  })
  it('separa em barato, meio e caro', () => {
    const band = priceBands([10, 20, 30, 40, 50, 60])
    expect([band(10), band(40), band(60)]).toEqual(['low', 'mid', 'high'])
  })
})

describe('datas e moeda', () => {
  it('escreve as datas como no Figma', () => {
    expect(shortDate('2026-11-13')).toBe('Fri 13 Nov')
    expect(rangeLabel('2026-11-13', '2026-11-15')).toBe('Fri 13 – Sun 15 Nov')
  })
  it('novembro de 2026 começa num domingo (6 espaços antes)', () => {
    expect(monthGrid(2026, 10).slice(0, 7)).toEqual([null, null, null, null, null, null, '2026-11-01'])
  })
  it('converte a moeda', () => {
    expect(formatPrice(100, 'EUR')).toBe('€100')
    expect(formatPrice(100, 'GBP')).toBe('£85')
    expect(formatPrice(100, 'JPY')).toBe('JP¥16,500')
  })
  it('preço curto do calendário cabe no dia', () => {
    expect(formatPriceShort(95, 'EUR')).toBe('€95')
    expect(formatPriceShort(1300, 'JPY')).toBe('¥215k')
    expect(formatPriceShort(950, 'AED')).toBe('3.8k')
    for (const c of CURRENCIES) expect(formatPriceShort(1300, c.code).length).toBeLessThanOrEqual(6)
  })
  it('lista sem moeda repetida', () => {
    expect(new Set(CURRENCIES.map((c) => c.code)).size).toBe(CURRENCIES.length)
  })
})
