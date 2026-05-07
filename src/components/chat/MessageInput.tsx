import { useState, useRef, type KeyboardEvent } from 'react';
import { Send, Lock } from 'lucide-react';
import { Spinner } from '@/components/ui/Spinner';
import { validateMessage } from '@/utils/validators';

interface MessageInputProps {
  onSend: (text: string) => Promise<void>;
  isSending: boolean;
  disabled?: boolean;
  disabledReason?: string;
}

export function MessageInput({
  onSend,
  isSending,
  disabled = false,
  disabledReason,
}: MessageInputProps) {
  const [text, setText] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const validationError = validateMessage(text);
  const canSend = !validationError && !isSending && !disabled;

  const handleSend = async () => {
    const error = validateMessage(text);
    if (error || isSending || disabled) {
      if (error) setInputError(error);
      return;
    }
    const trimmed = text.trim();
    setText('');
    setInputError(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    await onSend(trimmed);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const handleInput = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  };

  return (
    <div className="px-4 py-3 bg-surface-secondary border-t border-surface-overlay">
      {/* Encryption notice */}
      <div className="flex items-center gap-1.5 mb-2">
        <Lock className="w-2.5 h-2.5 text-accent" />
        <span className="text-[10px] font-mono text-text-muted tracking-wide">
          Encrypting with AES-256-GCM + RSA-OAEP before sending
        </span>
      </div>

      <div className="flex items-end gap-2">
        <div className="flex-1 bg-surface-overlay border border-surface-elevated rounded-xl px-3 py-2 focus-within:border-accent/30 transition-colors">
          {disabled ? (
            <p className="text-text-muted text-sm font-mono italic py-1">
              {disabledReason ?? 'Messaging unavailable'}
            </p>
          ) : (
            <textarea
              ref={textareaRef}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (inputError) setInputError(null);
              }}
              onKeyDown={handleKeyDown}
              onInput={handleInput}
              placeholder="Type a message… (Enter to send)"
              rows={1}
              className="w-full bg-transparent text-text-primary text-sm placeholder:text-text-muted resize-none outline-none font-sans leading-relaxed"
              style={{ minHeight: '24px', maxHeight: '120px' }}
            />
          )}
        </div>

        <button
          onClick={() => void handleSend()}
          disabled={!canSend}
          className={`
            flex-shrink-0 w-9 h-9 rounded-xl flex items-center justify-center transition-all
            ${canSend
              ? 'bg-accent text-surface shadow-lg shadow-accent/20 hover:bg-accent-dim active:scale-95'
              : 'bg-surface-overlay text-text-muted cursor-not-allowed'
            }
          `}
        >
          {isSending ? (
            <Spinner size="sm" className="border-surface/50 border-t-surface" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </button>
      </div>

      {inputError && (
        <p className="mt-2 text-danger text-[11px] font-mono">{inputError}</p>
      )}
    </div>
  );
}
