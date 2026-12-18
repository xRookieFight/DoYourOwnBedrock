import type { Anchor, ButtonAction, ElementKind } from '../core/types';

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file as data URL'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('File read error'));
    reader.readAsDataURL(file);
  });
}

export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function slugifyFilename(name: string, fallback = 'bedrock-menu'): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}

export function snapValue(value: number, step: number): number {
  if (step <= 1) return Math.round(value);
  return Math.round(value / step) * step;
}

export function toHexColor(value: string, fallback = '#3c8527'): string {
  if (/^#[0-9a-f]{6}$/i.test(value)) return value;
  if (/^#[0-9a-f]{8}$/i.test(value)) return value.slice(0, 7);
  if (/^#[0-9a-f]{3}$/i.test(value)) {
    const r = value[1];
    const g = value[2];
    const b = value[3];
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  const match = value.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (match) {
    const hex = [match[1], match[2], match[3]]
      .map((n) => Math.min(255, Math.max(0, Number(n))).toString(16).padStart(2, '0'))
      .join('');
    return `#${hex}`;
  }
  return fallback;
}

export function extractPanoramaFaceIndex(filename: string): number | null {
  const explicit = filename.match(/panorama[_-]?([0-5])(?:\D|$)/i);
  if (explicit) return Number(explicit[1]);
  const trailing = filename.match(/([0-5])\.[^.]+$/);
  if (trailing) return Number(trailing[1]);
  return null;
}

export function actionToDefaultIcon(action?: ButtonAction): string | undefined {
  if (!action || action === 'none') return undefined;
  return action;
}

export const ELEMENT_KINDS: Array<{ kind: ElementKind; label: string; short: string }> = [
  { kind: 'button', label: 'Button', short: 'OreUI button' },
  { kind: 'iconButton', label: 'Icon Button', short: 'Compact icon' },
  { kind: 'logo', label: 'Logo', short: 'Title banner' },
  { kind: 'panel', label: 'Panel', short: 'Container box' },
  { kind: 'text', label: 'Text', short: 'Label / version' },
  { kind: 'image', label: 'Image', short: 'Custom sprite' },
  { kind: 'player', label: 'Player', short: 'Avatar model' },
  { kind: 'newsCard', label: 'News Card', short: 'Discovery tile' },
];

export const BUTTON_ACTIONS: Array<{ value: ButtonAction; label: string }> = [
  { value: 'none', label: 'None' },
  { value: 'play', label: 'Play' },
  { value: 'realms', label: 'Realms' },
  { value: 'servers', label: 'Servers' },
  { value: 'marketplace', label: 'Marketplace' },
  { value: 'dressing_room', label: 'Dressing Room' },
  { value: 'settings', label: 'Settings' },
  { value: 'profile', label: 'Profile' },
  { value: 'friends', label: 'Friends' },
  { value: 'achievements', label: 'Achievements' },
  { value: 'news', label: 'News' },
];

export const ICON_CHOICES: Array<{ value: string; label: string }> = [
  { value: '', label: 'None' },
  { value: 'play', label: 'Play' },
  { value: 'settings', label: 'Settings' },
  { value: 'mail', label: 'Mail' },
  { value: 'users', label: 'Users' },
  { value: 'party', label: 'Party' },
  { value: 'marketplace', label: 'Marketplace' },
  { value: 'dressing_room', label: 'Dressing Room' },
  { value: 'realms', label: 'Realms' },
  { value: 'servers', label: 'Servers' },
  { value: 'profile', label: 'Profile' },
  { value: 'trophy', label: 'Trophy' },
  { value: 'achievements', label: 'Achievements' },
  { value: 'news', label: 'News' },
  { value: 'star', label: 'Star' },
  { value: 'cube', label: 'Cube' },
];

export const ANCHOR_GRID: Anchor[][] = [
  ['top_left', 'top_middle', 'top_right'],
  ['left_middle', 'center', 'right_middle'],
  ['bottom_left', 'bottom_middle', 'bottom_right'],
];

export const PANORAMA_FACE_LABELS = [
  '0 · Front',
  '1 · Right',
  '2 · Back',
  '3 · Left',
  '4 · Top',
  '5 · Bottom',
] as const;

export const ORE_SWATCHES = [
  { label: 'Emerald Play', value: '#3c8527' },
  { label: 'Realms Purple', value: '#7346e9' },
  { label: 'Marketplace Mint', value: '#9bdbca' },
  { label: 'Ore Light', value: '#d0d1d4' },
  { label: 'Ore Slate', value: '#48494a' },
  { label: 'Deepslate', value: '#232427' },
  { label: 'Dark Glass', value: '#00000088' },
  { label: 'Transparent', value: 'transparent' },
] as const;
