import { Check, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { formatPrice, type CurrencyCode } from '../data/currency'
import { bagsTotal, farePerPerson, FARES, infantFee, legExtras, maxExtra, type BagCount } from '../data/fares'
import type { Flight } from '../data/flights'
import { HOME_PATH } from '../navigation'
import { primaryButton, secondaryButton, Stepper } from '../search/fields'
import { PageHeader } from '../search/PageHeader'
import { chosenLegs, passengerLabel, seatHolders, useSearch } from '../search/SearchContext'

const KINDS = [
  { key: 'cabin', label: 'Cabin bag 10 kg', noun: 'cabin bag' },
  { key: 'checked', label: 'Checked bag 20 kg', noun: 'checked bag' },
] as const
type Kind = (typeof KINDS)[number]['key']

/** "€20 per flight", ou "€25 outbound · €20 return" se as companhias cobram diferente. */
function priceText(legs: Flight[], kind: Kind, currency: CurrencyCode) {
  const p = legs.map((l) => legExtras(l)[kind])
  return p.every((x) => x === p[0])
    ? `${formatPrice(p[0], currency)} per flight`
    : `${formatPrice(p[0], currency)} outbound · ${formatPrice(p[1], currency)} return`
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** "2 cabin bags · outbound and return" */
function summary(perLeg: BagCount[]) {
  const cabin = perLeg.reduce((s, b) => s + b.cabin, 0)
  const checked = perLeg.reduce((s, b) => s + b.checked, 0)
  if (!cabin && !checked) return 'No extra bags'
  const which = perLeg.map((b, i) => (b.cabin || b.checked ? (i === 0 ? 'outbound' : 'return') : null)).filter(Boolean)
  const what = [cabin ? plural(cabin, 'cabin bag') : '', checked ? plural(checked, 'checked bag') : ''].filter(Boolean).join(', ')
  return `${what} · ${which.join(' and ')}`
}

/** Figma telas 20 a 24: Add bags (optional). */
export function BagsScreen() {
  const navigate = useNavigate()
  const { search, update } = useSearch()
  const legs = chosenLegs(search)
  const people = seatHolders(search)
  const [customOpen, setCustomOpen] = useState(Object.keys(search.bagsCustom).length > 0)
  const [editing, setEditing] = useState<number | null>(null)
  const [askReturn, setAskReturn] = useState<{ person: number; kind: Kind } | null>(null)
  if (!search.outbound || legs.length === 0) return <Navigate to={HOME_PATH} replace />

  const fare = FARES.find((f) => f.id === search.fare)!
  const kinds = KINDS.filter((k) => maxExtra(search.fare, k.key) > 0)
  const bagsOf = (p: number) => search.bagsCustom[p] ?? legs.map(() => search.bagsSame)
  const allBags = people.map((_, p) => bagsOf(p))
  const extras = bagsTotal(legs, allBags)
  const seats = search.adults + search.children
  const total = farePerPerson(legs, search.fare) * seats + infantFee(legs) * search.infants + extras

  const setPerson = (p: number, leg: number, kind: Kind, value: number) => {
    const next = bagsOf(p).map((b, i) => (i === leg ? { ...b, [kind]: value } : b))
    update({ bagsCustom: { ...search.bagsCustom, [p]: next } })
    // Figma tela 23: depois de pôr uma mala na ida, pergunta se quer a mesma na volta.
    const addedOnOutbound = leg === 0 && value > bagsOf(p)[0][kind]
    if (addedOnOutbound && legs.length === 2 && next[1][kind] < value) setAskReturn({ person: p, kind })
    else if (leg === 0) setAskReturn(null)
  }

  return (
    <section className="flex max-w-xl flex-col gap-4">
      <PageHeader title="Add bags (optional)" back="/fare" backLabel="Back to fares" />
      <p className="m-0 text-ink-muted">
        Included for everyone: small bag under the seat (40 × 30 × 20 cm)
        {fare.includes.checked
          ? `. Your ${fare.name} fare also includes a cabin bag 10 kg and a checked bag 20 kg.`
          : fare.includes.cabin
            ? `. Your ${fare.name} fare also includes a cabin bag 10 kg.`
            : '.'}
      </p>

      <div className="flex flex-col gap-4 rounded-md border-2 border-navy-700 bg-surface-raised p-4">
        <h2 className="m-0 text-body font-bold text-ink">
          {Object.keys(search.bagsCustom).length ? 'Same for all other passengers and flights' : 'Same for all passengers and flights'}
        </h2>
        {kinds.map((k) => (
          <div key={k.key} className="flex items-center justify-between gap-3">
            <div className="flex flex-col">
              <span id={`same-${k.key}`} className="font-bold text-ink">
                {k.label}
              </span>
              <span className="text-small text-ink-muted">{priceText(legs, k.key, search.currency)}</span>
            </div>
            <Stepper
              value={search.bagsSame[k.key]}
              max={maxExtra(search.fare, k.key)}
              onChange={(n) => update({ bagsSame: { ...search.bagsSame, [k.key]: n } })}
              labelledBy={`same-${k.key}`}
              noun={k.noun}
            />
          </div>
        ))}
      </div>

      <button
        type="button"
        aria-expanded={customOpen}
        aria-controls="custom-bags"
        onClick={() => setCustomOpen(!customOpen)}
        className="flex min-h-11 items-center gap-1 self-start font-bold text-navy-700 underline underline-offset-2"
      >
        Customise per passenger or flight
        <ChevronDown size={18} aria-hidden="true" className={customOpen ? 'rotate-180' : ''} />
      </button>

      {customOpen && (
        <ul id="custom-bags" className="m-0 flex list-none flex-col gap-3 p-0">
          {people.map((name, p) => {
            const open = editing === p
            const mine = bagsOf(p)
            return (
              <li
                key={name}
                className={`rounded-md bg-surface-raised p-4 ${open ? 'border-2 border-navy-700 p-[15px]' : 'border border-border-field'}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex flex-col">
                    <h3 id={`p${p}`} className="m-0 text-body font-bold text-ink">
                      {name}
                    </h3>
                    {!open && <span className="text-small text-ink-muted">{summary(mine)}</span>}
                  </div>
                  {!open && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(p)
                        setAskReturn(null)
                      }}
                      className="min-h-11 px-1 font-bold text-navy-700 underline underline-offset-2"
                    >
                      {summary(mine) === 'No extra bags' ? 'Add bags' : 'Edit'}
                      <span className="sr-only"> for {name}</span>
                    </button>
                  )}
                </div>
                {open && (
                  <div className="mt-2 flex flex-col gap-3">
                    {legs.map((leg, li) => (
                      <div key={leg.id} className="flex flex-col gap-3">
                        <p className="m-0 text-small text-ink-muted">
                          {li === 0 ? 'Outbound' : 'Return'} · {leg.segments[0].from} → {leg.segments.at(-1)!.to}
                        </p>
                        {kinds.map((k) => {
                          const value = mine[li][k.key]
                          const id = `p${p}-l${li}-${k.key}`
                          return (
                            <div key={k.key} className="flex flex-col gap-3">
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex flex-col">
                                  <span id={id} className="font-bold text-ink">
                                    {k.label}
                                  </span>
                                  {value > 0 ? (
                                    <span className="flex items-center gap-1 text-small text-success">
                                      <Check size={14} aria-hidden="true" /> Added ·{' '}
                                      {formatPrice(legExtras(leg)[k.key] * value, search.currency)}
                                    </span>
                                  ) : (
                                    <span className="text-small text-ink-muted">
                                      {formatPrice(legExtras(leg)[k.key], search.currency)} per flight
                                    </span>
                                  )}
                                </div>
                                <Stepper
                                  value={value}
                                  max={maxExtra(search.fare, k.key)}
                                  onChange={(n) => setPerson(p, li, k.key, n)}
                                  labelledBy={id}
                                  noun={`${k.noun}, ${li === 0 ? 'outbound' : 'return'}`}
                                />
                              </div>
                              {li === 0 && askReturn?.person === p && askReturn.kind === k.key && (
                                <div role="group" aria-label="Same bag for the return flight" className="flex flex-col gap-3 rounded-sm bg-navy-50 p-4">
                                  <p className="m-0 font-bold text-ink">Add the same bag for the return flight?</p>
                                  <div className="grid grid-cols-[auto_1fr] gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = mine.map((b, i) => (i === 1 ? { ...b, [k.key]: mine[0][k.key] } : b))
                                        update({ bagsCustom: { ...search.bagsCustom, [p]: next } })
                                        setAskReturn(null)
                                      }}
                                      className={`${primaryButton} whitespace-nowrap`}
                                    >
                                      Yes, add for return
                                    </button>
                                    <button type="button" onClick={() => setAskReturn(null)} className={secondaryButton}>
                                      No
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(null)
                        setAskReturn(null)
                      }}
                      className={secondaryButton}
                    >
                      Done<span className="sr-only"> with {name}</span>
                    </button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {extras > 0 && (
        <div className="flex items-baseline justify-between border-t border-line pt-4">
          <span className="text-ink-muted">Extra bags</span>
          <span className="font-bold text-ink">{formatPrice(extras, search.currency)}</span>
        </div>
      )}
      <div className="flex items-baseline justify-between border-t border-line pt-4">
        <span className="text-ink-muted">Total · {passengerLabel(search)}</span>
        <span aria-live="polite" className="text-price font-bold text-ink">
          {formatPrice(total, search.currency)}
        </span>
      </div>
      <button type="button" onClick={() => navigate('/seats/0')} className={extras > 0 ? primaryButton : secondaryButton}>
        {extras > 0 ? 'Continue' : 'Continue without extra bags'}
      </button>
    </section>
  )
}
