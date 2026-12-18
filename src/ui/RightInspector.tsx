import { useRef, useState, type ChangeEvent } from 'react';
import {
  DESIGN_HEIGHT,
  DESIGN_WIDTH,
  type BackgroundSettings,
  type ButtonAction,
  type ElementStyle,
  type MenuElement,
} from '../core/types';
import { useEditorStore } from '../core/store';
import { UiIcon } from './icons';
import {
  ANCHOR_GRID,
  BUTTON_ACTIONS,
  ICON_CHOICES,
  ORE_SWATCHES,
  PANORAMA_FACE_LABELS,
  extractPanoramaFaceIndex,
  fileToDataUrl,
  toHexColor,
} from './utils';

interface RightInspectorProps {
  onNotify: (message: string, tone?: 'info' | 'error') => void;
}

function ColorInputRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <label className="field-row">
      <span className="field-label">{label}</span>
      <div className="color-field-group">
        <input
          type="color"
          className="color-swatch-input"
          value={toHexColor(value)}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`${label} color picker`}
        />
        <input
          type="text"
          className="text-input mono"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={false}
        />
      </div>
    </label>
  );
}

export function RightInspector({ onNotify }: RightInspectorProps) {
  const design = useEditorStore((s) => s.design);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const updateElement = useEditorStore((s) => s.updateElement);
  const removeElements = useEditorStore((s) => s.removeElements);
  const duplicateElements = useEditorStore((s) => s.duplicateElements);
  const reorder = useEditorStore((s) => s.reorder);
  const setBackground = useEditorStore((s) => s.setBackground);
  const beginTransaction = useEditorStore((s) => s.beginTransaction);

  const [tab, setTab] = useState<'element' | 'background'>('element');
  const selectionKey = selectedIds.join(',');
  const [prevSelectionKey, setPrevSelectionKey] = useState(selectionKey);
  if (selectionKey !== prevSelectionKey) {
    setPrevSelectionKey(selectionKey);
    if (selectedIds.length > 0) {
      setTab('element');
    }
  }

  const textureFileRef = useRef<HTMLInputElement>(null);
  const singleBgFileRef = useRef<HTMLInputElement>(null);
  const multiFaceFileRef = useRef<HTMLInputElement>(null);

  const selectedElements = design.elements.filter((el) => selectedIds.includes(el.id));
  const single: MenuElement | null = selectedElements.length === 1 ? selectedElements[0] : null;
  const bg = design.background;

  const patchStyle = (id: string, patch: Partial<ElementStyle>) => {
    updateElement(id, { style: patch });
  };

  const handleTextureUpload = async (e: ChangeEvent<HTMLInputElement>, el: MenuElement) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      patchStyle(el.id, { texture: dataUrl });
      onNotify(`Loaded texture ${file.name}`);
    } catch {
      onNotify('Could not read texture image', 'error');
    }
  };

  const handleSingleBgUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      const nextImages = [...bg.images];
      nextImages[0] = dataUrl;
      setBackground({ images: nextImages, mode: 'image' });
      onNotify(`Loaded background ${file.name}`);
    } catch {
      onNotify('Could not read background image', 'error');
    }
  };

  const handleFaceUpload = async (e: ChangeEvent<HTMLInputElement>, faceIndex: number) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      const nextImages = Array.from({ length: 6 }, (_, i) => bg.images[i] ?? '');
      nextImages[faceIndex] = dataUrl;
      setBackground({ images: nextImages, mode: 'panorama' });
      onNotify(`Updated panorama face ${faceIndex}`);
    } catch {
      onNotify('Could not read panorama face', 'error');
    }
  };

  const handleBatchFaceUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).sort((a, b) => a.name.localeCompare(b.name));
    e.target.value = '';
    if (files.length === 0) return;
    try {
      const urls = await Promise.all(files.slice(0, 6).map(fileToDataUrl));
      const nextImages = Array.from({ length: 6 }, (_, i) => bg.images[i] ?? '');
      const placed = new Set<number>();

      // Match panorama_0..5 filenames to their cube face slot first
      files.slice(0, 6).forEach((file, idx) => {
        const parsed = extractPanoramaFaceIndex(file.name);
        if (parsed !== null && !placed.has(parsed)) {
          nextImages[parsed] = urls[idx];
          placed.add(parsed);
        }
      });

      let cursor = 0;
      files.slice(0, 6).forEach((file, idx) => {
        if (extractPanoramaFaceIndex(file.name) !== null) return;
        while (cursor < 6 && placed.has(cursor)) cursor += 1;
        if (cursor < 6) {
          nextImages[cursor] = urls[idx];
          placed.add(cursor);
          cursor += 1;
        }
      });

      setBackground({ images: nextImages, mode: 'panorama' });
      onNotify(`Loaded ${urls.length} panorama face(s) locally`);
    } catch {
      onNotify('Could not read panorama files', 'error');
    }
  };

  const alignSelected = (axis: 'left' | 'centerH' | 'right' | 'top' | 'centerV' | 'bottom') => {
    const targets = selectedElements.filter((el) => !el.locked);
    if (targets.length === 0) return;
    beginTransaction();
    for (const el of targets) {
      if (axis === 'left') updateElement(el.id, { x: 0 });
      if (axis === 'centerH') updateElement(el.id, { x: Math.round((DESIGN_WIDTH - el.width) / 2) });
      if (axis === 'right') updateElement(el.id, { x: Math.round(DESIGN_WIDTH - el.width) });
      if (axis === 'top') updateElement(el.id, { y: 0 });
      if (axis === 'centerV') updateElement(el.id, { y: Math.round((DESIGN_HEIGHT - el.height) / 2) });
      if (axis === 'bottom') updateElement(el.id, { y: Math.round(DESIGN_HEIGHT - el.height) });
    }
  };

  return (
    <aside className="studio-right-panel" aria-label="Inspector">
      <div className="inspector-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'element'}
          className={`inspector-tab ${tab === 'element' ? 'is-active' : ''}`}
          onClick={() => setTab('element')}
        >
          <UiIcon name="sliders" size={14} />
          Element
          {selectedElements.length > 0 && (
            <span className="tab-count">{selectedElements.length}</span>
          )}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'background'}
          className={`inspector-tab ${tab === 'background' ? 'is-active' : ''}`}
          onClick={() => setTab('background')}
        >
          <UiIcon name="background" size={14} />
          Background
        </button>
      </div>

      <div className="inspector-body">
        {tab === 'element' && !single && selectedElements.length === 0 && (
          <div className="inspector-empty">
            <p>Select an element on the canvas or in the Layers panel to inspect its properties.</p>
            <button
              type="button"
              className="secondary-btn"
              onClick={() => setTab('background')}
            >
              Edit Background Settings
            </button>
          </div>
        )}

        {tab === 'element' && selectedElements.length > 1 && (
          <div className="inspector-groups">
            <div className="inspector-group">
              <div className="group-title">
                {selectedElements.length} Elements Selected
              </div>
              <div className="action-btn-row">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => duplicateElements(selectedIds)}
                >
                  <UiIcon name="copy" size={13} /> Duplicate
                </button>
                <button
                  type="button"
                  className="danger-btn"
                  onClick={() => removeElements(selectedIds)}
                >
                  <UiIcon name="trash" size={13} /> Delete
                </button>
              </div>
            </div>

            <div className="inspector-group">
              <div className="group-title">Align to Canvas</div>
              <div className="align-grid">
                <button type="button" className="secondary-btn" onClick={() => alignSelected('left')}>Left</button>
                <button type="button" className="secondary-btn" onClick={() => alignSelected('centerH')}>Center H</button>
                <button type="button" className="secondary-btn" onClick={() => alignSelected('right')}>Right</button>
                <button type="button" className="secondary-btn" onClick={() => alignSelected('top')}>Top</button>
                <button type="button" className="secondary-btn" onClick={() => alignSelected('centerV')}>Center V</button>
                <button type="button" className="secondary-btn" onClick={() => alignSelected('bottom')}>Bottom</button>
              </div>
            </div>
          </div>
        )}

        {tab === 'element' && single && (
          <div className="inspector-groups">
            {/* Identity & Quick Actions */}
            <div className="inspector-group">
              <div className="group-header-row">
                <span className="kind-pill">{single.kind}</span>
                <div className="inline-icon-actions">
                  <button
                    type="button"
                    className="icon-mini-btn"
                    title="Bring to front"
                    onClick={() => reorder(single.id, 'top')}
                  >
                    <UiIcon name="chevronUp" size={13} />
                  </button>
                  <button
                    type="button"
                    className="icon-mini-btn"
                    title="Send to back"
                    onClick={() => reorder(single.id, 'bottom')}
                  >
                    <UiIcon name="chevronDown" size={13} />
                  </button>
                  <button
                    type="button"
                    className="icon-mini-btn"
                    title="Duplicate (Ctrl+D)"
                    onClick={() => duplicateElements([single.id])}
                  >
                    <UiIcon name="copy" size={13} />
                  </button>
                  <button
                    type="button"
                    className="icon-mini-btn icon-mini-danger"
                    title="Delete (Del)"
                    onClick={() => removeElements([single.id])}
                  >
                    <UiIcon name="trash" size={13} />
                  </button>
                </div>
              </div>

              <label className="field-row">
                <span className="field-label">Name</span>
                <input
                  type="text"
                  className="text-input"
                  value={single.name}
                  onChange={(e) => updateElement(single.id, { name: e.target.value })}
                />
              </label>

              <div className="toggle-pair">
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={single.visible}
                    onChange={(e) => updateElement(single.id, { visible: e.target.checked })}
                  />
                  <span>Visible</span>
                </label>
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={single.locked}
                    onChange={(e) => updateElement(single.id, { locked: e.target.checked })}
                  />
                  <span>Locked</span>
                </label>
              </div>
            </div>

            {/* Layout & Anchor */}
            <div className="inspector-group">
              <div className="group-title">Layout & Anchor</div>
              <div className="num-grid-2">
                <label className="num-field">
                  <span>X</span>
                  <input
                    type="number"
                    className="text-input mono"
                    value={Math.round(single.x)}
                    onChange={(e) => updateElement(single.id, { x: Number(e.target.value) || 0 })}
                  />
                </label>
                <label className="num-field">
                  <span>Y</span>
                  <input
                    type="number"
                    className="text-input mono"
                    value={Math.round(single.y)}
                    onChange={(e) => updateElement(single.id, { y: Number(e.target.value) || 0 })}
                  />
                </label>
                <label className="num-field">
                  <span>W</span>
                  <input
                    type="number"
                    min={16}
                    className="text-input mono"
                    value={Math.round(single.width)}
                    onChange={(e) =>
                      updateElement(single.id, { width: Math.max(16, Number(e.target.value) || 16) })
                    }
                  />
                </label>
                <label className="num-field">
                  <span>H</span>
                  <input
                    type="number"
                    min={16}
                    className="text-input mono"
                    value={Math.round(single.height)}
                    onChange={(e) =>
                      updateElement(single.id, { height: Math.max(16, Number(e.target.value) || 16) })
                    }
                  />
                </label>
                <label className="num-field">
                  <span>Rot°</span>
                  <input
                    type="number"
                    className="text-input mono"
                    value={single.rotation}
                    onChange={(e) => updateElement(single.id, { rotation: Number(e.target.value) || 0 })}
                  />
                </label>
                <label className="num-field">
                  <span>Z</span>
                  <input
                    type="number"
                    className="text-input mono"
                    value={single.zIndex}
                    onChange={(e) => updateElement(single.id, { zIndex: Number(e.target.value) || 0 })}
                  />
                </label>
              </div>

              <div className="anchor-and-align">
                <div>
                  <div className="sub-label">Anchor ({single.anchor.replace('_', ' ')})</div>
                  <div className="anchor-grid" role="radiogroup" aria-label="Anchor position">
                    {ANCHOR_GRID.flat().map((anchor) => (
                      <button
                        key={anchor}
                        type="button"
                        role="radio"
                        aria-checked={single.anchor === anchor}
                        className={`anchor-cell ${single.anchor === anchor ? 'is-active' : ''}`}
                        title={anchor.replace('_', ' ')}
                        onClick={() => updateElement(single.id, { anchor })}
                      >
                        <span className="anchor-dot" />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="quick-align-col">
                  <div className="sub-label">Center</div>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => alignSelected('centerH')}
                  >
                    <UiIcon name="alignCenterH" size={13} /> Center H
                  </button>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => alignSelected('centerV')}
                  >
                    <UiIcon name="alignCenterV" size={13} /> Center V
                  </button>
                </div>
              </div>
            </div>

            {/* Content & Action */}
            <div className="inspector-group">
              <div className="group-title">Content & Action</div>
              <label className="field-row">
                <span className="field-label">Label</span>
                <input
                  type="text"
                  className="text-input"
                  value={single.label ?? ''}
                  placeholder="Optional text label"
                  onChange={(e) => updateElement(single.id, { label: e.target.value })}
                />
              </label>

              <label className="field-row">
                <span className="field-label">Icon</span>
                <select
                  className="select-input"
                  value={
                    ICON_CHOICES.some((c) => c.value === (single.icon ?? ''))
                      ? (single.icon ?? '')
                      : '__custom'
                  }
                  onChange={(e) => {
                    if (e.target.value !== '__custom') {
                      updateElement(single.id, { icon: e.target.value || undefined });
                    }
                  }}
                >
                  {ICON_CHOICES.map((opt) => (
                    <option key={opt.value || 'none'} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                  {single.icon && !ICON_CHOICES.some((c) => c.value === single.icon) && (
                    <option value="__custom">{single.icon}</option>
                  )}
                </select>
              </label>

              <label className="field-row">
                <span className="field-label">Action</span>
                <select
                  className="select-input"
                  value={single.action ?? 'none'}
                  onChange={(e) =>
                    updateElement(single.id, { action: e.target.value as ButtonAction })
                  }
                >
                  {BUTTON_ACTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Colors & Borders */}
            <div className="inspector-group">
              <div className="group-title">Surface & Border</div>

              <div className="swatch-row">
                {ORE_SWATCHES.map((sw) => (
                  <button
                    key={sw.label}
                    type="button"
                    className="swatch-chip"
                    title={sw.label}
                    style={{
                      background:
                        sw.value === 'transparent'
                          ? 'repeating-conic-gradient(#444 0% 25%, #222 0% 50%) 50% / 8px 8px'
                          : sw.value,
                    }}
                    onClick={() => patchStyle(single.id, { background: sw.value })}
                  />
                ))}
              </div>

              <ColorInputRow
                label="Fill"
                value={single.style.background}
                onChange={(val) => patchStyle(single.id, { background: val })}
              />
              <ColorInputRow
                label="Hover"
                value={single.style.backgroundHover}
                onChange={(val) => patchStyle(single.id, { backgroundHover: val })}
              />
              <ColorInputRow
                label="Border"
                value={single.style.border}
                onChange={(val) => patchStyle(single.id, { border: val })}
              />

              <label className="slider-row">
                <div className="slider-header">
                  <span>Border Width</span>
                  <span className="mono">{single.style.borderWidth}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={16}
                  step={1}
                  value={single.style.borderWidth}
                  onChange={(e) => patchStyle(single.id, { borderWidth: Number(e.target.value) })}
                />
              </label>

              <label className="slider-row">
                <div className="slider-header">
                  <span>Radius</span>
                  <span className="mono">{single.style.radius}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={48}
                  step={1}
                  value={single.style.radius}
                  onChange={(e) => patchStyle(single.id, { radius: Number(e.target.value) })}
                />
              </label>

              <label className="slider-row">
                <div className="slider-header">
                  <span>Opacity</span>
                  <span className="mono">{Math.round((single.style.opacity ?? 1) * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={single.style.opacity ?? 1}
                  onChange={(e) => patchStyle(single.id, { opacity: Number(e.target.value) })}
                />
              </label>
            </div>

            {/* Typography */}
            <div className="inspector-group">
              <div className="group-title">Typography</div>
              <ColorInputRow
                label="Text"
                value={single.style.textColor}
                onChange={(val) => patchStyle(single.id, { textColor: val })}
              />

              <label className="field-row">
                <span className="field-label">Font</span>
                <select
                  className="select-input"
                  value={single.style.fontFamily}
                  onChange={(e) =>
                    patchStyle(single.id, {
                      fontFamily: e.target.value as ElementStyle['fontFamily'],
                    })
                  }
                >
                  <option value="minecraft">Minecraft Seven</option>
                  <option value="minecraft_ten">Minecraft Ten</option>
                  <option value="noto">Noto Sans</option>
                </select>
              </label>

              <label className="slider-row">
                <div className="slider-header">
                  <span>Font Size</span>
                  <span className="mono">{single.style.fontSize}px</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={140}
                  step={1}
                  value={single.style.fontSize}
                  onChange={(e) => patchStyle(single.id, { fontSize: Number(e.target.value) })}
                />
              </label>

              <label className="check-row">
                <input
                  type="checkbox"
                  checked={single.style.textShadow}
                  onChange={(e) => patchStyle(single.id, { textShadow: e.target.checked })}
                />
                <span>Pixel Text Shadow</span>
              </label>
            </div>

            {/* Texture & 9-Slice */}
            <div className="inspector-group">
              <div className="group-title">
                {single.kind === 'player' ? 'Player Skin (64×64 PNG)' : 'Texture & 9-Slice'}
              </div>
              <input
                ref={textureFileRef}
                type="file"
                accept={
                  single.kind === 'player'
                    ? 'image/png'
                    : 'image/png,image/jpeg,image/webp,image/svg+xml'
                }
                hidden
                onChange={(e) => handleTextureUpload(e, single)}
              />

              {single.style.texture ? (
                <div className="texture-preview-card">
                  <img
                    src={single.style.texture}
                    alt={single.kind === 'player' ? 'Player skin' : 'Element texture'}
                    className="texture-thumb mc-pixelated"
                  />
                  <div className="texture-preview-actions">
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => textureFileRef.current?.click()}
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      className="danger-btn"
                      onClick={() => patchStyle(single.id, { texture: undefined, nineSlice: 0 })}
                    >
                      {single.kind === 'player' ? 'Reset Steve' : 'Clear'}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="upload-drop-btn"
                  onClick={() => textureFileRef.current?.click()}
                >
                  <UiIcon name="upload" size={14} />
                  {single.kind === 'player' ? 'Upload Custom Skin (PNG)' : 'Upload Texture (PNG / SVG)'}
                </button>
              )}

              {single.kind !== 'player' && (
                <label className="slider-row">
                  <div className="slider-header">
                    <span>9-Slice Inset</span>
                    <span className="mono">
                      {(single.style.nineSlice ?? 0) > 0 ? `${single.style.nineSlice}px` : 'Stretch'}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={64}
                    step={1}
                    value={single.style.nineSlice ?? 0}
                    onChange={(e) => patchStyle(single.id, { nineSlice: Number(e.target.value) })}
                  />
                </label>
              )}
            </div>
          </div>
        )}

        {tab === 'background' && (
          <div className="inspector-groups">
            <div className="inspector-group">
              <div className="group-title">Backdrop Mode</div>
              <div className="segmented-control">
                {(['panorama', 'image', 'color'] as BackgroundSettings['mode'][]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    className={`seg-btn ${bg.mode === mode ? 'is-active' : ''}`}
                    onClick={() => setBackground({ mode })}
                  >
                    {mode[0].toUpperCase() + mode.slice(1)}
                  </button>
                ))}
              </div>

              <ColorInputRow
                label="Base Color"
                value={bg.color}
                onChange={(val) => setBackground({ color: val })}
              />
            </div>

            {bg.mode === 'panorama' && (
              <div className="inspector-group">
                <div className="group-header-row">
                  <span className="group-title">Panorama Cube Faces</span>
                  {bg.images.some(Boolean) && (
                    <button
                      type="button"
                      className="mini-clear-btn"
                      onClick={() => setBackground({ images: [] })}
                    >
                      Reset default
                    </button>
                  )}
                </div>
                <input
                  ref={multiFaceFileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  hidden
                  onChange={handleBatchFaceUpload}
                />

                <div className="game-panorama-box">
                  <button
                    type="button"
                    className="secondary-btn game-panorama-btn"
                    onClick={() => multiFaceFileRef.current?.click()}
                  >
                    <UiIcon name="upload" size={14} />
                    Load panorama from my game
                  </button>
                  <p className="field-hint">
                    Select <span className="mono">panorama_0.png</span> through{' '}
                    <span className="mono">panorama_5.png</span> from your local install (
                    <span className="mono">data/resource_packs/vanilla/textures/ui/</span>).
                    Files stay in your browser.
                  </p>
                </div>

                <div className="face-grid">
                  {PANORAMA_FACE_LABELS.map((faceLabel, idx) => {
                    const src = bg.images[idx];
                    return (
                      <div key={faceLabel} className="face-slot">
                        <div className="face-slot-thumb">
                          {src ? (
                            <img src={src} alt={faceLabel} />
                          ) : (
                            <span className="face-slot-empty">{idx}</span>
                          )}
                        </div>
                        <div className="face-slot-meta">
                          <span className="face-slot-label">{faceLabel}</span>
                          <div className="face-slot-btns">
                            <label className="mini-upload-label">
                              {src ? 'Change' : 'Upload'}
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                hidden
                                onChange={(e) => handleFaceUpload(e, idx)}
                              />
                            </label>
                            {src && (
                              <button
                                type="button"
                                className="mini-clear-btn"
                                onClick={() => {
                                  const next = [...bg.images];
                                  next[idx] = '';
                                  setBackground({ images: next });
                                }}
                              >
                                Clear
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <label className="slider-row">
                  <div className="slider-header">
                    <span>Rotation Speed</span>
                    <span className="mono">
                      {bg.rotateSpeed <= 0 ? 'Paused' : `${bg.rotateSpeed.toFixed(1)}x`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={8}
                    step={0.2}
                    value={bg.rotateSpeed}
                    onChange={(e) => setBackground({ rotateSpeed: Number(e.target.value) })}
                  />
                </label>
              </div>
            )}

            {bg.mode === 'image' && (
              <div className="inspector-group">
                <div className="group-title">Background Image</div>
                <input
                  ref={singleBgFileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  hidden
                  onChange={handleSingleBgUpload}
                />
                {bg.images[0] ? (
                  <div className="texture-preview-card">
                    <img src={bg.images[0]} alt="Background" className="texture-thumb" />
                    <div className="texture-preview-actions">
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => singleBgFileRef.current?.click()}
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        className="danger-btn"
                        onClick={() => setBackground({ images: [] })}
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="upload-drop-btn"
                    onClick={() => singleBgFileRef.current?.click()}
                  >
                    <UiIcon name="upload" size={14} />
                    Upload Background Image
                  </button>
                )}
              </div>
            )}

            <div className="inspector-group">
              <div className="group-title">Post-Processing</div>
              <label className="slider-row">
                <div className="slider-header">
                  <span>Blur</span>
                  <span className="mono">{bg.blur}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={24}
                  step={1}
                  value={bg.blur}
                  onChange={(e) => setBackground({ blur: Number(e.target.value) })}
                />
              </label>

              <label className="slider-row">
                <div className="slider-header">
                  <span>Dim Overlay</span>
                  <span className="mono">{Math.round((bg.dim ?? 0) * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.9}
                  step={0.02}
                  value={bg.dim ?? 0}
                  onChange={(e) => setBackground({ dim: Number(e.target.value) })}
                />
              </label>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
