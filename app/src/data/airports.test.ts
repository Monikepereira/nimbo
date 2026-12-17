import { describe, expect, it } from 'vitest'
import airports from './airports.json'

describe('lista de aeroportos', () => {
  it('tem a Europa e as 24 cidades de fora', () => {
    expect(airports.length).toBeGreaterThan(400)
    expect(airports.filter((a) => a.region === 'world')).toHaveLength(24)
  })

  it('cada código aparece uma vez só', () => {
    expect(new Set(airports.map((a) => a.code)).size).toBe(airports.length)
  })

  it('todo fuso horário é válido', () => {
    for (const a of airports) {
      expect(() => new Intl.DateTimeFormat('en', { timeZone: a.tz })).not.toThrow()
    }
  })

  it('Londres tem 6 aeroportos (para "London (All airports)")', () => {
    const london = airports.filter((a) => a.city === 'London' && a.country === 'GB').map((a) => a.code)
    expect(london.sort()).toEqual(['LCY', 'LGW', 'LHR', 'LTN', 'SEN', 'STN'])
  })

  it('não tem Rússia, Belarus nem Ucrânia', () => {
    expect(airports.some((a) => ['RU', 'BY', 'UA'].includes(a.country))).toBe(false)
  })
})
