import { ArrowDown, Clock } from 'lucide-react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { AIRLINES } from '../data/airlines'
import { formatPrice } from '../data/currency'
import { shortDate, todayIso } from '../data/dates'
import { airport, clock, durationLabel, generateFlights } from '../data/flights'
import { placeById } from '../data/places'
import { HOME_PATH } from '../navigation'
import { AirlineLogo } from '../search/AirlineLogo'
import { primaryButton } from '../search/fields'
import { airlineNames } from '../search/flightText'
import { PageHeader } from '../search/PageHeader'
import { passengerLabel, useSearch } from '../search/SearchContext'

/** Figma telas 16 (ida) e 18 (volta): detalhes do voo e "Select this flight". */
export function FlightDetailsScreen() {
  const { leg, id } = useParams()
  const navigate = useNavigate()
  const { search, update } = useSearch()
  const isReturnLeg = leg === 'return'
  const origin = placeById(isReturnLeg ? search.toId : search.fromId)
  const dest = placeById(isReturnLeg ? search.fromId : search.toId)
  const date = isReturnLeg ? search.ret : search.depart
  const flight =
    origin && dest && date ? generateFlights(origin, dest, date, todayIso()).find((f) => f.id === id) : undefined
  if (!flight) return <Navigate to={origin ? '/results' : HOME_PATH} replace />

  const listPath = isReturnLeg ? '/results/return' : '/results'
  const payingSeats = search.adults + search.children
  const total = flight.price * payingSeats + Math.round(flight.price * 0.1) * search.infants

  const select = () => {
    if (isReturnLeg) {
      update({ inbound: flight, seats: {} })
      navigate('/fare')
    } else {
      update({ outbound: flight, inbound: null, seats: {} })
      navigate(search.tripType === 'return' ? '/results/return' : '/fare')
    }
  }

  return (
    <section className="flex max-w-xl flex-col gap-4">
      <PageHeader
        title={isReturnLeg ? 'Return flight' : 'Outbound flight'}
        back={listPath}
        backLabel="Back to the flight list"
      />

      <div className="flex flex-col gap-1 rounded-md border border-border-field bg-surface-raised p-4">
        <p className="m-0 text-small text-ink-muted">{shortDate(flight.date)}</p>
        {flight.segments.map((s, i) => {
          const a = airport(s.from)
          const b = airport(s.to)
          const dep = clock(s.dep)
          const arr = clock(s.arr)
          return (
            <div key={i} className="flex flex-col gap-1">
              {i > 0 && (
                <p className="my-2 flex items-center gap-2 rounded-sm bg-warning-soft px-3 py-2 text-small text-warning">
                  <Clock size={16} aria-hidden="true" />
                  Change in {a.city} ({a.code}) · {durationLabel(flight.layovers[i - 1])} to connect
                </p>
              )}
              <p className="m-0 text-h3 font-bold text-ink">
                {dep.time}
                {dep.dayShift > 0 && <sup className="text-small text-orange-800">+{dep.dayShift}</sup>} {a.city} ({a.code})
              </p>
              <p className="m-0 text-small text-ink-muted">{a.name}</p>
              <p className="m-0 flex items-center gap-2 py-1 text-small text-ink-muted">
                <ArrowDown size={16} aria-hidden="true" />
                {durationLabel(s.minutes)} · <AirlineLogo id={s.airline} size={16} /> {AIRLINES[s.airline].name}
              </p>
              <p className="m-0 text-h3 font-bold text-ink">
                {arr.time}
                {arr.dayShift > 0 && (
                  <sup className="text-small text-orange-800">
                    +{arr.dayShift}
                    <span className="sr-only"> day</span>
                  </sup>
                )}{' '}
                {b.city} ({b.code})
              </p>
              <p className="m-0 text-small text-ink-muted">{b.name}</p>
            </div>
          )
        })}
        <p className="m-0 mt-2 border-t border-line pt-2 text-small text-ink-muted">
          Total journey {durationLabel(flight.minutes)} · {flight.stops === 0 ? 'Direct' : `${flight.stops} stop`}
        </p>
      </div>

      <p className="m-0 text-ink">Operated by {airlineNames(flight)}</p>
      <div>
        <p className="m-0 text-price font-bold text-navy-700">from {formatPrice(flight.price, search.currency)} per person</p>
        <p className="m-0 text-ink-muted">
          {formatPrice(total, search.currency)} total · {passengerLabel(search)}
        </p>
      </div>
      <p className="m-0 text-small text-ink-muted">Fare options are shown in the next step.</p>

      <div className="sticky bottom-20 pt-2 md:bottom-4">
        <button type="button" onClick={select} className={primaryButton}>
          Select this flight
        </button>
      </div>
    </section>
  )
}
