import { ChevronRight, Sparkles } from 'lucide-react'
import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { rangeLabel, shortDate, type IsoDate } from '../data/dates'
import { placeById } from '../data/places'
import { useMediaQuery, WIDE } from '../hooks/useMediaQuery'
import { ASSISTANT_PATH } from '../navigation'
import { DatesPanel } from '../search/DatesPanel'
import { DestinationsCarousel } from '../search/DestinationsCarousel'
import { CurrencySelect, DisclosureField, panelBox, primaryButton } from '../search/fields'
import { PassengersPanel } from '../search/PassengersPanel'
import { PlaceField } from '../search/PlaceField'
import { passengerLabel, useSearch, type TripType } from '../search/SearchContext'

const TRIP_TYPES: { value: TripType; label: string }[] = [
  { value: 'return', label: 'Return' },
  { value: 'oneway', label: 'One way' },
]

/** Figma telas 01 a 11 · Search flights. */
export function HomeScreen() {
  const { search, update, recent, addRecent } = useSearch()
  const navigate = useNavigate()
  const [panel, setPanel] = useState<'dates' | 'passengers' | null>(null)
  const [calendarStart, setCalendarStart] = useState<IsoDate | null>(null)
  const toggle = (p: 'dates' | 'passengers') => {
    setPanel((cur) => (cur === p ? null : p))
  }
  // Esc fecha o painel aberto e volta o foco para o campo que abriu (etapa 9, 17/12/2026).
  const closeOnEscape = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !panel) return
    e.preventDefault()
    const id = panel === 'dates' ? 'dates-panel' : 'passengers-panel'
    setPanel(null)
    document.querySelector<HTMLElement>(`[aria-controls="${id}"]`)?.focus()
  }

  const { tripType, depart, ret } = search
  const isReturn = tripType === 'return'
  const datesDone = !!depart && (!isReturn || !!ret)
  const datesText = !depart
    ? 'Add dates'
    : !isReturn
      ? shortDate(depart)
      : ret
        ? rangeLabel(depart, ret)
        : `${shortDate(depart)} – Select return`
  // Figma: o botão fica ativo quando as datas estão completas e nenhum painel está aberto.
  const ready = !!search.fromId && !!search.toId && datesDone && panel === null

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!ready) return
    addRecent(search.toId!)
    navigate('/results')
  }

  // Computador largo: busca numa faixa, com o assistente e as buscas recentes embaixo
  // (mudança no app em relação ao Figma, aprovada 16/12/2026). Celular: igual ao Figma.
  const wide = useMediaQuery(WIDE)
  const recentPlaces = recent
    .map(placeById)
    .filter((p): p is NonNullable<typeof p> => !!p && p.id !== search.fromId)

  const assistantCard = (
    // Figma: cartão do assistente no topo, só na etapa de busca
    <Link
      to={ASSISTANT_PATH}
      className="flex min-h-16 items-center gap-4 rounded-lg border-2 border-dashed border-navy-200 bg-surface-raised p-4 no-underline hover:border-navy-500"
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-pill bg-orange-100 text-orange-800">
        <Sparkles size={22} aria-hidden="true" />
      </span>
      <span className="flex-1">
        <span className="block font-bold text-ink">Not sure where to go?</span>
        <span className="block text-small text-ink-muted">Ask our assistant</span>
      </span>
      <ChevronRight size={22} aria-hidden="true" className="text-navy-700" />
    </Link>
  )

  const tripTypes = (
    <fieldset className="m-0 flex gap-2 border-0 p-0">
      <legend className="sr-only">Trip type</legend>
      {TRIP_TYPES.map((t) => {
        const checked = tripType === t.value
        return (
          <label
            key={t.value}
            className={`flex min-h-12 flex-1 cursor-pointer items-center gap-3 rounded-sm bg-surface-raised px-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-navy-700 xl:w-40 xl:flex-none ${
              checked ? 'border-2 border-navy-700 px-[15px] font-bold' : 'border border-border-field'
            }`}
          >
            <input
              type="radio"
              name="trip-type"
              value={t.value}
              checked={checked}
              onChange={() => update({ tripType: t.value, ret: t.value === 'oneway' ? null : ret })}
              className="size-5 accent-navy-700"
            />
            {t.label}
          </label>
        )
      })}
    </fieldset>
  )

  const datesPanel =
    search.fromId && search.toId ? (
      <DatesPanel key={calendarStart ?? 'now'} startMonth={calendarStart} onConfirm={() => setPanel(null)} />
    ) : (
      <p className="m-0 p-1 text-ink">Choose where you are flying from and to first, so we can show prices.</p>
    )
  const passengersPanel = <PassengersPanel onDone={() => setPanel(null)} />

  const fields = (
    <>
      <PlaceField
        label="From"
        placeholder="Where from?"
        value={search.fromId}
        exclude={search.toId}
        onChange={(id) => update({ fromId: id })}
        onFocus={() => setPanel(null)}
      />
      <PlaceField
        label="To"
        placeholder="Where to?"
        value={search.toId}
        exclude={search.fromId}
        recent={recent}
        onChange={(id) => update({ toId: id })}
        onFocus={() => setPanel(null)}
      />
      <DisclosureField
        id="dates"
        label="Dates"
        value={datesText}
        placeholder={!depart}
        open={panel === 'dates'}
        onToggle={() => toggle('dates')}
      >
        {wide ? undefined : datesPanel}
      </DisclosureField>
      <DisclosureField
        id="passengers"
        label="Passengers"
        value={passengerLabel(search)}
        open={panel === 'passengers'}
        onToggle={() => toggle('passengers')}
      >
        {wide ? undefined : passengersPanel}
      </DisclosureField>
    </>
  )

  // Carrossel: preenche o To e abre o calendário, levando a pessoa de volta à busca.
  // As datas antigas saem, e o calendário abre no mês do preço mais barato (o "from" da foto).
  const pickDestination = (id: string, cheapestDate: IsoDate) => {
    update({ toId: id, depart: null, ret: null })
    setCalendarStart(cheapestDate)
    setPanel('dates')
    window.scrollTo({ top: 0, behavior: 'smooth' })
    document.querySelector<HTMLButtonElement>('[aria-controls="dates-panel"]')?.focus({ preventScroll: true })
  }
  const carousel = <DestinationsCarousel onPick={pickDestination} />

  const currency = <CurrencySelect value={search.currency} onChange={(c) => update({ currency: c })} />
  const submitButton = (
    <button type="submit" disabled={!ready} className={`${primaryButton} xl:w-auto`}>
      Search flights
    </button>
  )
  const title = (
    <h1 id="home-title" className="m-0 text-h1 font-bold text-navy-700">
      Search a flight
    </h1>
  )

  if (wide) {
    return (
      <section aria-labelledby="home-title" className="flex flex-col gap-6">
        {title}
        <form onSubmit={submit} onKeyDown={closeOnEscape} noValidate className="flex flex-col gap-4 rounded-lg border border-line bg-surface-raised p-5">
          <div className="flex items-center justify-between gap-4">
            {tripTypes}
            {currency}
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)_auto] items-end gap-3">
            {fields}
            {submitButton}
            {panel === 'dates' && (
              <div id="dates-panel" className={`col-span-3 col-start-2 w-full max-w-[30rem] ${panelBox}`}>
                {datesPanel}
              </div>
            )}
            {panel === 'passengers' && (
              <div id="passengers-panel" className={`col-span-2 col-start-4 ${panelBox}`}>
                {passengersPanel}
              </div>
            )}
          </div>
        </form>
        <div className="grid grid-cols-2 items-stretch gap-6">
          {assistantCard}
          <section aria-labelledby="recent-title" className="flex flex-col gap-2 rounded-lg border border-line bg-surface-raised p-4">
            <h2 id="recent-title" className="m-0 text-h3 font-bold text-navy-700">
              Recent searches
            </h2>
            {recentPlaces.length === 0 ? (
              <p className="m-0 text-small text-ink-muted">Places you search for show up here, so you can find them again.</p>
            ) : (
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {recentPlaces.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => update({ toId: p.id })}
                      className="flex min-h-11 items-center rounded-pill border border-border-field bg-surface-raised px-4 text-ink hover:border-navy-500 hover:bg-navy-50"
                    >
                      <span className="sr-only">Fly to </span>
                      {p.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
        {carousel}
      </section>
    )
  }

  return (
    <section aria-labelledby="home-title" className="flex max-w-xl flex-col gap-6">
      {title}
      {assistantCard}
      <form onSubmit={submit} onKeyDown={closeOnEscape} className="flex flex-col gap-4" noValidate>
        {tripTypes}
        {fields}
        <div>{currency}</div>
        {submitButton}
      </form>
      {carousel}
    </section>
  )
}
