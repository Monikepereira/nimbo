import { ChevronDown } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { formatPrice } from '../data/currency'
import { shortDate } from '../data/dates'
import { DIAL, dobLabel, EMPTY_TRAVELLER, type Traveller } from '../data/details'
import { FARES, type BagCount } from '../data/fares'
import { airport, type Flight } from '../data/flights'
import { seatSteps } from '../data/seats'
import { HOME_PATH } from '../navigation'
import { airlineNames, shortAirportName, stopsLabel, times } from '../search/flightText'
import { TripSummary, WithTripSummary } from '../components/TripSummary'
import { useMediaQuery, WIDE } from '../hooks/useMediaQuery'
import { primaryButton } from '../search/fields'
import { PageHeader } from '../search/PageHeader'
import { chosenLegs, passengerLabel, passengerList, seatHolders, useSearch } from '../search/SearchContext'
import { bagsPerPerson, bookingTotals } from '../search/totals'

/** Cartão do resumo com o link Edit (Figma tela 37). */
function Card({ title, edit, editLabel, children }: { title: string; edit: string; editLabel: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-md border border-border-field bg-surface-raised p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="m-0 text-body font-bold text-ink">{title}</h2>
        <Link
          to={edit}
          aria-label={editLabel}
          className="-my-2 flex min-h-11 items-center px-2 font-bold text-navy-700 underline underline-offset-2"
        >
          Edit
        </Link>
      </div>
      {children}
    </section>
  )
}

/** "Dublin (DUB)", ou "London Gatwick (LGW)" quando o nome do aeroporto não é só a cidade. */
function placeName(code: string) {
  const a = airport(code)
  const short = shortAirportName(code)
  return `${short === a.city || short.startsWith(a.city) ? short : `${a.city} ${short}`} (${code})`
}

