import { useState, useEffect } from 'react';
import { Search, LogOut, ShieldCheck, Plus, X } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { searchUsers } from '@/api/users.api';
import { getConversations } from '@/api/messages.api';
import { Spinner } from '@/components/ui/Spinner';
import type { UserPublicInfo } from '@/types/auth.types';
import type { ConversationSummary } from '@/types/message.types';

interface SidebarProps {
  activeUserId: string | null;
  onSelectUser: (user: UserPublicInfo) => void;
  className?: string;
}

function getInitials(username: string): string {
  return username.slice(0, 2).toUpperCase();
}

const avatarColors = [
  'bg-blue-500/20 text-blue-400',
  'bg-purple-500/20 text-purple-400',
  'bg-pink-500/20 text-pink-400',
  'bg-indigo-500/20 text-indigo-400',
  'bg-teal-500/20 text-teal-400',
  'bg-orange-500/20 text-orange-400',
];

function getAvatarColor(username: string): string {
  return avatarColors[username.charCodeAt(0) % avatarColors.length];
}

export function Sidebar({ activeUserId, onSelectUser, className = '' }: SidebarProps) {
  const { user, logout } = useAuthStore();
  const [conversations, setConversations] = useState<UserPublicInfo[]>([]);
  const [searchResults, setSearchResults] = useState<UserPublicInfo[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [showNewChat, setShowNewChat] = useState(false);

  useEffect(() => {
    const loadConversations = async () => {
      try {
        const all = await getConversations();
        setConversations(all.map(mapConversationToUser));
      } catch {
        console.error('Failed to load conversations');
      } finally {
        setIsLoading(false);
      }
    };
    void loadConversations();
  }, []);

  useEffect(() => {
    if (!showNewChat) return;
    if (search.trim().length === 0) {
      setSearchResults([]);
      return;
    }

    const runSearch = async () => {
      setIsSearching(true);
      try {
        const results = await searchUsers(search.trim());
        setSearchResults(results.filter((result) => result.id !== user?.id));
      } catch {
        console.error('Failed to search users');
      } finally {
        setIsSearching(false);
      }
    };

    void runSearch();
  }, [search, showNewChat, user?.id]);

  const filtered = showNewChat
    ? searchResults
    : conversations.filter((u) =>
        u.username.toLowerCase().includes(search.toLowerCase()) ||
        u.displayName.toLowerCase().includes(search.toLowerCase()),
      );

  return (
    <div className={`flex flex-col bg-surface-secondary border-r border-surface-overlay ${className}`}>
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-surface-overlay">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-accent" />
            <span className="font-display font-bold text-text-primary text-base">WhisperBox</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setShowNewChat(!showNewChat)}
              className="p-1.5 rounded-lg text-text-muted hover:text-accent hover:bg-accent-muted transition-colors"
              title="New conversation"
            >
              {showNewChat ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            </button>
            <button
              onClick={logout}
              className="p-1.5 rounded-lg text-text-muted hover:text-danger hover:bg-red-500/10 transition-colors"
              title="Log out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={showNewChat ? 'Search users…' : 'Search conversations…'}
            className="w-full bg-surface-overlay border border-transparent focus:border-accent/30 rounded-lg pl-8 pr-3 py-2 text-sm text-text-primary placeholder:text-text-muted outline-none transition-colors font-sans"
          />
        </div>
      </div>

      {/* User list */}
      <div className="flex-1 overflow-y-auto py-2">
        {isLoading ? (
          <div className="flex justify-center pt-8">
            <Spinner size="sm" />
          </div>
        ) : showNewChat && isSearching ? (
          <div className="flex justify-center pt-8">
            <Spinner size="sm" />
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-center text-text-muted text-xs font-mono py-8 px-4">
            {search
              ? 'No users found'
              : showNewChat
                ? 'Search to start a new conversation'
                : 'No conversations yet'}
          </p>
        ) : (
          filtered.map((u) => (
            <button
              key={u.id}
              onClick={() => onSelectUser(u)}
              className={`
                w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors
                hover:bg-surface-overlay group
                ${activeUserId === u.id ? 'bg-surface-overlay' : ''}
              `}
            >
              <div
                className={`w-9 h-9 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-mono font-semibold ${getAvatarColor(u.username)}`}
              >
                {getInitials(u.username)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-text-primary text-sm font-semibold truncate">
                  {u.displayName || u.username}
                </p>
                <p className="text-text-muted text-[10px] font-mono truncate">@{u.username}</p>
              </div>
              {activeUserId === u.id && (
                <div className="w-1.5 h-1.5 rounded-full bg-accent flex-shrink-0" />
              )}
            </button>
          ))
        )}
      </div>

      {/* Current user footer */}
      <div className="px-4 py-3 border-t border-surface-overlay">
        <div className="flex items-center gap-2">
          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-mono font-semibold ${getAvatarColor(user?.username ?? '')}`}>
            {getInitials(user?.username ?? '?')}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-text-primary text-xs font-semibold truncate">
              {user?.displayName || user?.username}
            </p>
            <p className="text-text-muted text-[10px] font-mono">@{user?.username}</p>
          </div>
          <div className="text-[9px] font-mono text-accent bg-accent-muted px-1.5 py-0.5 rounded border border-accent/20">
            E2EE
          </div>
        </div>
      </div>
    </div>
  );
}

function mapConversationToUser(conversation: ConversationSummary): UserPublicInfo {
  return {
    id: conversation.userId,
    username: conversation.username,
    displayName: conversation.displayName,
  };
}
