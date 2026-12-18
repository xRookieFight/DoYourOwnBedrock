import { useEffect, useRef, useState, type ChangeEvent, type RefObject } from 'react';
import type { MenuDesign } from '../core/types';
import { useEditorStore } from '../core/store';
import { exportApi } from '../core/export';
import { ConfirmModal } from './ConfirmModal';
import { OreUiGuideModal } from './OreUiGuideModal';
import { UiIcon } from './icons';
import { slugifyFilename, triggerDownload } from './utils';

interface TopBarProps {
  rendererRef: RefObject<HTMLDivElement | null>;
  compareMode: boolean;
  onToggleCompare: () => void;
  onNotify: (message: string, tone?: 'info' | 'error') => void;
}

const PRESETS: Array<{ id: MenuDesign['basePreset']; label: string }> = [
  { id: 'new_2026', label: 'New 2026' },
  { id: 'classic', label: 'Classic' },
  { id: 'blank', label: 'Blank' },
];

export function TopBar({
  rendererRef,
  compareMode,
  onToggleCompare,
  onNotify,
}: TopBarProps) {
  const design = useEditorStore((s) => s.design);
  const zoom = useEditorStore((s) => s.zoom);
  const showGrid = useEditorStore((s) => s.showGrid);
  const snap = useEditorStore((s) => s.snap);
  const pastCount = useEditorStore((s) => s.past.length);
  const futureCount = useEditorStore((s) => s.future.length);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const setView = useEditorStore((s) => s.setView);
  const resetToPreset = useEditorStore((s) => s.resetToPreset);
  const loadDesign = useEditorStore((s) => s.loadDesign);

  const [pendingPreset, setPendingPreset] = useState<MenuDesign['basePreset'] | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const menuWrapRef = useRef<HTMLDivElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!exportOpen) return;
    const onPointer = (e: MouseEvent) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExportOpen(false);
    };
    window.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, [exportOpen]);

  const handleConfirmPreset = () => {
    if (!pendingPreset) return;
    resetToPreset(pendingPreset);
    const label = PRESETS.find((p) => p.id === pendingPreset)?.label ?? pendingPreset;
    setPendingPreset(null);
    onNotify(`Loaded ${label} preset`);
  };

  const handleExportPng = async (scale: 1 | 2) => {
    const node = rendererRef.current;
    if (!node) {
      onNotify('Renderer is not ready for PNG export', 'error');
      return;
    }
    setBusyAction(`png-${scale}`);
    try {
      const blob = await exportApi.exportPng(node, scale);
      const base = slugifyFilename(design.name);
      triggerDownload(blob, `${base}-${scale}x.png`);
      onNotify(`Exported ${scale === 2 ? '3840x2160' : '1920x1080'} PNG`);
      setExportOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'PNG export failed';
      onNotify(msg, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportOreUi = async () => {
    setBusyAction('oreui');
    try {
      const blob = await exportApi.exportOreUi(design);
      const base = slugifyFilename(design.name);
      triggerDownload(blob, `${base}-oreui.zip`);
      onNotify('Exported Ore UI bundle (.zip) with install guide');
      setExportOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ore UI export failed';
      onNotify(msg, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveJson = () => {
    try {
      const blob = exportApi.exportJson(design);
      const base = slugifyFilename(design.name);
      triggerDownload(blob, `${base}.json`);
      onNotify('Saved project JSON');
      setExportOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'JSON export failed';
      onNotify(msg, 'error');
    }
  };

  const handleLoadJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusyAction('json-import');
    try {
      const imported = await exportApi.importJson(file);
      loadDesign(imported);
      onNotify(`Loaded ${imported.name || file.name}`);
      setExportOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid project JSON file';
      onNotify(msg, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const stepZoom = (delta: number) => {
    const next = Math.min(2.5, Math.max(0.35, Number((zoom + delta).toFixed(2))));
    setView({ zoom: next });
  };

  return (
    <header className="studio-topbar">
      <div className="topbar-left">
        <div className="brand-mark">
          <span className="brand-cube" aria-hidden="true" />
          <div className="brand-text">
            <span className="brand-title">DoYourOwnBedrock</span>
            <span className="brand-sub">Menu Redesign</span>
          </div>
        </div>

        <div className="topbar-divider" />

        <div className="preset-group" role="group" aria-label="Menu presets">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`preset-pill ${design.basePreset === preset.id ? 'is-current' : ''}`}
              onClick={() => setPendingPreset(preset.id)}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="topbar-center">
        <div className="tool-cluster">
          <button
            type="button"
            className="tool-btn"
            disabled={pastCount === 0}
            onClick={undo}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
          >
            <UiIcon name="undo" size={15} />
          </button>
          <button
            type="button"
            className="tool-btn"
            disabled={futureCount === 0}
            onClick={redo}
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
          >
            <UiIcon name="redo" size={15} />
          </button>
        </div>

        <div className="topbar-divider" />

        <div className="tool-cluster">
          <button
            type="button"
            className={`tool-btn ${showGrid ? 'is-active' : ''}`}
            onClick={() => setView({ showGrid: !showGrid })}
            title="Toggle alignment grid"
            aria-label="Toggle grid"
          >
            <UiIcon name="grid" size={15} />
          </button>

          <select
            className="snap-select mono"
            aria-label="Grid snap size"
            value={snap}
            onChange={(e) => setView({ snap: Number(e.target.value) })}
          >
            <option value={1}>Snap Off</option>
            <option value={8}>8px</option>
            <option value={16}>16px</option>
            <option value={32}>32px</option>
          </select>
        </div>

        <div className="topbar-divider" />

        <div className="tool-cluster">
          <button
            type="button"
            className="tool-btn"
            onClick={() => stepZoom(-0.15)}
            title="Zoom out"
            aria-label="Zoom out"
          >
            <UiIcon name="minus" size={14} />
          </button>
          <button
            type="button"
            className="zoom-readout mono"
            onClick={() => setView({ zoom: 1 })}
            title="Reset zoom to fit"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            className="tool-btn"
            onClick={() => stepZoom(0.15)}
            title="Zoom in"
            aria-label="Zoom in"
          >
            <UiIcon name="plus" size={14} />
          </button>
        </div>
      </div>

      <div className="topbar-right">
        <button
          type="button"
          className={`compare-toggle-btn ${compareMode ? 'is-active' : ''}`}
          onClick={onToggleCompare}
          title="Compare your redesign against the stock 2026 menu"
        >
          <UiIcon name="compare" size={15} />
          <span>{compareMode ? 'Exit Compare' : 'Compare'}</span>
        </button>

        <div className="export-dropdown-wrap" ref={menuWrapRef}>
          <button
            type="button"
            className="primary-btn"
            onClick={() => setExportOpen((v) => !v)}
            aria-expanded={exportOpen}
            aria-haspopup="menu"
          >
            <UiIcon name="download" size={15} />
            <span>Export</span>
          </button>

          {exportOpen && (
            <div className="export-menu" role="menu">
              <div className="export-menu-section">
                <div className="export-menu-label">Image Screenshot</div>
                <button
                  type="button"
                  role="menuitem"
                  className="export-item"
                  disabled={busyAction !== null}
                  onClick={() => handleExportPng(1)}
                >
                  <UiIcon name="download" size={14} />
                  <div>
                    <div className="export-item-title">
                      {busyAction === 'png-1' ? 'Rendering PNG...' : 'PNG (1x)'}
                    </div>
                    <div className="export-item-sub">1920 × 1080 full menu</div>
                  </div>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="export-item"
                  disabled={busyAction !== null}
                  onClick={() => handleExportPng(2)}
                >
                  <UiIcon name="download" size={14} />
                  <div>
                    <div className="export-item-title">
                      {busyAction === 'png-2' ? 'Rendering 4K PNG...' : 'PNG (2x Retina)'}
                    </div>
                    <div className="export-item-sub">3840 × 2160 crisp mockup</div>
                  </div>
                </button>
              </div>

              <div className="export-menu-divider" />

              <div className="export-menu-section">
                <div className="export-menu-label">Ore UI (Manual Install)</div>
                <button
                  type="button"
                  role="menuitem"
                  className="export-item"
                  disabled={busyAction !== null}
                  onClick={handleExportOreUi}
                >
                  <UiIcon name="pack" size={14} />
                  <div>
                    <div className="export-item-title">
                      {busyAction === 'oreui' ? 'Packaging Ore UI...' : 'Export Ore UI (.zip)'}
                    </div>
                    <div className="export-item-sub">doyourownbedrock.js + .css + guide</div>
                  </div>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="export-item"
                  onClick={() => {
                    setExportOpen(false);
                    setGuideOpen(true);
                  }}
                >
                  <UiIcon name="json" size={14} />
                  <div>
                    <div className="export-item-title">Manual Install Guide</div>
                    <div className="export-item-sub">How to place files in hbui/</div>
                  </div>
                </button>
                <p className="export-limit-note">
                  Ore UI is hardcoded in <code>data/gui/dist/hbui/</code>. Place the exported files there and add 2 lines to <code>index.html</code>.
                </p>
              </div>

              <div className="export-menu-divider" />

              <div className="export-menu-section">
                <div className="export-menu-label">Project File</div>
                <button
                  type="button"
                  role="menuitem"
                  className="export-item"
                  disabled={busyAction !== null}
                  onClick={handleSaveJson}
                >
                  <UiIcon name="json" size={14} />
                  <div>
                    <div className="export-item-title">Save JSON</div>
                    <div className="export-item-sub">Back up or share your design</div>
                  </div>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="export-item"
                  disabled={busyAction !== null}
                  onClick={() => jsonInputRef.current?.click()}
                >
                  <UiIcon name="upload" size={14} />
                  <div>
                    <div className="export-item-title">Load JSON</div>
                    <div className="export-item-sub">Import a saved menu file</div>
                  </div>
                </button>
              </div>
            </div>
          )}

          <input
            ref={jsonInputRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={handleLoadJson}
          />
        </div>
      </div>

      <ConfirmModal
        open={pendingPreset !== null}
        title="Switch preset?"
        message="Loading a new preset will replace your current menu layout and background settings. Make sure you exported or saved JSON if you want to keep your current work."
        confirmLabel="Replace Design"
        onConfirm={handleConfirmPreset}
        onCancel={() => setPendingPreset(null)}
      />

      <OreUiGuideModal
        open={guideOpen}
        busy={busyAction === 'oreui'}
        onExport={handleExportOreUi}
        onClose={() => setGuideOpen(false)}
      />
    </header>
  );
}