function FlightLine({ f }: { f: Flight }) {
  const t = times(f)
  return (
    <>
      <p className="m-0 text-ink">
        {t.dep} {placeName(f.segments[0].from)} → {t.arr}
        {t.dayShift > 0 && <sup className="ml-0.5 text-small font-bold">+{t.dayShift}</sup>} {placeName(f.segments.at(-1)!.to)}
      </p>
      <p className="m-0 text-small text-ink-muted">
        {stopsLabel(f)} · {t.duration} · Operated by {airlineNames(f)}
      </p>
    </>
  )
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** "1 cabin bag 10 kg, both flights" */
function bagText(perLeg: BagCount[], included: string) {
  const parts: string[] = []
  for (const kind of ['cabin', 'checked'] as const) {
    const counts = perLeg.map((b) => b[kind])
    if (!counts.some(Boolean)) continue
    const label = kind === 'cabin' ? 'cabin bag 10 kg' : 'checked bag 20 kg'
    if (perLeg.length > 1 && counts.every((c) => c === counts[0])) parts.push(`${plural(counts[0], label)}, both flights`)
    else
      counts.forEach(
        (c, i) => c && parts.push(`${plural(c, label)}, ${perLeg.length === 1 ? 'outbound' : i === 0 ? 'outbound' : 'return'}`),
      )
  }
  return parts.length ? `${parts.join('; ')} (plus ${included})` : `no extra bags (${included} included)`
}

/** Figma telas 37 a 39: Check your booking. */
export function ReviewScreen() {
  const navigate = useNavigate()
  const { search } = useSearch()
  const [open, setOpen] = useState(false)
  const wide = useMediaQuery(WIDE)
  if (!search.outbound) return <Navigate to={HOME_PATH} replace />

  const legs = chosenLegs(search)
  const types = passengerList(search)
  const travellers: Traveller[] = types.map((_, i) => search.travellers[i] ?? EMPTY_TRAVELLER)
  if (travellers.some((t) => !t.first) || !search.contact.email) return <Navigate to="/details" replace />
  const name = (i: number) => `${travellers[i].first} ${travellers[i].last}`
  const fare = FARES.find((f) => f.id === search.fare)!
  const included = fare.includes.checked
    ? 'small bag, cabin bag 10 kg and checked bag 20 kg'
    : fare.includes.cabin
      ? 'small bag and cabin bag 10 kg'
      : 'small bag under the seat'
  const holders = seatHolders(search)
  const bags = bagsPerPerson(search)
  const steps = seatSteps(legs)
  const totals = bookingTotals(search)
  const money = (n: number) => formatPrice(n, search.currency)
  const c = search.contact

  const rows: [string, string][] = [
    [`Flights · ${passengerLabel({ ...search, infants: 0 })} (${fare.name})`, money(totals.flights)],
    ...(search.infants ? [[`Infants on lap · ${search.infants}`, money(totals.infants)] as [string, string]] : []),
    ...(totals.cabinCount ? [[`Cabin bags · ${totals.cabinCount}`, money(totals.cabin)] as [string, string]] : []),
    ...(totals.checkedCount ? [[`Checked bags · ${totals.checkedCount}`, money(totals.checked)] as [string, string]] : []),
    ...(totals.seatCount ? [[`Seats · ${totals.seatCount}`, totals.seats ? money(totals.seats) : 'Free'] as [string, string]] : []),
    ['Taxes and fees', 'Included'],
  ]

  // Computador largo: total e "Continue to payment" ficam no resumo à direita (17/12/2026).
  const goPay = (
    <button type="button" onClick={() => navigate('/payment')} className={primaryButton}>
      Continue to payment
    </button>
  )

  return (
    <WithTripSummary summary={<TripSummary>{goPay}</TripSummary>}>
      <section className="flex max-w-xl flex-col gap-3">
        <PageHeader title="Check your booking" back="/details" backLabel="Back to your details" />

        {legs.map((f, i) => (
          <Card
            key={i}
            title={`${i === 0 ? 'Outbound' : 'Return'} · ${shortDate(f.date)}`}
            edit={i === 0 ? '/results' : '/results/return'}
            editLabel={`Edit ${i === 0 ? 'outbound' : 'return'} flight`}
          >
            <FlightLine f={f} />
          </Card>
        ))}

        <Card title="Passengers" edit="/details" editLabel="Edit passengers">
          {travellers.map((t, i) => (
            <p key={i} className="m-0 text-ink">
              {name(i)} · {dobLabel(t.dob)}
              {types[i] !== 'adult' && <span className="text-ink-muted"> ({types[i] === 'child' ? 'Child' : 'Infant on lap'})</span>}
            </p>
          ))}
        </Card>

        <Card title="Fare" edit="/fare" editLabel="Edit fare">
          <p className="m-0 text-ink">
            {fare.name} · {included} included
          </p>
        </Card>

        <Card title="Bags" edit="/bags" editLabel="Edit bags">
          {holders.map((_, p) => (
            <p key={p} className="m-0 text-ink">
              {name(p)}: {bagText(bags[p], included)}
            </p>
          ))}
        </Card>

        <Card title="Seats" edit="/seats/0" editLabel="Edit seats">
          {steps.map((step, i) => {
            const choice = search.seats[i]
            const label = `${step.leg === 'outbound' ? 'Outbound' : 'Return'}${step.count > 1 ? ` flight ${step.segIndex + 1}` : ''}`
            const text =
              choice?.mode === 'choose'
                ? holders.map((_, p) => `${choice.picks[p]} ${travellers[p].first}`).join(', ')
                : 'random seats, free'
            return (
              <p key={i} className="m-0 text-ink">
                {label}: {text}
              </p>
            )
          })}
        </Card>

        <Card title="Contact" edit="/details" editLabel="Edit contact details">
          <p className="m-0 break-all text-ink">{c.email}</p>
          <p className="m-0 text-ink">
            +{DIAL[c.country]} {c.phone}
          </p>
        </Card>

        {!wide && (
          <>
            <section
              className={`flex flex-col gap-2 rounded-md bg-surface-raised p-4 ${open ? 'border-2 border-navy-700 p-[15px]' : 'border border-border-field'}`}
            >
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="m-0 text-body font-bold text-ink">Total · {passengerLabel(search)}</h2>
                <span aria-live="polite" className="text-price font-bold text-ink">
                  {money(totals.total)}
                </span>
              </div>
              <button
                type="button"
                aria-expanded={open}
                aria-controls="price-breakdown"
                onClick={() => setOpen(!open)}
                className="-my-1 flex min-h-11 items-center gap-1 self-start font-bold text-navy-700 underline underline-offset-2"
              >
                {open ? 'Hide price breakdown' : 'See price breakdown'}
                <ChevronDown size={18} aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`} />
              </button>
              {open && (
                <div id="price-breakdown" className="flex flex-col gap-3 border-t border-line pt-3">
                  <dl className="m-0 flex flex-col gap-3">
                    {rows.map(([k, v]) => (
                      <div key={k} className="flex items-baseline justify-between gap-3">
                        <dt className="text-ink-muted">{k}</dt>
                        <dd className="m-0 font-bold text-ink">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="m-0 text-small text-ink-muted">All prices in {search.currency}. No extras added without asking.</p>
                </div>
              )}
            </section>

            <button type="button" onClick={() => navigate('/payment')} className={`${primaryButton} mt-1`}>
              Continue to payment
            </button>
          </>
        )}
      </section>
    </WithTripSummary>
  )
}
