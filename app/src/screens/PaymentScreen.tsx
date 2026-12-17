import { Check, ChevronDown, CircleAlert, Info, LoaderCircle } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { BRAND_NAME, bookingRef, brandOf, cardError, cvcError, DEMO_CARD, digits, expiryError, maskCard, maskExpiry } from '../data/card'
import { formatPrice } from '../data/currency'
import { DIAL, EMPTY_TRAVELLER, nameError } from '../data/details'
import { countryName } from '../data/places'
import { HOME_PATH } from '../navigation'
import { TripSummary, WithTripSummary } from '../components/TripSummary'
import { useMediaQuery, WIDE } from '../hooks/useMediaQuery'
import { primaryButton, secondaryButton } from '../search/fields'
import { PageHeader } from '../search/PageHeader'
import { chosenLegs, NO_BAGS, passengerLabel, passengerList, seatHolders, useSearch } from '../search/SearchContext'
import { bookingTotals } from '../search/totals'
import { saveTrip } from '../search/trips'

export const HOLD_FEE = 20
export const INSURANCE = 12 // por passageiro com assento

const inputClass = (bad: boolean) =>
  `min-h-12 w-full rounded-sm bg-surface-raised px-4 text-body text-ink placeholder:text-ink-muted focus:border-2 focus:border-navy-700 focus:px-[15px] focus:outline-none ${
    bad ? 'border-2 border-error px-[15px]' : 'border border-border-field hover:border-navy-500'
  }`

function CardField(props: {
  label: string
  value: string
  onChange: (v: string) => void
  error: string | null
  showAll: boolean
  placeholder?: string
  inputMode?: 'numeric' | 'text'
  secret?: boolean
  suffix?: string
  inputRef?: (el: HTMLInputElement | null) => void
}) {
  const id = useId()
  const [touched, setTouched] = useState(false)
  const error = touched || props.showAll ? props.error : null
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-small text-ink">
        {props.label}
      </label>
      <div className="relative">
        <input
          id={id}
          ref={props.inputRef}
          type={props.secret ? 'password' : 'text'}
          value={props.value}
          placeholder={props.placeholder}
          inputMode={props.inputMode}
          // Nunca oferecer cartões salvos de verdade do navegador.
          autoComplete="off"
          data-1p-ignore
          data-lpignore="true"
          aria-invalid={!!error}
          aria-describedby={`${id}-msg`}
          onChange={(e) => props.onChange(e.target.value)}
          onBlur={() => props.value && setTouched(true)}
          className={`${inputClass(!!error)} ${props.suffix ? 'pr-28' : ''}`}
        />
        {props.suffix && (
          <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-small font-bold text-navy-700">
            {props.suffix}
          </span>
        )}
      </div>
      {error && (
        <p id={`${id}-msg`} className="m-0 flex items-start gap-1.5 text-small text-error">
          <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0" /> {error}
        </p>
      )}
    </div>
  )
}

