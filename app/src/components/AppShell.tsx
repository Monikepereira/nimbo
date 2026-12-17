import { UserRound } from 'lucide-react'
import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { ACCOUNT_PATH, HOME_PATH, TABS } from '../navigation'
import { Logo } from './Logo'
import { useMediaQuery, WIDE } from '../hooks/useMediaQuery'
import { TripSummary } from './TripSummary'
import { BookingSteps, useTrackBookingStep } from './BookingSteps'
import { isSearchArea } from '../search/bookingSteps'
import { SAMPLE_ACCOUNT, useSignedIn } from '../search/account'

/** Foto da conta (canto de cima no Figma). */
function AccountLink({ withLabel = false }: { withLabel?: boolean }) {
  const signedIn = useSignedIn()
  return (
    <NavLink
      to={ACCOUNT_PATH}
      aria-label={withLabel ? undefined : 'Account'}
      className={({ isActive }) =>
        `flex min-h-11 min-w-11 items-center gap-3 rounded-pill font-bold no-underline ${
          withLabel ? 'px-4' : 'justify-center'
        } ${isActive ? 'bg-orange-100 text-navy-700' : 'text-ink-muted hover:text-navy-700'}`
      }
    >
      <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-pill bg-navy-50 text-small font-bold text-navy-700">
        {signedIn ? `${SAMPLE_ACCOUNT.first[0]}${SAMPLE_ACCOUNT.last[0]}` : <UserRound size={20} />}
      </span>
      {withLabel && 'Account'}
    </NavLink>
  )
}

/**
 * Celular (como o Figma): logo e foto da conta em cima, 4 abas embaixo.
 * Computador (768 px ou mais, não existe no Figma): abas numa barra lateral.
 */
// Menu de baixo sempre visível (melhoria aprovada 13/12; no Figma ele some ao preencher a busca).
export function AppShell() {
  // Cada tela nova abre no topo.
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])
  useTrackBookingStep()
  // Resumo da viagem à direita (computador largo) nas etapas que ainda não mostram o preço detalhado.
  const wide = useMediaQuery(WIDE)
  const withSummary = wide && /^\/(fare|bags|seats|details)/.test(pathname)
  // Review e Payment montam o resumo dentro da tela (precisam do botão e do seguro); aqui só a largura.
  const wideBooking = wide && /^\/(review|payment)/.test(pathname)
  // "Search flights" fica marcada em todo o fluxo da reserva, não só na busca.
  // Booking confirmed marca "My trips": a reserva já está lá (17/12/2026).
  const isActive = (path: string) =>
    path === HOME_PATH
      ? isSearchArea(pathname)
      : pathname.startsWith(path) || (path === '/trips' && pathname.startsWith('/confirmation'))
  // Telas grandes (17/12, decisão dela): o app fica numa caixa de até 1440 px no centro, com sombra, sobre um fundo cinza.
  return (
    <div className="mx-auto min-h-dvh max-w-[90rem] bg-surface md:flex min-[90rem]:shadow-[0_0_0_1px_var(--color-line),0_8px_32px_rgb(27_43_94/0.12)]">
      <aside className="hidden md:sticky md:top-0 md:flex md:h-dvh md:w-64 md:shrink-0 md:flex-col md:overflow-y-auto md:gap-8 md:border-r md:border-line md:bg-surface-raised md:px-4 md:py-6">
        <Link to={HOME_PATH} aria-label="Nimbo, search flights" className="mt-3 flex justify-center rounded-sm">
          <Logo />
        </Link>
        <nav aria-label="Main">
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {TABS.map(({ path, label, icon: Icon }) => (
              <li key={path}>
                <Link
                  to={path}
                  aria-current={isActive(path) ? 'page' : undefined}
                  className={`flex min-h-12 items-center gap-3 rounded-pill px-4 font-bold no-underline ${
                    isActive(path) ? 'bg-orange-100 text-navy-700' : 'text-ink-muted hover:bg-surface hover:text-navy-700'
                  }`}
                >
                  <Icon size={22} aria-hidden="true" className="text-orange-800" />
                  {label}
                </Link>
                {path === HOME_PATH && <BookingSteps />}
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-auto">
          <AccountLink withLabel />
        </div>
      </aside>

      <div className="flex min-h-dvh flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-line bg-surface-raised px-4 py-3 md:hidden">
          <Link to={HOME_PATH} aria-label="Nimbo, search flights" className="flex rounded-sm">
            <Logo />
          </Link>
          <AccountLink />
        </header>

        <main
          className={`mx-auto w-full flex-1 md:mx-0 ${pathname === HOME_PATH || pathname.startsWith('/results') || withSummary || wideBooking ? 'max-w-3xl xl:max-w-6xl' : 'max-w-3xl'} px-4 pt-6 pb-28 md:px-8 md:pt-10 md:pb-12`}
        >
          {withSummary ? (
            <div className="grid grid-cols-[minmax(0,36rem)_20rem] items-start gap-6">
              <Outlet />
              <TripSummary />
            </div>
          ) : (
            <Outlet />
          )}
        </main>
      </div>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 border-t border-line bg-surface-raised pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="m-0 grid list-none grid-cols-4 p-0">
          {TABS.map(({ path, label, shortLabel, icon: Icon }) => (
            <li key={path}>
              <Link
                to={path}
                aria-current={isActive(path) ? 'page' : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-small no-underline ${
                  isActive(path) ? 'font-bold text-navy-700' : 'text-ink-muted'
                }`}
              >
                <span
                  className={`flex h-8 w-14 items-center justify-center rounded-pill text-orange-800 ${isActive(path) ? 'bg-orange-100' : ''}`}
                >
                  <Icon size={22} aria-hidden="true" />
                </span>
                <span className="whitespace-nowrap">{shortLabel ?? label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
