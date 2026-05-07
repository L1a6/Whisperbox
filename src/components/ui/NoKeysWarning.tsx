import { ShieldAlert, X } from 'lucide-react';

interface NoKeysWarningProps {
  onDismiss: () => void;
  onReauthenticate: () => void;
}

export function NoKeysWarning({ onDismiss, onReauthenticate }: NoKeysWarningProps) {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-surface-elevated border border-warning/30 rounded-2xl p-6 max-w-md w-full shadow-2xl animate-slide-up">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-yellow-500/10 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5 text-warning" />
            </div>
            <div>
              <h3 className="text-text-primary font-display font-semibold">Keys Locked</h3>
              <p className="text-text-muted text-xs font-mono mt-0.5">Private key not available</p>
            </div>
          </div>
          <button onClick={onDismiss} className="text-text-muted hover:text-text-primary transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-text-secondary text-sm leading-relaxed mb-4">
          Your private key is wrapped with your password and isn't available in this session.
          <strong className="text-text-primary"> Please log in again to unlock it.</strong>
        </p>

        <p className="text-text-secondary text-sm leading-relaxed mb-6">
          We never store your plaintext private key on the server. Re-authentication is required to unwrap it.
        </p>

        <div className="flex gap-3">
          <button
            onClick={onDismiss}
            className="flex-1 py-2.5 rounded-xl border border-surface-overlay text-text-secondary text-sm font-mono hover:border-text-muted transition-colors"
          >
            Continue without keys
          </button>
          <button
            onClick={onReauthenticate}
            className="flex-1 py-2.5 rounded-xl bg-warning/10 border border-warning/30 text-warning text-sm font-mono hover:bg-warning/20 transition-colors"
          >
            Log in again
          </button>
        </div>
      </div>
    </div>
  );
}
