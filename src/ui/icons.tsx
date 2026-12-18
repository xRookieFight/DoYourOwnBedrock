import type { SVGProps } from 'react';
import type { ElementKind } from '../core/types';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

export function PixelIcon({
  name,
  size = 24,
  ...rest
}: IconProps & { name?: string }) {
  const key = (name ?? '').toLowerCase().trim();
  const common: SVGProps<SVGSVGElement> = {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'currentColor',
    shapeRendering: 'crispEdges',
    'aria-hidden': true,
    ...rest,
  };

  switch (key) {
    case 'play':
      return (
        <svg {...common}>
          <path d="M4 2h2v2h2v2h2v1h2v2h-2v1H8v2H6v2H4V2z" />
        </svg>
      );
    case 'settings':
    case 'gear':
      return (
        <svg {...common}>
          <path d="M2 3h2v2H2V3zm4 0h8v2H6V3zM4 2h2v4H4V2zM2 7h8v2H2V7zm10 0h2v2h-2V7zm-2-1h2v4h-2V6zM2 11h4v2H2v-2zm6 0h6v2H8v-2zm-2-1h2v4H6v-4z" />
        </svg>
      );
    case 'marketplace':
    case 'store':
    case 'shop':
      return (
        <svg {...common}>
          <path d="M2 2h12v3H2V2zm1 4h10v8H3V6zm2 2v4h6V8H5z" />
        </svg>
      );
    case 'dressing_room':
    case 'wardrobe':
    case 'hanger':
      return (
        <svg {...common}>
          <path d="M7 2h2v1h1v2H8V4H7v2h2v1h2v1h2v2H3V8h2V7h2V2zm-4 9h10v3H3v-3z" />
        </svg>
      );
    case 'profile':
    case 'user':
    case 'account':
      return (
        <svg {...common}>
          <path d="M5 2h6v6H5V2zm-2 8h10v4H3v-4z" />
        </svg>
      );
    case 'achievements':
    case 'trophy':
      return (
        <svg {...common}>
          <path d="M4 2h8v2h2v3h-2v1h-2v2H9v2h3v2H4v-2h3v-2H6V8H4V7H2V4h2V2zm0 3v1h1V5H4zm7 0v1h1V5h-1z" />
        </svg>
      );
    case 'realms':
    case 'crown':
      return (
        <svg {...common}>
          <path d="M2 4h2v3h2V5h4v2h2V4h2v8H2V4zm0 9h12v2H2v-2z" />
        </svg>
      );
    case 'servers':
    case 'globe':
      return (
        <svg {...common}>
          <path d="M2 2h12v3H2V2zm2 1v1h2V3H4zM2 6h12v4H2V6zm2 1v2h2V7H4zM2 11h12v3H2v-3zm2 1v1h2v-1H4z" />
        </svg>
      );
    case 'friends':
    case 'users':
    case 'people':
      return (
        <svg {...common}>
          <path d="M2 2h4v4H2zM2 7h3v5H1V8h1zM8 4h4v4H8zM7 9h6v1h1v4H6v-4h1z" />
        </svg>
      );
    case 'party':
      return (
        <svg {...common}>
          <path d="M6 2h4v4H6V2zm1 1v2h2V3H7zM1 4h3v3H1V4zm11 0h3v3h-3V4zM4 8h8v5H4V8zm1 1v3h6V9H5zM0 9h3v4H0V9zm13 0h3v4h-3V9z" />
        </svg>
      );
    case 'mail':
    case 'inbox':
    case 'envelope':
    case 'message':
      return (
        <svg {...common}>
          <path d="M1 3h14v10H1V3zm2 2v1h2v1h2v1h2V7h2V6h2V5H3zm0 2v4h10V7h-2v1H9v1H7V8H5V7H3z" />
        </svg>
      );
    case 'news':
    case 'bell':
      return (
        <svg {...common}>
          <path d="M2 2h12v12H2V2zm2 2v3h4V4H4zm5 0v1h3V4H9zm0 2v1h3V6H9zM4 9v1h8V9H4zm0 2v1h6v-1H4z" />
        </svg>
      );
    case 'star':
      return (
        <svg {...common}>
          <path d="M7 1h2v4h4v2h-3v2h1v4H9v-2H7v2H5V9h1V7H3V5h4V1z" />
        </svg>
      );
    case 'cube':
      return (
        <svg {...common}>
          <path d="M7 1h2v1h2v1h2v1h1v8h-1v1h-2v1H9v1H7v-1H5v-1H3v-1H2V4h1V3h2V2h2V1zm1 3L4 6v4l4 2 4-2V6L8 4z" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="3" y="3" width="10" height="10" />
        </svg>
      );
  }
}

