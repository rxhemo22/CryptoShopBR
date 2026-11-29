import type { HomeContent } from '@/types/models'

/** Empty on purpose: nothing is shown until the owner writes it, so no filler text ever appears. */
export const DEFAULT_HOME: HomeContent = {
  announcement: { enabled: false, text: '', link: '' },
  hero: { headline: '', subline: '', image: '', buttonLabel: 'Shop now' },
  features: [],
  story: { title: '', text: '', image: '' },
  instagram: '',
}

export function cloneHome(h: HomeContent): HomeContent {
  return JSON.parse(JSON.stringify(h)) as HomeContent
}
