import { useEffect, useState } from 'react';
import { OREUI_HTML_SNIPPET, OREUI_SCRIPT_NAME, OREUI_STYLE_NAME } from '../core/export/oreui';

interface OreUiGuideModalProps {
  open: boolean;
  busy: boolean;
  onExport: () => void;
  onClose: () => void;
}

const LINUX_PATH = '~/.local/share/bedrock-on-linux/games/preview/<version>/data/gui/dist/hbui/';
const WINDOWS_PATH = 'C:\\XboxGames\\Minecraft for Windows\\Content\\data\\gui\\dist\\hbui\\';

export function OreUiGuideModal({ open, busy, onExport, onClose }: OreUiGuideModalProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const copy = (key: string, text: string) => {
    void navigator.clipboard?.writeText(text).then(() => {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1600);
    });
  };

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal-card guide-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="oreui-guide-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="oreui-guide-title" className="modal-title">
          Ore UI Manual Install Guide
        </h2>
        <p className="modal-message">
          Bedrock&apos;s new main menu is hardcoded in Ore UI (<code>data/gui/dist/hbui/</code>), so
          <code>.mcpack</code> resource packs cannot change its layout. Export the Ore UI bundle
          below and place it into your game&apos;s <code>hbui</code> folder:
        </p>

        <ol className="guide-steps">
          <li>
            <strong>Download the Ore UI zip</strong> and extract <code>{OREUI_STYLE_NAME}</code> and{' '}
            <code>{OREUI_SCRIPT_NAME}</code>.
          </li>
          <li>
            <strong>Open your game&apos;s hbui folder:</strong>
            <div className="guide-code-row">
              <span className="guide-tag">Linux (BedrockOnLinux)</span>
              <button type="button" className="guide-copy-btn" onClick={() => copy('linux', LINUX_PATH)}>
                {copiedKey === 'linux' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="guide-code">{LINUX_PATH}</pre>

            <div className="guide-code-row">
              <span className="guide-tag">Windows (GDK / Xbox App)</span>
              <button type="button" className="guide-copy-btn" onClick={() => copy('win', WINDOWS_PATH)}>
                {copiedKey === 'win' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="guide-code">{WINDOWS_PATH}</pre>
          </li>
          <li>
            <strong>Copy both files</strong> into <code>hbui/</code> and back up{' '}
            <code>index.html</code> as <code>index.html.bak</code>.
          </li>
          <li>
            <strong>Edit <code>index.html</code></strong> and paste these two lines right before{' '}
            <code>&lt;/head&gt;</code>:
            <div className="guide-code-row">
              <span className="guide-tag">index.html snippet</span>
              <button
                type="button"
                className="guide-copy-btn"
                onClick={() => copy('snippet', OREUI_HTML_SNIPPET)}
              >
                {copiedKey === 'snippet' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="guide-code">{OREUI_HTML_SNIPPET}</pre>
          </li>
          <li>
            <strong>Launch Minecraft Bedrock.</strong> To uninstall, restore{' '}
            <code>index.html.bak</code>. Game updates overwrite <code>index.html</code>, so re-add
            the two lines after updating.
          </li>
        </ol>

        <div className="modal-actions">
          <button type="button" className="secondary-btn" onClick={onClose}>
            Close
          </button>
          <button type="button" className="primary-btn" disabled={busy} onClick={onExport}>
            {busy ? 'Packaging Ore UI...' : 'Download Ore UI (.zip)'}
          </button>
        </div>
        <p className="export-limit-note" style={{ marginTop: 12 }}>
          Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.
        </p>
      </div>
    </div>
  );
}
