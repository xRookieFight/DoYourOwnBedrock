import JSZip from 'jszip'
import * as htmlToImage from 'html-to-image'
import { afterEach, expect, it, vi } from 'vitest'
import { createPreset } from '../presets'
import * as artwork from './artwork'
import { exportApi } from './index'
import { WATERMARK_LINK, WATERMARK_TITLE } from './watermark'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('captures the design at the requested scale and signs it', async () => {
  vi.stubGlobal('document', { fonts: { ready: Promise.resolve() } })
  const node = {} as HTMLElement
  const blob = new Blob([], { type: 'image/png' })
  const fillText = vi.fn()
  const ctx = { save: vi.fn(), restore: vi.fn(), fillText }
  const canvas = {
    getContext: () => ctx,
    toBlob: (done: (b: Blob | null) => void) => done(blob),
  } as unknown as HTMLCanvasElement
  const capture = vi.spyOn(htmlToImage, 'toCanvas').mockResolvedValue(canvas)
  expect(await exportApi.exportPng(node, 2)).toBe(blob)
  expect(capture).toHaveBeenCalledWith(node, expect.objectContaining({
    width: 1920, height: 1080, pixelRatio: 2, style: { transform: 'none' },
  }))
  expect(fillText.mock.calls.map(([text]) => text)).toEqual([WATERMARK_TITLE, WATERMARK_LINK])
  await expect(exportApi.exportPng(node, 0)).rejects.toThrow()
})

it.each(['new_2026', 'classic', 'blank'] as const)('round trips %s designs', async preset => {
  const design = createPreset(preset)
  const json = exportApi.exportJson(design)
  expect(json.type).toBe('application/json')
  expect(await exportApi.importJson(new File([json], 'menu.json'))).toEqual(design)
})

it('rejects broken files, duplicate ids, external assets and invalid styles', async () => {
  const design = createPreset('classic')
  const [logo] = design.elements
  const invalid = [
    'broken',
    JSON.stringify({ ...design, version: 2 }),
    JSON.stringify({ ...design, elements: [logo, logo] }),
    JSON.stringify({ ...design, elements: [{ ...logo, style: { ...logo.style, opacity: -1 } }] }),
    JSON.stringify({ ...design, background: { ...design.background, images: ['https://example.com/a.png'] } }),
  ]
  for (const json of invalid) {
    await expect(exportApi.importJson(new File([json], 'bad.json'))).rejects.toThrow()
  }
})

function stubCanvas() {
  const sizes: number[][] = []
  vi.stubGlobal('document', {
    createElement: () => ({
      width: 0, height: 0,
      getContext() { return { canvas: this, fillRect: vi.fn(), drawImage: vi.fn() } },
      toBlob(done: (blob: Blob) => void, type: string) {
        sizes.push([this.width, this.height])
        done(new Blob(['canvas output'], { type }))
      },
    }),
  })
  vi.stubGlobal('Image', class {
    naturalWidth = 512
    naturalHeight = 512
    async decode() {}
  })
  return sizes
}

it('creates a root resource pack manifest with fresh UUIDs and all six faces', async () => {
  const sizes = stubCanvas()
  const design = createPreset('blank')
  const ids = new Set<string>()
  for (let i = 0; i < 2; i++) {
    const blob = await exportApi.exportMcpack(design)
    const zip = await JSZip.loadAsync(await blob.arrayBuffer())
    const manifest = JSON.parse(await zip.file('manifest.json')!.async('string'))
    expect(manifest).toMatchObject({
      format_version: 2,
      header: { version: [1, 0, 0], min_engine_version: [1, 26, 70], name: design.name },
      modules: [{ type: 'resources', version: [1, 0, 0] }],
    })
    for (const id of [manifest.header.uuid, manifest.modules[0].uuid]) {
      expect(id).toMatch(/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i)
      ids.add(id)
    }
    expect(zip.file('pack_icon.png')).toBeTruthy()
    expect(zip.file(/^textures\/ui\/panorama_[0-5]\.png$/)).toHaveLength(6)
    expect(zip.file('ui/start_screen.json')).toBeNull()
    expect(await zip.file('README.txt')!.async('string')).toContain('Ore UI')
  }
  expect(ids.size).toBe(4)
  expect(sizes).toContainEqual([256, 256])
  expect(sizes).toContainEqual([1024, 1024])
})

