import { useSyncExternalStore } from 'react'
import type { Contact, PassengerType, Traveller } from '../data/details'

/**
 * Conta de exemplo (sem servidor, sem senha): "Sign in" entra com um toque na conta da Alex Morgan.
 * Decisão 16/12: nada de campo de senha num site público, porque não existe conta de verdade.
 */
export const SAMPLE_ACCOUNT = {
  first: 'Alex',
  last: 'Morgan',
  dob: '14 / 05 / 1990',
  contact: { email: 'alex.morgan@example.com', country: 'IE', phone: '87 000 1234' } satisfies Contact,
  /** Pessoas que viajam com ela, usadas para preencher os outros passageiros. */
  saved: [
    { first: 'Alex', last: 'Morgan', dob: '14 / 05 / 1990', type: 'adult' },
    { first: 'Jamie', last: 'Morgan', dob: '02 / 09 / 1988', type: 'adult' },
    { first: 'Lily', last: 'Morgan', dob: '21 / 03 / 2019', type: 'child' },
  ] satisfies (Traveller & { type: PassengerType })[],
}

const KEY = 'nimbo.signedIn'
const listeners = new Set<() => void>()
const read = () => {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}
function set(value: boolean) {
  if (value) localStorage.setItem(KEY, '1')
  else localStorage.removeItem(KEY)
  listeners.forEach((l) => l())
}

export const signIn = () => set(true)
export const signOut = () => set(false)

export function useSignedIn() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    read,
    () => false,
  )
}

/** Preenche cada passageiro com a primeira pessoa salva do mesmo tipo (adulto, criança). */
export function autofillTravellers(types: PassengerType[], current: Traveller[]): Traveller[] {
  const pool = [...SAMPLE_ACCOUNT.saved]
  return types.map((type, i) => {
    const k = pool.findIndex((p) => p.type === type)
    if (k < 0) return current[i]
    const [p] = pool.splice(k, 1)
    return { first: p.first, last: p.last, dob: p.dob }
  })
}
