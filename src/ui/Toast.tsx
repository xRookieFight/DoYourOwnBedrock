export interface ToastState {
  id: number;
  message: string;
  tone: 'info' | 'error';
}

export function Toast({ toast, onDismiss }: { toast: ToastState | null; onDismiss: () => void }) {
  if (!toast) return null;
  return (
    <div
      className={`studio-toast ${toast.tone === 'error' ? 'is-error' : ''}`}
      role="status"
      aria-live="polite"
      onClick={onDismiss}
    >
      <span className="toast-dot" aria-hidden="true" />
      <span>{toast.message}</span>
    </div>
  );
}
