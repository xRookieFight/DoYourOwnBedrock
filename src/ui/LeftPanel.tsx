import { useRef, type ChangeEvent } from 'react';
import { useEditorStore } from '../core/store';
import { ElementKindIcon, UiIcon } from './icons';
import { ELEMENT_KINDS, fileToDataUrl } from './utils';

export function LeftPanel() {
  const elements = useEditorStore((s) => s.design.elements);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const addElement = useEditorStore((s) => s.addElement);
  const select = useEditorStore((s) => s.select);
  const updateElement = useEditorStore((s) => s.updateElement);
  const removeElements = useEditorStore((s) => s.removeElements);
  const reorder = useEditorStore((s) => s.reorder);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const handleUploadLogo = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      const id = addElement('logo');
      updateElement(id, {
        name: file.name.replace(/\.[^.]+$/, '') || 'Logo',
        x: 420,
        y: 72,
        width: 1080,
        height: 210,
        style: { texture: dataUrl },
      });
    } catch {
      // Ignore unreadable image selections.
    }
  };

  const layers = [...elements].sort((a, b) => b.zIndex - a.zIndex);

  return (
    <aside className="studio-left-panel" aria-label="Elements and layers">
      <div className="panel-section">
        <div className="panel-header">
          <span className="panel-title">Add Element</span>
        </div>
        <div className="palette-grid">
          {ELEMENT_KINDS.map((item) => (
            <button
              key={item.kind}
              type="button"
              className="palette-btn"
              onClick={() => addElement(item.kind)}
              title={`Add ${item.label} (${item.short})`}
            >
              <span className="palette-btn-icon">
                <ElementKindIcon kind={item.kind} size={15} />
              </span>
              <span className="palette-btn-label">{item.label}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="upload-drop-btn"
          style={{ marginTop: 8 }}
          onClick={() => logoInputRef.current?.click()}
          title="Pick any PNG, SVG or JPG logo from your files"
        >
          <UiIcon name="upload" size={14} />
          <span>Upload Logo Image</span>
        </button>
        <input
          ref={logoInputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={handleUploadLogo}
        />
      </div>

      <div className="panel-section panel-layers-section">
        <div className="panel-header">
          <span className="panel-title">
            <UiIcon name="layers" size={14} />
            Layers
          </span>
          <span className="panel-badge">{elements.length}</span>
        </div>

        <div className="layers-list" role="listbox" aria-label="Layer stack" aria-multiselectable="true">
          {layers.length === 0 ? (
            <div className="panel-empty">
              No elements yet. Add one from the palette above or switch to a preset.
            </div>
          ) : (
            layers.map((el, idx) => {
              const isSelected = selectedIds.includes(el.id);
              const isTop = idx === 0;
              const isBottom = idx === layers.length - 1;

              return (
                <div
                  key={el.id}
                  role="option"
                  aria-selected={isSelected}
                  className={`layer-row ${isSelected ? 'is-selected' : ''} ${!el.visible ? 'is-hidden' : ''}`}
                  onClick={(e) => select([el.id], e.shiftKey || e.ctrlKey || e.metaKey)}
                >
                  <span className="layer-kind-icon" title={el.kind}>
                    <ElementKindIcon kind={el.kind} size={14} />
                  </span>

                  <div className="layer-meta">
                    <span className="layer-name">{el.name}</span>
                    {el.label && el.label !== el.name && (
                      <span className="layer-sub">{el.label}</span>
                    )}
                  </div>

                  <div className="layer-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="icon-mini-btn"
                      disabled={isTop}
                      onClick={() => reorder(el.id, 'up')}
                      title="Bring forward"
                      aria-label={`Bring ${el.name} forward`}
                    >
                      <UiIcon name="chevronUp" size={13} />
                    </button>
                    <button
                      type="button"
                      className="icon-mini-btn"
                      disabled={isBottom}
                      onClick={() => reorder(el.id, 'down')}
                      title="Send backward"
                      aria-label={`Send ${el.name} backward`}
                    >
                      <UiIcon name="chevronDown" size={13} />
                    </button>
                    <button
                      type="button"
                      className={`icon-mini-btn ${!el.visible ? 'is-active-warn' : ''}`}
                      onClick={() => updateElement(el.id, { visible: !el.visible })}
                      title={el.visible ? 'Hide layer' : 'Show layer'}
                      aria-label={el.visible ? `Hide ${el.name}` : `Show ${el.name}`}
                    >
                      <UiIcon name={el.visible ? 'eye' : 'eyeOff'} size={13} />
                    </button>
                    <button
                      type="button"
                      className={`icon-mini-btn ${el.locked ? 'is-active-warn' : ''}`}
                      onClick={() => updateElement(el.id, { locked: !el.locked })}
                      title={el.locked ? 'Unlock layer' : 'Lock layer'}
                      aria-label={el.locked ? `Unlock ${el.name}` : `Lock ${el.name}`}
                    >
                      <UiIcon name={el.locked ? 'lock' : 'unlock'} size={13} />
                    </button>
                    <button
                      type="button"
                      className="icon-mini-btn icon-mini-danger"
                      onClick={() => removeElements([el.id])}
                      title="Delete layer"
                      aria-label={`Delete ${el.name}`}
                    >
                      <UiIcon name="trash" size={13} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <p className="field-hint" style={{ padding: '8px 12px 10px', opacity: 0.72, fontSize: 10 }}>
        Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.
      </p>
    </aside>
  );
}
