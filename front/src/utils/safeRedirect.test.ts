import { describe, expect, it } from 'vitest'
import { safeRedirect } from './safeRedirect'

describe('safeRedirect', () => {
  it('allows same-site paths', () => {
    expect(safeRedirect('/account')).toBe('/account')
    expect(safeRedirect('/product/blue-mug?x=1#top')).toBe('/product/blue-mug?x=1#top')
  })

  it('refuses other sites and tricks', () => {
    for (const bad of [
      'https://evil.example',
      '//evil.example',
      '/\\evil.example',
      'javascript:alert(1)',
      '/ok\nSet-Cookie: x=1',
      'account',
      '',
      undefined,
      42,
    ]) {
      expect(safeRedirect(bad, '/home')).toBe('/home')
    }
  })
})
