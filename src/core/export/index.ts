import { toCanvas } from 'html-to-image'
import { parseDesign } from '../design'
import { stampWatermark } from './watermark'
import { DESIGN_HEIGHT, DESIGN_WIDTH, type ExportApi } from '../types'

export const exportApi: ExportApi = {
  async exportPng(node, scale = 1) {
    if (!Number.isFinite(scale) || scale <= 0) throw new Error('Invalid PNG scale.')
    await document.fonts.ready
    const panoramas = node.querySelectorAll?.<HTMLCanvasElement>('canvas[data-mc-webgl="panorama"]') ?? []
    for (const panorama of panoramas) panorama.dispatchEvent(new CustomEvent('mc:export-start'))
    let canvas: HTMLCanvasElement
    try {
      canvas = await toCanvas(node, {
        width: DESIGN_WIDTH, height: DESIGN_HEIGHT, pixelRatio: scale,
        style: { transform: 'none' }, skipAutoScale: true,
      })
    } finally {
      for (const panorama of panoramas) panorama.dispatchEvent(new CustomEvent('mc:export-end'))
    }
    stampWatermark(canvas, scale)
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'))
    if (!blob) throw new Error('Could not encode the menu as PNG. Try a smaller scale.')
    return blob
  },
  async exportOreUi(design) {
    const { exportOreUi } = await import('./oreui')
    return exportOreUi(design)
  },
  async exportMcpack(design) {
    const { exportMcpack } = await import('./mcpack')
    return exportMcpack(design)
  },
  exportJson(design) {
    return new Blob([JSON.stringify(design, null, 2)], { type: 'application/json' })
  },
  async importJson(file) {
    return parseDesign(await file.text())
  },
}
