import JSZip from 'jszip'
import type { BackgroundSettings, MenuDesign } from '../types'
import { defaultPanorama } from './artwork'
import { packLabels } from './labels'

function canvas(width: number, height = width) {
  const element = document.createElement('canvas')
  element.width = width
  element.height = height
  const context = element.getContext('2d')
  if (!context) throw new Error('Canvas is unavailable.')
  return context
}

async function png(ctx: CanvasRenderingContext2D) {
  const blob = await new Promise<Blob>((resolve, reject) => {
    ctx.canvas.toBlob(result => {
      if (result) resolve(result)
      else reject(new Error('Could not encode a pack texture.'))
    }, 'image/png')
  })
  return blob.arrayBuffer()
}

async function decode(source: string) {
  const image = new Image()
  image.src = source
  await image.decode()
  return image
}

function icon(design: MenuDesign) {
  const ctx = canvas(256)
  ctx.fillStyle = '#15191f'
  ctx.fillRect(0, 0, 256, 256)
  ctx.fillStyle = design.background.color
  ctx.fillRect(12, 12, 232, 232)
  const buttons = design.elements.filter(el => el.visible && el.kind === 'button')
  for (const [i, fallback] of ['#56ac39', '#8251da', '#d6d8db'].entries()) {
    const y = 48 + i * 56
    ctx.fillStyle = '#16171a'
    ctx.fillRect(40, y, 176, 48)
    ctx.fillStyle = buttons[i]?.style.background || fallback
    ctx.fillRect(44, y + 4, 168, 36)
    ctx.fillStyle = '#ffffff55'
    ctx.fillRect(44, y + 4, 168, 4)
  }
  return png(ctx)
}

async function face(bg: BackgroundSettings, image?: HTMLImageElement, stripIndex?: number) {
  const size = 1024
  const ctx = canvas(size)
  ctx.fillStyle = bg.color
  ctx.fillRect(0, 0, size, size)
  if (image) {
    const { naturalWidth: width, naturalHeight: height } = image
    const edge = Math.min(width, height)
    ctx.filter = `blur(${bg.blur}px)`
    if (stripIndex === undefined) {
      ctx.drawImage(image, (width - edge) / 2, (height - edge) / 2, edge, edge, 0, 0, size, size)
    } else if (stripIndex < 4) {
      ctx.drawImage(image, stripIndex * width / 4, 0, width / 4, height, 0, 0, size, size)
    } else {
      // The editor scene is a horizontal strip without sky or ground faces.
      ctx.drawImage(image, 0, stripIndex === 4 ? 0 : height - 1, width, 1, 0, 0, size, size)
    }
    ctx.filter = 'none'
  }
  ctx.fillStyle = `rgba(0, 0, 0, ${bg.dim})`
  ctx.fillRect(0, 0, size, size)
  return png(ctx)
}

async function panorama(pack: JSZip, bg: BackgroundSettings) {
  const images = bg.mode === 'image' ? bg.images.slice(0, 1) : bg.images
  const first = images.find(Boolean)
  if (bg.mode !== 'color' && !first) {
    const strip = await decode(defaultPanorama())
    for (let index = 0; index < 6; index++) {
      pack.file(`textures/ui/panorama_${index}.png`, await face(bg, strip, index))
    }
    return 'The editor scene supplies four horizon faces. The top and bottom use its edge colors.'
  }
  const cache = new Map<string, ArrayBuffer>()
  for (let index = 0; index < 6; index++) {
    const source = bg.mode === 'color' ? '' : images[index] || first || ''
    let data = cache.get(source)
    if (!data) {
      data = await face(bg, source ? await decode(source) : undefined)
      cache.set(source, data)
    }
    pack.file(`textures/ui/panorama_${index}.png`, data)
  }
  return 'Six panorama faces included. Missing faces repeat the first image. The game controls rotation.'
}

export async function exportMcpack(design: MenuDesign) {
  const pack = new JSZip()
  const version = [1, 0, 0]
  const manifest = {
    format_version: 2,
    header: {
      name: design.name.trim() || 'Menu textures',
      description: 'Menu textures for compatible Bedrock screens. Ore UI controls keep their original layout.',
      uuid: crypto.randomUUID(), version, min_engine_version: [1, 26, 70],
    },
    modules: [{ type: 'resources', uuid: crypto.randomUUID(), version }],
  }
  pack.file('manifest.json', JSON.stringify(manifest, null, 2))
  pack.file('pack_icon.png', await icon(design))
  const background = await panorama(pack, design.background)
  const labels = packLabels(pack, design)
  const logo = design.elements.filter(el => el.kind === 'logo' && el.visible && el.style.texture)
    .sort((a, b) => b.zIndex - a.zIndex)[0]
  if (logo?.style.texture) {
    const image = await decode(logo.style.texture)
    const ctx = canvas(1937, 333)
    const scale = Math.min(ctx.canvas.width / image.naturalWidth, ctx.canvas.height / image.naturalHeight)
    const width = image.naturalWidth * scale
    const height = image.naturalHeight * scale
    ctx.globalAlpha = logo.style.opacity
    ctx.drawImage(image, (ctx.canvas.width - width) / 2, (ctx.canvas.height - height) / 2, width, height)
    pack.file('textures/ui/title.png', await png(ctx))
  }
  pack.file('README.txt', [
    'Open this pack with Minecraft Bedrock and activate it in Settings > Global Resources.',
    '',
    background,
    logo ? 'Custom title texture included.' : 'No visible custom logo texture selected. The game keeps its title.',
    '',
    'The engine draws the panorama behind the new Ore UI menu. This pack overrides the six PNG faces.',
    'HDR textures and the overlay are unchanged. The title texture only affects screens that use it.',
    'Resource packs cannot move Ore UI controls or replace their actions.',
    labels ? 'Renamed menu labels are included in all languages. Ore UI label overrides are unverified in game.'
      : 'No custom menu labels included.',
    'Button styles, fonts, other text, player previews and layer positions stay in the editor.',
    'Save a PNG for the complete composition or JSON to edit it again.',
  ].join('\n'))
  return pack.generateAsync({ type: 'blob', mimeType: 'application/zip' })
}
