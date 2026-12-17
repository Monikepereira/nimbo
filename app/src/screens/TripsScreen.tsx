import { Luggage, Plane } from 'lucide-react'
import { Link } from 'react-router'
import { rangeLabel, shortDate, todayIso } from '../data/dates'
import { HOME_PATH } from '../navigation'
import { primaryButton } from '../search/fields'
import {
  countdown,
  groupTrips,
  loadTrips,
  travellersLabel,
  tripCity,
  tripEnd,
  tripFrom,
  tripStart,
  tripState,
  tripTo,
  type Trip,
  type TripState,
} from '../search/trips'

export const holdDeadline = (t: Trip) =>
  t.heldUntil
    ? new Date(t.heldUntil).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : ''

export const tripDates = (t: Trip) =>
  tripStart(t) === tripEnd(t) || t.legs.length === 1 ? shortDate(tripStart(t)) : rangeLabel(tripStart(t), tripEnd(t))

const PILL: Record<TripState, { text: string; className: string }> = {
  paid: { text: 'Paid', className: 'bg-success-soft text-success-strong' },
  held: { text: 'Held', className: 'bg-warning-soft text-warning' },
  expired: { text: 'Hold expired', className: 'bg-navy-50 text-navy-500' },
}

export function StatusPill({ state }: { state: TripState }) {
  const p = PILL[state]
  return <span className={`shrink-0 rounded-pill px-3 text-small font-bold whitespace-nowrap ${p.className}`}>{p.text}</span>
}

/** My trips (não existe no Figma): opção B, próxima viagem em destaque (decisão dela, 15/12). */
export function TripsScreen() {
  const today = todayIso()
  const { next, upcoming, past } = groupTrips(loadTrips(), today)

  if (!next && past.length === 0) {
    return (
      <section className="flex max-w-xl flex-col gap-4">
        <h1 className="m-0 text-h1 font-bold text-navy-700">My trips</h1>
        <div className="flex flex-col items-center gap-2 rounded-lg bg-surface-raised px-4 py-8 text-center">
          <Luggage size={40} aria-hidden="true" className="text-orange-800" />
          <h2 className="m-0 text-h3 font-bold text-navy-700">No trips yet</h2>
          <p className="m-0 text-ink-muted">When you book a flight, it shows up here.</p>
          <Link to={HOME_PATH} className={`${primaryButton} mt-2 no-underline sm:w-auto`}>
            Search flights
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="flex max-w-xl flex-col gap-4">
      <h1 className="m-0 text-h1 font-bold text-navy-700">My trips</h1>

      {next && <NextTrip trip={next} today={today} />}

      {upcoming.length > 0 && (
        <TripGroup title="Coming up">
          {upcoming.map((t) => (
            <TripRow key={t.ref} trip={t} />
          ))}
        </TripGroup>
      )}

      {past.length > 0 && (
        <TripGroup title="Past trips">
          {past.map((t) => (
            <TripRow key={t.ref} trip={t} past />
          ))}
        </TripGroup>
      )}
    </section>
  )
}

function NextTrip({ trip, today }: { trip: Trip; today: string }) {
  const state = tripState(trip)
  return (
    <section aria-labelledby="next-trip" className="flex flex-col gap-1 rounded-lg bg-navy-700 p-4 text-white">
      <p className="m-0 text-small text-navy-200">Next trip · {countdown(trip, today)}</p>
      <h2 id="next-trip" className="m-0 text-h1 font-bold">
        {tripCity(trip)}
      </h2>
      <p className="m-0">
        {tripDates(trip)} · {travellersLabel(trip)}
      </p>
      <p className="m-0 my-2 flex items-center gap-2 text-h2 font-bold" aria-label={`From ${tripFrom(trip)} to ${tripTo(trip)}`}>
        <span aria-hidden="true">{tripFrom(trip)}</span>
        <span aria-hidden="true" className="flex-1 border-t-2 border-dashed border-orange-500" />
        <Plane size={22} aria-hidden="true" className="rotate-45 text-orange-100" />
        <span aria-hidden="true" className="flex-1 border-t-2 border-dashed border-orange-500" />
        <span aria-hidden="true">{tripTo(trip)}</span>
      </p>
      {state === 'held' && (
        <p className="m-0 mb-2 rounded-sm bg-warning-soft px-3 py-2 font-bold text-warning">Pay by {holdDeadline(trip)} to keep it</p>
      )}
      <Link
        to={`/trips/${trip.ref}`}
        className="flex min-h-12 items-center justify-center rounded-pill bg-orange-100 px-6 font-bold text-navy-700 no-underline hover:bg-white"
      >
        View trip<span className="sr-only"> to {tripCity(trip)}</span>
      </Link>
    </section>
  )
}

function TripGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="m-0 text-h3 font-bold text-ink-muted">{title}</h2>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">{children}</ul>
    </section>
  )
}

function TripRow({ trip, past }: { trip: Trip; past?: boolean }) {
  const state = tripState(trip)
  return (
    <li>
      <Link
        to={`/trips/${trip.ref}`}
        className={`flex flex-col gap-0.5 rounded-md border bg-surface-raised px-4 py-3 text-ink no-underline hover:bg-navy-50 ${past ? 'border-line' : 'border-border-field'}`}
      >
        <span className="flex items-center justify-between gap-2">
          <span className={`text-h3 font-bold ${past ? 'text-ink-muted' : 'text-ink'}`}>{tripCity(trip)}</span>
          {(!past || state === 'expired') && <StatusPill state={state} />}
        </span>
        <span className="text-small text-ink-muted">
          {tripDates(trip)} · {travellersLabel(trip)}
        </span>
        {state === 'held' && <span className="text-small font-bold text-warning">Pay by {holdDeadline(trip)}</span>}
      </Link>
    </li>
  )
}
