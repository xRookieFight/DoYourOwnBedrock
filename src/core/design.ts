import type { MenuDesign } from './types'

function check(valid: boolean, field: string): asserts valid {
  if (!valid) throw new Error(`Invalid menu design: ${field}.`)
}

function record(value: unknown): asserts value is Record<string, unknown> {
  check(typeof value === 'object' && value !== null && !Array.isArray(value), 'expected an object')
}

function number(value: unknown, min = -Infinity, max = Infinity) {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
}

function oneOf(value: unknown, ...choices: string[]) {
  return typeof value === 'string' && choices.includes(value)
}

function imagePath(value: unknown) {
  return typeof value === 'string' && (
    /^data:image\/(png|jpeg|webp|gif|avif|bmp|svg\+xml);base64,[a-z0-9+/]+=*$/i.test(value) ||
    /^\/?(?:[\w-]+\/)*[\w.-]+\.(png|jpe?g|webp|gif|avif|bmp|svg)$/i.test(value)
  )
}

function color(value: unknown) {
  return typeof value === 'string' &&
    /^(?:#[a-f0-9]{3,4}|#[a-f0-9]{6}(?:[a-f0-9]{2})?|[a-z]+|(?:rgba?|hsla?)\([\d.,% /+-]+\))$/i.test(value)
}

function validate(value: unknown): asserts value is MenuDesign {
  record(value)
  check(value.version === 1, 'unsupported version')
  check(typeof value.id === 'string' && !!value.id && typeof value.name === 'string', 'name or id')
  check(oneOf(value.basePreset, 'new_2026', 'classic', 'blank'), 'preset')
  check(number(value.updatedAt, 0), 'timestamp')

  const bg = value.background
  record(bg)
  check(oneOf(bg.mode, 'panorama', 'color', 'image') && color(bg.color), 'background')
  check(number(bg.blur, 0) && number(bg.dim, 0, 1) && number(bg.rotateSpeed), 'background effects')
  check(Array.isArray(bg.images) && bg.images.length <= 6 &&
    bg.images.every(image => image === '' || imagePath(image)), 'background images')

  check(Array.isArray(value.elements), 'elements')
  const ids = new Set<string>()
  for (const item of value.elements) {
    record(item)
    check(typeof item.id === 'string' && !!item.id && !ids.has(item.id), 'missing or duplicate element id')
    ids.add(item.id)
    check(typeof item.name === 'string' &&
      oneOf(item.kind, 'logo', 'button', 'panel', 'text', 'image', 'player', 'newsCard', 'iconButton'), 'element')
    check(oneOf(item.anchor, 'top_left', 'top_middle', 'top_right', 'left_middle', 'center',
      'right_middle', 'bottom_left', 'bottom_middle', 'bottom_right'), 'anchor')
    check(number(item.x) && number(item.y) && number(item.rotation) && number(item.zIndex) &&
      number(item.width, 0) && number(item.height, 0), 'geometry')
    check(typeof item.visible === 'boolean' && typeof item.locked === 'boolean', 'layer flags')
    check((item.label === undefined || typeof item.label === 'string') &&
      (item.icon === undefined || typeof item.icon === 'string'), 'label or icon')
    check(item.action === undefined || oneOf(item.action, 'play', 'settings', 'marketplace', 'dressing_room',
      'profile', 'achievements', 'realms', 'servers', 'friends', 'news', 'none'), 'action')

    const style = item.style
    record(style)
    check([style.background, style.backgroundHover, style.border, style.textColor].every(color), 'colors')
    check(number(style.borderWidth, 0) && number(style.radius, 0) && number(style.opacity, 0, 1), 'style')
    check(oneOf(style.fontFamily, 'minecraft', 'minecraft_ten', 'noto') &&
      number(style.fontSize, 0) && typeof style.textShadow === 'boolean', 'font')
    check(style.texture === undefined || style.texture === '' || imagePath(style.texture), 'texture')
    check(style.nineSlice === undefined || number(style.nineSlice, 0), 'texture inset')
  }
}

export function parseDesign(json: string): MenuDesign {
  const value: unknown = JSON.parse(json)
  validate(value)
  return value
}
