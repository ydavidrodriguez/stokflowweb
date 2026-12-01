import { AlertCircle, X } from 'lucide-react';

interface ErrorBannerProps {
  message: string | null;
  onDismiss?: () => void;
}

export function ErrorBanner({ message, onDismiss }: ErrorBannerProps) {
  if (!message) return null;

  return (
    <div className="error-banner" role="alert">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <AlertCircle size={16} />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button type="button" className="btn btn-sm" onClick={onDismiss} aria-label="Cerrar">
          <X size={14} />
        </button>
      )}
    </div>
  );
}

