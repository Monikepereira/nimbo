import { Check, X } from 'lucide-react'
import { Navigate, useNavigate } from 'react-router'
import { formatPrice } from '../data/currency'
import { FARES, farePerPerson, infantFee } from '../data/fares'
import { HOME_PATH } from '../navigation'
import { primaryButton } from '../search/fields'
import { PageHeader } from '../search/PageHeader'
import { chosenLegs, passengerLabel, useSearch } from '../search/SearchContext'

const LINES = [
  { key: 'small', label: 'Small bag under the seat' },
  { key: 'cabin', label: 'Cabin bag 10 kg' },
  { key: 'checked', label: 'Checked bag 20 kg' },
] as const

/** Figma tela 19: Choose your fare. Abre com Basic marcada (o preço que a pessoa viu). */
export function FareScreen() {
  const navigate = useNavigate()
  const { search, update } = useSearch()
  const legs = chosenLegs(search)
  const isReturn = search.tripType === 'return'
  if (!search.outbound) return <Navigate to={HOME_PATH} replace />
  if (isReturn && !search.inbound) return <Navigate to="/results/return" replace />

  const seats = search.adults + search.children
  const total = farePerPerson(legs, search.fare) * seats + infantFee(legs) * search.infants

  return (
    <section className="flex max-w-xl flex-col gap-4">
      <PageHeader
        title="Choose your fare"
        back={isReturn ? '/results/return' : '/results'}
        backLabel="Back to the flight list"
      />
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          navigate('/bags')
        }}
      >
        <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
          <legend className="mb-3 text-ink-muted">
            {isReturn ? 'Applies to both flights · prices per person' : 'Prices per person'}
          </legend>
          {FARES.map((f) => {
            const on = search.fare === f.id
            return (
              <label
                key={f.id}
                className={`flex cursor-pointer gap-3 rounded-md bg-surface-raised p-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-navy-700 ${
                  on ? 'border-2 border-navy-700 p-[15px]' : 'border border-border-field hover:border-navy-500'
                }`}
              >
                <input
                  type="radio"
                  name="fare"
                  checked={on}
                  onChange={() => update({ fare: f.id })}
                  className="mt-1 size-5 shrink-0 accent-navy-700"
                />
                <span className="flex flex-1 flex-col gap-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="text-h3 font-bold text-ink">{f.name}</span>
                    <span className="font-bold text-ink">
                      {formatPrice(farePerPerson(legs, f.id), search.currency)} pp
                    </span>
                  </span>
                  <span className="m-0 flex flex-col">
                    {LINES.map((l) => {
                      const has = l.key === 'small' || f.includes[l.key]
                      return (
                        <span key={l.key} className={`flex items-center gap-2 text-small ${has ? 'text-ink' : 'text-ink-muted'}`}>
                          {has ? (
                            <Check size={16} aria-hidden="true" className="text-success" />
                          ) : (
                            <X size={16} aria-hidden="true" />
                          )}
                          {has ? l.label : `${l.label}: not included`}
                        </span>
                      )
                    })}
                  </span>
                </span>
              </label>
            )
          })}
        </fieldset>
        <p className="m-0 text-small text-ink-muted">You can add extra bags in the next step.</p>
        <div className="flex items-baseline justify-between border-t border-line pt-4">
          <span className="text-ink-muted">Total · {passengerLabel(search)}</span>
          <span aria-live="polite" className="text-price font-bold text-ink">
            {formatPrice(total, search.currency)}
          </span>
        </div>
        <button type="submit" className={primaryButton}>
          Continue
        </button>
      </form>
    </section>
  )
}
