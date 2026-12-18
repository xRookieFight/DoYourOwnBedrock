import { useEffect } from 'react';
import { useEditorStore } from '../../core/store';

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable;
}

export function useKeyboardShortcuts(options: {
  disabled?: boolean;
  onEscape?: () => void;
}) {
  const { disabled = false, onEscape } = options;

  useEffect(() => {
    if (disabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return;

      const store = useEditorStore.getState();
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (mod && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          store.redo();
        } else {
          store.undo();
        }
        return;
      }

      if (mod && key === 'y') {
        e.preventDefault();
        store.redo();
        return;
      }

      if (mod && key === 'd') {
        e.preventDefault();
        if (store.selectedIds.length > 0) {
          store.duplicateElements(store.selectedIds);
        }
        return;
      }

      if (mod && key === 'a') {
        e.preventDefault();
        const selectable = store.design.elements
          .filter((el) => el.visible && !el.locked)
          .map((el) => el.id);
        store.select(selectable);
        return;
      }

      if (e.key === 'Escape') {
        if (onEscape) {
          onEscape();
        } else {
          store.select([]);
        }
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        const deletable = store.design.elements
          .filter((el) => store.selectedIds.includes(el.id) && !el.locked)
          .map((el) => el.id);
        if (deletable.length > 0) {
          e.preventDefault();
          store.removeElements(deletable);
        }
        return;
      }

      if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight'
      ) {
        const movable = store.design.elements.filter(
          (el) => store.selectedIds.includes(el.id) && !el.locked,
        );
        if (movable.length === 0) return;

        e.preventDefault();
        if (!e.repeat) {
          store.beginTransaction();
        }
        const step = e.shiftKey ? Math.max(10, store.snap || 10) : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;

        for (const el of movable) {
          store.updateElement(el.id, {
            x: Math.round(el.x + dx),
            y: Math.round(el.y + dy),
          });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [disabled, onEscape]);
}
