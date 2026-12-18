import { useCallback, useEffect, useRef, useState } from 'react';
import { CanvasStage } from './ui/CanvasStage';
import { CompareOverlay } from './ui/CompareOverlay';
import { LeftPanel } from './ui/LeftPanel';
import { MobilePreview } from './ui/MobilePreview';
import { RightInspector } from './ui/RightInspector';
import { Toast, type ToastState } from './ui/Toast';
import { TopBar } from './ui/TopBar';
import { useKeyboardShortcuts } from './ui/hooks/useKeyboardShortcuts';
import './App.css';

function useIsPhoneViewport() {
  const [isPhone, setIsPhone] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 900 : false,
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 899px)');
    const onChange = () => setIsPhone(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isPhone;
}

export default function App() {
  const rendererRef = useRef<HTMLDivElement>(null);
  const [compareMode, setCompareMode] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const isPhone = useIsPhoneViewport();

  const notify = useCallback((message: string, tone: 'info' | 'error' = 'info') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useKeyboardShortcuts({
    disabled: isPhone,
    onEscape: compareMode ? () => setCompareMode(false) : undefined,
  });

  if (isPhone) {
    return (
      <>
        <MobilePreview rendererRef={rendererRef} onNotify={notify} />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  return (
    <div className="studio-app">
      <TopBar
        rendererRef={rendererRef}
        compareMode={compareMode}
        onToggleCompare={() => setCompareMode((v) => !v)}
        onNotify={notify}
      />

      <div className="studio-workspace">
        {compareMode ? (
          <CompareOverlay
            rendererRef={rendererRef}
            onClose={() => setCompareMode(false)}
          />
        ) : (
          <>
            <LeftPanel />
            <CanvasStage rendererRef={rendererRef} />
            <RightInspector onNotify={notify} />
          </>
        )}
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
