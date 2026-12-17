import { describe, expect, it } from 'vitest'
import { DESTINATIONS, destinationsFrom } from './destinations'
import { placeById } from './places'

describe('carrossel Off the beaten path', () => {
  it('tem 5 lugares, todos com aeroporto na nossa lista e crédito da foto', () => {
    expect(DESTINATIONS).toHaveLength(5)
    for (const d of DESTINATIONS) {
      expect(placeById(d.id)).toBeTruthy()
      expect(d.credit.url).toMatch(/^https:\/\/unsplash\.com\/photos\//)
    }
  })

  it('calcula o preço a partir da origem, e muda quando a origem muda', () => {
    const fromDublin = destinationsFrom('DUB', '2026-12-16')
    const fromLisbon = destinationsFrom('LIS', '2026-12-16')
    expect(fromDublin.every((d) => d.fare > 0)).toBe(true)
    expect(fromDublin.map((d) => d.fare)).not.toEqual(fromLisbon.map((d) => d.fare))
  })

  it('não mostra o lugar de onde a pessoa sai', () => {
    expect(destinationsFrom('OHD', '2026-12-16').map((d) => d.id)).not.toContain('OHD')
  })
})
