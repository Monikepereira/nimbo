import { Plane } from 'lucide-react'
import type { ReactNode } from 'react'
import { useMediaQuery, WIDE } from '../hooks/useMediaQuery'
import { formatPrice } from '../data/currency'
import { shortDate } from '../data/dates'
import { FARES } from '../data/fares'
import { placeById } from '../data/places'
import { times } from '../search/flightText'
import { chosenLegs, passengerLabel, useSearch } from '../search/SearchContext'
import { bookingTotals } from '../search/totals'

/**
 * Resumo da viagem fixo à direita nas etapas Fare, Bags, Seats e Your details (computador, 1280 px ou mais).
 * Mudança no app em relação ao Figma (16/12/2026): o Figma só mostra o total no fim de cada tela.
 * Review e Payment (17/12/2026) passam linhas a mais (seguro), o total certo e um botão (children).
 */
export function TripSummary({
  extra = [],
  total,
  note,
  children,
}: {
  extra?: [string, string][]
  total?: number
  note?: string
  children?: ReactNode
} = {}) {
  const { search } = useSearch()
  const legs = chosenLegs(search)
  const from = placeById(search.fromId)
  const to = placeById(search.toId)
  if (!legs.length || !from || !to) return null

  const t = bookingTotals(search)
  const money = (n: number) => formatPrice(n, search.currency)
  const fare = FARES.find((f) => f.id === search.fare)
  const rows: [string, string][] = [
    [`Flights${fare ? ` (${fare.name})` : ''}`, money(t.flights)],
    ...(search.infants ? [[`Infants on lap · ${search.infants}`, money(t.infants)] as [string, string]] : []),
    ...(t.cabinCount ? [[`Cabin bags · ${t.cabinCount}`, money(t.cabin)] as [string, string]] : []),
    ...(t.checkedCount ? [[`Checked bags · ${t.checkedCount}`, money(t.checked)] as [string, string]] : []),
    ...(t.seatCount ? [[`Seats · ${t.seatCount}`, t.seats ? money(t.seats) : 'Free'] as [string, string]] : []),
  ]

  return (
    <aside aria-labelledby="trip-summary-title" className="sticky top-10 flex flex-col gap-4 rounded-lg border border-line bg-surface-raised p-5">
      <div className="flex flex-col gap-1">
        <h2 id="trip-summary-title" className="m-0 text-h3 font-bold text-navy-700">
          Your trip
        </h2>
        <p className="m-0 text-ink">
          {from.city} → {to.city}
        </p>
        <p className="m-0 text-small text-ink-muted">{passengerLabel(search)}</p>
      </div>

      <ul className="m-0 flex list-none flex-col gap-3 border-t border-line p-0 pt-4">
        {legs.map((f, i) => {
          const x = times(f)
          return (
            <li key={f.id} className="flex gap-3">
              <Plane size={18} aria-hidden="true" className={`mt-0.5 shrink-0 text-orange-800 ${i === 1 ? '-scale-x-100' : ''}`} />
              <div className="flex flex-col">
                <span className="text-small text-ink-muted">
                  {i === 0 ? 'Outbound' : 'Return'} · {shortDate(f.date)}
                </span>
                <span className="font-bold text-ink">
                  {x.dep} {f.segments[0].from} → {x.arr} {f.segments.at(-1)!.to}
                </span>
              </div>
            </li>
          )
        })}
      </ul>

      <dl className="m-0 flex flex-col gap-2 border-t border-line pt-4">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 text-small">
            <dt className="text-ink-muted">{k}</dt>
            <dd className="m-0 text-ink">{v}</dd>
          </div>
        ))}
        {extra.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 text-small">
            <dt className="text-ink-muted">{k}</dt>
            <dd className="m-0 text-ink">{v}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-3 text-small">
          <dt className="text-ink-muted">Taxes and fees</dt>
          <dd className="m-0 text-ink">Included</dd>
        </div>
      </dl>

      <div className="flex items-baseline justify-between gap-3 border-t border-line pt-4">
        <span className="font-bold text-ink">Total</span>
        <span aria-live="polite" className="text-h2 font-bold text-navy-700">
          {money(total ?? t.total)}
        </span>
      </div>
      {note && <p className="-mt-2 m-0 text-small text-ink-muted">{note}</p>}
      {children}
    </aside>
  )
}

/** Review e Payment: conteúdo à esquerda e resumo à direita no computador largo; no celular, só o conteúdo. */
export function WithTripSummary({ summary, children }: { summary: ReactNode; children: ReactNode }) {
  const wide = useMediaQuery(WIDE)
  if (!wide) return children
  return (
    <div className="grid grid-cols-[minmax(0,36rem)_20rem] items-start gap-6">
      {children}
      {summary}
    </div>
  )
}
