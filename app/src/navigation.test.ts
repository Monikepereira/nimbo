import { describe, expect, it } from 'vitest'
import { HOME_PATH, TABS } from './navigation'

describe('menu', () => {
  it('segue o Figma, com Home trocada por Search flights (16/12)', () => {
    expect(TABS.map((t) => t.label)).toEqual(['Search flights', 'My trips', 'Check-in', 'More'])
    expect(TABS[0].shortLabel).toBe('Search')
  })

  it('abre na busca', () => {
    expect(HOME_PATH).toBe('/home')
    expect(TABS[0].path).toBe(HOME_PATH)
  })
})
