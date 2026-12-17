import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router'

/** Figma: "‹ Outbound flight" no topo da tela. */
export function PageHeader({ title, back, backLabel }: { title: string; back: string; backLabel: string }) {
  return (
    <div className="flex items-center gap-1">
      <Link
        to={back}
        aria-label={backLabel}
        className="-ml-3 flex size-11 shrink-0 items-center justify-center rounded-pill text-navy-700 hover:bg-navy-50"
      >
        <ChevronLeft size={24} aria-hidden="true" />
      </Link>
      <h1 className="m-0 text-h2 font-bold text-navy-700">{title}</h1>
    </div>
  )
}
