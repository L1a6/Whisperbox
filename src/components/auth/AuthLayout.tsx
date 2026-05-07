import type { ReactNode } from 'react';
import { ShieldCheck } from 'lucide-react';

interface AuthLayoutProps {
  children: ReactNode;
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-surface bg-grid-pattern bg-grid flex flex-col items-center justify-center p-4">
      {/* Ambient glow */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-accent/5 blur-[120px] rounded-full pointer-events-none" />

      {/* Brand header */}
      <div className="mb-8 text-center animate-fade-in">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-accent-muted border border-accent/20 mb-4 animate-pulse-glow">
          <ShieldCheck className="w-7 h-7 text-accent" />
        </div>
        <h1 className="text-2xl font-display font-bold text-text-primary tracking-tight">
          WhisperBox
        </h1>
        <p className="text-text-muted text-xs font-mono mt-1 tracking-wider uppercase">
          End-to-end encrypted
        </p>
      </div>

      {/* Card */}
      <div className="w-full max-w-sm bg-surface-secondary border border-surface-overlay rounded-2xl p-6 shadow-2xl animate-slide-up">
        {children}
      </div>

      {/* Footer */}
      <p className="mt-6 text-text-muted text-[11px] font-mono text-center">
        Messages are encrypted before leaving your device.
        <br />
        The server never sees your plaintext.
      </p>
    </div>
  );
}
