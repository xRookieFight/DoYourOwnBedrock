import { expect, it } from 'vitest'
import { createPreset } from './presets'
import { DESIGN_HEIGHT, DESIGN_WIDTH } from './types'

it('uses Minecraft Ten for Play and Minecraft Seven for the other Ore UI buttons', () => {
  const { elements } = createPreset('new_2026')
  const buttons = elements.filter(element => element.kind === 'button')
  expect(buttons.find(button => button.action === 'play')?.style.fontFamily).toBe('minecraft_ten')
  for (const button of buttons.filter(button => button.action !== 'play')) {
    expect(button.style.fontFamily).toBe('minecraft')
  }
})

it('places the Ore UI copyright bottom left and the version bottom right', () => {
  const { elements } = createPreset('new_2026')
  const copyright = elements.find(element => element.label === '© Mojang AB')!
  const version = elements.find(element => element.label === '{version}')!
  expect(copyright.x).toBe(0)
  expect(version.x + version.width).toBe(DESIGN_WIDTH)
  for (const caption of [copyright, version]) {
    expect(caption).toMatchObject({
      kind: 'text', visible: true,
      style: { background: '#242425', textColor: '#ffffff', fontFamily: 'minecraft', textShadow: false },
    })
    expect(caption.y + caption.height).toBe(DESIGN_HEIGHT)
  }
})

it('places the classic copyright on the left and the version on the right', () => {
  const { elements } = createPreset('classic')
  const copyright = elements.find(element => element.label === '©Mojang AB')!
  const version = elements.find(element => element.label === '{version}')!
  expect(copyright.x).toBe(0)
  expect(version.x + version.width).toBe(DESIGN_WIDTH)
  for (const caption of [copyright, version]) {
    expect(caption.y + caption.height).toBe(DESIGN_HEIGHT)
    expect(caption.style.fontFamily).toBe('minecraft')
  }
})
