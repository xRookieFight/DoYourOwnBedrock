import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../types'

export const WATERMARK_TITLE = 'DoYourOwnBedrock'
export const WATERMARK_LINK = 'github.com/xRookieFight/DoYourOwnBedrock'

/** Draws the project signature in the bottom right corner, sizes are in design pixels. */
export function stampWatermark(canvas: HTMLCanvasElement, scale: number) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const width = canvas.width || DESIGN_WIDTH * scale
  const height = canvas.height || DESIGN_HEIGHT * scale
  const rightMargin = 32 * scale
  const bottomMargin = 72 * scale
  ctx.save()
  ctx.textAlign = 'right'
  ctx.textBaseline = 'bottom'
  // panoramas can be bright, so the soft dark glow keeps the faded text readable
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)'
  ctx.shadowBlur = 6 * scale
  ctx.shadowOffsetX = 2 * scale
  ctx.shadowOffsetY = 2 * scale
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)'
  ctx.font = `${32 * scale}px 'Minecraft Seven', 'Monocraft', monospace`
  ctx.fillText(WATERMARK_TITLE, width - rightMargin, height - bottomMargin - 28 * scale)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)'
  ctx.font = `${20 * scale}px 'Minecraft Seven', 'Monocraft', monospace`
  ctx.fillText(WATERMARK_LINK, width - rightMargin, height - bottomMargin)
  ctx.restore()
}
