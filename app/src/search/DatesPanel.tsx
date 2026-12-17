import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { formatPrice, formatPriceShort } from '../data/currency'
import {
  addDays,
  BOOKING_WINDOW_DAYS,
  daysBetween,
  fromIso,
  monthGrid,
  monthTitle,
  rangeLabel,
  shortDate,
  spokenDate,
  todayIso,
  type IsoDate,
} from '../data/dates'
import { placeById } from '../data/places'
import { lowestFare, priceBands } from '../data/prices'
import { CurrencySelect, primaryButton } from './fields'
import { useSearch } from './SearchContext'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const BAND_BG = { low: 'bg-success-soft', mid: 'bg-surface-raised', high: 'bg-error-soft' }

/**
 * Figma telas 05 a 07: Depart e Return no topo, um mês por vez com setas,
 * preço embaixo de cada dia (verde = mais barato, vermelho = mais caro),
 * dias passados desligados, Clear, resumo da viagem e Confirm dates.
 */
/** startMonth: mês em que o calendário abre (o carrossel manda o mês do preço mais barato). */
export function DatesPanel({ onConfirm, startMonth }: { onConfirm: () => void; startMonth?: IsoDate | null }) {
  const { search, update } = useSearch()
  const { tripType, depart, ret, currency } = search
  const from = placeById(search.fromId)
  const to = placeById(search.toId)
  const today = todayIso()
  const lastDay = addDays(today, BOOKING_WINDOW_DAYS)
  const isReturn = tripType === 'return'
  const [picking, setPicking] = useState<'depart' | 'return'>(isReturn && depart && !ret ? 'return' : 'depart')
  const start = fromIso(depart ?? startMonth ?? today)
  const [view, setView] = useState({ y: start.getFullYear(), m: start.getMonth() })

  const pickingReturn = isReturn && picking === 'return' && !!depart
  // Preço da volta é no sentido contrário (To → From).
  // O dia da ida continua mostrando o preço da ida.
  const fare = (d: IsoDate) =>
    from && to ? (pickingReturn && d !== depart ? lowestFare(to, from, d, today) : lowestFare(from, to, d, today)) : null
  const firstAllowed = pickingReturn ? depart! : today
  const enabled = (d: IsoDate) => d >= firstAllowed && d <= lastDay

  const cells = monthGrid(view.y, view.m)
  const visiblePrices = cells.filter((d): d is IsoDate => !!d && enabled(d)).map((d) => fare(d) ?? 0)
  const band = priceBands(visiblePrices.length ? visiblePrices : [0])

  const firstView = fromIso(today)
  const lastView = fromIso(lastDay)
  const canPrev = view.y * 12 + view.m > firstView.getFullYear() * 12 + firstView.getMonth()
  const canNext = view.y * 12 + view.m < lastView.getFullYear() * 12 + lastView.getMonth()
  const move = (n: number) => setView(({ y, m }) => ({ y: y + Math.floor((m + n) / 12), m: (((m + n) % 12) + 12) % 12 }))

  const choose = (d: IsoDate) => {
    if (!isReturn) {
      update({ depart: d, ret: null })
    } else if (pickingReturn) {
      update({ ret: d })
    } else {
      update({ depart: d, ret: ret && ret >= d ? ret : null })
      setPicking('return')
    }
  }

  const complete = !!depart && (!isReturn || !!ret)
  const total =
    complete && from && to
      ? lowestFare(from, to, depart!, today) + (isReturn ? lowestFare(to, from, ret!, today) : 0)
      : null
  const nights = isReturn && depart && ret ? daysBetween(depart, ret) : 0

  const box = (which: 'depart' | 'return', value: IsoDate | null) => {
    const active = isReturn ? (which === 'return' ? pickingReturn : !pickingReturn) : true
    return (
      <button
        type="button"
        aria-pressed={active}
        disabled={which === 'return' && !depart}
        onClick={() => setPicking(which)}
        className={`flex min-h-14 flex-1 flex-col items-start justify-center rounded-sm px-3 text-left ${
          active ? 'border-2 border-navy-700 px-[11px]' : 'border border-border-field'
        }`}
      >
        <span className="text-small text-ink-muted">{which === 'depart' ? 'Depart' : 'Return'}</span>
        <span className={value ? 'font-bold text-ink' : 'text-ink-muted'}>{value ? shortDate(value) : 'Select date'}</span>
      </button>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        {box('depart', depart)}
        {isReturn && box('return', ret)}
      </div>

      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous month"
          disabled={!canPrev}
          onClick={() => move(-1)}
          className="flex size-11 items-center justify-center rounded-pill text-navy-700 hover:bg-navy-50 disabled:text-line"
        >
          <ChevronLeft size={22} aria-hidden="true" />
        </button>
        <h2 aria-live="polite" className="m-0 text-body font-bold text-ink">
          {monthTitle(view.y, view.m)}
        </h2>
        <button
          type="button"
          aria-label="Next month"
          disabled={!canNext}
          onClick={() => move(1)}
          className="flex size-11 items-center justify-center rounded-pill text-navy-700 hover:bg-navy-50 disabled:text-line"
        >
          <ChevronRight size={22} aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center">
        {WEEKDAYS.map((w) => (
          <span key={w} aria-hidden="true" className="pb-1 text-small text-ink-muted">
            {w}
          </span>
        ))}
        {cells.map((d, i) => {
          if (!d) return <span key={`e${i}`} />
          const on = enabled(d)
          const price = on ? fare(d) : null
          const isStart = d === depart
          const isEnd = d === ret
          const inRange = !!depart && !!ret && d > depart && d < ret
          const selected = isStart || isEnd
          const bg = selected ? 'bg-navy-700 text-white' : inRange ? 'bg-navy-50 ring-2 ring-inset ring-navy-200' : on && price !== null ? BAND_BG[band(price)] : ''
          return (
            <button
              key={d}
              type="button"
              disabled={!on}
              aria-pressed={selected}
              aria-label={`${spokenDate(d)}${price !== null ? `, from ${formatPrice(price, currency)}` : ''}${isStart ? ', departure' : isEnd ? ', return' : ''}`}
              onClick={() => choose(d)}
              className={`mx-auto flex min-h-13 w-full max-w-12 flex-col items-center justify-center rounded-sm leading-tight ${bg} ${
                on ? 'text-ink hover:outline-2 hover:outline-navy-500' : 'cursor-default text-ink-muted'
              } ${selected ? 'text-white' : ''}`}
            >
              <span className={`text-body ${selected ? 'font-bold' : ''}`}>{fromIso(d).getDate()}</span>
              <span className="text-[12px] tracking-tight">{price !== null ? formatPriceShort(price, currency) : '–'}</span>
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-small text-ink">
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="size-4 rounded-[4px] border border-border-field bg-success-soft" />
          Lowest prices
        </span>
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="size-4 rounded-[4px] border border-border-field bg-error-soft" />
          Higher prices
        </span>
      </div>
      <CurrencySelect value={currency} onChange={(c) => update({ currency: c })} label="Prices per adult, one way ·" />

      <p aria-live="polite" className="m-0 font-bold text-ink">
        {complete && total !== null ? (
          <>
            {isReturn ? `${rangeLabel(depart!, ret!)} · ${nights} ${nights === 1 ? 'night' : 'nights'}` : shortDate(depart!)}
            <br />
            from {formatPrice(total, currency)} per adult
          </>
        ) : pickingReturn ? (
          'Now select your return date'
        ) : (
          ''
        )}
      </p>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => {
            update({ depart: null, ret: null })
            setPicking('depart')
          }}
          disabled={!depart}
          className="min-h-11 px-2 font-bold text-navy-700 underline underline-offset-2 disabled:text-ink-muted disabled:no-underline"
        >
          Clear
        </button>
        <button type="button" disabled={!complete} onClick={onConfirm} className={primaryButton}>
          Confirm dates
        </button>
      </div>
    </div>
  )
}
