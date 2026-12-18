import { forwardRef, type CSSProperties } from 'react';
import {
  DESIGN_HEIGHT,
  DESIGN_WIDTH,
  type BackgroundSettings,
  type ElementStyle,
  type MenuDesign,
  type MenuElement,
} from '../core/types';
import { DefaultPanoramaScene, VoxelAvatar, VoxelCardArt } from './DefaultArtwork';
import {
  resolveVersionTokens,
  useGameAssets,
  type ResolvedGameAssets,
} from './hooks/useGameAssets';
import { GameIcon } from './GameIcon';
import { PixelIcon } from './icons';
import { Panorama3D } from './Panorama3D';
import { Player3D } from './Player3D';
import { actionToDefaultIcon } from './utils';
import './styles/menu.css';

export interface MenuRendererProps {
  design: MenuDesign;
  /** Visual scale applied outside the exported 1920x1080 root node */
  scale?: number;
  /** Enables OreUI hover feedback and interactive 3D player rotation */
  interactive?: boolean;
  /** Pauses panorama and avatar animations when capturing or comparing */
  paused?: boolean;
  /** Optional per element 3D Y rotation overrides in radians from the editor */
  playerYawMap?: Record<string, number>;
}

function resolveFontFamily(family: ElementStyle['fontFamily']): string {
  switch (family) {
    case 'minecraft':
      return 'var(--font-mc)';
    case 'minecraft_ten':
      return 'var(--font-mc-ten)';
    case 'noto':
    default:
      return 'var(--font-noto)';
  }
}

const ASSET_BASE = import.meta.env.BASE_URL;