it('includes a custom title and repeats a single image across six faces', async () => {
  const sizes = stubCanvas()
  const design = createPreset('classic')
  design.elements[0].style.texture = '/pack-assets/title.png'
  design.background = { ...design.background, mode: 'image', images: ['/pack-assets/custom.jpg'] }
  const pack = await exportApi.exportMcpack(design)
  const zip = await JSZip.loadAsync(await pack.arrayBuffer())
  expect(zip.file('textures/ui/title.png')).toBeTruthy()
  expect(zip.file(/^textures\/ui\/panorama_/)).toHaveLength(6)
  expect(sizes).toEqual([[256, 256], [1024, 1024], [1937, 333]])
})

it('exports the default panorama without overriding vanilla translations', async () => {
  const sizes = stubCanvas()
  vi.spyOn(artwork, 'defaultPanorama').mockReturnValue('scene.svg')
  const pack = await exportApi.exportMcpack(createPreset('new_2026'))
  const zip = await JSZip.loadAsync(await pack.arrayBuffer())
  expect(zip.file(/^textures\/ui\/panorama_[0-5]\.png$/)).toHaveLength(6)
  expect(sizes.filter(([width]) => width === 1024)).toHaveLength(6)
  expect(zip.file(/^texts\//)).toHaveLength(0)
  expect(zip.file('textures/ui/title.png')).toBeNull()
})

it('writes only renamed button labels, keeping substitutions and blocking extra language entries', async () => {
  stubCanvas()
  const design = createPreset('new_2026')
  design.background.mode = 'color'
  design.elements.find(el => el.action === 'play')!.label = 'Start\nother.key=value'
  design.elements.find(el => el.action === 'friends')!.label = 'Friends (0)'
  const pack = await exportApi.exportMcpack(design)
  const zip = await JSZip.loadAsync(await pack.arrayBuffer())
  const locales = JSON.parse(await zip.file('texts/languages.json')!.async('string'))
  expect(locales).toContain('tr_TR')
  expect(zip.file(/^texts\/.+\.lang$/)).toHaveLength(locales.length)
  const labels = await zip.file('texts/tr_TR.lang')!.async('string')
  expect(labels).toEqual([
    'hbui.MainMenu.PlayButton.label=Start other.key=value',
    'hbui.MainMenu.SocialButton.label=Friends (%1$s)',
    'hbui.MainMenu.SocialButton.labelNarrow=Friends (%1$s)',
    '',
  ].join('\n'))
  expect(await zip.file('texts/en_US.lang')!.async('string')).toBe(labels)
})

it('exports an Ore UI hbui zip with script, stylesheet, design json and install guide', async () => {
  const design = createPreset('new_2026')
  const blob = await exportApi.exportOreUi(design)
  const zip = await JSZip.loadAsync(await blob.arrayBuffer())
  const js = await zip.file('doyourownbedrock.js')!.async('string')
  const css = await zip.file('doyourownbedrock.css')!.async('string')
  const guide = await zip.file('INSTALL.txt')!.async('string')
  const saved = JSON.parse(await zip.file('design.json')!.async('string'))
  expect(js).toContain('main-menu-settings-button')
  expect(js).toContain('dyob-main-menu')
  expect(css).toContain('#dyob-main-menu')
  expect(guide).toContain('data/gui/dist/hbui/')
  expect(guide).toContain('doyourownbedrock.js')
  expect(saved).toEqual(design)
})
