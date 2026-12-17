import { DESTINATIONS } from '../data/destinations'
import { ChevronDown, MessageCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { formatPrice } from '../data/currency'
import { ASSISTANT_PATH } from '../navigation'
import { PageHeader } from '../search/PageHeader'
import { useSearch } from '../search/SearchContext'
import { HOLD_FEE } from './PaymentScreen'

/** Páginas que o More abre. Os textos seguem o que o app faz de verdade. */
function InfoPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex max-w-xl flex-col gap-4">
      <PageHeader title={title} back="/more" backLabel="Back to More" />
      {children}
    </section>
  )
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1">
      <h2 className="m-0 text-h3 font-bold text-navy-700">{title}</h2>
      <div className="flex flex-col gap-2 text-ink">{children}</div>
    </section>
  )
}

const outLink = 'font-bold text-navy-700 underline underline-offset-2'

function Question({ q, children }: { q: string; children: ReactNode }) {
  return (
    <details className="group rounded-md border border-line bg-surface-raised">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 font-bold text-ink [&::-webkit-details-marker]:hidden">
        <span className="flex-1">{q}</span>
        <ChevronDown size={20} aria-hidden="true" className="shrink-0 text-orange-800 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="flex flex-col gap-2 px-4 pb-4 text-ink">{children}</div>
    </details>
  )
}

export function HelpScreen() {
  const { search } = useSearch()
  return (
    <InfoPage title="Help and FAQs">
      <div className="flex flex-col gap-2">
        <Question q="What does Nimbo do?">
          <p className="m-0">Nimbo compares flights from several airlines and lets you book them in one place. Each flight is operated by its airline.</p>
        </Question>
        <Question q="Which bags are included?">
          <p className="m-0">It depends on the fare you choose:</p>
          <ul className="m-0 pl-5">
            <li>Basic: a small bag that fits under the seat.</li>
            <li>Regular: adds a cabin bag.</li>
            <li>Plus: adds a cabin bag and a checked bag.</li>
          </ul>
          <p className="m-0">You can add more bags while you book.</p>
        </Question>
        <Question q="Can I hold a fare and pay later?">
          <p className="m-0">
            Yes. Holding a fare costs {formatPrice(HOLD_FEE, search.currency)} and keeps your flights for 72 hours. Pay the rest before then, or the
            booking ends.
          </p>
        </Question>
        <Question q="How does check-in work?">
          <p className="m-0">
            You check in with the airline. Most open check-in 48 hours before the flight and close it 2 hours before. The Check-in tab shows the
            times for each of your flights.
          </p>
        </Question>
        <Question q="Can I change or cancel a booking?">
          <p className="m-0">Changes and cancellations are handled by the airline, under the rules of your fare.</p>
        </Question>
        <Question q="Which cards can I pay with?">
          <p className="m-0">
            Test cards only, like <span className="whitespace-nowrap">4242 4242 4242 4242</span>. Never use a real card.
          </p>
        </Question>
        <Question q="Where are my bookings?">
          <p className="m-0">My trips shows the bookings made in this browser, on this device.</p>
        </Question>
      </div>

      <Link
        to={ASSISTANT_PATH}
        className="flex min-h-14 items-center gap-3 rounded-md border-2 border-navy-700 bg-surface-raised px-4 font-bold text-navy-700 no-underline hover:bg-navy-50"
      >
        <MessageCircle size={22} aria-hidden="true" className="shrink-0 text-orange-800" />
        Still have a question? Ask Nimbo Assistant
      </Link>
    </InfoPage>
  )
}

export function AboutScreen() {
  return (
    <InfoPage title="About Nimbo">
      <Block title="One search, many airlines">
        <p className="m-0">
          Nimbo compares flights from several airlines and lets you book them in one place. Search from any city to any city, across Europe and
          beyond.
        </p>
      </Block>
      <Block title="Credits">
        <ul className="m-0 flex flex-col gap-2 pl-5">
          <li>
            Airport data from{' '}
            <a href="https://ourairports.com" target="_blank" rel="noreferrer" className={outLink}>
              OurAirports
            </a>
            , in the public domain.
          </li>
          <li>
            Font: Figtree by Erik Kennedy, from{' '}
            <a href="https://fonts.google.com/specimen/Figtree" target="_blank" rel="noreferrer" className={outLink}>
              Google Fonts
            </a>
            .
          </li>
          <li>
            Icons from{' '}
            <a href="https://lucide.dev" target="_blank" rel="noreferrer" className={outLink}>
              Lucide
            </a>
            .
          </li>
          <li>
            Nimbo Assistant uses{' '}
            <a href="https://ai.google.dev" target="_blank" rel="noreferrer" className={outLink}>
              Google Gemini
            </a>
            .
          </li>
          <li>
            Destination photos from{' '}
            <a href="https://unsplash.com" target="_blank" rel="noreferrer" className={outLink}>
              Unsplash
            </a>
            :{' '}
            {DESTINATIONS.map((d, i) => (
              <span key={d.id}>
                {d.city} by{' '}
                <a href={d.credit.url} target="_blank" rel="noreferrer" className={outLink}>
                  {d.credit.name}
                </a>
                {i < DESTINATIONS.length - 1 ? ', ' : '.'}
              </span>
            ))}
          </li>
        </ul>
      </Block>
    </InfoPage>
  )
}

export function PrivacyScreen() {
  return (
    <InfoPage title="Privacy">
      <Block title="What stays on your device">
        <p className="m-0">Your searches, bookings and settings are saved in this browser only. Nimbo doesn’t keep them anywhere else.</p>
      </Block>
      <Block title="Cards">
        <p className="m-0">Card numbers are never saved or sent anywhere.</p>
      </Block>
      <Block title="Nimbo Assistant">
        <p className="m-0">
          What you write to the assistant is sent to Google Gemini to get a reply. Google may use it to improve its products, so please don’t
          share personal details in the chat.
        </p>
      </Block>
      <Block title="Delete your data">
        <p className="m-0">Clear this site’s data in your browser settings to remove your searches and bookings.</p>
      </Block>
    </InfoPage>
  )
}

export function TermsScreen() {
  return (
    <InfoPage title="Terms">
      <Block title="Nimbo and the airlines">
        <p className="m-0">Nimbo helps you find and book flights. Each flight is operated by its airline, under that airline’s conditions.</p>
      </Block>
      <Block title="Prices">
        <p className="m-0">Prices are per person and can change until you book. Bags and seats you add are shown before you pay.</p>
      </Block>
      <Block title="Fare holds">
        <p className="m-0">A held fare is kept for 72 hours. If the rest isn’t paid by then, the booking ends.</p>
      </Block>
      <Block title="Check-in, changes and cancellations">
        <p className="m-0">These are done with the airline, under the rules of your fare.</p>
      </Block>
    </InfoPage>
  )
}