function resolvePublicAsset(path: string): string {
  if (path.startsWith('data:') || path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  return `${ASSET_BASE}${path.replace(/^\/+/, '')}`;
}

function buildTextureStyles(style: ElementStyle): CSSProperties {
  if (!style.texture) return {};
  const textureUrl = resolvePublicAsset(style.texture);
  const slice = style.nineSlice ?? 0;
  if (slice > 0) {
    return {
      backgroundColor: 'transparent',
      borderStyle: 'solid',
      borderColor: 'transparent',
      borderWidth: `${slice}px`,
      borderImageSource: `url("${textureUrl}")`,
      borderImageSlice: `${slice} fill`,
      borderImageWidth: `${slice}px`,
      borderImageRepeat: 'stretch',
      boxShadow: 'none',
    };
  }
  return {
    backgroundImage: `url("${textureUrl}")`,
    backgroundSize: '100% 100%',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'center',
  };
}

function renderBackground(
  bg: BackgroundSettings,
  paused: boolean,
  assets: ResolvedGameAssets,
) {
  const blur = Math.max(0, bg.blur || 0);
  const overscan = blur > 0 ? Math.ceil(blur * 2.2) : 0;
  const dim = Math.min(1, Math.max(0, bg.dim > 1 ? bg.dim / 100 : bg.dim || 0));
  const speed = Math.max(0, bg.rotateSpeed || 0);
  const durationSec = speed > 0 ? Math.max(8, 90 / speed) : 0;
  const animState: CSSProperties =
    speed > 0 && !paused
      ? { animationDuration: `${durationSec}s`, animationPlayState: 'running' }
      : { animationDuration: '90s', animationPlayState: 'paused' };

  const mediaStyle: CSSProperties = {
    top: -overscan,
    left: -overscan,
    right: -overscan,
    bottom: -overscan,
    width: `calc(100% + ${overscan * 2}px)`,
    height: `calc(100% + ${overscan * 2}px)`,
    filter: blur > 0 ? `blur(${blur}px)` : undefined,
  };

  const DEFAULT_BUNDLED_PANORAMA = [
    resolvePublicAsset('/pack-assets/panorama/panorama_0.jpg'),
    resolvePublicAsset('/pack-assets/panorama/panorama_1.jpg'),
    resolvePublicAsset('/pack-assets/panorama/panorama_2.jpg'),
    resolvePublicAsset('/pack-assets/panorama/panorama_3.jpg'),
    resolvePublicAsset('/pack-assets/panorama/panorama_4.jpg'),
    resolvePublicAsset('/pack-assets/panorama/panorama_5.jpg'),
  ];

  const hasUserFaces = bg.images.some(Boolean);
  const panoramaFaces = hasUserFaces
    ? bg.images
    : assets.panoramaFaces ?? DEFAULT_BUNDLED_PANORAMA;
  const panoramaIsHdr = hasUserFaces ? false : assets.panoramaFaces ? assets.panoramaIsHdr : false;

  return (
    <div className="mc-bg-layer" style={{ backgroundColor: bg.color || '#1b2230' }}>
      <div className="mc-bg-media" style={mediaStyle}>
        {bg.mode === 'color' && (
          <div style={{ width: '100%', height: '100%', backgroundColor: bg.color || '#1b2230' }} />
        )}

        {bg.mode === 'image' &&
          (bg.images[0] ? (
            <img
              src={bg.images[0]}
              alt=""
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          ) : (
            <DefaultPanoramaScene />
          ))}

        {bg.mode === 'panorama' &&
          (panoramaFaces && panoramaFaces.some(Boolean) ? (
            <Panorama3D
              faces={panoramaFaces}
              isHdr={panoramaIsHdr}
              rotateSpeed={speed}
              paused={paused}
              fallbackColor={bg.color || '#1b2230'}
            />
          ) : (
            <div className="mc-panorama-track" style={animState}>
              <DefaultPanoramaScene />
              <DefaultPanoramaScene />
            </div>
          ))}
      </div>

      {dim > 0 && (
        <div
          className="mc-bg-dim"
          style={{ backgroundColor: `rgba(0, 0, 0, ${dim})` }}
        />
      )}
    </div>
  );
}

function renderElement(
  el: MenuElement,
  interactive: boolean,
  paused: boolean,
  assets: ResolvedGameAssets,
  playerYawMap?: Record<string, number>,
) {
  if (!el.visible) return null;

  const { style } = el;
  const opacity = Math.min(1, Math.max(0, style.opacity ?? 1));
  const hasTexture = Boolean(style.texture);
  const usesNineSlice = hasTexture && (style.nineSlice ?? 0) > 0;
  const textureCss = buildTextureStyles(style);
  const resolvedLabel =
    el.label !== undefined ? resolveVersionTokens(el.label, assets.versionLabel) : undefined;

  const baseStyle: CSSProperties = {
    left: `${el.x}px`,
    top: `${el.y}px`,
    width: `${el.width}px`,
    height: `${el.height}px`,
    zIndex: el.zIndex,
    opacity,
    transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
    fontFamily: resolveFontFamily(style.fontFamily),
    fontSize: `${style.fontSize}px`,
    color: style.textColor,
    borderRadius: usesNineSlice ? 0 : `${style.radius}px`,
    border:
      !usesNineSlice && style.borderWidth > 0
        ? `${style.borderWidth}px solid ${style.border}`
        : usesNineSlice
          ? undefined
          : 'none',
    pointerEvents: interactive ? 'auto' : 'none',
    ['--mc-bg' as string]: style.background,
    ['--mc-bg-hover' as string]: style.backgroundHover || style.background,
  };

  const textClass = style.textShadow ? 'mc-text-shadow' : undefined;
  const interactiveClass = interactive ? 'mc-interactive' : '';

  switch (el.kind) {
    case 'logo': {
      const useGameTitleLogo =
        !hasTexture &&
        Boolean(assets.titleLogoUrl) &&
        (!resolvedLabel || resolvedLabel.trim().toLowerCase() === 'minecraft');
      const logoSrc = hasTexture
        ? resolvePublicAsset(style.texture!)
        : useGameTitleLogo
          ? assets.titleLogoUrl
          : null;
      return (
        <div
          key={el.id}
          className="mc-el mc-el-logo"
          style={{
            ...baseStyle,
            backgroundColor: style.background === 'transparent' ? 'transparent' : style.background,
          }}
        >
          {logoSrc ? (
            <img
              src={logoSrc}
              alt={resolvedLabel || el.name}
              className={hasTexture ? 'mc-pixelated' : undefined}
              style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
            />
          ) : (
            <div
              className="mc-logo-block"
              style={{
                fontSize: `${style.fontSize}px`,
                color: style.textColor || '#e4e7ec',
                fontFamily: resolveFontFamily(style.fontFamily),
              }}
            >
              {resolvedLabel || 'BLOCKCRAFT'}
            </div>
          )}
        </div>
      );
    }

    case 'button': {
      const iconName = el.icon || undefined;
      const showBevel = !usesNineSlice;
      return (
        <div
          key={el.id}
          className={`mc-el mc-el-button ${showBevel ? 'mc-bevel' : ''} ${hasTexture ? 'mc-pixelated' : ''} ${interactiveClass}`}
          style={{
            ...baseStyle,
            ...textureCss,
            gap: '14px',
            paddingLeft: '24px',
            paddingRight: '24px',
            cursor: interactive ? 'pointer' : 'default',
          }}
        >
          {iconName && (
            <GameIcon
              name={iconName}
              size={Math.max(20, Math.round(style.fontSize * 1.05))}
              color={style.textColor}
              gameIcons={assets.icons}
            />
          )}
          <span
            className={textClass}
            style={{
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              fontWeight: style.fontFamily === 'noto' ? 700 : 400,
              letterSpacing: style.fontFamily === 'minecraft_ten' ? '0.03em' : '0.01em',
            }}
          >
            {resolvedLabel ?? el.name}
          </span>
        </div>
      );
    }

    case 'iconButton': {
      const iconName = el.icon || actionToDefaultIcon(el.action) || 'settings';
      const showBevel = !usesNineSlice;
      const iconSize = Math.max(18, Math.min(el.width, el.height) * 0.46);
      return (
        <div
          key={el.id}
          className={`mc-el mc-el-icon-button ${showBevel ? 'mc-bevel' : ''} ${hasTexture ? 'mc-pixelated' : ''} ${interactiveClass}`}
          style={{
            ...baseStyle,
            ...textureCss,
            cursor: interactive ? 'pointer' : 'default',
          }}
          title={resolvedLabel || el.name}
        >
          {hasTexture && !usesNineSlice ? null : (
            <GameIcon
              name={iconName}
              size={Math.round(iconSize)}
              color={style.textColor}
              gameIcons={assets.icons}
              style={
                style.textShadow
                  ? { filter: 'drop-shadow(0 2px 0 rgba(0, 0, 0, 0.55))' }
                  : undefined
              }
            />
          )}
        </div>
      );
    }

    case 'panel': {
      return (
        <div
          key={el.id}
          className={`mc-el mc-el-panel ${hasTexture ? 'mc-pixelated' : ''}`}
          style={{
            ...baseStyle,
            ...textureCss,
            alignItems: 'flex-start',
            justifyContent: 'flex-start',
            padding: '18px 22px',
          }}
        >
          {resolvedLabel && (
            <span className={textClass} style={{ fontWeight: 600 }}>
              {resolvedLabel}
            </span>
          )}
        </div>
      );
    }

    case 'text': {
      const hasBox = style.background !== 'transparent' || style.borderWidth > 0;
      return (
        <div
          key={el.id}
          className="mc-el mc-el-text"
          style={{
            ...baseStyle,
            backgroundColor: style.background,
            padding: hasBox ? '6px 13px' : 0,
            justifyContent: 'center',
            textAlign: 'center',
          }}
        >
          <span
            className={textClass}
            style={{
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              lineHeight: 1.15,
            }}
          >
            {resolvedLabel ?? el.name}
          </span>
        </div>
      );
    }

    case 'image': {
      return (
        <div
          key={el.id}
          className={`mc-el mc-el-image ${hasTexture ? 'mc-pixelated' : ''}`}
          style={{
            ...baseStyle,
            backgroundColor: hasTexture ? 'transparent' : style.background,
            overflow: 'hidden',
            ...(usesNineSlice ? textureCss : {}),
          }}
        >
          {hasTexture && !usesNineSlice ? (
            <img
              src={resolvePublicAsset(style.texture!)}
              alt={resolvedLabel || el.name}
              className="mc-pixelated"
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          ) : !hasTexture ? (
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                background:
                  'repeating-conic-gradient(rgba(255,255,255,0.06) 0% 25%, rgba(0,0,0,0.12) 0% 50%) 50% / 24px 24px',
                color: style.textColor || '#9aa5b6',
                fontSize: '18px',
              }}
            >
              <PixelIcon name="cube" size={36} />
              <span className={textClass}>{resolvedLabel || 'Image Slot'}</span>
            </div>
          ) : null}
        </div>
      );
    }

    case 'player': {
      const skinUrl = style.texture
        ? resolvePublicAsset(style.texture)
        : assets.steveSkinUrl || resolvePublicAsset('/pack-assets/default-skin.png');
      return (
        <div
          key={el.id}
          className="mc-el mc-el-player"
          style={{
            ...baseStyle,
            backgroundColor: style.background === 'transparent' ? 'transparent' : style.background,
            flexDirection: 'column',
            justifyContent: 'flex-end',
            gap: '8px',
          }}
        >
          {resolvedLabel && (
            <div
              className={textClass}
              style={{
                padding: '6px 14px',
                backgroundColor: 'rgba(15, 18, 24, 0.72)',
                border: '2px solid rgba(255, 255, 255, 0.16)',
                fontSize: `${Math.max(16, style.fontSize)}px`,
                color: style.textColor || '#ffffff',
                whiteSpace: 'nowrap',
              }}
            >
              {resolvedLabel}
            </div>
          )}
          <div style={{ flex: 1, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 0 }}>
            {skinUrl ? (
              <Player3D
                skinUrl={skinUrl}
                width={el.width}
                height={el.height}
                interactive={interactive}
                paused={paused}
                yawOffset={playerYawMap?.[el.id] ?? 0}
              />
            ) : (
              <VoxelAvatar width={el.width} height={el.height} />
            )}
          </div>
        </div>
      );
    }

    case 'newsCard': {
      return (
        <div
          key={el.id}
          className={`mc-el mc-el-news-card ${interactiveClass}`}
          style={{
            ...baseStyle,
            ...(usesNineSlice ? textureCss : {}),
            cursor: interactive ? 'pointer' : 'default',
          }}
        >
          <div
            style={{
              width: '100%',
              flex: '1 1 60%',
              minHeight: 0,
              position: 'relative',
              overflow: 'hidden',
              backgroundColor: '#1e2c3a',
            }}
          >
            {hasTexture && !usesNineSlice ? (
              <img
                src={resolvePublicAsset(style.texture!)}
                alt={resolvedLabel || el.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            ) : (
              <VoxelCardArt />
            )}
            <div
              style={{
                position: 'absolute',
                top: '12px',
                left: '12px',
                padding: '4px 10px',
                backgroundColor: 'rgba(14, 17, 22, 0.85)',
                border: '2px solid rgba(255, 255, 255, 0.18)',
                color: '#7ce35f',
                fontSize: `${Math.max(12, Math.round(style.fontSize * 0.56))}px`,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
              }}
            >
              {el.action && el.action !== 'none' ? el.action.replace('_', ' ') : 'FEATURED'}
            </div>
          </div>
          <div
            style={{
              flex: '0 0 auto',
              padding: '14px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              borderTop: '2px solid rgba(255, 255, 255, 0.08)',
            }}
          >
            <span
              className={textClass}
              style={{
                fontSize: `${style.fontSize}px`,
                color: style.textColor,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {resolvedLabel || el.name}
            </span>
            {el.icon && (
              <GameIcon
                name={el.icon}
                size={Math.max(18, Math.round(style.fontSize * 0.9))}
                color={style.textColor}
                gameIcons={assets.icons}
              />
            )}
          </div>
        </div>
      );
    }
  }
}

export const MenuRenderer = forwardRef<HTMLDivElement, MenuRendererProps>(
  function MenuRenderer(
    { design, scale = 1, interactive = false, paused = false, playerYawMap },
    ref,
  ) {
    const assets = useGameAssets();
    const sorted = [...design.elements].sort((a, b) => a.zIndex - b.zIndex);

    return (
      <div
        style={{
          width: `${DESIGN_WIDTH * scale}px`,
          height: `${DESIGN_HEIGHT * scale}px`,
          position: 'relative',
          overflow: 'hidden',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            width: `${DESIGN_WIDTH}px`,
            height: `${DESIGN_HEIGHT}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          <div ref={ref} className="mc-menu-root">
            {renderBackground(design.background, paused, assets)}
            {sorted.map((el) => renderElement(el, interactive, paused, assets, playerYawMap))}
          </div>
        </div>
      </div>
    );
  },
);
