import { describe, expect, it } from 'vitest'
import type { Flight } from '../data/flights'
import { checkInFor, upcomingCheckIns } from './checkin'
import type { Trip } from './trips'

const leg = (date: string, airline: Flight['segments'][0]['airline'], dep = 600): Flight => ({
  id: `${airline}-${date}`,
  date,
  segments: [{ airline, from: 'LIS', to: 'BCN', dep, arr: dep + 120, minutes: 120 }],
  layovers: [],
  minutes: 120,
  stops: 0,
  price: 80,
})
const trip = (ref: string, legs: Flight[], extra: Partial<Trip> = {}): Trip => ({
  ref, createdAt: '', status: 'paid', total: 100, insurance: false, currency: 'EUR', legs,
  passengers: [{ name: 'A', type: 'adult' }], email: 'a@b.co', ...extra,
})

describe('check-in', () => {
  it('opens 48 hours before on Orla Air and 24 on Brisk Air, closes 2 hours before', () => {
    const now = new Date('2027-05-13T09:00:00')
    const orla = checkInFor(trip('A', []), leg('2027-05-14', 'orla'), now) // 10:00 next day
    expect(orla.status).toBe('open')
    const brisk = checkInFor(trip('B', []), leg('2027-05-14', 'brisk'), now)
    expect(brisk.status).toBe('soon')
    const late = checkInFor(trip('C', []), leg('2027-05-13', 'orla'), now) // 10:00 today
    expect(late.status).toBe('closed')
  })

  it('lists flights not yet gone, soonest first, without expired holds', () => {
    const now = new Date('2027-05-13T09:00:00')
    const t1 = trip('T1', [leg('2027-05-20', 'orla'), leg('2027-05-25', 'orla')])
    const t2 = trip('T2', [leg('2027-05-12', 'orla'), leg('2027-05-15', 'brisk')])
    const gone = trip('X', [leg('2027-05-30', 'orla')], { status: 'held', heldUntil: '2027-05-01T00:00:00' })
    const list = upcomingCheckIns([t1, t2, gone], now)
    expect(list.map((c) => c.flight.date)).toEqual(['2027-05-15', '2027-05-20', '2027-05-25'])
  })
})
