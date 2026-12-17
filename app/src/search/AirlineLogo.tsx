import { Bird, ChevronsRight, Rainbow, Sun, Waves, type LucideIcon } from 'lucide-react'
import { AIRLINES, type AirlineId } from '../data/airlines'

// Logos simples das companhias fictícias: quadrado na cor da companhia e desenho branco.
const ICON: Record<AirlineId, LucideIcon> = {
  brisk: ChevronsRight,
  pipit: Bird,
  orla: Waves,
  solenne: Sun,
  tidewing: Rainbow,
}

export function AirlineLogo({ id, size = 20 }: { id: AirlineId; size?: number }) {
  const Icon = ICON[id]
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-[6px] text-white"
      style={{ background: AIRLINES[id].color, width: size, height: size }}
    >
      <Icon size={size * 0.7} strokeWidth={2.4} />
    </span>
  )
}
