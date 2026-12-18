import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../core/types';
import { createPreset } from '../core/presets';
import { useEditorStore } from '../core/store';
import { MenuRenderer } from './MenuRenderer';
import { UiIcon } from './icons';

interface CompareOverlayProps {
  rendererRef: RefObject<HTMLDivElement | null>;
  onClose: () => void;
}

export function CompareOverlay({ rendererRef, onClose }: CompareOverlayProps) {
  const userDesign = useEditorStore((s) => s.design);
  const stockDesign = useMemo(() => createPreset('new_2026'), []);

  const [mode, setMode] = useState<'split' | 'side'>('split');
  const [splitPct, setSplitPct] = useState(50);
  const [dragging, setDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const splitBoxRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState({ width: 960, height: 540 });

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const measure = () => {
      const rect = node.getBoundingClientRect();
      setStageSize({ width: rect.width, height: rect.height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const splitScale = Math.max(
    0.15,
    Math.min((stageSize.width - 56) / DESIGN_WIDTH, (stageSize.height - 88) / DESIGN_HEIGHT),
  );

  const sideScale = Math.max(
    0.12,
    Math.min((stageSize.width - 72) / 2 / DESIGN_WIDTH, (stageSize.height - 110) / DESIGN_HEIGHT),
  );

  const updateSplitFromClientX = (clientX: number) => {
    const rect = splitBoxRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.max(4, Math.min(96, pct)));
  };

  const handleDividerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    setDragging(true);
    updateSplitFromClientX(e.clientX);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleDividerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updateSplitFromClientX(e.clientX);
  };

  const handleDividerUp = () => {
    setDragging(false);
  };

  return (
    <section className="compare-stage" ref={stageRef} aria-label="Before and after comparison">
      <div className="compare-toolbar">
        <div className="compare-heading">
          <UiIcon name="compare" size={15} />
          <span>Before / After Compare</span>
        </div>

        <div className="segmented-control compact">
          <button
            type="button"
            className={`seg-btn ${mode === 'split' ? 'is-active' : ''}`}
            onClick={() => setMode('split')}
          >
            Split Slider
          </button>
          <button
            type="button"
            className={`seg-btn ${mode === 'side' ? 'is-active' : ''}`}
            onClick={() => setMode('side')}
          >
            Side by Side
          </button>
        </div>

        <button type="button" className="secondary-btn" onClick={onClose}>
          <UiIcon name="x" size={14} /> Back to Editor
        </button>
      </div>

      {mode === 'split' ? (
        <div
          ref={splitBoxRef}
          className="compare-split-frame"
          style={{
            width: `${DESIGN_WIDTH * splitScale}px`,
            height: `${DESIGN_HEIGHT * splitScale}px`,
          }}
          onPointerDown={handleDividerDown}
          onPointerMove={handleDividerMove}
          onPointerUp={handleDividerUp}
          onPointerCancel={handleDividerUp}
        >
          <div className="compare-layer-base">
            <MenuRenderer ref={rendererRef} design={userDesign} scale={splitScale} interactive paused />
          </div>

          <div
            className="compare-layer-before"
            style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
          >
            <MenuRenderer design={stockDesign} scale={splitScale} paused />
          </div>

          <span className="compare-pill pill-before">Stock 2026</span>
          <span className="compare-pill pill-after">Your Redesign</span>

          <div className="compare-divider" style={{ left: `${splitPct}%` }}>
            <div className="compare-handle" aria-hidden="true">
              ↔
            </div>
          </div>
        </div>
      ) : (
        <div className="compare-side-grid">
          <div className="compare-side-card">
            <div className="compare-card-head">
              <span className="compare-dot dot-muted" />
              Stock 2026 Menu
            </div>
            <div className="compare-card-frame">
              <MenuRenderer design={stockDesign} scale={sideScale} interactive paused />
            </div>
          </div>

          <div className="compare-side-card">
            <div className="compare-card-head">
              <span className="compare-dot dot-emerald" />
              Your Redesign ({userDesign.name})
            </div>
            <div className="compare-card-frame">
              <MenuRenderer ref={rendererRef} design={userDesign} scale={sideScale} interactive paused />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
