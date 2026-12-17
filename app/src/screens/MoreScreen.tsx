import { ChevronDown, ChevronRight, CircleHelp, Coins, FileText, Globe, Info, MessageCircle, ShieldCheck, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { CURRENCIES, type CurrencyCode } from '../data/currency'
import { ASSISTANT_PATH } from '../navigation'
import { useSearch } from '../search/SearchContext'

/** More (não existe no Figma): opção A, lista agrupada como os ajustes do celular (decisão dela, 16/12). */
export function MoreScreen() {
  const { search, update } = useSearch()
  const currency = CURRENCIES.find((c) => c.code === search.currency)!

  return (
    <section className="flex max-w-xl flex-col gap-4">
      <h1 className="m-0 text-h1 font-bold text-navy-700">More</h1>

      <Group title="Help">
        <LinkRow to="/more/help" icon={CircleHelp} label="Help and FAQs" />
        <LinkRow to={ASSISTANT_PATH} icon={MessageCircle} label="Ask Nimbo Assistant" />
      </Group>

      <Group title="Settings">
        <li>
          <label className="relative flex min-h-14 items-center gap-3 px-4 text-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-navy-700 hover:bg-navy-50">
            <Coins size={22} aria-hidden="true" className="shrink-0 text-orange-800" />
            <span className="flex-1">Currency</span>
            <span aria-hidden="true" className="flex items-center gap-1 text-ink-muted">
              {currency.code} · {currency.name}
              <ChevronDown size={18} />
            </span>
            <select
              aria-label="Currency"
              value={search.currency}
              onChange={(e) => update({ currency: e.target.value as CurrencyCode })}
              className="absolute inset-0 cursor-pointer opacity-0"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} · {c.name}
                </option>
              ))}
            </select>
          </label>
        </li>
        <li className="flex min-h-14 items-center gap-3 px-4 text-ink">
          <Globe size={22} aria-hidden="true" className="shrink-0 text-orange-800" />
          <span className="flex-1">Language</span>
          <span className="text-ink-muted">English</span>
        </li>
      </Group>

      <Group title="Nimbo">
        <LinkRow to="/more/about" icon={Info} label="About Nimbo" />
        <LinkRow to="/more/privacy" icon={ShieldCheck} label="Privacy" />
        <LinkRow to="/more/terms" icon={FileText} label="Terms" />
      </Group>
    </section>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="m-0 text-h3 font-bold text-ink-muted">{title}</h2>
      <ul className="m-0 list-none divide-y divide-line overflow-hidden rounded-md border border-line bg-surface-raised p-0">{children}</ul>
    </section>
  )
}

function LinkRow({ to, icon: Icon, label }: { to: string; icon: LucideIcon; label: string }) {
  return (
    <li>
      <Link
        to={to}
        className="flex min-h-14 items-center gap-3 px-4 text-ink no-underline hover:bg-navy-50 focus-visible:-outline-offset-2"
      >
        <Icon size={22} aria-hidden="true" className="shrink-0 text-orange-800" />
        <span className="flex-1">{label}</span>
        <ChevronRight size={20} aria-hidden="true" className="text-border-field" />
      </Link>
    </li>
  )
}
