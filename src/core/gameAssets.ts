export interface GameAssetManifest {
  gameVersion: string
  channel: 'Release' | 'Preview' | 'Beta'
  source: string
  files: Record<string, string>
}

export async function loadGameAssetManifest(): Promise<GameAssetManifest | null> {
  try {
    const response = await fetch('/game-assets/manifest.json')
    if (!response.ok) return null
    const manifest = await response.json()
    if (typeof manifest?.gameVersion !== 'string' || !['Release', 'Preview', 'Beta'].includes(manifest.channel)
      || typeof manifest.source !== 'string' || !manifest.files || typeof manifest.files !== 'object'
      || Array.isArray(manifest.files) || !Object.values(manifest.files).every(path => typeof path === 'string')) return null
    return manifest
  } catch {
    return null
  }
}
