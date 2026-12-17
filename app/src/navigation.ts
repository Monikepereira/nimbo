import type { LucideIcon } from 'lucide-react'
import { BriefcaseBusiness, Ellipsis, IdCard, Search } from 'lucide-react'

export type Tab = {
  path: string
  label: string
  /** Nome curto no menu de baixo do celular, quando o nome inteiro não cabe. */
  shortLabel?: string
  icon: LucideIcon
}

/**
 * Menu de baixo igual ao Figma (tela 01): Home, My trips, Check-in, More.
 * Home virou "Search flights" ("Search" no celular), porque a aba é a busca
 * (mudança no app em relação ao Figma, aprovada 16/12/2026).
 * A conta fica na foto no canto de cima. O Assistant não é aba: aparece
 * como cartão no topo da busca (nota "AI assistant" do Figma).
 */
export const TABS: Tab[] = [
  { path: '/home', label: 'Search flights', shortLabel: 'Search', icon: Search },
  { path: '/trips', label: 'My trips', icon: BriefcaseBusiness },
  { path: '/check-in', label: 'Check-in', icon: IdCard },
  { path: '/more', label: 'More', icon: Ellipsis },
]

/** O app abre em Home, com o formulário de busca à vista. */
export const HOME_PATH = '/home'
export const ACCOUNT_PATH = '/account'
export const ASSISTANT_PATH = '/assistant'
