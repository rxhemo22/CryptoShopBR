// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import AnnouncementBar from './AnnouncementBar.vue'
import { catalog } from '@/data/catalogStore'

describe('AnnouncementBar', () => {
  it('renders nothing when disabled', () => {
    catalog.settings.home.announcement = { enabled: false, text: 'Sale', link: '/cart' }
    const wrapper = mount(AnnouncementBar, { global: { stubs: { RouterLink: true } } })
    expect(wrapper.find('.announce').exists()).toBe(false)
  })

  it('renders safe external link when enabled with https URL', () => {
    catalog.settings.home.announcement = { enabled: true, text: 'Free shipping', link: 'https://example.com' }
    const wrapper = mount(AnnouncementBar, { global: { stubs: { RouterLink: true } } })
    const link = wrapper.find('a')
    expect(link.exists()).toBe(true)
    expect(link.attributes('href')).toBe('https://example.com')
    expect(wrapper.html()).toContain('Free shipping')
  })
})
