import { useEffect, useState, type CSSProperties } from 'react';
import { PixelIcon } from './icons';

const tintedIconCache = new Map<string, string>();
const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadIconImage(src: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(src);
  if (existing) return existing;
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
  imageCache.set(src, promise);
  return promise;
}

function tintIconToDataUrl(img: HTMLImageElement, color: string): string {
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || 12;
  canvas.height = img.naturalHeight || 12;
  const ctx = canvas.getContext('2d');
  if (!ctx) return img.src;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/png');
}

export interface GameIconProps {
  name?: string;
  size: number;
  color: string;
  gameIcons: Record<string, string>;
  style?: CSSProperties;
}

export function GameIcon({ name, size, color, gameIcons, style }: GameIconProps) {
  const key = (name ?? '').toLowerCase().trim();
  const src = gameIcons[key];
  const cacheKey = src ? `${src}|${color}` : '';
  const cached = cacheKey ? tintedIconCache.get(cacheKey) : undefined;

  const [loaded, setLoaded] = useState<{ key: string; url: string } | null>(null);

  useEffect(() => {
    if (!src || !cacheKey || tintedIconCache.has(cacheKey)) return;
    let active = true;
    void loadIconImage(src)
      .then((img) => {
        const dataUrl = tintIconToDataUrl(img, color);
        tintedIconCache.set(cacheKey, dataUrl);
        if (active) setLoaded({ key: cacheKey, url: dataUrl });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [src, color, cacheKey]);

  if (!src) {
    return <PixelIcon name={name} size={size} style={style} />;
  }

  const resolvedSrc = cached ?? (loaded?.key === cacheKey ? loaded.url : src);

  return (
    <img
      src={resolvedSrc}
      alt=""
      aria-hidden="true"
      className="mc-pixelated"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        objectFit: 'contain',
        display: 'block',
        flexShrink: 0,
        ...style,
      }}
    />
  );
}
