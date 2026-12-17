import { Check, ChevronDown, CircleAlert, Info } from 'lucide-react'
import { useId, useRef, useState, type ReactNode } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { todayIso } from '../data/dates'
import {
  DIAL,
  dobError,
  dobLabel,
  emailError,
  EMPTY_TRAVELLER,
  maskDob,
  nameError,
  phoneError,
  type Contact,
  type PassengerType,
  type Traveller,
} from '../data/details'
import { airport } from '../data/flights'
import { countryName } from '../data/places'
import { seatSteps } from '../data/seats'
import { HOME_PATH } from '../navigation'
import { primaryButton, secondaryButton } from '../search/fields'
import { PageHeader } from '../search/PageHeader'
import { autofillTravellers, SAMPLE_ACCOUNT, signIn, useSignedIn } from '../search/account'
import { chosenLegs, passengerList, useSearch } from '../search/SearchContext'

const TYPE_NAME: Record<PassengerType, string> = { adult: 'Adult', child: 'Child', infant: 'Infant' }
const inputClass = (bad: boolean) =>
  `min-h-12 w-full rounded-sm bg-surface-raised px-4 text-body text-ink placeholder:text-ink-muted focus:border-2 focus:border-navy-700 focus:px-[15px] focus:outline-none ${
    bad ? 'border-2 border-error px-[15px]' : 'border border-border-field hover:border-navy-500'
  }`

/** Mensagem embaixo do campo (Figma tela 37: "✓ Valid email address"). */
function Feedback({ id, error, ok }: { id: string; error: string | null; ok?: string }) {
  if (error)
    return (
      <p id={id} className="m-0 flex items-start gap-1.5 text-small text-error">
        <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0" /> {error}
      </p>
    )
  if (ok)
    return (
      <p id={id} className="m-0 flex items-center gap-1.5 text-small text-success">
        <Check size={16} aria-hidden="true" /> {ok}
      </p>
    )
  return null
}

/** Campo de texto com rótulo, dica e checagem quando a pessoa sai dele. */
function Field(props: {
  label: string
  value: string
  onChange: (v: string) => void
  error: string | null
  ok?: string
  hint?: string
  placeholder?: string
  autoComplete?: string
  inputMode?: 'numeric' | 'email' | 'tel' | 'text'
  type?: string
  showAll: boolean
  inputRef?: (el: HTMLInputElement | null) => void
  children?: ReactNode
}) {
  const id = useId()
  const [touched, setTouched] = useState(false)
  const shown = touched || props.showAll
  const error = shown ? props.error : null
  // O "✓ válido" aparece enquanto a pessoa digita, não só ao sair do campo. Antes, a mensagem surgia
  // no clique em Continue, empurrava o botão para baixo e o clique se perdia (achado no teste, 17/12/2026).
  const ok = props.value.trim() && !props.error ? props.ok : undefined
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-small text-ink">
        {props.label}
      </label>
      <input
        id={id}
        ref={props.inputRef}
        type={props.type ?? 'text'}
        value={props.value}
        placeholder={props.placeholder}
        autoComplete={props.autoComplete}
        inputMode={props.inputMode}
        aria-invalid={!!error}
        aria-describedby={[props.hint ? `${id}-hint` : '', `${id}-msg`].filter(Boolean).join(' ')}
        onChange={(e) => props.onChange(e.target.value)}
        onBlur={() => props.value && setTouched(true)}
        className={inputClass(!!error)}
      />
      {props.hint && (
        <p id={`${id}-hint`} className="m-0 text-small text-ink-muted">
          {props.hint}
        </p>
      )}
      <Feedback id={`${id}-msg`} error={error} ok={ok} />
    </div>
  )
}

