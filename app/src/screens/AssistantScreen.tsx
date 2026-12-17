import { Compass, Info, MapPin, Plane, RotateCcw, Send, Sparkles, Users } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { cheapestDays, compareFlights, departInMonth, nextMonths, rankDestinations, tagsFromText, type Match } from '../assistant/engine'
import { askAssistant, MAX_TURNS, type Turn } from '../assistant/ai'
import { destinationById, TAG_LABEL, type Tag } from '../assistant/destinations'
import { addDays, rangeLabel, shortDate, todayIso, type IsoDate } from '../data/dates'
import { formatPrice } from '../data/currency'
import { generateFlights, type Flight } from '../data/flights'
import { placeById, searchPlaces, type Place } from '../data/places'
import { HOME_PATH } from '../navigation'
import { PageHeader } from '../search/PageHeader'
import { airlineNames, stopsLabel, times } from '../search/flightText'
import { primaryButton, secondaryButton } from '../search/fields'
import { useSearch } from '../search/SearchContext'

type Path = 'inspire' | 'know' | 'compare'
type Step =
  | 'start'
  | 'from'
  | 'inspire-tags'
  | 'inspire-month'
  | 'inspire-who'
  | 'inspire-done'
  | 'inspire-chat'
  | 'know-to'
  | 'know-when'
  | 'know-people'
  | 'know-budget'
  | 'know-done'
  | 'compare-done'

type DayOption = { depart: IsoDate; ret: IsoDate; price: number }
type MsgBody =
  | { from: 'me'; text: string }
  | { from: 'bot'; text: string }
  | { from: 'bot'; kind: 'matches'; matches: Match[]; depart: IsoDate; ret: IsoDate; keepPeople?: boolean }
  | { from: 'bot'; kind: 'days'; to: Place; days: DayOption[]; budget: number | null; people: number }
  | { from: 'bot'; kind: 'compare'; flights: Flight[] }
type Msg = MsgBody & { id: number }

const TAGS = Object.keys(TAG_LABEL) as Tag[]
const WHO = [
  { label: 'Just me', adults: 1, children: 0 },
  { label: 'Two of us', adults: 2, children: 0 },
  { label: 'A group of friends', adults: 4, children: 0 },
  { label: 'Family with kids', adults: 2, children: 2 },
]
const WHEN = [
  { label: 'In 2 weeks', days: 14 },
  { label: 'In a month', days: 30 },
  { label: 'In 3 months', days: 90 },
  { label: 'In 6 months', days: 180 },
]
const BUDGETS = [
  { label: 'Under €150', value: 150 },
  { label: 'Under €300', value: 300 },
  { label: 'Under €600', value: 600 },
  { label: 'No limit', value: null },
]
const NIGHTS = 4

const chip = (on: boolean) =>
  `inline-flex min-h-11 items-center gap-2 rounded-pill border-2 px-4 font-bold ${
    on ? 'border-navy-700 bg-navy-700 text-white' : 'border-navy-200 bg-surface-raised text-navy-700 hover:border-navy-700'
  }`

let nextId = 1
const greeting = (): Msg => ({ id: nextId++, from: 'bot', text: "Hi! I'm the Nimbo Assistant. How can I help with your trip?" })

/**
 * Nimbo Assistant, opção C: três caminhos e depois conversa com botões.
 * "Inspire me" conversa com o Gemini; se ele não responder, segue pela versão por regras.
 */
