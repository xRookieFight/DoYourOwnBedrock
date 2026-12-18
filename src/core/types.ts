// Shared contract between src/core (state, export) and src/ui (rendering, editor).
// Coordinates are in a fixed 1920x1080 design space, the renderer scales to fit.

export const DESIGN_WIDTH = 1920;
export const DESIGN_HEIGHT = 1080;

export type ElementKind =
  | 'logo'
  | 'button'
  | 'panel'
  | 'text'
  | 'image'
  | 'player'
  | 'newsCard'
  | 'iconButton';

export type Anchor =
  | 'top_left' | 'top_middle' | 'top_right'
  | 'left_middle' | 'center' | 'right_middle'
  | 'bottom_left' | 'bottom_middle' | 'bottom_right';

export type ButtonAction =
  | 'play'
  | 'settings'
  | 'marketplace'
  | 'dressing_room'
  | 'profile'
  | 'achievements'
  | 'realms'
  | 'servers'
  | 'friends'
  | 'news'
  | 'none';

export interface ElementStyle {
  background: string;
  backgroundHover: string;
  border: string;
  borderWidth: number;
  radius: number;
  textColor: string;
  fontSize: number;
  fontFamily: 'minecraft' | 'minecraft_ten' | 'noto';
  textShadow: boolean;
  opacity: number;
  /** data URL or bundled asset path, used by image/logo/panel */
  texture?: string;
  /** 9 slice inset in texture pixels, 0 means stretch */
  nineSlice?: number;
}

export interface MenuElement {
  id: string;
  kind: ElementKind;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  anchor: Anchor;
  rotation: number;
  zIndex: number;
  visible: boolean;
  locked: boolean;
  /** {version} expands to the local game version and channel, or v26.71. */
  label?: string;
  icon?: string;
  action?: ButtonAction;
  style: ElementStyle;
}

export interface BackgroundSettings {
  mode: 'panorama' | 'image' | 'color';
  color: string;
  /** six cube faces for panorama, or one image in index 0 */
  images: string[];
  blur: number;
  dim: number;
  rotateSpeed: number;
}

export interface MenuDesign {
  version: 1;
  id: string;
  name: string;
  /** which preset this design started from */
  basePreset: 'new_2026' | 'classic' | 'blank';
  background: BackgroundSettings;
  elements: MenuElement[];
  updatedAt: number;
}

export interface EditorState {
  design: MenuDesign;
  selectedIds: string[];
  zoom: number;
  showGrid: boolean;
  snap: number;
  past: MenuDesign[];
  future: MenuDesign[];
}

export interface EditorActions {
  loadDesign(design: MenuDesign): void;
  resetToPreset(preset: MenuDesign['basePreset']): void;
  addElement(kind: ElementKind): string;
  updateElement(id: string, patch: Partial<Omit<MenuElement, 'style'>> & { style?: Partial<ElementStyle> }): void;
  removeElements(ids: string[]): void;
  duplicateElements(ids: string[]): void;
  reorder(id: string, direction: 'up' | 'down' | 'top' | 'bottom'): void;
  select(ids: string[], additive?: boolean): void;
  setBackground(patch: Partial<BackgroundSettings>): void;
  setView(patch: Partial<Pick<EditorState, 'zoom' | 'showGrid' | 'snap'>>): void;
  /** call once at drag start so a whole drag is a single undo step */
  beginTransaction(): void;
  undo(): void;
  redo(): void;
}

export type EditorStore = EditorState & EditorActions;

/** Implemented in src/core/export. */
export interface ExportApi {
  /** PNG of the rendered menu node at the given scale */
  exportPng(node: HTMLElement, scale?: number): Promise<Blob>;
  /** Ore UI hbui injection bundle (.zip) with manual install guide */
  exportOreUi(design: MenuDesign): Promise<Blob>;
  /** Bedrock resource pack (.mcpack) built from the design */
  exportMcpack(design: MenuDesign): Promise<Blob>;
  exportJson(design: MenuDesign): Blob;
  importJson(file: File): Promise<MenuDesign>;
}
