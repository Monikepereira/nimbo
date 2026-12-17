import { CircleCheck, CircleDot, Circle, TicketsPlane } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { AIRLINES } from '../data/airlines'
import { shortDate } from '../data/dates'
import { HOME_PATH } from '../navigation'
import { AirlineLogo } from '../search/AirlineLogo'
import { upcomingCheckIns, whenLabel, type CheckIn } from '../search/checkin'
import { primaryButton } from '../search/fields'
import { times } from '../search/flightText'
import { holdDeadline } from './TripsScreen'
import { loadTrips } from '../search/trips'

const route = (c: CheckIn) => `${c.flight.segments[0].from} → ${c.flight.segments.at(-1)!.to}`

/** Check-in (não existe no Figma): opção C, linha do tempo da próxima viagem (decisão dela, 15/12). */
export function CheckInScreen() {
  const [next, ...later] = upcomingCheckIns(loadTrips())

  return (
    <section className="flex max-w-xl flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-h1 font-bold text-navy-700">Check-in</h1>
        <p className="m-0 text-ink-muted">You check in with the airline of each flight.</p>
      </div>

      {!next ? (
        <div className="flex flex-col items-center gap-2 rounded-lg bg-surface-raised px-4 py-8 text-center">
          <TicketsPlane size={40} aria-hidden="true" className="text-orange-800" />
          <h2 className="m-0 text-h3 font-bold text-navy-700">No flights to check in</h2>
          <p className="m-0 text-ink-muted">When you book a flight, its check-in times show up here.</p>
          <Link to={HOME_PATH} className={`${primaryButton} mt-2 no-underline sm:w-auto`}>
            Search flights
          </Link>
        </div>
      ) : (
        <>
          <NextFlight c={next} />
          {later.length > 0 && (
            <section className="flex flex-col gap-2">
              <h2 className="m-0 text-h3 font-bold text-ink-muted">Later flights</h2>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {later.map((c) => (
                  <li key={`${c.trip.ref}-${c.flight.id}`} className="flex flex-col gap-0.5 rounded-md border border-border-field bg-surface-raised px-4 py-3">
                    <span className="flex items-center gap-2 font-bold text-ink">
                      <AirlineLogo id={c.airline} /> {route(c)} · {shortDate(c.flight.date)}
                    </span>
                    <span className="text-small text-ink-muted">{statusLine(c)}</span>
                    {c.status === 'open' && !c.unpaid && (
                      <Link to={`/airline/${c.airline}`} className="mt-1 flex min-h-11 items-center self-start font-bold text-navy-700 underline underline-offset-2">
                        Check in on {AIRLINES[c.airline].name}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </section>
  )
}

function statusLine(c: CheckIn) {
  const name = AIRLINES[c.airline].name
  if (c.unpaid) return `Pay by ${holdDeadline(c.trip)} to check in`
  if (c.status === 'open') return `Check-in with ${name} is open until ${whenLabel(c.closes)}`
  if (c.status === 'closed') return `Check-in with ${name} has closed`
  return `Check-in with ${name} opens ${whenLabel(c.opens)}`
}

function NextFlight({ c }: { c: CheckIn }) {
  const name = AIRLINES[c.airline].name
  const t = times(c.flight)
  return (
    <section aria-labelledby="next-flight" className="flex flex-col gap-3 rounded-md border border-border-field bg-surface-raised p-4">
      <div className="flex flex-col gap-0.5">
        <h2 id="next-flight" className="m-0 text-small font-bold text-ink-muted">
          Next flight
        </h2>
        <p className="m-0 flex items-center gap-2 text-h3 font-bold text-navy-700">
          <AirlineLogo id={c.airline} size={22} /> {route(c)}
        </p>
        <p className="m-0 text-ink-muted">
          {shortDate(c.flight.date)}, {t.dep} · {name}
        </p>
      </div>

      <ol className="m-0 flex list-none flex-col p-0">
        {c.unpaid ? (
          <Step state="now" title={`Pay by ${holdDeadline(c.trip)}`} text={`Booking ${c.trip.ref} is held. Pay to keep it and check in.`} />
        ) : (
          <Step state="done" title="Booked" text={`Booking ${c.trip.ref}`} />
        )}
        <Step
          state={c.unpaid ? 'later' : c.status === 'soon' ? 'later' : c.status === 'open' ? 'now' : 'done'}
          title={`Check in with ${name}`}
          text={
            c.status === 'open'
              ? `Open now until ${whenLabel(c.closes)}`
              : c.status === 'closed'
                ? 'Check-in has closed for this flight'
                : `Opens ${whenLabel(c.opens)}, closes 2 hours before the flight`
          }
        />
        <Step state="later" title="Boarding pass" text={`${name} gives it to you after check-in`} last />
      </ol>
      {c.status === 'open' && !c.unpaid && (
        <Link to={`/airline/${c.airline}`} className={`${primaryButton} no-underline`}>
          Check in on {name}
        </Link>
      )}
    </section>
  )
}

const ICON: Record<'done' | 'now' | 'later', ReactNode> = {
  done: <CircleCheck size={22} aria-hidden="true" className="text-success" />,
  now: <CircleDot size={22} aria-hidden="true" className="text-orange-800" />,
  later: <Circle size={22} aria-hidden="true" className="text-border-field" />,
}
const SPOKEN = { done: 'Done', now: 'Next step', later: 'Later' }

function Step({ state, title, text, last }: { state: 'done' | 'now' | 'later'; title: string; text: string; last?: boolean }) {
  return (
    <li className="flex gap-3">
      <span className="flex flex-col items-center">
        {ICON[state]}
        {!last && <span aria-hidden="true" className="my-1 w-0.5 flex-1 bg-line" />}
      </span>
      <span className={`flex flex-col ${last ? '' : 'pb-3'}`}>
        <span className={`font-bold ${state === 'later' ? 'text-ink-muted' : 'text-ink'}`}>
          <span className="sr-only">{SPOKEN[state]}: </span>
          {title}
        </span>
        <span className="text-small text-ink-muted">{text}</span>
      </span>
    </li>
  )
}
