import { ChevronDown, Minus, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { CURRENCIES, type CurrencyCode } from '../data/currency'

/** Caixa de campo do Figma: borda fina, borda grossa quando ativo. */
export const fieldBox = (active: boolean) =>
  `flex min-h-12 w-full items-center rounded-sm bg-surface-raised px-4 text-left text-body text-ink ${
    active ? 'border-2 border-navy-700 px-[15px]' : 'border border-border-field hover:border-navy-500'
  }`

/** Caixa do painel que abre embaixo de Dates e Passengers. */
export const panelBox = 'rounded-md border-2 border-navy-700 bg-surface-raised p-3'

/**
 * Campo que abre um painel embaixo (Dates, Passengers).
 * Sem children, o painel é mostrado fora do campo (busca em faixa no computador),
 * num elemento com o id `${id}-panel`.
 */
export function DisclosureField(props: {
  id: string
  label: string
  value: string
  placeholder?: boolean
  open: boolean
  onToggle: () => void
  children?: ReactNode
}) {
  const { id, label, value, placeholder, open, onToggle, children } = props
  return (
    <div className="flex flex-col gap-1">
      <span id={`${id}-label`} className="text-small text-ink">
        {label}
      </span>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        aria-labelledby={`${id}-label ${id}-value`}
        onClick={onToggle}
        className={`${fieldBox(open)} justify-between`}
      >
        {/* Numa linha só: na faixa do computador o texto longo termina em "…" (o leitor de tela lê tudo). */}
        <span id={`${id}-value`} title={value} className={`min-w-0 truncate ${placeholder ? 'text-ink-muted' : ''}`}>
          {value}
        </span>
        <ChevronDown size={20} aria-hidden="true" className={`shrink-0 text-navy-700 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && children && (
        <div id={`${id}-panel`} className={`mt-2 ${panelBox}`}>
          {children}
        </div>
      )}
    </div>
  )
}

/**
 * "Prices shown in EUR ▾": mostra só o código, mas a lista abre com o nome de cada moeda.
 * O select fica invisível por cima do texto (o leitor de tela e o teclado usam o select de verdade).
 */
export function CurrencySelect({
  value,
  onChange,
  label = 'Prices shown in',
}: {
  value: CurrencyCode
  onChange: (c: CurrencyCode) => void
  label?: string
}) {
  return (
    <label className="inline-flex min-h-11 items-center gap-1 text-small text-ink-muted">
      {label}
      <span className="relative inline-flex min-h-11 items-center gap-0.5 rounded-sm px-1 font-bold text-navy-700 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-navy-700">
        <span aria-hidden="true" className="underline underline-offset-2">
          {value}
        </span>
        <ChevronDown size={16} aria-hidden="true" />
        <select
          value={value}
          onChange={(e) => onChange(e.target.value as CurrencyCode)}
          className="absolute inset-0 cursor-pointer opacity-0"
        >
          {CURRENCIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} · {c.name}
            </option>
          ))}
        </select>
      </span>
    </label>
  )
}

export const primaryButton =
  'flex min-h-12 w-full items-center justify-center rounded-md bg-navy-700 px-6 font-bold text-white hover:bg-navy-900 disabled:cursor-not-allowed disabled:bg-line disabled:text-ink-muted'
export const secondaryButton =
  'flex min-h-12 w-full items-center justify-center rounded-md border-2 border-navy-700 bg-surface-raised px-6 font-bold text-navy-700 hover:bg-navy-50'

/** − 0 + (Figma: passageiros e malas). */
export function Stepper(props: {
  value: number
  min?: number
  max: number
  onChange: (n: number) => void
  labelledBy: string
  noun: string
}) {
  const { value, min = 0, max, onChange, labelledBy, noun } = props
  const btn =
    'flex size-11 items-center justify-center rounded-pill border-2 border-navy-700 text-navy-700 hover:bg-navy-50 disabled:border-line disabled:text-ink-muted disabled:hover:bg-transparent'
  return (
    <div role="group" aria-labelledby={labelledBy} className="flex shrink-0 items-center gap-2">
      <button type="button" aria-label={`Remove ${noun}`} disabled={value <= min} onClick={() => onChange(value - 1)} className={btn}>
        <Minus size={20} aria-hidden="true" />
      </button>
      <output aria-live="polite" className="w-6 text-center text-body font-bold text-ink">
        {value}
      </output>
      <button type="button" aria-label={`Add ${noun}`} disabled={value >= max} onClick={() => onChange(value + 1)} className={btn}>
        <Plus size={20} aria-hidden="true" />
      </button>
    </div>
  )
}
