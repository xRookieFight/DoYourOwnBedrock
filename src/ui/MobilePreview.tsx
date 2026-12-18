import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { DESIGN_HEIGHT, DESIGN_WIDTH, type MenuDesign } from '../core/types';
import { createPreset } from '../core/presets';
import { useEditorStore } from '../core/store';
import { exportApi } from '../core/export';
import { MenuRenderer } from './MenuRenderer';
import { UiIcon } from './icons';
import { slugifyFilename, triggerDownload } from './utils';

interface MobilePreviewProps {
  rendererRef: RefObject<HTMLDivElement | null>;
  onNotify: (message: string, tone?: 'info' | 'error') => void;
}

export function MobilePreview({ rendererRef, onNotify }: MobilePreviewProps) {
  const design = useEditorStore((s) => s.design);
  const resetToPreset = useEditorStore((s) => s.resetToPreset);
  const stockDesign = useMemo(() => createPreset('new_2026'), []);

  const [showStock, setShowStock] = useState(false);
  const [busy, setBusy] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.18);

  useEffect(() => {
    const node = wrapRef.current;
    if (!node) return;
    const measure = () => {
      const rect = node.getBoundingClientRect();
      const s = Math.max(0.12, Math.min(rect.width / DESIGN_WIDTH, 420 / DESIGN_HEIGHT));
      setScale(s);
    };
    measure();
    const obs = new ResizeObserver(measure);
    obs.observe(node);
    return () => obs.disconnect();
  }, []);

  const handlePng = async () => {
    if (!rendererRef.current) return;
    setBusy(true);
    try {
      const blob = await exportApi.exportPng(rendererRef.current, 1);
      triggerDownload(blob, `${slugifyFilename(design.name)}-1x.png`);
      onNotify('Exported 1920x1080 PNG');
    } catch {
      onNotify('PNG export failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleOreUi = async () => {
    setBusy(true);
    try {
      const blob = await exportApi.exportOreUi(design);
      triggerDownload(blob, `${slugifyFilename(design.name)}-oreui.zip`);
      onNotify('Exported Ore UI (.zip)');
    } catch {
      onNotify('Ore UI export failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const presets: Array<{ id: MenuDesign['basePreset']; label: string }> = [
    { id: 'new_2026', label: 'New 2026' },
    { id: 'classic', label: 'Classic' },
    { id: 'blank', label: 'Blank' },
  ];

  return (
    <div className="mobile-shell">
      <header className="mobile-header">
        <div className="brand-mark">
          <span className="brand-cube" aria-hidden="true" />
          <div className="brand-text">
            <span className="brand-title">DoYourOwnBedrock</span>
            <span className="brand-sub">Read-Only Preview</span>
          </div>
        </div>
      </header>

      <main className="mobile-body">
        <div className="mobile-notice">
          Open on a desktop screen (1024px or wider) to use the full drag and drop menu editor.
        </div>

        <div className="mobile-stage-wrap" ref={wrapRef}>
          <div className="mobile-preview-frame">
            <MenuRenderer
              ref={rendererRef}
              design={showStock ? stockDesign : design}
              scale={scale}
              interactive
            />
          </div>
        </div>

        <div className="mobile-controls">
          <div className="segmented-control">
            <button
              type="button"
              className={`seg-btn ${!showStock ? 'is-active' : ''}`}
              onClick={() => setShowStock(false)}
            >
              Current Design
            </button>
            <button
              type="button"
              className={`seg-btn ${showStock ? 'is-active' : ''}`}
              onClick={() => setShowStock(true)}
            >
              Stock 2026
            </button>
          </div>

          <div className="mobile-preset-row">
            {presets.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`preset-pill ${design.basePreset === p.id ? 'is-current' : ''}`}
                onClick={() => {
                  resetToPreset(p.id);
                  setShowStock(false);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="mobile-export-row">
            <button type="button" className="primary-btn" disabled={busy} onClick={handlePng}>
              <UiIcon name="download" size={14} /> PNG
            </button>
            <button type="button" className="secondary-btn" disabled={busy} onClick={handleOreUi}>
              <UiIcon name="pack" size={14} /> Ore UI (.zip)
            </button>
          </div>

          <p className="export-limit-note">
            Ore UI is hardcoded in <code>data/gui/dist/hbui/</code>. Extract the zip on PC and follow INSTALL.txt.
          </p>
        </div>
      </main>
    </div>
  );
}
