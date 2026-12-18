import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import { DESIGN_HEIGHT, DESIGN_WIDTH, type MenuElement } from '../core/types';
import { useEditorStore } from '../core/store';
import { MenuRenderer } from './MenuRenderer';
import { snapValue } from './utils';

type ResizeDir = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface DragSession {
  mode: 'move' | 'resize' | 'marquee' | 'spin3d';
  startClientX: number;
  startClientY: number;
  startDesignX: number;
  startDesignY: number;
  resizeDir?: ResizeDir;
  resizeId?: string;
  spinId?: string;
  spinStartYaw?: number;
  initialRects: Record<string, { x: number; y: number; width: number; height: number }>;
  moved: boolean;
  additive: boolean;
}

interface GuideLines {
  x?: number;
  y?: number;
}

interface MarqueeBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

const HANDLES: ResizeDir[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
const MIN_SIZE = 24;
const SMART_SNAP_THRESHOLD = 6;

export interface CanvasStageProps {
  rendererRef: RefObject<HTMLDivElement | null>;
}

export function CanvasStage({ rendererRef }: CanvasStageProps) {
  const design = useEditorStore((s) => s.design);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const zoom = useEditorStore((s) => s.zoom);
  const showGrid = useEditorStore((s) => s.showGrid);
  const snap = useEditorStore((s) => s.snap);
  const select = useEditorStore((s) => s.select);
  const updateElement = useEditorStore((s) => s.updateElement);
  const beginTransaction = useEditorStore((s) => s.beginTransaction);
  const setView = useEditorStore((s) => s.setView);

  const viewportRef = useRef<HTMLDivElement>(null);
  const artboardRef = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState(0.5);
  const [guides, setGuides] = useState<GuideLines>({});
  const [marquee, setMarquee] = useState<MarqueeBox | null>(null);
  const [hudLabel, setHudLabel] = useState<string | null>(null);
  const [playerYaws, setPlayerYaws] = useState<Record<string, number>>({});
  const dragRef = useRef<DragSession | null>(null);

  useEffect(() => {
    const node = viewportRef.current;
    if (!node) return;

    const measure = () => {
      const rect = node.getBoundingClientRect();
      const padX = 48;
      const padY = 56;
      const availW = Math.max(240, rect.width - padX);
      const availH = Math.max(135, rect.height - padY);
      const next = Math.min(availW / DESIGN_WIDTH, availH / DESIGN_HEIGHT);
      setFitScale(Math.max(0.15, next));
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const effectiveScale = fitScale * Math.max(0.25, Math.min(3, zoom));
  const scaledWidth = DESIGN_WIDTH * effectiveScale;
  const scaledHeight = DESIGN_HEIGHT * effectiveScale;

  const clientToDesign = (clientX: number, clientY: number) => {
    const rect = artboardRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left) / effectiveScale,
      y: (clientY - rect.top) / effectiveScale,
    };
  };

  const handleWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    const nextZoom = Math.min(2.5, Math.max(0.35, Number((zoom * factor).toFixed(2))));
    setView({ zoom: nextZoom });
  };

  const handleStagePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if (e.target !== e.currentTarget && !(e.target as HTMLElement).dataset.canvasEmpty) {
      return;
    }

    const pt = clientToDesign(e.clientX, e.clientY);
    const additive = e.shiftKey || e.ctrlKey || e.metaKey;
    if (!additive) {
      select([]);
    }

    dragRef.current = {
      mode: 'marquee',
      startClientX: e.clientX,
      startClientY: e.clientY,
      startDesignX: pt.x,
      startDesignY: pt.y,
      initialRects: {},
      moved: false,
      additive,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleElementPointerDown = (e: ReactPointerEvent<HTMLDivElement>, el: MenuElement) => {
    if (e.button !== 0) return;
    e.stopPropagation();

    const additive = e.shiftKey || e.ctrlKey || e.metaKey;
    const alreadySelected = selectedIds.includes(el.id);

    let nextSelected: string[];
    if (additive) {
      select([el.id], true);
      nextSelected = alreadySelected
        ? selectedIds.filter((id) => id !== el.id)
        : [...selectedIds, el.id];
    } else if (alreadySelected) {
      nextSelected = selectedIds;
    } else {
      select([el.id], false);
      nextSelected = [el.id];
    }

    if (el.locked) return;

    const movableIds = nextSelected.filter((id) => {
      const target = design.elements.find((item) => item.id === id);
      return target && !target.locked;
    });
    if (movableIds.length === 0) return;

    const initialRects: DragSession['initialRects'] = {};
    for (const id of movableIds) {
      const target = design.elements.find((item) => item.id === id);
      if (target) {
        initialRects[id] = {
          x: target.x,
          y: target.y,
          width: target.width,
          height: target.height,
        };
      }
    }

    const pt = clientToDesign(e.clientX, e.clientY);
    dragRef.current = {
      mode: 'move',
      startClientX: e.clientX,
      startClientY: e.clientY,
      startDesignX: pt.x,
      startDesignY: pt.y,
      initialRects,
      moved: false,
      additive,
    };

    artboardRef.current?.setPointerCapture(e.pointerId);
  };

  const handleResizePointerDown = (
    e: ReactPointerEvent<HTMLDivElement>,
    el: MenuElement,
    dir: ResizeDir,
  ) => {
    if (e.button !== 0 || el.locked) return;
    e.stopPropagation();

    const pt = clientToDesign(e.clientX, e.clientY);
    dragRef.current = {
      mode: 'resize',
      startClientX: e.clientX,
      startClientY: e.clientY,
      startDesignX: pt.x,
      startDesignY: pt.y,
      resizeDir: dir,
      resizeId: el.id,
      initialRects: {
        [el.id]: { x: el.x, y: el.y, width: el.width, height: el.height },
      },
      moved: false,
      additive: false,
    };

    artboardRef.current?.setPointerCapture(e.pointerId);
  };

  const handleSpinPointerDown = (e: ReactPointerEvent<HTMLButtonElement>, el: MenuElement) => {
    if (e.button !== 0) return;
    e.stopPropagation();

    dragRef.current = {
      mode: 'spin3d',
      startClientX: e.clientX,
      startClientY: e.clientY,
      startDesignX: 0,
      startDesignY: 0,
      spinId: el.id,
      spinStartYaw: playerYaws[el.id] ?? 0,
      initialRects: {},
      moved: false,
      additive: false,
    };

    artboardRef.current?.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const session = dragRef.current;
    if (!session) return;

    if (session.mode === 'spin3d' && session.spinId) {
      const nextYaw = (session.spinStartYaw ?? 0) + (e.clientX - session.startClientX) * 0.014;
      setPlayerYaws((prev) => ({ ...prev, [session.spinId!]: nextYaw }));
      const deg = Math.round(((nextYaw * 180) / Math.PI) % 360);
      setHudLabel(`3D Spin ${deg}°`);
      return;
    }

    const dx = (e.clientX - session.startClientX) / effectiveScale;
    const dy = (e.clientY - session.startClientY) / effectiveScale;

    if (!session.moved && Math.hypot(e.clientX - session.startClientX, e.clientY - session.startClientY) < 3) {
      return;
    }

    if (!session.moved) {
      session.moved = true;
      if (session.mode === 'move' || session.mode === 'resize') {
        beginTransaction();
      }
    }

    const bypassSnap = e.altKey;
    const activeSnap = bypassSnap ? 1 : snap;

    if (session.mode === 'marquee') {
      const pt = clientToDesign(e.clientX, e.clientY);
      const x = Math.min(session.startDesignX, pt.x);
      const y = Math.min(session.startDesignY, pt.y);
      const width = Math.abs(pt.x - session.startDesignX);
      const height = Math.abs(pt.y - session.startDesignY);
      setMarquee({ x, y, width, height });
      return;
    }

    if (session.mode === 'move') {
      const ids = Object.keys(session.initialRects);
      const nextGuides: GuideLines = {};

      if (ids.length === 1) {
        const id = ids[0];
        const init = session.initialRects[id];
        let nextX = snapValue(init.x + dx, activeSnap);
        let nextY = snapValue(init.y + dy, activeSnap);

        if (!bypassSnap) {
          const centerX = nextX + init.width / 2;
          const centerY = nextY + init.height / 2;

          if (Math.abs(centerX - DESIGN_WIDTH / 2) <= SMART_SNAP_THRESHOLD) {
            nextX = Math.round(DESIGN_WIDTH / 2 - init.width / 2);
            nextGuides.x = DESIGN_WIDTH / 2;
          } else if (Math.abs(nextX) <= SMART_SNAP_THRESHOLD) {
            nextX = 0;
            nextGuides.x = 0;
          } else if (Math.abs(nextX + init.width - DESIGN_WIDTH) <= SMART_SNAP_THRESHOLD) {
            nextX = DESIGN_WIDTH - init.width;
            nextGuides.x = DESIGN_WIDTH;
          }

          if (Math.abs(centerY - DESIGN_HEIGHT / 2) <= SMART_SNAP_THRESHOLD) {
            nextY = Math.round(DESIGN_HEIGHT / 2 - init.height / 2);
            nextGuides.y = DESIGN_HEIGHT / 2;
          } else if (Math.abs(nextY) <= SMART_SNAP_THRESHOLD) {
            nextY = 0;
            nextGuides.y = 0;
          } else if (Math.abs(nextY + init.height - DESIGN_HEIGHT) <= SMART_SNAP_THRESHOLD) {
            nextY = DESIGN_HEIGHT - init.height;
            nextGuides.y = DESIGN_HEIGHT;
          }
        }

        updateElement(id, { x: nextX, y: nextY });
        setGuides(nextGuides);
        setHudLabel(`X ${nextX}  Y ${nextY}`);
      } else {
        const snappedDx = snapValue(dx, activeSnap);
        const snappedDy = snapValue(dy, activeSnap);
        for (const id of ids) {
          const init = session.initialRects[id];
          updateElement(id, {
            x: Math.round(init.x + snappedDx),
            y: Math.round(init.y + snappedDy),
          });
        }
        setGuides({});
        setHudLabel(`ΔX ${snappedDx}  ΔY ${snappedDy}`);
      }
      return;
    }

    if (session.mode === 'resize' && session.resizeId && session.resizeDir) {
      const id = session.resizeId;
      const init = session.initialRects[id];
      const dir = session.resizeDir;

      let left = init.x;
      let top = init.y;
      let right = init.x + init.width;
      let bottom = init.y + init.height;

      if (dir.includes('w')) {
        left = Math.min(right - MIN_SIZE, snapValue(init.x + dx, activeSnap));
      }
      if (dir.includes('e')) {
        right = Math.max(left + MIN_SIZE, snapValue(init.x + init.width + dx, activeSnap));
      }
      if (dir.includes('n')) {
        top = Math.min(bottom - MIN_SIZE, snapValue(init.y + dy, activeSnap));
      }
      if (dir.includes('s')) {
        bottom = Math.max(top + MIN_SIZE, snapValue(init.y + init.height + dy, activeSnap));
      }

      const width = Math.max(MIN_SIZE, Math.round(right - left));
      const height = Math.max(MIN_SIZE, Math.round(bottom - top));
      updateElement(id, {
        x: Math.round(left),
        y: Math.round(top),
        width,
        height,
      });
      setHudLabel(`${width} × ${height}`);
    }
  };

  const handlePointerUp = () => {
    const session = dragRef.current;
    if (!session) return;

    if (session.mode === 'marquee' && marquee && (marquee.width > 4 || marquee.height > 4)) {
      const hitIds = design.elements
        .filter((el) => {
          if (!el.visible) return false;
          const overlaps =
            el.x < marquee.x + marquee.width &&
            el.x + el.width > marquee.x &&
            el.y < marquee.y + marquee.height &&
            el.y + el.height > marquee.y;
          return overlaps;
        })
        .map((el) => el.id);

      if (hitIds.length > 0) {
        select(hitIds, session.additive);
      }
    }

    dragRef.current = null;
    setGuides({});
    setMarquee(null);
    setHudLabel(null);
  };

  const sortedVisible = [...design.elements]
    .filter((el) => el.visible)
    .sort((a, b) => a.zIndex - b.zIndex);

  const gridSpacing = snap >= 8 ? snap : 40;
  const scaledGrid = gridSpacing * effectiveScale;

  return (
    <section
      ref={viewportRef}
      className="canvas-viewport"
      onWheel={handleWheel}
      onPointerDown={handleStagePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      aria-label="Menu design canvas"
    >
      <div
        ref={artboardRef}
        className="canvas-artboard"
        style={{ width: `${scaledWidth}px`, height: `${scaledHeight}px` }}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {/* Exported 1920x1080 design surface, strictly free of editor chrome */}
        <MenuRenderer
          ref={rendererRef}
          design={design}
          scale={effectiveScale}
          playerYawMap={playerYaws}
        />

        {/* Interactive editor overlay */}
        <div
          className="canvas-overlay"
          data-canvas-empty="true"
          onPointerDown={handleStagePointerDown}
        >
          {showGrid && (
            <div
              className="canvas-grid"
              style={{
                backgroundSize: `${scaledGrid}px ${scaledGrid}px`,
              }}
            >
              <div className="canvas-axis-x" />
              <div className="canvas-axis-y" />
            </div>
          )}

          {guides.x !== undefined && (
            <div
              className="canvas-guide-v"
              style={{ left: `${guides.x * effectiveScale}px` }}
            />
          )}
          {guides.y !== undefined && (
            <div
              className="canvas-guide-h"
              style={{ top: `${guides.y * effectiveScale}px` }}
            />
          )}

          {sortedVisible.map((el) => {
            const isSelected = selectedIds.includes(el.id);
            const showHandles = isSelected && selectedIds.length === 1 && !el.locked;

            return (
              <div
                key={el.id}
                className={`canvas-hit ${isSelected ? 'is-selected' : ''} ${el.locked ? 'is-locked' : ''}`}
                style={{
                  left: `${el.x * effectiveScale}px`,
                  top: `${el.y * effectiveScale}px`,
                  width: `${el.width * effectiveScale}px`,
                  height: `${el.height * effectiveScale}px`,
                  zIndex: isSelected ? 1000 + el.zIndex : el.zIndex,
                  transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                }}
                onPointerDown={(e) => handleElementPointerDown(e, el)}
              >
                {isSelected && (
                  <span className="canvas-el-tag">
                    {el.name}
                    {el.locked ? ' (locked)' : ''}
                  </span>
                )}

                {showHandles &&
                  HANDLES.map((dir) => (
                    <div
                      key={dir}
                      className={`resize-handle handle-${dir}`}
                      onPointerDown={(e) => handleResizePointerDown(e, el, dir)}
                    />
                  ))}

                {isSelected && selectedIds.length === 1 && el.kind === 'player' && (
                  <button
                    type="button"
                    className="player-spin-handle"
                    title="Drag left or right to rotate 3D character. Double click to reset."
                    onPointerDown={(e) => handleSpinPointerDown(e, el)}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      setPlayerYaws((prev) => ({ ...prev, [el.id]: 0 }));
                    }}
                  >
                    ↻ Spin 3D
                  </button>
                )}
              </div>
            );
          })}

          {marquee && (
            <div
              className="canvas-marquee"
              style={{
                left: `${marquee.x * effectiveScale}px`,
                top: `${marquee.y * effectiveScale}px`,
                width: `${marquee.width * effectiveScale}px`,
                height: `${marquee.height * effectiveScale}px`,
              }}
            />
          )}

          {hudLabel && <div className="canvas-hud">{hudLabel}</div>}
        </div>
      </div>

      <div className="canvas-footer-bar">
        <span>1920 × 1080</span>
        <span className="canvas-footer-sep">·</span>
        <span>Snap {snap > 1 ? `${snap}px` : 'Off'}</span>
        <span className="canvas-footer-sep">·</span>
        <span>{selectedIds.length} selected</span>
        <span className="canvas-footer-hint">
          Hold Alt to bypass snap · Shift+Click multi-select · Arrows nudge
        </span>
      </div>
    </section>
  );
}
