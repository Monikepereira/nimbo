import { Check, ChevronRight, UserRound, Users, type LucideIcon } from 'lucide-react'
import { Link, Navigate } from 'react-router'
import { DIAL, dobLabel } from '../data/details'
import { countryName } from '../data/places'
import { ACCOUNT_PATH } from '../navigation'
import { SAMPLE_ACCOUNT, signIn, signOut, useSignedIn } from '../search/account'
import { primaryButton, secondaryButton } from '../search/fields'
import { PageHeader } from '../search/PageHeader'

const A = SAMPLE_ACCOUNT
const TYPE = { adult: 'Adult', child: 'Child', infant: 'Infant' } as const

/** Conta (não existe no Figma): opção A, convite e lista (decisão dela, 16/12). Entrar não pede senha. */
export function AccountScreen() {
  const signedIn = useSignedIn()

  if (!signedIn)
    return (
      <section className="flex max-w-xl flex-col gap-4">
        <h1 className="m-0 text-h1 font-bold text-navy-700">Account</h1>
        <div className="flex flex-col gap-2 rounded-md border border-border-field bg-surface-raised p-4">
          <h2 className="m-0 text-h3 font-bold text-ink">Book faster with an account</h2>
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {['Your details filled in when you book', 'The people you travel with, saved'].map((b) => (
              <li key={b} className="flex items-start gap-2 text-ink">
                <Check size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-success" /> {b}
              </li>
            ))}
          </ul>
          <button type="button" onClick={signIn} className={`${primaryButton} mt-2`}>
            Sign in
          </button>
        </div>
        <p className="m-0 text-ink-muted">You can always book as a guest.</p>
      </section>
    )

  return (
    <section className="flex max-w-xl flex-col gap-4">
      <h1 className="m-0 text-h1 font-bold text-navy-700">Account</h1>
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="flex size-14 shrink-0 items-center justify-center rounded-pill bg-orange-100 text-h3 font-bold text-navy-700">
          {A.first[0]}
          {A.last[0]}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="text-h3 font-bold text-ink">
            {A.first} {A.last}
          </span>
          <span className="[overflow-wrap:anywhere] text-ink-muted">{A.contact.email}</span>
        </span>
      </div>

      <ul className="m-0 list-none divide-y divide-line overflow-hidden rounded-md border border-line bg-surface-raised p-0">
        <Row to={`${ACCOUNT_PATH}/details`} icon={UserRound} label="Personal details" />
        <Row to={`${ACCOUNT_PATH}/travellers`} icon={Users} label="Saved travellers" value={String(A.saved.length)} />
      </ul>

      <button type="button" onClick={signOut} className={secondaryButton}>
        Sign out
      </button>
    </section>
  )
}

function Row({ to, icon: Icon, label, value }: { to: string; icon: LucideIcon; label: string; value?: string }) {
  return (
    <li>
      <Link to={to} className="flex min-h-14 items-center gap-3 px-4 text-ink no-underline hover:bg-navy-50 focus-visible:-outline-offset-2">
        <Icon size={22} aria-hidden="true" className="shrink-0 text-orange-800" />
        <span className="flex-1">{label}</span>
        {value && <span className="text-ink-muted">{value}</span>}
        <ChevronRight size={20} aria-hidden="true" className="text-border-field" />
      </Link>
    </li>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 px-4 py-3">
      <dt className="text-small text-ink-muted">{label}</dt>
      <dd className="m-0 [overflow-wrap:anywhere] text-ink">{value}</dd>
    </div>
  )
}

export function PersonalDetailsScreen() {
  if (!useSignedIn()) return <Navigate to={ACCOUNT_PATH} replace />
  return (
    <section className="flex max-w-xl flex-col gap-4">
      <PageHeader title="Personal details" back={ACCOUNT_PATH} backLabel="Back to account" />
      <dl className="m-0 divide-y divide-line overflow-hidden rounded-md border border-line bg-surface-raised">
        <Field label="Name" value={`${A.first} ${A.last}`} />
        <Field label="Date of birth" value={dobLabel(A.dob)} />
        <Field label="Email" value={A.contact.email} />
        <Field label="Phone" value={`+${DIAL[A.contact.country]} ${A.contact.phone}`} />
        <Field label="Country" value={countryName(A.contact.country)} />
      </dl>
    </section>
  )
}

export function SavedTravellersScreen() {
  if (!useSignedIn()) return <Navigate to={ACCOUNT_PATH} replace />
  return (
    <section className="flex max-w-xl flex-col gap-4">
      <PageHeader title="Saved travellers" back={ACCOUNT_PATH} backLabel="Back to account" />
      <p className="m-0 text-ink-muted">When you book, these people fill in the passenger details for you.</p>
      <ul className="m-0 list-none divide-y divide-line overflow-hidden rounded-md border border-line bg-surface-raised p-0">
        {A.saved.map((p) => (
          <li key={p.first} className="flex flex-col gap-0.5 px-4 py-3">
            <span className="font-bold text-ink">
              {p.first} {p.last}
            </span>
            <span className="text-small text-ink-muted">
              {TYPE[p.type]} · Born {dobLabel(p.dob)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
