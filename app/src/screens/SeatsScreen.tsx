import { Check, X } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { AIRLINES } from '../data/airlines'
import { formatPrice } from '../data/currency'
import { shortDate } from '../data/dates'
import { airport } from '../data/flights'
import { LETTERS, seatIncluded, seatMap, seatPosition, seatSteps, type Seat } from '../data/seats'
import { HOME_PATH } from '../navigation'
import { primaryButton } from '../search/fields'
import { PageHeader } from '../search/PageHeader'
import { chosenLegs, passengerLabel, seatHolders, useSearch, type SeatChoice } from '../search/SearchContext'
import { bookingTotals } from '../search/totals'

const EMPTY: SeatChoice = { mode: null, picks: {} }
/** "Adult 1" → "A1", "Child 2" → "C2" (marca no assento, como no Figma). */
const tag = (name: string) => name[0] + name.split(' ')[1]

/** Figma telas 25 a 30: Seats, um passo por voo (e por trecho, se tem escala). */
export function SeatsScreen() {
  const navigate = useNavigate()
  const { step: stepParam } = useParams()
  const { search, update } = useSearch()
  const legs = chosenLegs(search)
  const steps = seatSteps(legs)
  const stepIndex = Number(stepParam ?? 0)
  const step = steps[stepIndex]
  const people = seatHolders(search)
  const [active, setActive] = useState(0)
  if (!search.outbound) return <Navigate to={HOME_PATH} replace />
  if (!step) return <Navigate to="/seats/0" replace />

  const choice = search.seats[stepIndex] ?? EMPTY
  const setChoice = (c: SeatChoice) => update({ seats: { ...search.seats, [stepIndex]: c } })
  const map = seatMap(step.flight, step.segIndex)
  const flat = map.flat()
  const free = seatIncluded(step.seg)
  const priceOf = (s: Seat) => (s.price === 0 ? 'Free' : formatPrice(s.price, search.currency))
  const cheapest = Math.min(...flat.filter((s) => !s.taken).map((s) => s.price))
  const standard = flat.find((s) => s.kind === 'standard')!.price
  const holderOf = (id: string) => Number(Object.keys(choice.picks).find((p) => choice.picks[Number(p)] === id) ?? -1)
  const seatsCost = Object.values(choice.picks).reduce((t, id) => t + (flat.find((x) => x.id === id)?.price ?? 0), 0)
  const allPicked = people.every((_, p) => choice.picks[p])
  const ready = choice.mode === 'random' || (choice.mode === 'choose' && allPicked)
  const totals = bookingTotals(search)

  const pick = (seat: Seat) => {
    const picks = { ...choice.picks, [active]: seat.id }
    setChoice({ mode: 'choose', picks })
    // Figma: depois de escolher, passa para o próximo passageiro sem assento.
    const next = people.findIndex((_, p) => !picks[p])
    if (next >= 0) setActive(next)
  }

  const a = airport(step.seg.from)
  const b = airport(step.seg.to)
  const legName = step.leg === 'outbound' ? 'Outbound' : 'Return'
  const prev = stepIndex > 0 ? steps[stepIndex - 1] : null
  const prevChoice = prev ? (search.seats[stepIndex - 1] ?? EMPTY) : null
  const prevName = prev
    ? `${prev.leg === 'outbound' ? 'Outbound' : 'Return'}${prev.count > 1 ? ` flight ${prev.segIndex + 1}` : ''}`
    : ''
  const list = (ids: string[]) => (ids.length > 1 ? `${ids.slice(0, -1).join(', ')} and ${ids.at(-1)}` : ids[0])

  return (
    <section className="flex max-w-xl flex-col gap-4">
      <PageHeader
        title={`Seats · ${legName}`}
        back={stepIndex === 0 ? '/bags' : `/seats/${stepIndex - 1}`}
        backLabel={stepIndex === 0 ? 'Back to bags' : 'Back to the previous seats'}
      />
      <p className="m-0 text-ink-muted">
        {a.city} → {b.city} · {shortDate(step.flight.date)}
        {step.count > 1 && ` · Flight ${step.segIndex + 1} of ${step.count}`}
        {' · '}
        {AIRLINES[step.seg.airline].name}
      </p>

      {prevChoice?.mode && (
        <p className="m-0 flex items-center gap-2 rounded-sm bg-success-soft px-4 py-3 text-success-strong">
          <Check size={18} aria-hidden="true" />
          {prevChoice.mode === 'random'
            ? `${prevName} seats: assigned at check-in`
            : `${prevName} seats: ${list(Object.values(prevChoice.picks))}`}
        </p>
      )}

      <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
        <legend className="sr-only">How do you want your seats?</legend>
        {[
          {
            mode: 'choose' as const,
            label: free ? `Choose your seats · included with ${AIRLINES[step.seg.airline].name}` : `Choose your seats · from ${formatPrice(cheapest, search.currency)}`,
          },
          { mode: 'random' as const, label: 'Random seats · Free' },
        ].map((o) => {
          const on = choice.mode === o.mode
          return (
            <label
              key={o.mode}
              className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-sm bg-surface-raised px-4 py-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-navy-700 ${
                on ? 'border-2 border-navy-700 px-[15px] font-bold' : 'border border-border-field'
              }`}
            >
              <input
                type="radio"
                name="seat-mode"
                checked={on}
                onChange={() => setChoice({ mode: o.mode, picks: o.mode === 'random' ? {} : choice.picks })}
                className="size-5 shrink-0 accent-navy-700"
              />
              {o.label}
            </label>
          )
        })}
      </fieldset>

      {choice.mode === null && (
        <p className="m-0 text-small text-ink-muted">Random seats are assigned at check-in. You may not sit together.</p>
      )}
      {choice.mode === 'random' && (
        <p className="m-0 flex items-center gap-2 rounded-sm bg-success-soft px-4 py-3 font-bold text-success-strong">
          <Check size={18} aria-hidden="true" /> Seats will be assigned for free at check-in.
        </p>
      )}

      {choice.mode === 'choose' && (
        <div className="flex flex-col gap-3 rounded-md border-2 border-navy-700 bg-surface-raised p-3">
          <div role="group" aria-label="Choose a seat for" className="sticky top-0 z-10 -mx-3 -mt-3 grid grid-cols-2 gap-2 rounded-t-md bg-surface-raised p-3">
            {people.map((name, p) => {
              const seat = choice.picks[p]
              const on = active === p
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setActive(p)}
                  className={`flex min-h-14 flex-col items-center justify-center rounded-sm px-2 ${
                    on ? 'border-2 border-navy-700 bg-navy-50' : 'border border-border-field'
                  }`}
                >
                  <span className="font-bold text-ink">{name}</span>
                  <span className="flex items-center gap-1 text-small text-ink-muted">
                    {seat ? (
                      <>
                        Seat {seat} <Check size={14} aria-hidden="true" className="text-success" />
                      </>
                    ) : (
                      'Choose a seat'
                    )}
                  </span>
                </button>
              )
            })}
          </div>

          <div aria-hidden="true" className="flex flex-wrap gap-x-4 gap-y-1 text-small text-ink">
            <span className="flex items-center gap-1.5">
              <span className="size-4 rounded-[4px] border-2 border-navy-700" /> Available
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-4 rounded-[4px] bg-navy-700" /> Selected
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-4 rounded-[4px] bg-line" /> Taken
            </span>
            {!free && (
              <span className="flex items-center gap-1.5">
                <span className="size-4 rounded-[4px] border-2 border-navy-700 bg-orange-100" /> Front or extra legroom
              </span>
            )}
          </div>
          <p className="m-0 text-small text-ink-muted">
            {free
              ? `Seats are included with ${AIRLINES[step.seg.airline].name}.`
              : `Standard seat ${formatPrice(standard, search.currency)} · price shown on each seat.`}
          </p>

          <div className="mx-auto grid grid-cols-[repeat(3,44px)_26px_repeat(3,44px)] gap-1 text-center">
            {LETTERS.slice(0, 3).map((l) => (
              <span key={l} aria-hidden="true" className="text-small text-ink-muted">
                {l}
              </span>
            ))}
            <span aria-hidden="true" />
            {LETTERS.slice(3).map((l) => (
              <span key={l} aria-hidden="true" className="text-small text-ink-muted">
                {l}
              </span>
            ))}
            {map.map((row) => {
              const cell = (s: Seat) => {
                const holder = holderOf(s.id)
                const mine = holder === active
                const other = holder >= 0 && !mine
                const label = s.taken
                  ? `Seat ${s.id}, taken`
                  : holder >= 0
                    ? `Seat ${s.id}, selected for ${people[holder]}`
                    : `Seat ${s.id}, ${seatPosition(s.letter)}${s.kind === 'legroom' ? ', extra legroom' : s.kind === 'front' ? ', front' : ''}, ${priceOf(s)}`
                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={s.taken || other}
                    aria-label={label}
                    aria-pressed={holder >= 0}
                    onClick={() => pick(s)}
                    className={`flex h-11 items-center justify-center rounded-sm text-[13px] font-bold tracking-tight ${
                      s.taken
                        ? 'bg-line text-ink-muted'
                        : holder >= 0
                          ? 'bg-navy-700 text-white'
                          : `border-2 border-navy-700 text-ink hover:bg-navy-50 ${s.kind !== 'standard' ? 'bg-orange-100' : 'bg-surface-raised'}`
                    }`}
                  >
                    {s.taken ? <X size={16} aria-hidden="true" /> : holder >= 0 ? tag(people[holder]) : priceOf(s)}
                  </button>
                )
              }
              return [
                ...row.slice(0, 3).map(cell),
                <span key={`r${row[0].row}`} aria-hidden="true" className="flex items-center justify-center text-small text-ink-muted">
                  {row[0].row}
                </span>,
                ...row.slice(3).map(cell),
              ]
            })}
          </div>
        </div>
      )}

      {choice.mode === 'choose' && Object.keys(choice.picks).length > 0 && (
        <p aria-live="polite" className="m-0 rounded-sm bg-navy-50 px-4 py-3 font-bold text-ink">
          Seats:{' '}
          {people
            .map((name, p) => (choice.picks[p] ? `${choice.picks[p]} ${name}` : null))
            .filter(Boolean)
            .join(' · ')}{' '}
          · {seatsCost === 0 ? 'Free' : formatPrice(seatsCost, search.currency)}
        </p>
      )}

      <div className="flex items-baseline justify-between border-t border-line pt-4">
        <span className="text-ink-muted">Total · {passengerLabel(search)}</span>
        <span aria-live="polite" className="text-price font-bold text-ink">
          {formatPrice(totals.total, search.currency)}
        </span>
      </div>
      <button
        type="button"
        disabled={!ready}
        onClick={() => {
          setActive(0)
          navigate(stepIndex + 1 < steps.length ? `/seats/${stepIndex + 1}` : '/details')
        }}
        className={primaryButton}
      >
        Continue
      </button>
    </section>
  )
}