export function AssistantScreen() {
  const { search, update } = useSearch()
  const navigate = useNavigate()
  const today = todayIso()
  const origin = placeById(search.fromId) ?? placeById('DUB')!
  const money = (eur: number) => formatPrice(eur, search.currency)

  const [msgs, setMsgs] = useState<Msg[]>(() => [greeting()])
  const [step, setStep] = useState<Step>('start')
  const [tags, setTags] = useState<Tag[]>([])
  const [text, setText] = useState('')
  const [month, setMonth] = useState<{ month: number; year: number } | null>(null)
  const [shown, setShown] = useState<string[]>([])
  const [who, setWho] = useState(WHO[1])
  const [afterFrom, setAfterFrom] = useState<Path>('inspire')
  const [to, setTo] = useState<Place | null>(null)
  const [depart, setDepart] = useState<IsoDate>(addDays(today, 30))
  const [people, setPeople] = useState(2)
  const [turns, setTurns] = useState<Turn[]>([])
  const [followUps, setFollowUps] = useState<string[]>([])
  const [draft, setDraft] = useState('')
  const [thinking, setThinking] = useState(false)

  const optionsRef = useRef<HTMLDivElement>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const logRef = useRef<HTMLDivElement>(null)
  const seenCount = useRef(1)
  useEffect(() => {
    // Rola até o começo do que é novo (a resposta longa do Gemini não fica cortada no meio).
    const firstNew = msgs[seenCount.current]
    seenCount.current = msgs.length
    const el = firstNew && logRef.current?.querySelector(`[data-msg="${firstNew.id}"]`)
    if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' })
    else endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
    if (msgs.length > 1) optionsRef.current?.querySelector<HTMLElement>('button, input, textarea')?.focus({ preventScroll: true })
  }, [msgs.length, step, thinking])

  const say = (...list: MsgBody[]) => setMsgs((m) => [...m, ...list.map((x) => ({ ...x, id: nextId++ }))])
  const me = (text: string) => ({ from: 'me' as const, text })
  const bot = (text: string) => ({ from: 'bot' as const, text })

  const restart = () => {
    setMsgs([greeting()])
    seenCount.current = 1
    setStep('start')
    setTags([])
    setText('')
    setMonth(null)
    setShown([])
    setTo(null)
    setTurns([])
    setFollowUps([])
    setDraft('')
  }

  const choosePath = (p: Path) => {
    if (p === 'inspire' || p === 'know') {
      say(me(p === 'inspire' ? 'Inspire me' : "I know where I'm going"), bot('First, where are you flying from?'))
      setAfterFrom(p)
      setStep('from')
    } else {
      say(me('Compare my flights'))
      const from = placeById(search.fromId)
      const dest = placeById(search.toId)
      if (!from || !dest || !search.depart) {
        say(bot('To compare flights, search a route and dates first. Then come back and I will compare price, time and stops for you.'))
        setStep('compare-done')
        return
      }
      const flights = generateFlights(from, dest, search.depart, today)
      say(
        bot(`Here's how the ${flights.length} flights from ${from.city} to ${dest.city} on ${shortDate(search.depart)} compare.`),
        { from: 'bot', kind: 'compare', flights },
      )
      setStep('compare-done')
    }
  }

  /** Ponto de partida: os preços saem daqui. Trocar a cidade limpa voos e assentos já escolhidos. */
  const chooseFrom = (p: Place) => {
    if (p.id !== search.fromId) update({ fromId: p.id, outbound: null, inbound: null, seats: {} })
    say(me(p.label))
    if (afterFrom === 'inspire') {
      say(bot("Lovely! Tell me about the trip you're dreaming of. Pick what matters, or write it in your own words."))
      setStep('inspire-tags')
    } else {
      say(bot('Great. Where would you like to go?'))
      setStep('know-to')
    }
  }

  // Inspire me
  const toggleTag = (t: Tag) => setTags((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]))
  const submitTags = () => {
    const all = [...new Set([...tags, ...tagsFromText(text)])]
    const said = [text.trim(), tags.map((t) => TAG_LABEL[t]).join(', ')].filter(Boolean).join(' · ')
    if (!said) return
    setTags(all)
    say(me(said))
    // Texto livre vai sempre para a IA. As regras só entram se ela falhar, e precisam de pelo menos um gosto reconhecido.
    void askAi([{ role: 'user', text: said }], all, () => {
      if (!all.length) {
        say(bot("I didn't catch that. Try picking a few of the options, like beach or mountains."))
        setStep('inspire-tags')
        return
      }
      say(bot(`Got it: ${all.map((t) => TAG_LABEL[t].toLowerCase()).join(', ')}. When are you thinking of going?`))
      setStep('inspire-month')
    })
  }

  /** Pergunta ao Gemini. Se não der, chama fallback (versão por regras). */
  const askAi = async (conversation: Turn[], likes: Tag[], fallback: () => void) => {
    setThinking(true)
    const res = await askAssistant(conversation, `${origin.city}, ${origin.countryName}`)
    setThinking(false)
    if (!res) {
      say(bot("I can't reach the AI right now, so I'll help in simple mode."))
      fallback()
      return
    }
    // Datas dos cartões: o mês que a pessoa disse na conversa, ou daqui a uns 45 dias.
    const now = new Date(`${today}T12:00:00`)
    const when = res.month
      ? { month: res.month, year: now.getFullYear() + (res.month < now.getMonth() + 1 ? 1 : 0) }
      : month
    if (res.month) setMonth(when)
    const start = when ? departInMonth(when.month, when.year, today) : addDays(today, 45)
    const matches: Match[] = res.destinationIds.flatMap((id) => {
      const d = shown.includes(id) ? undefined : destinationById(id)
      return d ? [{ destination: d, matched: likes.filter((t) => d.tags.includes(t)), inSeason: true }] : []
    })
    setShown((cur) => [...cur, ...matches.map((m) => m.destination.id)])
    setTurns([...conversation, { role: 'assistant', text: res.reply }])
    setFollowUps(res.followUps)
    say(bot(res.reply))
    if (matches.length) say({ from: 'bot', kind: 'matches', matches, depart: start, ret: addDays(start, NIGHTS), keepPeople: true })
    setStep('inspire-chat')
  }
  const sendAi = (text: string) => {
    const clean = text.trim().slice(0, 600)
    if (!clean || thinking) return
    setDraft('')
    setFollowUps([])
    say(me(clean))
    const likes = [...new Set([...tags, ...tagsFromText(clean)])]
    setTags(likes)
    void askAi([...turns, { role: 'user', text: clean }], likes, () => setStep('inspire-done'))
  }
  const chooseMonth = (m: { month: number; year: number; label: string } | null) => {
    setMonth(m)
    say(me(m ? m.label : 'Not sure yet'), bot("And who's going?"))
    setStep('inspire-who')
  }
  const showMatches = (skip: string[], whoNow = who) => {
    const matches = rankDestinations(tags, month?.month ?? null, skip)
    const start = month ? departInMonth(month.month, month.year, today) : addDays(today, 45)
    setShown([...skip, ...matches.map((m) => m.destination.id)])
    const intro = skip.length
      ? 'Here are three more ideas.'
      : `Here are three places that fit${whoNow.label === 'Two of us' && tags.includes('romantic') ? ' a romantic trip for two' : ''}.`
    say(bot(intro), { from: 'bot', kind: 'matches', matches, depart: start, ret: addDays(start, NIGHTS) })
    setStep('inspire-done')
  }
  const chooseWho = (w: (typeof WHO)[number]) => {
    setWho(w)
    say(me(w.label))
    showMatches([], w)
  }
  const useDestination = (m: Match, d: IsoDate, r: IsoDate, keepPeople = false) => {
    update({
      toId: m.destination.placeId,
      tripType: 'return',
      depart: d,
      ret: r,
      ...(keepPeople ? {} : { adults: who.adults, children: who.children, infants: 0 }),
      outbound: null,
      inbound: null,
      seats: {},
    })
    navigate(HOME_PATH)
  }

  // I know where I'm going
  const chooseTo = (p: Place) => {
    setTo(p)
    say(me(p.label), bot(`${p.city}, nice choice! When would you like to go?`))
    setStep('know-when')
  }
  const chooseWhen = (w: (typeof WHEN)[number]) => {
    setDepart(addDays(today, w.days))
    say(me(w.label), bot('How many people are travelling?'))
    setStep('know-people')
  }
  const choosePeople = (n: number) => {
    setPeople(n)
    say(me(n === 1 ? '1 person' : `${n} people`), bot("What's your budget per person for the return flights?"))
    setStep('know-budget')
  }
  const chooseBudget = (b: (typeof BUDGETS)[number]) => {
    const days = cheapestDays(origin, to!, depart, NIGHTS, today).slice(0, 3)
    const fits = b.value === null ? days : days.filter((d) => d.price <= b.value!)
    const best = days[0]
    const intro =
      b.value === null || fits.length
        ? `These are the cheapest days around then, from ${origin.city}, ${NIGHTS} nights.`
        : `Nothing under ${money(b.value)} around then. The cheapest is ${money(best.price)} per person.`
    say(me(b.label), bot(intro), { from: 'bot', kind: 'days', to: to!, days, budget: b.value, people })
    setStep('know-done')
  }
  const useDays = (d: DayOption, dest: Place) => {
    update({
      toId: dest.id,
      tripType: 'return',
      depart: d.depart,
      ret: d.ret,
      adults: people,
      children: 0,
      infants: 0,
      outbound: null,
      inbound: null,
      seats: {},
    })
    navigate('/results')
  }

  return (
    <section aria-label="Nimbo Assistant" className="flex max-w-2xl flex-col gap-4">
      <PageHeader title="Nimbo Assistant" back={HOME_PATH} backLabel="Back to search" />

      <p className="m-0 flex gap-3 rounded-md bg-orange-100 p-4 text-small text-ink text-pretty">
        <Info size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-orange-900" />
        <span>
          Please don't share personal details in this chat.
        </span>
      </p>

      <div ref={logRef} role="log" aria-live="polite" aria-label="Conversation" className="flex flex-col gap-3">
        {msgs.map((m) => (
          <div key={m.id} data-msg={m.id} className="flex scroll-mt-4 flex-col">
            <Message msg={m} money={money} onUseDestination={useDestination} onUseDays={useDays} />
          </div>
        ))}
        {thinking && (
          <Bubble from="bot">
            <span className="text-ink-muted">Thinking…</span>
          </Bubble>
        )}
        <div ref={endRef} />
      </div>

      <div ref={optionsRef} hidden={thinking} className="flex flex-col gap-3 border-t border-line pt-4">
        {step === 'start' && (
          <div className="grid gap-3 sm:grid-cols-3">
            <PathButton icon={<Sparkles size={22} />} title="Inspire me" text="Ideas and a short plan" onClick={() => choosePath('inspire')} />
            <PathButton icon={<MapPin size={22} />} title="I know where I'm going" text="Best days for my budget" onClick={() => choosePath('know')} />
            <PathButton icon={<Compass size={22} />} title="Compare my flights" text="Price, time and stops" onClick={() => choosePath('compare')} />
          </div>
        )}

        {step === 'inspire-tags' && (
          <>
            <fieldset className="m-0 border-0 p-0">
              <legend className="mb-2 font-bold text-ink">What would make it perfect?</legend>
              <div className="flex flex-wrap gap-2">
                {TAGS.map((t) => (
                  <button key={t} type="button" aria-pressed={tags.includes(t)} className={chip(tags.includes(t))} onClick={() => toggleTag(t)}>
                    {TAG_LABEL[t]}
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="flex flex-col gap-1 font-bold text-ink">
              Or describe it in your own words
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={3}
                placeholder="A beach with mountains, a cosy town with restaurants at night…"
                className="rounded-sm border border-border-field bg-surface-raised p-3 font-normal text-body"
              />
            </label>
            <button type="button" className={primaryButton} disabled={!tags.length && !text.trim()} onClick={submitTags}>
              Continue
            </button>
          </>
        )}

        {step === 'inspire-month' && (
          <div className="flex flex-wrap gap-2">
            {nextMonths(today, 12).map((m) => (
              <button key={`${m.year}-${m.month}`} type="button" className={chip(false)} onClick={() => chooseMonth(m)}>
                {m.label}
              </button>
            ))}
            <button type="button" className={chip(false)} onClick={() => chooseMonth(null)}>
              Not sure yet
            </button>
          </div>
        )}

        {step === 'inspire-who' && (
          <div className="flex flex-wrap gap-2">
            {WHO.map((w) => (
              <button key={w.label} type="button" className={chip(false)} onClick={() => chooseWho(w)}>
                <Users size={18} aria-hidden="true" />
                {w.label}
              </button>
            ))}
          </div>
        )}

        {step === 'know-to' && <PlacePicker label="Destination" exclude={origin.id} onPick={chooseTo} />}

        {step === 'from' && (
          <div className="flex flex-col gap-3">
            <button type="button" className={`${chip(false)} self-start`} onClick={() => chooseFrom(origin)}>
              <MapPin size={18} aria-hidden="true" />
              {origin.label}
            </button>
            <PlacePicker label="Or another city" onPick={chooseFrom} />
          </div>
        )}

        {step === 'know-when' && (
          <div className="flex flex-wrap gap-2">
            {WHEN.map((w) => (
              <button key={w.label} type="button" className={chip(false)} onClick={() => chooseWhen(w)}>
                {w.label}
              </button>
            ))}
          </div>
        )}

        {step === 'know-people' && (
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={n === 1 ? '1 person' : `${n} people`}
                className={`${chip(false)} min-w-11 justify-center`}
                onClick={() => choosePeople(n)}
              >
                {n}
              </button>
            ))}
          </div>
        )}

        {step === 'know-budget' && (
          <div className="flex flex-wrap gap-2">
            {BUDGETS.map((b) => (
              <button key={b.label} type="button" className={chip(false)} onClick={() => chooseBudget(b)}>
                {b.value === null ? b.label : `Under ${money(b.value)}`}
              </button>
            ))}
          </div>
        )}

        {step === 'inspire-chat' && (
          <>
            {followUps.length > 0 && (
              <div className="flex flex-wrap gap-2" aria-label="Suggested replies">
                {followUps.map((f) => (
                  <button key={f} type="button" disabled={thinking} className={`${chip(false)} text-pretty`} onClick={() => sendAi(f)}>
                    {f}
                  </button>
                ))}
              </div>
            )}
            {turns.length < MAX_TURNS - 1 ? (
              <form
                className="flex items-end gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  sendAi(draft)
                }}
              >
                <label className="flex flex-1 flex-col gap-1 font-bold text-ink">
                  Your message
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    maxLength={600}
                    autoComplete="off"
                    placeholder="Ask about a place"
                    className="min-h-12 rounded-sm border border-border-field bg-surface-raised px-3 font-normal text-body"
                  />
                </label>
                <button
                  type="submit"
                  aria-label="Send"
                  disabled={thinking || !draft.trim()}
                  className="flex size-12 shrink-0 items-center justify-center rounded-md bg-navy-700 text-white hover:bg-navy-900 disabled:cursor-not-allowed disabled:bg-line disabled:text-ink-muted"
                >
                  <Send size={20} aria-hidden="true" />
                </button>
              </form>
            ) : (
              <p className="m-0 text-small text-ink-muted text-pretty">This chat is full. Start over to plan another trip.</p>
            )}
            <button type="button" className={secondaryButton} onClick={restart}>
              <RotateCcw size={18} aria-hidden="true" className="mr-2" />
              Start over
            </button>
          </>
        )}

        {step === 'inspire-done' && (
          <div className="grid gap-2 sm:grid-cols-2">
            <button type="button" className={secondaryButton} onClick={() => (say(me('Show other ideas')), showMatches(shown))}>
              Show other ideas
            </button>
            <button type="button" className={secondaryButton} onClick={restart}>
              <RotateCcw size={18} aria-hidden="true" className="mr-2" />
              Start over
            </button>
          </div>
        )}

        {step === 'compare-done' && (
          <div className="grid gap-2 sm:grid-cols-2">
            {search.fromId && search.toId && search.depart ? (
              <button type="button" className={primaryButton} onClick={() => navigate('/results')}>
                See all flights
              </button>
            ) : (
              <button type="button" className={primaryButton} onClick={() => navigate(HOME_PATH)}>
                Go to search
              </button>
            )}
            <button type="button" className={secondaryButton} onClick={restart}>
              <RotateCcw size={18} aria-hidden="true" className="mr-2" />
              Start over
            </button>
          </div>
        )}

        {step === 'know-done' && (
          <button type="button" className={secondaryButton} onClick={restart}>
            <RotateCcw size={18} aria-hidden="true" className="mr-2" />
            Start over
          </button>
        )}
      </div>
    </section>
  )
}

