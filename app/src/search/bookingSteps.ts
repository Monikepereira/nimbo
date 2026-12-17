import type { SearchState } from './SearchContext'

/**
 * As 8 etapas da reserva, mostradas embaixo de "Search flights" no menu do
 * computador (mudança no app em relação ao Figma, aprovada 16/12/2026).
 */
export const BOOKING_STEPS = [
  { label: 'Search', path: '/home' },
  { label: 'Flights', path: '/results' },
  { label: 'Fare', path: '/fare' },
  { label: 'Bags', path: '/bags' },
  { label: 'Seats', path: '/seats/0' },
  { label: 'Your details', path: '/details' },
  { label: 'Review', path: '/review' },
  { label: 'Payment', path: '/payment' },
] as const

/** Em qual etapa a pessoa está (-1 fora do fluxo, como My trips ou a confirmação). */
export function stepIndexForPath(pathname: string): number {
  if (pathname === '/home') return 0
  if (pathname.startsWith('/results') || pathname.startsWith('/flight/')) return 1
  if (pathname === '/fare') return 2
  if (pathname === '/bags') return 3
  if (pathname.startsWith('/seats')) return 4
  if (pathname === '/details') return 5
  if (pathname === '/review') return 6
  if (pathname === '/payment') return 7
  return -1
}

/** A aba "Search flights" fica marcada em todo o fluxo e no assistente (que abre da busca). */
export const isSearchArea = (pathname: string) => stepIndexForPath(pathname) >= 0 || pathname.startsWith('/assistant')

// Mudou a busca: é preciso tocar em Search de novo. Mudou o voo: as etapas depois dele voltam a fechar.
const SEARCH_KEYS: (keyof SearchState)[] = ['tripType', 'fromId', 'toId', 'depart', 'ret', 'adults', 'children', 'infants']
const FLIGHT_KEYS: (keyof SearchState)[] = ['outbound', 'inbound']

/** Até onde a pessoa pode ir depois de uma mudança nos dados da reserva. */
export function capReached(reached: number, patch: Partial<SearchState>): number {
  const keys = Object.keys(patch) as (keyof SearchState)[]
  if (keys.some((k) => SEARCH_KEYS.includes(k))) return Math.min(reached, 0)
  if (keys.some((k) => FLIGHT_KEYS.includes(k))) return Math.min(reached, 1)
  return reached
}

export type StepState = 'done' | 'current' | 'locked'

/** Feita (dá para voltar), atual, ou ainda fechada (visível, sem clique). */
export function stepStates(current: number, reached: number): StepState[] {
  return BOOKING_STEPS.map((_, i) => (i === current ? 'current' : i <= Math.max(reached, current) ? 'done' : 'locked'))
}
