import { DESIGN_HEIGHT, DESIGN_WIDTH } from './types'
import type { ElementKind, ElementStyle, MenuDesign, MenuElement } from './types'

const sizes: Record<ElementKind, [string, number, number]> = {
  logo: ['Logo', 1040, 180],
  button: ['Button', 600, 96],
  iconButton: ['Icon button', 96, 96],
  panel: ['Panel', 660, 480],
  text: ['Text', 400, 64],
  player: ['Player', 280, 560],
  newsCard: ['News', 480, 270],
  image: ['Image', 320, 320],
}

const buttonStyle: Partial<ElementStyle> = {
  background: '#d0d1d4', backgroundHover: '#3c8527', borderWidth: 4,
  textColor: '#1e1e1f', textShadow: false,
}

const green: Partial<ElementStyle> = {
  background: '#3c8527', backgroundHover: '#52a535', textColor: '#ffffff',
  fontFamily: 'minecraft_ten', textShadow: true,
}
const purple: Partial<ElementStyle> = {
  background: '#7346e9', backgroundHover: '#855cf8', textColor: '#ffffff', textShadow: true,
}
const oreCaption: Partial<ElementStyle> = {
  background: '#242425', fontFamily: 'minecraft', fontSize: 28, textShadow: false,
}
const classicButton: Partial<ElementStyle> = {
  background: '#c6c6c6', backgroundHover: '#218306', border: '#1e1e1f', borderWidth: 4,
  textColor: '#4c4c4c', fontFamily: 'minecraft', fontSize: 32, textShadow: false,
}
const classicSmallButton: Partial<ElementStyle> = {
  ...classicButton, fontSize: 28,
}
const classicCaption: Partial<ElementStyle> = {
  background: '#00000099', fontFamily: 'minecraft', fontSize: 24, textShadow: false,
}

export function createElement(kind: ElementKind, zIndex: number): MenuElement {
  const [name, width, height] = sizes[kind]
  const isButton = kind === 'button' || kind === 'iconButton'
  return {
    id: crypto.randomUUID(), kind, name, width, height, zIndex,
    x: (DESIGN_WIDTH - width) / 2, y: (DESIGN_HEIGHT - height) / 2,
    anchor: 'top_left', rotation: 0, visible: true, locked: false,
    ...(isButton && { action: 'none' }),
    ...(kind === 'iconButton' && { icon: 'settings' }),
    ...(['button', 'newsCard', 'text'].includes(kind) && { label: name }),
    style: {
      background: kind === 'panel' || kind === 'newsCard' ? '#232427' : 'transparent',
      backgroundHover: 'transparent', border: '#1e1e1f', borderWidth: 0,
      radius: 0, textColor: '#ffffff', fontSize: 32, fontFamily: 'minecraft',
      textShadow: true, opacity: 1,
      ...(isButton && buttonStyle),
      ...(kind === 'logo' && { fontSize: 128, fontFamily: 'minecraft_ten' }),
    },
  }
}

function layout(preset: MenuDesign['basePreset']) {
  const elements: MenuElement[] = []
  function place(kind: ElementKind, name: string, x: number, y: number, width: number, height: number,
    props: Pick<MenuElement, 'action' | 'icon' | 'label'> & { rotation?: number } = {},
    style: Partial<ElementStyle> = {}) {
    const element = createElement(kind, elements.length)
    elements.push({
      ...element, name, x, y, width, height,
      ...((kind === 'button' || kind === 'text') && { label: name }),
      ...props, style: { ...element.style, ...style },
    })
  }

  if (preset === 'new_2026') {
    place('button', 'Play', 204, 372, 600, 96, { action: 'play', label: 'PLAY' }, green)
    place('button', 'Realms', 204, 484, 600, 96, { action: 'realms' }, purple)
    place('button', 'Marketplace', 204, 596, 600, 96, { action: 'marketplace' }, {
      background: '#9bdbca', texture: '/pack-assets/marketplace.svg',
    })
    place('button', 'Dressing Room', 204, 708, 600, 96, { action: 'dressing_room' })
    place('player', 'Player', 1280, 400, 272, 552)
    place('text', 'Steve', 1348, 398, 136, 52, {}, { background: '#00000088' })
    place('iconButton', 'Settings', 1416, 48, 92, 96, { action: 'settings', icon: 'settings' })
    place('iconButton', 'Inbox', 1524, 48, 92, 96, { action: 'news', icon: 'mail' })
    place('button', 'Social', 1632, 48, 240, 96, { action: 'friends', icon: 'users', label: '(0)' })
    place('text', 'Copyright', 0, DESIGN_HEIGHT - 56, 240, 56, { label: '© Mojang AB' }, oreCaption)
    place('text', 'Version', DESIGN_WIDTH - 260, DESIGN_HEIGHT - 56, 260, 56, { label: '{version}' }, oreCaption)
  } else if (preset === 'classic') {
    place('logo', 'Logo', 420, 72, 1080, 210, { label: 'Minecraft' })
    place('text', 'Splash', 1276, 212, 320, 52, { rotation: -20, label: 'Awesome!' }, {
      textColor: '#ffff00', fontSize: 30, textShadow: true,
    })
    place('button', 'Play', 710, 404, 500, 86, { action: 'play' }, classicButton)
    place('button', 'Settings', 710, 498, 500, 86, { action: 'settings' }, classicButton)
    place('button', 'Marketplace', 710, 592, 500, 86, { action: 'marketplace' }, classicButton)
    place('text', 'Steve', 1474, 344, 172, 42, {}, { fontSize: 28, textShadow: true })
    place('player', 'Player', 1420, 386, 280, 420)
    place('iconButton', 'Achievements', 1324, 814, 78, 78, { action: 'achievements', icon: 'trophy' }, classicSmallButton)
    place('button', 'Dressing Room', 1412, 814, 324, 78, { action: 'dressing_room' }, classicSmallButton)
    place('iconButton', 'Inbox', 24, 814, 78, 78, { action: 'news', icon: 'mail' }, classicSmallButton)
    place('button', 'Profile', 112, 814, 216, 78, { action: 'profile' }, classicSmallButton)
    place('text', 'Copyright', 0, DESIGN_HEIGHT - 48, 208, 48, { label: '©Mojang AB' }, classicCaption)
    place('text', 'Version', DESIGN_WIDTH - 260, DESIGN_HEIGHT - 48, 260, 48, { label: '{version}' }, classicCaption)
  }
  return elements
}

export function createPreset(preset: MenuDesign['basePreset']): MenuDesign {
  const names = { new_2026: 'Bedrock 2026', classic: 'Classic', blank: 'Untitled' }
  return {
    version: 1, id: crypto.randomUUID(), name: names[preset], basePreset: preset,
    background: {
      mode: preset === 'blank' ? 'color' : 'panorama',
      color: '#263448', images: [], blur: 0, dim: 0, rotateSpeed: 1,
    },
    elements: layout(preset), updatedAt: Date.now(),
  }
}