function PathButton(props: { icon: ReactNode; title: string; text: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      className="flex min-h-16 items-center gap-3 rounded-lg border-2 border-navy-200 bg-surface-raised p-4 text-left hover:border-navy-700 sm:flex-col sm:items-start"
    >
      <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-pill bg-orange-100 text-orange-800">
        {props.icon}
      </span>
      <span>
        <span className="block font-bold text-navy-700 text-pretty">{props.title}</span>
        <span className="block text-small text-ink-muted text-pretty">{props.text}</span>
      </span>
    </button>
  )
}

function Bubble({ from, children }: { from: 'me' | 'bot'; children: ReactNode }) {
  if (from === 'me')
    return (
      <p className="m-0 max-w-[85%] self-end rounded-lg rounded-br-sm bg-navy-700 px-4 py-3 text-white text-pretty">
        <span className="sr-only">You: </span>
        {children}
      </p>
    )
  return (
    <div className="flex max-w-[92%] items-start gap-2">
      <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-pill bg-orange-100 text-orange-800">
        <Sparkles size={16} />
      </span>
      <div className="min-w-0 flex-1 rounded-lg rounded-tl-sm bg-surface-raised px-4 py-3 text-ink text-pretty">
        <span className="sr-only">Assistant: </span>
        {children}
      </div>
    </div>
  )
}

