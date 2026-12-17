import { describe, expect, it } from 'vitest'
import { EMPTY_TRAVELLER } from '../data/details'
import { autofillTravellers } from './account'

describe('sample account', () => {
  it('fills adults and children with the saved people of the same type', () => {
    const out = autofillTravellers(['adult', 'adult', 'child'], [EMPTY_TRAVELLER, EMPTY_TRAVELLER, EMPTY_TRAVELLER])
    expect(out.map((t) => t.first)).toEqual(['Alex', 'Jamie', 'Lily'])
  })
  it('leaves a passenger empty when nobody saved fits', () => {
    const out = autofillTravellers(['adult', 'infant', 'adult', 'adult'], Array(4).fill(EMPTY_TRAVELLER))
    expect(out.map((t) => t.first)).toEqual(['Alex', '', 'Jamie', ''])
  })
})
