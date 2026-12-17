import { describe, expect, it } from 'vitest'
import { bagsTotal, farePerPerson, legExtras, maxExtra } from './fares'
import type { Flight } from './flights'

const leg = (airline: Flight['segments'][0]['airline'], price: number, minutes = 80): Flight => ({
  id: airline,
  date: '2027-03-12',
  segments: [{ airline, from: 'DUB', to: 'LGW', dep: 425, arr: 505, minutes }],
  layovers: [],
  minutes,
  stops: 0,
  price,
})

describe('tarifas e malas', () => {
  const legs = [leg('tidewing', 95), leg('tidewing', 99)]
  it('Basic é a soma dos dois voos, como no Figma (€95 + €99 = €194)', () => {
    expect(farePerPerson(legs, 'basic')).toBe(194)
    expect(farePerPerson(legs, 'regular')).toBe(234)
    expect(farePerPerson(legs, 'plus')).toBe(278)
  })
  it('Brisk cobra mais pelos extras que a Solenne', () => {
    expect(legExtras(leg('brisk', 50)).cabin).toBeGreaterThan(legExtras(leg('solenne', 50)).cabin)
  })
  it('malas extras somam por passageiro e por voo', () => {
    // Figma tela 23: 1 mala de mão na ida e na volta para 1 adulto = €40
    expect(bagsTotal(legs, [[{ cabin: 0, checked: 0 }, { cabin: 0, checked: 0 }], [{ cabin: 1, checked: 0 }, { cabin: 1, checked: 0 }]])).toBe(40)
  })
  it('tarifa que inclui a mala de mão não deixa comprar outra', () => {
    expect(maxExtra('basic', 'cabin')).toBe(1)
    expect(maxExtra('regular', 'cabin')).toBe(0)
    expect(maxExtra('plus', 'checked')).toBe(2)
  })
})