/** Figma telas 40 a 43: Payment (de mentira: nenhum dinheiro é cobrado). */
export function PaymentScreen() {
  const navigate = useNavigate()
  const { search, update } = useSearch()
  const [option, setOption] = useState<'now' | 'hold' | null>(null)
  const [insurance, setInsurance] = useState(false)
  const [card, setCard] = useState({ number: '', expiry: '', cvc: '', name: '', country: '' })
  const [testCard, setTestCard] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const [processing, setProcessing] = useState(false)
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const done = useRef(false)
  const legs = chosenLegs(search)
  const types = passengerList(search)
  const travellers = types.map((_, i) => search.travellers[i] ?? EMPTY_TRAVELLER)
  const holders = seatHolders(search)
  const totals = bookingTotals(search)
  const wide = useMediaQuery(WIDE)
  const insuranceCost = insurance ? INSURANCE * holders.length : 0
  const total = totals.total + insuranceCost
  const due = option === 'hold' ? HOLD_FEE : total
  const money = (n: number) => formatPrice(n, search.currency)

  const finish = () => {
    if (done.current) return
    done.current = true
    const ref = bookingRef()
    const now = new Date()
    saveTrip({
      ref,
      createdAt: now.toISOString(),
      status: option === 'hold' ? 'held' : 'paid',
      heldUntil: option === 'hold' ? new Date(now.getTime() + 72 * 3600 * 1000).toISOString() : undefined,
      holdFee: option === 'hold' ? HOLD_FEE : undefined,
      total,
      insurance,
      currency: search.currency,
      legs,
      passengers: travellers.map((t, i) => ({ name: `${t.first.trim()} ${t.last.trim()}`, type: types[i] })),
      email: search.contact.email,
    })
    // A reserva acabou: limpa a escolha e os dados pessoais (a busca continua).
    update({ outbound: null, inbound: null, fare: 'basic', bagsSame: NO_BAGS, bagsCustom: {}, seats: {}, travellers: [] })
    navigate(`/confirmation/${ref}`, { replace: true })
  }

  useEffect(() => {
    if (!processing) return
    const t = setTimeout(finish, 2000)
    return () => clearTimeout(t)
  }, [processing]) // eslint-disable-line react-hooks/exhaustive-deps

  if (processing)
    return (
      <section className="flex max-w-xl flex-col gap-4">
        <h1 className="m-0 text-h2 font-bold text-navy-700">Payment</h1>
        <div className="flex items-baseline justify-between rounded-sm bg-navy-50 px-4 py-3">
          <span className="text-ink">Total · {passengerLabel(search)}</span>
          <span className="text-price font-bold text-ink">{money(due)}</span>
        </div>
        <div role="status" className="flex flex-col items-center gap-2 py-16 text-center">
          <LoaderCircle size={48} aria-hidden="true" className="animate-spin text-orange-800 motion-reduce:animate-none" />
          <p className="m-0 text-h3 font-bold text-ink">{option === 'hold' ? 'Holding your fare' : 'Confirming your booking'}</p>
          <p className="m-0 text-ink-muted">Please don't close this page.</p>
        </div>
      </section>
    )

  if (!search.outbound) return <Navigate to={HOME_PATH} replace />
  if (travellers.some((t) => !t.first) || !search.contact.email) return <Navigate to="/details" replace />

  const country = card.country || (DIAL[search.contact.country] ? search.contact.country : 'IE')
  const brand = brandOf(card.number)
  const errors = [
    cardError(card.number),
    expiryError(card.expiry, new Date()),
    cvcError(card.cvc, brand),
    card.name.trim() ? nameError(card.name, 'first') && 'Use letters only, as shown on the card' : 'Enter the name on the card',
  ]
  const complete = errors.every((e) => !e)
  const filled = card.number && card.expiry && card.cvc && card.name.trim()
  const set = (patch: Partial<typeof card>) => {
    setTestCard(false)
    setCard({ ...card, ...patch })
  }
  const countries = Object.keys(DIAL).sort((a, b) => countryName(a).localeCompare(countryName(b)))

  const pay = () => {
    const bad = errors.findIndex(Boolean)
    if (bad >= 0) {
      setShowAll(true)
      refs.current[bad]?.focus()
      return
    }
    setCard({ number: '', expiry: '', cvc: '', name: '', country: '' }) // o cartão não fica em lugar nenhum
    setProcessing(true)
    window.scrollTo({ top: 0 })
  }
  const wallet = () => {
    setProcessing(true)
    window.scrollTo({ top: 0 })
  }

  // Computador largo: o total vai para o resumo à direita, com o seguro e o valor de hoje (17/12/2026).
  const summary = (
    <TripSummary
      extra={insurance ? [[`Travel insurance · ${holders.length}`, money(insuranceCost)]] : []}
      total={total}
      note={option === 'hold' ? `Today you pay ${money(HOLD_FEE)} to hold this price.` : undefined}
    />
  )

  return (
    <WithTripSummary summary={summary}>
      <section className="flex max-w-xl flex-col gap-4">
        <PageHeader title="Payment" back="/review" backLabel="Back to check your booking" />
        {!wide && (
          <div className="flex items-baseline justify-between rounded-sm bg-navy-50 px-4 py-3">
            <span className="text-ink">Total · {passengerLabel(search)}</span>
            <span aria-live="polite" className="text-price font-bold text-ink">
              {money(total)}
            </span>
          </div>
        )}

        <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
          <legend className="sr-only">How do you want to pay?</legend>
          {[
            { id: 'now' as const, label: 'Pay now' },
            { id: 'hold' as const, label: `Hold fare for 72 hours · ${money(HOLD_FEE)}` },
          ].map((o) => {
            const on = option === o.id
            return (
              <label
                key={o.id}
                className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-sm bg-surface-raised px-4 py-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-navy-700 ${
                  on ? 'border-2 border-navy-700 px-[15px] font-bold' : 'border border-border-field'
                }`}
              >
                <input
                  type="radio"
                  name="pay-option"
                  checked={on}
                  onChange={() => setOption(o.id)}
                  className="size-5 shrink-0 accent-navy-700"
                />
                {o.label}
              </label>
            )
          })}
        </fieldset>
        {option !== 'now' && (
          <p className="m-0 text-small text-ink-muted">Hold your price and pay later. The {money(HOLD_FEE)} fee is not refundable.</p>
        )}

        <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-sm border border-border-field bg-surface-raised px-4 py-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-navy-700">
          <input
            type="checkbox"
            checked={insurance}
            onChange={(e) => setInsurance(e.target.checked)}
            className="size-5 shrink-0 accent-navy-700"
          />
          <span>
            Add travel insurance (optional) · <span className="whitespace-nowrap">{money(INSURANCE)} per person</span>
          </span>
        </label>

        {option && (
          <div className="flex flex-col gap-3 rounded-md border-2 border-navy-700 bg-surface-raised p-4">
            <p className="m-0 flex items-start gap-2 rounded-sm bg-orange-100 px-3 py-2 text-small text-ink">
              <Info size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-orange-800" />
              <span>
                Test cards only, like <span className="whitespace-nowrap">4242 4242 4242 4242</span>. Never use a real card.
              </span>
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={wallet} className={secondaryButton}>
                Apple Pay
              </button>
              <button type="button" onClick={wallet} className={secondaryButton}>
                Google Pay
              </button>
            </div>
            <p className="m-0 text-center text-small text-ink-muted">or pay by card</p>
            {testCard ? (
              <p className="m-0 flex min-h-12 items-center justify-center gap-2 rounded-sm bg-success-soft px-4 font-bold text-success-strong">
                <Check size={18} aria-hidden="true" className="shrink-0" /> Test card ·{' '}
                <span className="whitespace-nowrap">Visa •••• 4242</span>
              </p>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const t = travellers[0]
                  setCard({ ...DEMO_CARD, name: `${t.first.trim()} ${t.last.trim()}`, country: card.country })
                  setTestCard(true)
                }}
                className="flex min-h-12 items-center justify-center rounded-sm border-2 border-dashed border-navy-700 px-4 font-bold text-navy-700 hover:bg-navy-50"
              >
                Use test card · <span className="ml-1 whitespace-nowrap">Visa •••• 4242</span>
              </button>
            )}
            <CardField
              label="Card number"
              value={card.number}
              onChange={(v) => set({ number: maskCard(v) })}
              error={errors[0]}
              showAll={showAll}
              inputMode="numeric"
              placeholder="Card number"
              suffix={brand && digits(card.number).length >= 2 ? BRAND_NAME[brand] : undefined}
              inputRef={(el) => (refs.current[0] = el)}
            />
            <div className="grid grid-cols-2 gap-2">
              <CardField
                label="Expiry date"
                value={card.expiry}
                onChange={(v) => set({ expiry: maskExpiry(v) })}
                error={errors[1]}
                showAll={showAll}
                inputMode="numeric"
                placeholder="MM / YY"
                inputRef={(el) => (refs.current[1] = el)}
              />
              <CardField
                label="Security code (CVC)"
                value={card.cvc}
                onChange={(v) => set({ cvc: digits(v).slice(0, brand === 'amex' ? 4 : 3) })}
                error={errors[2]}
                showAll={showAll}
                inputMode="numeric"
                placeholder={brand === 'amex' ? '4 digits' : '3 digits'}
                secret
                inputRef={(el) => (refs.current[2] = el)}
              />
            </div>
            <CardField
              label="Name on card"
              value={card.name}
              onChange={(v) => set({ name: v })}
              error={errors[3]}
              showAll={showAll}
              placeholder="Name on card"
              inputRef={(el) => (refs.current[3] = el)}
            />
            <label className="flex flex-col gap-1">
              <span className="text-small text-ink">Billing country</span>
              <span className="relative flex min-h-12 items-center justify-between rounded-sm border border-border-field bg-surface-raised px-4 text-ink has-[:focus-visible]:border-2 has-[:focus-visible]:border-navy-700 has-[:focus-visible]:px-[15px]">
                <span aria-hidden="true">{countryName(country)}</span>
                <ChevronDown size={18} aria-hidden="true" className="text-navy-700" />
                <select
                  value={country}
                  autoComplete="off"
                  onChange={(e) => setCard({ ...card, country: e.target.value })}
                  className="absolute inset-0 cursor-pointer opacity-0"
                >
                  {countries.map((c) => (
                    <option key={c} value={c}>
                      {countryName(c)}
                    </option>
                  ))}
                </select>
              </span>
            </label>
            {complete && (
              <p className="m-0 flex items-center gap-1.5 text-small text-success">
                <Check size={16} aria-hidden="true" /> Card details complete
              </p>
            )}
          </div>
        )}

        {option === 'hold' && (
          <p className="m-0 text-small text-ink-muted">
            Today you pay {money(HOLD_FEE)}. The rest, {money(total)}, is due within 72 hours.
          </p>
        )}
        {option && (
          <p className="m-0 text-center text-small text-ink-muted">
            By paying, you agree to our{' '}
            <Link to="/more" className="text-navy-700 underline underline-offset-2">
              Terms and conditions
            </Link>
            .
          </p>
        )}
        <button type="button" disabled={!option || !filled} onClick={pay} className={primaryButton}>
          {option ? `Pay ${money(due)}` : 'Continue'}
        </button>
      </section>
    </WithTripSummary>
  )
}