function Message(props: {
  msg: Msg
  money: (eur: number) => string
  onUseDestination: (m: Match, d: IsoDate, r: IsoDate, keepPeople?: boolean) => void
  onUseDays: (d: DayOption, to: Place) => void
}) {
  const { msg, money } = props
  if (!('kind' in msg)) return <Bubble from={msg.from}>{msg.text}</Bubble>
  if (msg.kind === 'matches') return <Matches {...props} msg={msg} />
  if (msg.kind === 'days')
    return (
      <ul className="m-0 ml-10 flex list-none flex-col gap-2 p-0">
        {msg.days.map((d) => {
          const fits = msg.budget === null || d.price <= msg.budget
          return (
            <li key={d.depart} className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface-raised p-4">
              <span className="flex-1">
                <span className="block font-bold text-ink">{rangeLabel(d.depart, d.ret)}</span>
                <span className="block text-small text-ink-muted">
                  <span className="whitespace-nowrap">{money(d.price)}</span> per person, return
                  {msg.people > 1 && (
                    <>
                      {' · '}
                      <span className="whitespace-nowrap">
                        {money(d.price * msg.people)} for {msg.people}
                      </span>
                    </>
                  )}
                  {!fits && ' · over budget'}
                </span>
              </span>
              <button
                type="button"
                aria-label={`Search flights for ${rangeLabel(d.depart, d.ret)}`}
                className={`${primaryButton} w-auto`}
                onClick={() => props.onUseDays(d, msg.to)}
              >
                Search these dates
              </button>
            </li>
          )
        })}
      </ul>
    )
  return <Compare flights={msg.flights} money={money} />
}

