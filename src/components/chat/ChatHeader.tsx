import { ArrowLeft, MoreVertical } from 'lucide-react';
import { EncryptedBadge } from '@/components/ui/EncryptedBadge';
import type { UserPublicInfo } from '@/types/auth.types';

interface ChatHeaderProps {
  recipient: UserPublicInfo;
  onBack?: () => void;
}

function getInitials(username: string): string {
  return username.slice(0, 2).toUpperCase();
}

function getAvatarColor(username: string): string {
  const colors = [
    'bg-blue-500/20 text-blue-400',
    'bg-purple-500/20 text-purple-400',
    'bg-pink-500/20 text-pink-400',
    'bg-indigo-500/20 text-indigo-400',
    'bg-teal-500/20 text-teal-400',
  ];
  const index = username.charCodeAt(0) % colors.length;
  return colors[index];
}

export function ChatHeader({ recipient, onBack }: ChatHeaderProps) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 bg-surface-secondary border-b border-surface-overlay">
      {onBack && (
        <button
          onClick={onBack}
          className="md:hidden p-1 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-overlay transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
      )}

      {/* Avatar */}
      <div
        className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-mono font-semibold ${getAvatarColor(recipient.username)}`}
      >
        {getInitials(recipient.username)}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-text-primary text-sm font-semibold font-display truncate">
            {recipient.displayName || recipient.username}
          </span>
          <EncryptedBadge variant="encrypted" size="sm" />
        </div>
        <p className="text-text-muted text-[11px] font-mono mt-0.5">
          @{recipient.username} · End-to-end encrypted
        </p>
      </div>

      <button className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-overlay transition-colors">
        <MoreVertical className="w-4 h-4" />
      </button>
    </div>
  );
}
