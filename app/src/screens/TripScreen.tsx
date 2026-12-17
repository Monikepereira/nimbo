import { Navigate, useParams } from 'react-router'
import { formatPrice } from '../data/currency'
import { shortDate } from '../data/dates'
import { AirlineLogo } from '../search/AirlineLogo'
import { PageHeader } from '../search/PageHeader'
import { secondaryButton } from '../search/fields'
import { airlineNames, shortAirportName, stopsLabel, times } from '../search/flightText'
import { calendarFile, findTrip, travellersLabel, tripCity, tripState } from '../search/trips'
import { StatusPill, holdDeadline, tripDates } from './TripsScreen'

/** Detalhes de uma reserva (não existe no Figma). */
export function TripScreen() {
  const { ref = '' } = useParams()
  const trip = findTrip(ref)
  if (!trip) return <Navigate to="/trips" replace />
  const state = tripState(trip)

  const download = () => {
    const url = URL.createObjectURL(new Blob([calendarFile(trip)], { type: 'text/calendar' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `nimbo-${trip.ref}.ics`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="flex max-w-xl flex-col gap-4">
      <PageHeader title={`Trip to ${tripCity(trip)}`} back="/trips" backLabel="Back to My trips" />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 text-ink">
          Booking reference: <span className="font-bold tracking-wider">{trip.ref}</span>
        </p>
        <StatusPill state={state} />
      </div>
      <p className="m-0 -mt-2 text-ink-muted">
        {tripDates(trip)} · {travellersLabel(trip)}
      </p>

      {state === 'held' && (
        <p className="m-0 rounded-sm bg-warning-soft px-4 py-3 font-bold text-warning">
          Pay {formatPrice(trip.total, trip.currency)} by {holdDeadline(trip)} to keep these flights.
        </p>
      )}
      {state === 'expired' && (
        <p className="m-0 rounded-sm bg-navy-50 px-4 py-3 text-ink">This hold ended without payment, so these flights are no longer kept.</p>
      )}

      {trip.legs.map((f, i) => {
        const t = times(f)
        const from = f.segments[0].from
        const to = f.segments.at(-1)!.to
        return (
          <section key={f.id} aria-labelledby={`leg-${i}`} className="flex flex-col gap-2 rounded-md border border-border-field bg-surface-raised p-4">
            <h2 id={`leg-${i}`} className="m-0 text-small font-bold text-ink-muted">
              {trip.legs.length > 1 ? (i === 0 ? 'Outbound' : 'Return') : 'Flight'} · {shortDate(f.date)}
            </h2>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="m-0 text-h2 font-bold text-navy-700">{from}</p>
                <p className="m-0 font-bold text-ink">{t.dep}</p>
                <p className="m-0 text-small text-ink-muted">{shortAirportName(from)}</p>
              </div>
              <div className="flex shrink-0 flex-col items-center pt-2 text-small whitespace-nowrap text-ink-muted">
                <span>{t.duration}</span>
                <span>{f.stops === 0 ? 'Direct' : `${f.stops} stop${f.stops > 1 ? 's' : ''}`}</span>
              </div>
              <div className="min-w-0 flex-1 text-right">
                <p className="m-0 text-h2 font-bold text-navy-700">{to}</p>
                <p className="m-0 font-bold text-ink">
                  {t.arr}
                  {t.dayShift > 0 && <sup className="ml-0.5 font-bold">+{t.dayShift}</sup>}
                </p>
                <p className="m-0 text-small text-ink-muted">{shortAirportName(to)}</p>
              </div>
            </div>
            <p className="m-0 flex items-center gap-2 border-t border-line pt-2 text-small text-ink">
              {[...new Set(f.segments.map((s) => s.airline))].map((id) => (
                <AirlineLogo key={id} id={id} />
              ))}
              {airlineNames(f)}
              {f.stops > 0 && <span className="text-ink-muted"> · {stopsLabel(f)}</span>}
            </p>
          </section>
        )
      })}

      <section aria-labelledby="travellers" className="flex flex-col gap-1 rounded-md border border-border-field bg-surface-raised p-4">
        <h2 id="travellers" className="m-0 text-small font-bold text-ink-muted">
          Travellers
        </h2>
        <ul className="m-0 list-none p-0">
          {trip.passengers.map((p, i) => (
            <li key={i} className="text-ink">
              {p.name} <span className="text-small text-ink-muted">({p.type})</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex items-baseline justify-between gap-2 rounded-md bg-navy-50 px-4 py-3">
        <span className="font-bold text-ink">{state === 'paid' ? 'Total paid' : 'Total to pay'}</span>
        <span className="text-price font-bold whitespace-nowrap text-navy-700">{formatPrice(trip.total, trip.currency)}</span>
      </div>
      {trip.insurance && <p className="m-0 -mt-2 text-small text-ink-muted">Includes travel insurance.</p>}

      {state !== 'expired' && (
        <button type="button" onClick={download} className={secondaryButton}>
          Add to calendar
        </button>
      )}
    </section>
  )
}