function Matches(props: {
  msg: Extract<Msg, { kind: 'matches' }>
  money: (eur: number) => string
  onUseDestination: (m: Match, d: IsoDate, r: IsoDate, keepPeople?: boolean) => void
}) {
  const { search, update } = useSearch()
  const origin = placeById(search.fromId) ?? placeById('DUB')!
  const today = todayIso()
  const { msg, money } = props
  const [changing, setChanging] = useState(false)
  return (
    <div className="ml-10 flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-3 text-small text-ink-muted">
        <p className="m-0 text-pretty">
          Prices per person, return, from <span className="font-bold text-ink">{origin.city}</span>.
        </p>
        <button
          type="button"
          aria-expanded={changing}
          onClick={() => setChanging((c) => !c)}
          className="min-h-11 font-bold text-navy-700 underline underline-offset-2 hover:text-navy-900"
        >
          {changing ? 'Cancel' : 'Change'}
          <span className="sr-only"> departure city</span>
        </button>
      </div>
      {changing && (
        <PlacePicker
          label="Flying from"
          autoFocus
          onPick={(p) => {
            if (p.id !== search.fromId) update({ fromId: p.id, outbound: null, inbound: null, seats: {} })
            setChanging(false)
          }}
        />
      )}
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {msg.matches.map((m) => {
          const dest = placeById(m.destination.placeId)!
          const here = dest.city === origin.city && dest.country === origin.country
          const best = here ? null : cheapestDays(origin, dest, msg.depart, NIGHTS, today, 2)[0]
          return (
            <li key={m.destination.id} className="flex flex-col gap-3 rounded-lg border border-line bg-surface-raised p-4">
              <div>
                <h2 className="m-0 text-h3 font-bold text-navy-700">{m.destination.name}</h2>
                <p className="m-0 text-small text-ink-muted">
                  {m.destination.country}
                  {!m.inSeason && ' · not the best season'}
                </p>
              </div>
              <p className="m-0 text-pretty">{m.destination.blurb}</p>
              {m.matched.length > 0 && (
                <ul className="m-0 flex list-none flex-wrap gap-1 p-0" aria-label="Matches what you asked for">
                  {m.matched.map((t) => (
                    <li key={t} className="rounded-pill bg-navy-50 px-3 py-1 text-small font-bold text-navy-700">
                      {TAG_LABEL[t]}
                    </li>
                  ))}
                </ul>
              )}
              <details className="rounded-md bg-surface p-3">
                <summary className="min-h-11 cursor-pointer content-center font-bold text-navy-700">A 3-day idea</summary>
                <ol className="m-0 mt-2 flex list-none flex-col gap-2 p-0">
                  {m.destination.plan.map((p, i) => (
                    <li key={p.title} className="text-pretty">
                      <span className="font-bold">
                        Day {i + 1} · {p.title}.
                      </span>{' '}
                      {p.text}
                    </li>
                  ))}
                </ol>
              </details>
              {best ? (
                <>
                  <p className="m-0 text-small text-ink-muted">
                    From <span className="whitespace-nowrap text-price font-bold text-ink">{money(best.price)}</span> per person,{' '}
                    <span className="whitespace-nowrap">{rangeLabel(best.depart, best.ret)}</span>
                  </p>
                  <button type="button" className={primaryButton} onClick={() => props.onUseDestination(m, best.depart, best.ret, msg.keepPeople)}>
                    Search flights to {dest.city}
                  </button>
                </>
              ) : (
                <p className="m-0 text-small text-ink-muted text-pretty">You're flying from {dest.city}, so there are no flights to show.</p>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function Compare({ flights, money }: { flights: Flight[]; money: (eur: number) => string }) {
  const c = compareFlights(flights)
  if (!c) return <Bubble from="bot">There are no flights on this day. Try another date.</Bubble>
  const picks: { labels: string[]; flight: Flight }[] = []
  for (const [label, flight] of [
    ['Cheapest', c.cheapest],
    ['Fastest', c.fastest],
    ['Best balance', c.balance],
  ] as const) {
    const same = picks.find((p) => p.flight.id === flight.id)
    if (same) same.labels.push(label.toLowerCase())
    else picks.push({ labels: [label], flight })
  }
  const joinLabels = (l: string[]) => (l.length < 2 ? l[0] : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`)
  return (
    <div className="ml-10 flex flex-col gap-2">
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {picks.map(({ labels, flight }) => {
          const t = times(flight)
          const tight = flight.layovers.some((m) => m < 75)
          return (
            <li key={flight.id} className="flex flex-col gap-1 rounded-lg border border-line bg-surface-raised p-4">
              <span className="text-small font-bold text-orange-900">{joinLabels(labels)}</span>
              <span className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-bold text-ink">
                  {t.dep} to {t.arr}
                  {t.dayShift > 0 && <sup>+{t.dayShift}</sup>}
                </span>
                <span className="whitespace-nowrap text-price font-bold text-ink">{money(flight.price)}</span>
              </span>
              <span className="text-small text-ink-muted text-pretty">
                {t.duration} · {stopsLabel(flight)} · {airlineNames(flight)}
              </span>
              {tight && (
                <span className="text-small font-bold text-error-strong">
                  Tight connection: {Math.min(...flight.layovers)} min to change planes
                </span>
              )}
            </li>
          )
        })}
      </ul>
      <Bubble from="bot">
        {c.direct
          ? `${c.direct} of ${c.total} flights are direct.`
          : 'There are no direct flights on this route, so every option has a stop.'}{' '}
        {c.tight.length
          ? `${c.tight.length} ${c.tight.length === 1 ? 'flight has' : 'flights have'} a connection under 75 minutes. That can be stressful if the first flight is late.`
          : 'No flight has a tight connection.'}
      </Bubble>
    </div>
  )
}

/** Campo de cidade com sugestões (destino ou ponto de partida). */
function PlacePicker(props: { label: string; onPick: (p: Place) => void; exclude?: string; autoFocus?: boolean }) {
  const [query, setQuery] = useState('')
  const suggestions = query.trim().length >= 2 ? searchPlaces(query, 5).filter((p) => p.id !== props.exclude) : []
  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-1 font-bold text-ink">
        {props.label}
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="City or airport"
          autoComplete="off"
          autoFocus={props.autoFocus}
          className="min-h-12 rounded-sm border border-border-field bg-surface-raised px-3 font-normal text-body"
        />
      </label>
      {suggestions.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-1 p-0" aria-label="Suggestions">
          {suggestions.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => props.onPick(p)}
                className="flex min-h-11 w-full items-center gap-3 rounded-sm px-3 text-left hover:bg-navy-50"
              >
                <Plane size={18} aria-hidden="true" className="shrink-0 text-orange-800" />
                <span>
                  <span className="font-bold text-ink">{p.label}</span>{' '}
                  <span className="text-small text-ink-muted">{p.countryName}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
