import { format } from 'date-fns';
import { ShieldCheck, ShieldX, Lock } from 'lucide-react';
import type { Message } from '@/types/message.types';
import { sanitizeDisplayText } from '@/utils/validators';

interface MessageBubbleProps {
  message: Message;
  isSent: boolean;
}

export function MessageBubble({ message, isSent }: MessageBubbleProps) {
  const time = format(new Date(message.createdAt), 'HH:mm');
  const hasPlaintext = Boolean(message.plaintext);
  const failed = message.decryptionFailed;
  // Sent messages show plaintext (we stored it optimistically)
  const canShow = isSent || hasPlaintext;
  const safeText = message.plaintext ? sanitizeDisplayText(message.plaintext) : '';

  return (
    <div
      className={`flex ${isSent ? 'justify-end' : 'justify-start'} mb-1 animate-slide-up`}
    >
      <div
        className={`
          relative max-w-[72%] rounded-2xl px-3.5 py-2.5 group
          ${isSent
            ? 'bg-bubble-sent rounded-br-sm border border-accent/10'
            : 'bg-bubble-received rounded-bl-sm border border-surface-overlay'
          }
          ${failed ? 'border-danger/30 bg-red-950/30' : ''}
        `}
      >
        {/* Message text */}
        {canShow && !failed ? (
          <p className="text-text-primary text-sm leading-relaxed break-words">
            {safeText}
          </p>
        ) : failed ? (
          <div className="flex items-center gap-2">
            <ShieldX className="w-3.5 h-3.5 text-danger flex-shrink-0" />
            <p className="text-danger/80 text-xs font-mono italic">
              Decryption failed
            </p>
          </div>
        ) : (
          // Received message, not yet decrypted (shouldn't normally show)
          <div className="flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-text-muted flex-shrink-0" />
            <p className="text-text-muted text-xs font-mono italic">Encrypted</p>
          </div>
        )}

        {/* Footer: time + encryption indicator */}
        <div className={`flex items-center gap-1.5 mt-1 ${isSent ? 'justify-end' : 'justify-start'}`}>
          <span className="text-text-muted text-[10px] font-mono">{time}</span>
          {!failed && (
            <ShieldCheck className="w-2.5 h-2.5 text-accent opacity-60" />
          )}
        </div>

        {/* Encrypted payload tooltip (hover) */}
        <div className={`
          absolute hidden group-hover:block z-10 pointer-events-none
          ${isSent ? 'right-0 bottom-full mb-2' : 'left-0 bottom-full mb-2'}
        `}>
          <div className="bg-surface-overlay border border-surface-elevated rounded-lg p-2 shadow-xl w-64">
            <p className="text-[9px] font-mono text-text-muted break-all leading-relaxed">
              🔐 cipher: {message.payload.ciphertext.slice(0, 40)}…
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
