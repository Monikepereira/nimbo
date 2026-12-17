import { useSyncExternalStore } from 'react'

/** true quando a tela combina com a media query (ex.: computador a partir de 1280 px). */
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(query)
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

/** Computador largo: a partir de 1280 px (o "xl" do Tailwind). */
export const WIDE = '(min-width: 1280px)'
