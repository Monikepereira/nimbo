import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { CURRENCIES, type CurrencyCode } from '../data/currency'
import type { IsoDate } from '../data/dates'
import type { Contact, PassengerType, Traveller } from '../data/details'
import type { BagCount, FareId } from '../data/fares'
import type { Flight } from '../data/flights'
import { capReached } from './bookingSteps'

export type TripType = 'return' | 'oneway'
export type SortBy = 'recommended' | 'cheapest' | 'fastest' | 'earliest'
export type DayPart = 'morning' | 'afternoon' | 'evening'
export type Filters = { directOnly: boolean; times: DayPart[]; airports: string[] }
export type SeatChoice = { mode: 'choose' | 'random' | null; picks: Record<number, string> }
export const NO_BAGS: BagCount = { cabin: 0, checked: 0 }
export const NO_FILTERS: Filters = { directOnly: false, times: [], airports: [] }
export type SearchState = {
  tripType: TripType
  fromId: string | null
  toId: string | null
  depart: IsoDate | null
  ret: IsoDate | null
  adults: number
  children: number
  infants: number
  currency: CurrencyCode
  sort: SortBy
  filters: Filters
  outbound: Flight | null
  inbound: Flight | null
  fare: FareId
  /** Malas extras iguais para todos os passageiros e voos. */
  bagsSame: BagCount
  /** Malas por passageiro (índice) e por voo, quando a pessoa personaliza. */
  bagsCustom: Record<number, BagCount[]>
  /** Assentos por passo (trecho): escolher ou aleatório, e o assento de cada passageiro. */
  seats: Record<number, SeatChoice>
  /** Your details: dados de cada passageiro (adultos, crianças, bebês) e o contato. */
  travellers: Traveller[]
  contact: Contact
  /** Etapa mais longe a que a pessoa já chegou (para o menu de etapas). */
  reached: number
}

// Figma: o cenário começa saindo de Dublin, 1 adulto, EUR.
export const INITIAL_SEARCH: SearchState = {
  tripType: 'return',
  fromId: 'DUB',
  toId: null,
  depart: null,
  ret: null,
  adults: 1,
  children: 0,
  infants: 0,
  currency: 'EUR',
  sort: 'recommended',
  filters: NO_FILTERS,
  outbound: null,
  inbound: null,
  fare: 'basic',
  bagsSame: NO_BAGS,
  bagsCustom: {},
  seats: {},
  travellers: [],
  contact: { email: '', country: '', phone: '' },
  reached: 0,
}

const KEY = 'nimbo.search'
const RECENT_KEY = 'nimbo.recent'
const CURRENCY_KEY = 'nimbo.currency'

function savedCurrency(): CurrencyCode | null {
  try {
    const c = localStorage.getItem(CURRENCY_KEY)
    return CURRENCIES.some((x) => x.code === c) ? (c as CurrencyCode) : null
  } catch {
    return null
  }
}

type Ctx = {
  search: SearchState
  update: (patch: Partial<SearchState>) => void
  recent: string[]
  addRecent: (toId: string) => void
}
const SearchContext = createContext<Ctx | null>(null)

function load<T>(storage: Storage, key: string, fallback: T): T {
  try {
    const raw = storage.getItem(key)
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback
  } catch {
    return fallback
  }
}

/** Guarda a busca enquanto a aba está aberta: abrir o assistente não apaga nada. */
export function SearchProvider({ children }: { children: ReactNode }) {
  // A moeda escolhida em More (ou na busca) fica guardada para as próximas visitas.
  const [search, setSearch] = useState<SearchState>(() =>
    load(sessionStorage, KEY, { ...INITIAL_SEARCH, currency: savedCurrency() ?? INITIAL_SEARCH.currency }),
  )
  const [recent, setRecent] = useState<string[]>(() => load(localStorage, RECENT_KEY, { list: [] as string[] }).list)

  useEffect(() => sessionStorage.setItem(KEY, JSON.stringify(search)), [search])
  useEffect(() => localStorage.setItem(CURRENCY_KEY, search.currency), [search.currency])
  useEffect(() => localStorage.setItem(RECENT_KEY, JSON.stringify({ list: recent })), [recent])

  const update = (patch: Partial<SearchState>) =>
    setSearch((s) => ({ ...s, reached: capReached(s.reached, patch), ...patch }))
  const addRecent = (toId: string) => setRecent((r) => [toId, ...r.filter((x) => x !== toId)].slice(0, 3))

  return <SearchContext value={{ search, update, recent, addRecent }}>{children}</SearchContext>
}

export function useSearch() {
  const ctx = useContext(SearchContext)
  if (!ctx) throw new Error('useSearch fora do SearchProvider')
  return ctx
}

export const passengerLabel = ({ adults, children, infants }: Pick<SearchState, 'adults' | 'children' | 'infants'>) =>
  [
    `${adults} ${adults === 1 ? 'adult' : 'adults'}`,
    children ? `${children} ${children === 1 ? 'child' : 'children'}` : '',
    infants ? `${infants} ${infants === 1 ? 'infant' : 'infants'}` : '',
  ]
    .filter(Boolean)
    .join(', ')

/** "Adult 1", "Adult 2", "Child 1"... (bebês viajam no colo, sem malas próprias). */
export const seatHolders = ({ adults, children }: Pick<SearchState, 'adults' | 'children'>) => [
  ...Array.from({ length: adults }, (_, i) => `Adult ${i + 1}`),
  ...Array.from({ length: children }, (_, i) => `Child ${i + 1}`),
]

/** Voos escolhidos, na ordem ida e volta. */
export const chosenLegs = (s: SearchState) =>
  [s.outbound, s.tripType === 'return' ? s.inbound : null].filter((f): f is Flight => !!f)

/** Todos os passageiros, bebês incluídos (Your details pede os dados de todos). */
export const passengerList = ({ adults, children, infants }: Pick<SearchState, 'adults' | 'children' | 'infants'>) => [
  ...Array.from({ length: adults }, () => 'adult' as PassengerType),
  ...Array.from({ length: children }, () => 'child' as PassengerType),
  ...Array.from({ length: infants }, () => 'infant' as PassengerType),
]
