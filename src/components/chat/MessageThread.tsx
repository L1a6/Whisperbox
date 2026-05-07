import { useEffect, useRef } from 'react';
import { MessageBubble } from './MessageBubble';
import { Spinner } from '@/components/ui/Spinner';
import { ShieldCheck } from 'lucide-react';
import type { Message } from '@/types/message.types';

interface MessageThreadProps {
  messages: Message[];
  currentUserId: string;
  isLoading: boolean;
}

export function MessageThread({ messages, currentUserId, isLoading }: MessageThreadProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Spinner size="md" />
          <p className="text-text-muted text-xs font-mono">Decrypting messages…</p>
        </div>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 p-8 text-center">
        <div className="w-12 h-12 rounded-full bg-accent-muted flex items-center justify-center">
          <ShieldCheck className="w-6 h-6 text-accent" />
        </div>
        <p className="text-text-secondary text-sm">No messages yet</p>
        <p className="text-text-muted text-xs font-mono max-w-xs">
          Messages you send are encrypted before leaving your device.
          Only the recipient can decrypt them.
        </p>
      </div>
    );
  }

  // Group messages by date
  const grouped = groupByDate(messages);

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
      {grouped.map(({ date, messages: dayMessages }) => (
        <div key={date}>
          {/* Date separator */}
          <div className="flex items-center gap-3 my-4">
            <div className="flex-1 h-px bg-surface-overlay" />
            <span className="text-text-muted text-[10px] font-mono px-2">{date}</span>
            <div className="flex-1 h-px bg-surface-overlay" />
          </div>

          {dayMessages.map((msg) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              isSent={msg.senderId === currentUserId}
            />
          ))}
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}

function groupByDate(messages: Message[]) {
  const groups: Record<string, Message[]> = {};

  for (const msg of messages) {
    const date = new Date(msg.createdAt);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    let label: string;
    if (isSameDay(date, today)) {
      label = 'Today';
    } else if (isSameDay(date, yesterday)) {
      label = 'Yesterday';
    } else {
      label = date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
      });
    }

    if (!groups[label]) groups[label] = [];
    groups[label].push(msg);
  }

  return Object.entries(groups).map(([date, messages]) => ({ date, messages }));
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}
