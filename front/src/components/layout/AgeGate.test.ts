// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import AgeGate from './AgeGate.vue'
import { catalog } from '@/data/catalogStore'

describe('AgeGate', () => {
  beforeEach(() => {
    localStorage.clear()
    catalog.settings.ageGateEnabled = true
  })

  it('shows the exact 18+ notice with two equal-weight buttons and dismisses on confirmation', async () => {
    const wrapper = mount(AgeGate, { attachTo: document.body })
    const dialog = wrapper.find('[role="dialog"]')
    expect(dialog.exists()).toBe(true)
    expect(dialog.text()).toContain('This website is for adults. Are you 18 or over?')

    const buttons = wrapper.findAll('button.btn-age')
    expect(buttons).toHaveLength(2)

    await buttons[0]?.trigger('click')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(localStorage.getItem('tca.age18.v1')).toBe('1')
    wrapper.unmount()
  })

  it('respects ageGateEnabled = false in settings', () => {
    catalog.settings.ageGateEnabled = false
    const wrapper = mount(AgeGate)
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })

  it('keeps dialog open and shows alert when user selects under 18', async () => {
    const wrapper = mount(AgeGate)
    const buttons = wrapper.findAll('button.btn-age')
    await buttons[1]?.trigger('click')
    expect(wrapper.find('[role="alert"]').text()).toContain('18 or over')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
    expect(localStorage.getItem('tca.age18.v1')).toBeNull()
  })

  it('traps Tab and Shift+Tab focus inside the dialog', async () => {
    const wrapper = mount(AgeGate, { attachTo: document.body })
    const buttons = wrapper.findAll('button.btn-age')
    const first = buttons[0]?.element as HTMLButtonElement
    const last = buttons[1]?.element as HTMLButtonElement

    last.focus()
    expect(document.activeElement).toBe(last)
    await wrapper.find('[role="dialog"]').trigger('keydown', { key: 'Tab' })
    expect(document.activeElement).toBe(first)

    await wrapper.find('[role="dialog"]').trigger('keydown', { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(last)
    wrapper.unmount()
  })
})
