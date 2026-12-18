import { useEffect, useState } from 'react';
import { loadGameAssetManifest, type GameAssetManifest } from '../../core/gameAssets';

export interface ResolvedGameAssets {
  loaded: boolean;
  manifest: GameAssetManifest | null;
  versionLabel: string;
  panoramaFaces: string[] | null;
  panoramaIsHdr: boolean;
  steveSkinUrl: string | null;
  titleLogoUrl: string | null;
  icons: Record<string, string>;
}

const FALLBACK_VERSION = 'v26.71';

let cachedPromise: Promise<GameAssetManifest | null> | null = null;
let cachedManifest: GameAssetManifest | null | undefined;

function fetchManifestOnce(): Promise<GameAssetManifest | null> {
  if (cachedManifest !== undefined) {
    return Promise.resolve(cachedManifest);
  }
  if (!cachedPromise) {
    cachedPromise = loadGameAssetManifest().then((result) => {
      cachedManifest = result;
      return result;
    });
  }
  return cachedPromise;
}

export function formatGameVersion(manifest: GameAssetManifest | null): string {
  if (!manifest) return FALLBACK_VERSION;
  if (manifest.channel === 'Preview' || manifest.channel === 'Beta') {
    return `${manifest.gameVersion} ${manifest.channel}`;
  }
  return manifest.gameVersion;
}

export function resolveVersionTokens(text: string, versionLabel: string): string {
  return text.replace(/\{version\}/g, versionLabel);
}

function assetUrl(relativePath: string): string {
  return `/game-assets/${relativePath.replace(/^\/+/, '')}`;
}

function resolvePanoramaFromManifest(
  manifest: GameAssetManifest | null,
): { faces: string[] | null; isHdr: boolean } {
  if (!manifest) return { faces: null, isHdr: false };

  const hdrFaces: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    const file = manifest.files[`panoramahdr_${i}`];
    if (file) hdrFaces.push(assetUrl(file));
  }
  if (hdrFaces.length === 6) {
    return { faces: hdrFaces, isHdr: true };
  }

  const pngFaces: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    const file = manifest.files[`panorama_${i}`];
    if (file) pngFaces.push(assetUrl(file));
  }
  if (pngFaces.length === 6) {
    return { faces: pngFaces, isHdr: false };
  }

  return { faces: null, isHdr: false };
}

function resolveIconsFromManifest(manifest: GameAssetManifest | null): Record<string, string> {
  if (!manifest) return {};
  const icons: Record<string, string> = {};
  const assign = (fileKey: string, aliases: string[]) => {
    const file = manifest.files[fileKey];
    if (!file) return;
    const url = assetUrl(file);
    for (const alias of aliases) {
      icons[alias] = url;
    }
  };
  assign('settings', ['settings', 'gear']);
  assign('mail', ['mail', 'inbox', 'envelope', 'message']);
  assign('users', ['users', 'friends', 'people']);
  assign('party', ['party']);
  assign('hanger', ['hanger', 'dressing_room', 'wardrobe']);
  assign('bell', ['bell']);
  assign('achievements', ['achievements']);
  return icons;
}

function buildResolved(manifest: GameAssetManifest | null, loaded: boolean): ResolvedGameAssets {
  const { faces, isHdr } = resolvePanoramaFromManifest(manifest);
  const steveFile = manifest?.files.steve;
  const titleFile = manifest?.files.title;
  return {
    loaded,
    manifest,
    versionLabel: formatGameVersion(manifest),
    panoramaFaces: faces,
    panoramaIsHdr: isHdr,
    steveSkinUrl: steveFile ? assetUrl(steveFile) : null,
    titleLogoUrl: titleFile ? assetUrl(titleFile) : null,
    icons: resolveIconsFromManifest(manifest),
  };
}

export function useGameAssets(): ResolvedGameAssets {
  const [state, setState] = useState<ResolvedGameAssets>(() =>
    buildResolved(cachedManifest ?? null, cachedManifest !== undefined),
  );

  useEffect(() => {
    if (cachedManifest !== undefined) return;
    let active = true;
    void fetchManifestOnce().then((manifest) => {
      if (active) {
        setState(buildResolved(manifest, true));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return state;
}