export function ElementKindIcon({ kind, size = 15 }: { kind: ElementKind; size?: number }) {
  const props: SVGProps<SVGSVGElement> = {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'square',
    strokeLinejoin: 'miter',
    'aria-hidden': true,
  };

  switch (kind) {
    case 'logo':
      return (
        <svg {...props}>
          <path d="M2 12V4l3 3 3-3 3 3 3-3v8" />
        </svg>
      );
    case 'button':
      return (
        <svg {...props}>
          <rect x="1.5" y="4" width="13" height="8" rx="1" />
          <path d="M5 8h6" />
        </svg>
      );
    case 'iconButton':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="10" height="10" rx="1" />
          <circle cx="8" cy="8" r="2" />
        </svg>
      );
    case 'panel':
      return (
        <svg {...props}>
          <rect x="2" y="2" width="12" height="12" rx="1" />
          <path d="M2 6h12" />
        </svg>
      );
    case 'text':
      return (
        <svg {...props}>
          <path d="M3 4h10M8 4v9M5.5 13h5" />
        </svg>
      );
    case 'image':
      return (
        <svg {...props}>
          <rect x="2" y="3" width="12" height="10" rx="1" />
          <circle cx="5.5" cy="6.2" r="1" fill="currentColor" stroke="none" />
          <path d="M3 11l3-3 2.5 2.5 2-2L13 11" />
        </svg>
      );
    case 'player':
      return (
        <svg {...props}>
          <rect x="5.5" y="2" width="5" height="5" />
          <path d="M3 14v-3.5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2V14" />
        </svg>
      );
    case 'newsCard':
      return (
        <svg {...props}>
          <rect x="2" y="2" width="12" height="12" rx="1" />
          <path d="M2 7.5h12M4.5 10h7M4.5 12h4.5" />
        </svg>
      );
  }
}

