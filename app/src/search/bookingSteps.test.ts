import { describe, expect, it } from 'vitest'
import { BOOKING_STEPS, capReached, isSearchArea, stepIndexForPath, stepStates } from './bookingSteps'

describe('etapas da reserva no menu', () => {
  it('tem as 8 etapas, na ordem do fluxo', () => {
    expect(BOOKING_STEPS.map((s) => s.label)).toEqual([
      'Search',
      'Flights',
      'Fare',
      'Bags',
      'Seats',
      'Your details',
      'Review',
      'Payment',
    ])
  })

  it('acha a etapa pelo endereço', () => {
    expect(stepIndexForPath('/home')).toBe(0)
    expect(stepIndexForPath('/results/return')).toBe(1)
    expect(stepIndexForPath('/flight/outbound/x')).toBe(1)
    expect(stepIndexForPath('/seats/1')).toBe(4)
    expect(stepIndexForPath('/payment')).toBe(7)
    expect(stepIndexForPath('/trips')).toBe(-1)
    expect(stepIndexForPath('/confirmation/ABC123')).toBe(-1)
  })

  it('marca Search flights no fluxo e no assistente, não nas outras abas', () => {
    expect(isSearchArea('/fare')).toBe(true)
    expect(isSearchArea('/assistant')).toBe(true)
    expect(isSearchArea('/more')).toBe(false)
  })

  it('etapas feitas, atual e fechadas', () => {
    expect(stepStates(2, 2)).toEqual(['done', 'done', 'current', 'locked', 'locked', 'locked', 'locked', 'locked'])
    // voltou de Review para Fare: as que já foram feitas continuam abertas
    expect(stepStates(2, 6).slice(2)).toEqual(['current', 'done', 'done', 'done', 'done', 'locked'])
  })

  it('mudou a busca ou o voo: as etapas seguintes fecham de novo', () => {
    expect(capReached(6, { toId: 'FCO' })).toBe(0)
    expect(capReached(6, { outbound: null })).toBe(1)
    expect(capReached(6, { fare: 'plus' })).toBe(6)
    expect(capReached(6, { currency: 'GBP' })).toBe(6)
  })
})
