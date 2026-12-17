import { describe, expect, it } from 'vitest'
import type { Flight } from '../data/flights'
import { countdown, groupTrips, travellersLabel, tripState, type Trip } from './trips'

const leg = (date: string, from = 'LIS', to = 'BCN'): Flight => ({
  id: `${from}-${to}-${date}`,
  date,
  segments: [{ airline: 'orla', from, to, dep: 460, arr: 655, minutes: 135 }],
  layovers: [],
  minutes: 135,
  stops: 0,
  price: 80,
})
const trip = (ref: string, dates: string[], extra: Partial<Trip> = {}): Trip => ({
  ref,
  createdAt: '2026-12-01T10:00:00Z',
  status: 'paid',
  total: 200,
  insurance: false,
  currency: 'EUR',
  legs: dates.map((d, i) => (i === 0 ? leg(d) : leg(d, 'BCN', 'LIS'))),
  passengers: [{ name: 'Ana Lima', type: 'adult' }],
  email: 'a@b.co',
  ...extra,
})

describe('My trips', () => {
  const today = '2026-12-15'
  const now = new Date('2026-12-15T12:00:00')

  it('puts the soonest trip first, then the rest, then past and expired', () => {
    const later = trip('LATER1', ['2027-06-12', '2027-06-16'])
    const soon = trip('SOON01', ['2027-05-14', '2027-05-18'])
    const old = trip('OLD001', ['2026-10-04', '2026-10-08'])
    const expired = trip('EXP001', ['2027-03-01'], { status: 'held', heldUntil: '2026-12-14T18:00:00' })
    const g = groupTrips([later, old, soon, expired], today, now)
    expect(g.next?.ref).toBe('SOON01')
    expect(g.upcoming.map((t) => t.ref)).toEqual(['LATER1'])
    expect(g.past.map((t) => t.ref)).toEqual(['EXP001', 'OLD001'])
    expect(tripState(expired, now)).toBe('expired')
  })

  it('keeps a trip that is happening now as the next trip', () => {
    const now2 = trip('NOW001', ['2026-12-13', '2026-12-17'])
    expect(groupTrips([now2], today, now).next?.ref).toBe('NOW001')
    expect(countdown(now2, today)).toBe('You’re on this trip now')
  })

  it('counts days and travellers in plain words', () => {
    expect(countdown(trip('A', ['2026-12-16']), today)).toBe('Tomorrow')
    expect(countdown(trip('B', ['2026-12-27']), today)).toBe('In 12 days')
    const fam = trip('C', ['2027-01-02'], {
      passengers: [
        { name: 'A', type: 'adult' },
        { name: 'B', type: 'adult' },
        { name: 'C', type: 'child' },
      ],
    })
    expect(travellersLabel(fam)).toBe('2 adults, 1 child')
  })
})
