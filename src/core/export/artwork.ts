import { createElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { DefaultPanoramaScene } from '../../ui/DefaultArtwork'

export function defaultPanorama() {
  const container = document.createElement('div')
  const root = createRoot(container)
  try {
    flushSync(() => root.render(createElement(DefaultPanoramaScene)))
    const svg = container.querySelector('svg')
    if (!svg) throw new Error('Could not render the default panorama.')
    const markup = new XMLSerializer().serializeToString(svg)
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`
  } finally {
    root.unmount()
  }
}
