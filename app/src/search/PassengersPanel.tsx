import { Minus, Plus } from 'lucide-react'
import { secondaryButton } from './fields'
import { useSearch } from './SearchContext'

const MAX_SEATS = 9

/** Figma telas 09 e 10: Adults, Children e Infants com − e +, e Done. */
export function PassengersPanel({ onDone }: { onDone: () => void }) {
  const { search, update } = useSearch()
  const { adults, children, infants } = search
  const seats = adults + children
  const rows = [
    { key: 'adults', label: 'Adults', hint: 'Age 16+', value: adults, min: 1, max: MAX_SEATS - children, one: 'adult' },
    { key: 'children', label: 'Children', hint: 'Age 2–15', value: children, min: 0, max: MAX_SEATS - adults, one: 'child' },
    // Um bebê viaja no colo de um adulto.
    { key: 'infants', label: 'Infants', hint: 'Under 2', value: infants, min: 0, max: adults, one: 'infant' },
  ] as const

  const set = (key: (typeof rows)[number]['key'], value: number) => {
    const next = { adults, children, infants, [key]: value }
    update({ ...next, infants: Math.min(next.infants, next.adults) })
  }

  return (
    <div className="flex flex-col gap-3">
      {rows.map((r) => (
        <div key={r.key} className="flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <span id={`pax-${r.key}`} className="font-bold text-ink">
              {r.label}
            </span>
            <span className="text-small text-ink-muted">{r.hint}</span>
          </div>
          <div role="group" aria-labelledby={`pax-${r.key}`} className="flex items-center gap-2">
            <button
              type="button"
              aria-label={`Remove ${r.one}`}
              disabled={r.value <= r.min}
              onClick={() => set(r.key, r.value - 1)}
              className="flex size-11 items-center justify-center rounded-pill border-2 border-navy-700 text-navy-700 hover:bg-navy-50 disabled:border-line disabled:text-ink-muted disabled:hover:bg-transparent"
            >
              <Minus size={20} aria-hidden="true" />
            </button>
            <output aria-live="polite" className="w-6 text-center text-body font-bold text-ink">
              {r.value}
            </output>
            <button
              type="button"
              aria-label={`Add ${r.one}`}
              disabled={r.value >= r.max}
              onClick={() => set(r.key, r.value + 1)}
              className="flex size-11 items-center justify-center rounded-pill border-2 border-navy-700 text-navy-700 hover:bg-navy-50 disabled:border-line disabled:text-ink-muted disabled:hover:bg-transparent"
            >
              <Plus size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      ))}
      {(seats >= MAX_SEATS || infants >= adults) && (
        <p className="m-0 text-small text-ink-muted">
          {seats >= MAX_SEATS ? 'You can book up to 9 seats at a time. ' : ''}
          {infants >= adults && infants > 0 ? 'Each infant travels on the lap of an adult.' : ''}
        </p>
      )}
      <button type="button" onClick={onDone} className={secondaryButton}>
        Done
      </button>
    </div>
  )
}
