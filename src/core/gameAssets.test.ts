import { afterEach, expect, it, vi } from 'vitest'
import { loadGameAssetManifest } from './gameAssets'

afterEach(() => vi.unstubAllGlobals())

it('loads the local game version and available files', async () => {
  const manifest = {
    gameVersion: 'v26.70', channel: 'Preview', source: '/preview/1.26.70.26/data',
    files: { steve: 'skins/steve.png' },
  }
  const fetch = vi.fn().mockResolvedValue(Response.json(manifest))
  vi.stubGlobal('fetch', fetch)
  expect(await loadGameAssetManifest()).toEqual(manifest)
  expect(fetch).toHaveBeenCalledWith('/game-assets/manifest.json')
})

it('falls back when the manifest is absent, malformed or unreachable', async () => {
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(new Response(null, { status: 404 }))
    .mockResolvedValueOnce(new Response('<!doctype html>'))
    .mockResolvedValueOnce(Response.json({ files: [] }))
    .mockRejectedValueOnce(new Error('Offline')))
  for (let attempt = 0; attempt < 4; attempt++) {
    expect(await loadGameAssetManifest()).toBeNull()
  }
})