export function UiIcon({
  name,
  size = 15,
}: {
  name:
    | 'undo'
    | 'redo'
    | 'grid'
    | 'compare'
    | 'download'
    | 'upload'
    | 'eye'
    | 'eyeOff'
    | 'lock'
    | 'unlock'
    | 'trash'
    | 'copy'
    | 'chevronUp'
    | 'chevronDown'
    | 'plus'
    | 'minus'
    | 'fit'
    | 'layers'
    | 'sliders'
    | 'background'
    | 'chevronRight'
    | 'check'
    | 'x'
    | 'alignCenterH'
    | 'alignCenterV'
    | 'pack'
    | 'json';
  size?: number;
}) {
  const props: SVGProps<SVGSVGElement> = {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  switch (name) {
    case 'undo':
      return (
        <svg {...props}>
          <path d="M3 6h7a3.5 3.5 0 1 1 0 7H7" />
          <path d="M6 3L3 6l3 3" />
        </svg>
      );
    case 'redo':
      return (
        <svg {...props}>
          <path d="M13 6H6a3.5 3.5 0 1 0 0 7h3" />
          <path d="M10 3l3 3-3 3" />
        </svg>
      );
    case 'grid':
      return (
        <svg {...props}>
          <rect x="2" y="2" width="12" height="12" rx="1" />
          <path d="M6 2v12M10 2v12M2 6h12M2 10h12" />
        </svg>
      );
    case 'compare':
      return (
        <svg {...props}>
          <rect x="2" y="3" width="12" height="10" rx="1" />
          <path d="M8 2v12M5 8h1.5M9.5 8H11" />
        </svg>
      );
    case 'download':
      return (
        <svg {...props}>
          <path d="M8 2.5v7.5M5 7.5L8 10.5l3-3M2.5 12.5h11" />
        </svg>
      );
    case 'upload':
      return (
        <svg {...props}>
          <path d="M8 10V2.5M5 5.5L8 2.5l3 3M2.5 12.5h11" />
        </svg>
      );
    case 'eye':
      return (
        <svg {...props}>
          <path d="M1.5 8s2.5-4 6.5-4 6.5 4 6.5 4-2.5 4-6.5 4-6.5-4-6.5-4z" />
          <circle cx="8" cy="8" r="1.8" />
        </svg>
      );
    case 'eyeOff':
      return (
        <svg {...props}>
          <path d="M2 2l12 12M6.2 4.3A7 7 0 0 1 8 4c4 0 6.5 4 6.5 4a11 11 0 0 1-2.2 2.6M4 5.8A11 11 0 0 0 1.5 8S4 12 8 12c.7 0 1.4-.1 2-.3" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...props}>
          <rect x="3.5" y="7" width="9" height="6.5" rx="1" />
          <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
        </svg>
      );
    case 'unlock':
      return (
        <svg {...props}>
          <rect x="3.5" y="7" width="9" height="6.5" rx="1" />
          <path d="M5.5 7V5a2.5 2.5 0 0 1 4.8-1" />
        </svg>
      );
    case 'trash':
      return (
        <svg {...props}>
          <path d="M3 4.5h10M6 4.5V3h4v1.5M4.5 4.5l.7 8.5h5.6l.7-8.5" />
        </svg>
      );
    case 'copy':
      return (
        <svg {...props}>
          <rect x="5.5" y="5.5" width="8" height="8" rx="1" />
          <path d="M3.5 10.5H3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1h6.5a1 1 0 0 1 1 1v.5" />
        </svg>
      );
    case 'chevronUp':
      return (
        <svg {...props}>
          <path d="M4 10l4-4 4 4" />
        </svg>
      );
    case 'chevronDown':
      return (
        <svg {...props}>
          <path d="M4 6l4 4 4-4" />
        </svg>
      );
    case 'chevronRight':
      return (
        <svg {...props}>
          <path d="M6 4l4 4-4 4" />
        </svg>
      );
    case 'plus':
      return (
        <svg {...props}>
          <path d="M8 3v10M3 8h10" />
        </svg>
      );
    case 'minus':
      return (
        <svg {...props}>
          <path d="M3 8h10" />
        </svg>
      );
    case 'fit':
      return (
        <svg {...props}>
          <path d="M2.5 5.5V3a.5.5 0 0 1 .5-.5h2.5M10.5 2.5H13a.5.5 0 0 1 .5.5v2.5M13.5 10.5V13a.5.5 0 0 1-.5.5h-2.5M5.5 13.5H3a.5.5 0 0 1-.5-.5v-2.5" />
        </svg>
      );
    case 'layers':
      return (
        <svg {...props}>
          <path d="M8 2L2 5.5 8 9l6-3.5L8 2zM2 8.5L8 12l6-3.5M2 11.5L8 15l6-3.5" />
        </svg>
      );
    case 'sliders':
      return (
        <svg {...props}>
          <path d="M2.5 4h11M2.5 8h11M2.5 12h11" />
          <circle cx="5.5" cy="4" r="1.5" fill="var(--bg-panel)" />
          <circle cx="10.5" cy="8" r="1.5" fill="var(--bg-panel)" />
          <circle cx="6.5" cy="12" r="1.5" fill="var(--bg-panel)" />
        </svg>
      );
    case 'background':
      return (
        <svg {...props}>
          <rect x="2" y="3" width="12" height="10" rx="1" />
          <path d="M2 10.5l3.5-3.5 3 3 2-2 3.5 3" />
          <circle cx="10.5" cy="6" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'check':
      return (
        <svg {...props}>
          <path d="M3 8.5l3 3 7-7" />
        </svg>
      );
    case 'x':
      return (
        <svg {...props}>
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      );
    case 'alignCenterH':
      return (
        <svg {...props}>
          <path d="M8 2v12" />
          <rect x="4" y="4.5" width="8" height="3" rx="0.5" fill="currentColor" stroke="none" />
          <rect x="5.5" y="9" width="5" height="3" rx="0.5" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'alignCenterV':
      return (
        <svg {...props}>
          <path d="M2 8h12" />
          <rect x="4.5" y="4" width="3" height="8" rx="0.5" fill="currentColor" stroke="none" />
          <rect x="9" y="5.5" width="3" height="5" rx="0.5" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'pack':
      return (
        <svg {...props}>
          <path d="M8 2l5.5 3v6L8 14l-5.5-3V5L8 2z" />
          <path d="M8 8v6M8 8l5.5-3M8 8L2.5 5" />
        </svg>
      );
    case 'json':
      return (
        <svg {...props}>
          <path d="M5.5 3C4 3 4 4.2 4 5.2v1.3C4 7.5 3 8 3 8s1 .5 1 1.5v1.3C4 11.8 4 13 5.5 13M10.5 3C12 3 12 4.2 12 5.2v1.3C12 7.5 13 8 13 8s-1 .5-1 1.5v1.3c0 1 0 2.2-1.5 2.2" />
        </svg>
      );
  }
}