/** Figma telas 31 a 38: Your details. */
export function DetailsScreen() {
  const navigate = useNavigate()
  const { search, update } = useSearch()
  const legs = chosenLegs(search)
  const types = passengerList(search)
  const travellers = types.map((_, i) => search.travellers[i] ?? EMPTY_TRAVELLER)
  const today = todayIso()
  const first = legs[0]?.date ?? today
  const last = legs.at(-1)?.date ?? first
  const errorsOf = (t: Traveller, i: number) => [
    nameError(t.first, 'first'),
    nameError(t.last, 'last'),
    dobError(t.dob, types[i], first, last, today),
  ]
  const valid = (t: Traveller, i: number) => errorsOf(t, i).every((e) => !e)
  const firstOpen = travellers.findIndex((t, i) => !valid(t, i))
  const [started, setStarted] = useState(search.travellers.some((t) => t?.first))
  const [open, setOpen] = useState(firstOpen) // -1: todos prontos, mostra o contato
  const [showAll, setShowAll] = useState(false)
  const [demo, setDemo] = useState(false)
  const signedIn = useSignedIn()
  const fieldRefs = useRef<(HTMLInputElement | null)[]>([])
  if (!search.outbound) return <Navigate to={HOME_PATH} replace />

  const homeCountry = airport(legs[0].segments[0].from).country
  const contact: Contact = { ...search.contact, country: search.contact.country || (DIAL[homeCountry] ? homeCountry : 'IE') }
  const setTraveller = (i: number, patch: Partial<Traveller>) => {
    const next = [...travellers]
    next[i] = { ...next[i], ...patch }
    update({ travellers: next })
  }
  const setContact = (patch: Partial<Contact>) => update({ contact: { ...contact, ...patch } })
  const fullName = (t: Traveller) => `${t.first.trim()} ${t.last.trim()}`
  const seatsBack = `/seats/${Math.max(0, seatSteps(legs).length - 1)}`
  const countries = Object.keys(DIAL).sort((a, b) => countryName(a).localeCompare(countryName(b)))

  if (!started)
    return (
      <section className="flex max-w-xl flex-col gap-4">
        <PageHeader title="Your details" back={seatsBack} backLabel="Back to seats" />
        <h2 className="m-0 text-h3 font-bold text-ink">How would you like to continue?</h2>
        <button type="button" onClick={() => setStarted(true)} className={primaryButton}>
          Continue as guest
        </button>
        <button
          type="button"
          onClick={() => {
            // Conta de exemplo: as pessoas salvas preenchem os passageiros, e o contato vem da conta.
            const next = autofillTravellers(types, travellers)
            update({ travellers: next, contact: SAMPLE_ACCOUNT.contact })
            signIn()
            setDemo(true)
            setStarted(true)
            setOpen(next.findIndex((t, i) => !valid(t ?? EMPTY_TRAVELLER, i)))
          }}
          className={secondaryButton}
        >
          {signedIn ? `Fill in as ${SAMPLE_ACCOUNT.first} ${SAMPLE_ACCOUNT.last}` : 'Sign in to autofill your details'}
        </button>
      </section>
    )

  const next = (i: number) => {
    const errs = errorsOf(travellers[i], i)
    const bad = errs.findIndex(Boolean)
    if (bad >= 0) {
      setShowAll(true)
      fieldRefs.current[bad]?.focus()
      return
    }
    setShowAll(false)
    const after = travellers.findIndex((t, j) => j > i && !valid(t, j))
    const before = travellers.findIndex((t, j) => !valid(t, j))
    setOpen(after >= 0 ? after : before)
    window.scrollTo({ top: 0 })
  }

  const contactErrors = [emailError(contact.email), phoneError(contact.phone)]
  const filled = (t: Traveller) => !!(t.first.trim() && t.last.trim() && t.dob)

  return (
    <section className="flex max-w-xl flex-col gap-4">
      <PageHeader title="Your details" back={seatsBack} backLabel="Back to seats" />
      {demo && (
        <p className="m-0 flex items-start gap-2 rounded-sm bg-navy-50 px-4 py-3 text-small text-ink">
          <Info size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-navy-700" />
          Signed in as {SAMPLE_ACCOUNT.first} {SAMPLE_ACCOUNT.last}. We filled in the details we have saved.
        </p>
      )}

      {open === -1 ? (
        <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0">
          {travellers.map((t, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => setOpen(i)}
                aria-label={`Edit ${fullName(t)}, passenger ${i + 1}`}
                className="flex min-h-11 items-center gap-1 font-bold text-ink hover:underline"
              >
                <Check size={16} aria-hidden="true" className="text-success" /> {fullName(t)}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        travellers.map((t, i) => {
          const name = `Passenger ${i + 1}${i === open ? ` of ${types.length}` : ''} · ${TYPE_NAME[types[i]]}`
          if (i !== open)
            return valid(t, i) ? (
              <div key={i} className="flex items-center justify-between gap-3 rounded-md border border-border-field bg-surface-raised px-4 py-3">
                <div>
                  <p className="m-0 flex items-center gap-1 font-bold text-ink">
                    <Check size={16} aria-hidden="true" className="text-success" /> Passenger {i + 1} · {TYPE_NAME[types[i]]}
                  </p>
                  <p className="m-0 text-small text-ink-muted">
                    {fullName(t)} · {dobLabel(t.dob)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(i)}
                  aria-label={`Edit passenger ${i + 1}`}
                  className="min-h-11 px-2 font-bold text-navy-700 underline underline-offset-2"
                >
                  Edit
                </button>
              </div>
            ) : null
          const errs = errorsOf(t, i)
          const section = `section-p${i + 1}`
          const auto = types[i] === 'infant' ? 'off' : undefined
          const nextLabel =
            travellers.findIndex((x, j) => j > i && !valid(x, j)) >= 0
              ? `Next: Passenger ${travellers.findIndex((x, j) => j > i && !valid(x, j)) + 1}`
              : travellers.some((x, j) => j !== i && !valid(x, j))
                ? `Next: Passenger ${travellers.findIndex((x, j) => j !== i && !valid(x, j)) + 1}`
                : 'Next: Contact details'
          return (
            <div key={i} className="flex flex-col gap-4">
              <fieldset className="m-0 flex flex-col gap-3 rounded-md border-2 border-navy-700 bg-surface-raised p-4">
                <legend className="float-left mb-1 w-full p-0 text-h3 font-bold text-ink">{name}</legend>
                <Field
                  label="First name"
                  value={t.first}
                  onChange={(v) => setTraveller(i, { first: v })}
                  error={errs[0]}
                  showAll={showAll}
                  autoComplete={auto ?? `${section} given-name`}
                  inputRef={(el) => (fieldRefs.current[0] = el)}
                />
                <Field
                  label="Last name"
                  value={t.last}
                  onChange={(v) => setTraveller(i, { last: v })}
                  error={errs[1]}
                  hint="As shown on passport"
                  showAll={showAll}
                  autoComplete={auto ?? `${section} family-name`}
                  inputRef={(el) => (fieldRefs.current[1] = el)}
                />
                <Field
                  label="Date of birth"
                  value={t.dob}
                  onChange={(v) => setTraveller(i, { dob: maskDob(v) })}
                  error={errs[2]}
                  placeholder="DD / MM / YYYY"
                  hint={types[i] === 'adult' ? 'Age 16 or older' : types[i] === 'child' ? 'Age 2 to 15' : 'Under 2 on every flight'}
                  inputMode="numeric"
                  showAll={showAll}
                  autoComplete={auto ?? `${section} bday`}
                  inputRef={(el) => (fieldRefs.current[2] = el)}
                />
                <p className="m-0 rounded-sm bg-navy-50 px-3 py-2 text-small text-ink">
                  Passport or ID details can be added later, before check-in.
                </p>
              </fieldset>
              <button type="button" disabled={!filled(t)} onClick={() => next(i)} className={primaryButton}>
                {nextLabel}
              </button>
            </div>
          )
        })
      )}

      {open === -1 && (
        <>
          <fieldset className="m-0 flex flex-col gap-3 rounded-md border-2 border-navy-700 bg-surface-raised p-4">
            <legend className="float-left mb-1 w-full p-0 text-h3 font-bold text-ink">Contact details</legend>
            <p className="m-0 text-small text-ink-muted">
              Main contact for this booking: {fullName(travellers[0])} (Passenger 1). We'll send the booking confirmation here.
            </p>
            <Field
              label="Email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={contact.email}
              onChange={(v) => setContact({ email: v })}
              error={contactErrors[0]}
              ok="Valid email address"
              showAll={showAll}
              inputRef={(el) => (fieldRefs.current[0] = el)}
            />
            <div className="grid grid-cols-[auto_1fr] items-start gap-x-2">
              <label className="flex flex-col gap-1">
                <span className="text-small text-ink">Country</span>
                <span className="relative flex min-h-12 items-center gap-2 rounded-sm border border-border-field bg-surface-raised px-4 text-ink has-[:focus-visible]:border-2 has-[:focus-visible]:border-navy-700 has-[:focus-visible]:px-[15px]">
                  <span aria-hidden="true" className="whitespace-nowrap">
                    {contact.country} +{DIAL[contact.country]}
                  </span>
                  <ChevronDown size={18} aria-hidden="true" className="text-navy-700" />
                  <select
                    value={contact.country}
                    autoComplete="tel-country-code"
                    onChange={(e) => setContact({ country: e.target.value })}
                    className="absolute inset-0 cursor-pointer opacity-0"
                  >
                    {countries.map((c) => (
                      <option key={c} value={c}>
                        {countryName(c)} +{DIAL[c]}
                      </option>
                    ))}
                  </select>
                </span>
              </label>
              <Field
                label="Phone number"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                value={contact.phone}
                onChange={(v) => setContact({ phone: v })}
                error={contactErrors[1]}
                ok="Valid phone number"
                showAll={showAll}
                inputRef={(el) => (fieldRefs.current[1] = el)}
              />
            </div>
            <p className="m-0 text-small text-ink-muted">We'll only use this to tell you about flight changes.</p>
          </fieldset>
          <button
            type="button"
            disabled={!contact.email.trim() || !contact.phone.trim()}
            onClick={() => {
              const bad = contactErrors.findIndex(Boolean)
              if (bad >= 0) {
                setShowAll(true)
                fieldRefs.current[bad]?.focus()
                return
              }
              update({ contact })
              navigate('/review')
            }}
            className={primaryButton}
          >
            Continue
          </button>
        </>
      )}
    </section>
  )
}
