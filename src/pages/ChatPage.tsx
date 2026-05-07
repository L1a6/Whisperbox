import { useState, useEffect } from 'react';
import { MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/store/authStore';
import { useMessageStore } from '@/store/messageStore';
import { Sidebar } from '@/components/chat/Sidebar';
import { ChatHeader } from '@/components/chat/ChatHeader';
import { MessageThread } from '@/components/chat/MessageThread';
import { MessageInput } from '@/components/chat/MessageInput';
import { NoKeysWarning } from '@/components/ui/NoKeysWarning';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { hasStoredKeyPair } from '@/crypto/keyManager';
import type { UserPublicInfo } from '@/types/auth.types';

export function ChatPage() {
  const { user, logout } = useAuthStore();
  const {
    conversations,
    activeConversationId,
    isSending,
    isLoadingMessages,
    error: messageError,
    setActiveConversation,
    loadConversation,
    sendEncryptedMessage,
    clearError,
  } = useMessageStore();

  const [activeUser, setActiveUser] = useState<UserPublicInfo | null>(null);
  const [showNoKeysWarning, setShowNoKeysWarning] = useState(false);
  const [showMobileSidebar, setShowMobileSidebar] = useState(true);

  // Check for key pair on mount
  useEffect(() => {
    if (!user) return;
    const checkKeys = async () => {
      const hasKeys = await hasStoredKeyPair(user.id);
      if (!hasKeys) {
        setShowNoKeysWarning(true);
      }
    };
    void checkKeys();
  }, [user]);

  // Show message errors as toasts
  useEffect(() => {
    if (messageError) {
      toast.error(messageError, { duration: 4000 });
      clearError();
    }
  }, [messageError, clearError]);

  const handleSelectUser = async (selectedUser: UserPublicInfo) => {
    setActiveUser(selectedUser);
    setActiveConversation(selectedUser.id);
    setShowMobileSidebar(false);
    if (user) {
      await loadConversation(selectedUser.id, user.id);
    }
  };

  const handleSend = async (text: string) => {
    if (!user || !activeUser) return;
    try {
      await sendEncryptedMessage(text, activeUser.id, user.id);
    } catch {
      toast.error('Failed to encrypt and send message.', { duration: 4000 });
    }
  };

  const handleReauthenticate = () => {
    setShowNoKeysWarning(false);
    logout();
  };

  const activeMessages = activeConversationId
    ? (conversations[activeConversationId] ?? [])
    : [];

  return (
    <div className="h-screen flex bg-surface overflow-hidden">
      {/* No keys warning */}
      {showNoKeysWarning && (
        <NoKeysWarning
          onDismiss={() => setShowNoKeysWarning(false)}
          onReauthenticate={handleReauthenticate}
        />
      )}

      {/* Sidebar */}
      <Sidebar
        activeUserId={activeConversationId}
        onSelectUser={handleSelectUser}
        className={`
          w-72 flex-shrink-0
          ${showMobileSidebar ? 'flex' : 'hidden md:flex'}
        `}
      />

      {/* Main panel */}
      <div className={`flex-1 flex flex-col min-w-0 ${!showMobileSidebar ? 'flex' : 'hidden md:flex'}`}>
        <ErrorBoundary>
          {activeUser ? (
            <>
              <ChatHeader
                recipient={activeUser}
                onBack={() => setShowMobileSidebar(true)}
              />
              <MessageThread
                messages={activeMessages}
                currentUserId={user?.id ?? ''}
                isLoading={isLoadingMessages}
              />
              <MessageInput
                onSend={handleSend}
                isSending={isSending}
                disabled={!user}
              />
            </>
          ) : (
            <EmptyState />
          )}
        </ErrorBoundary>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-4 p-8 text-center bg-grid-pattern bg-grid">
      <div className="w-16 h-16 rounded-2xl bg-accent-muted border border-accent/20 flex items-center justify-center">
        <MessageSquare className="w-7 h-7 text-accent" />
      </div>
      <div>
        <h3 className="text-text-primary font-display font-semibold text-lg">
          Select a conversation
        </h3>
        <p className="text-text-muted text-sm font-mono mt-1 max-w-xs">
          Choose a user from the sidebar to start an encrypted conversation.
        </p>
      </div>
      <div className="flex flex-col gap-1.5 mt-2">
        {[
          '🔑 RSA-OAEP key exchange',
          '🔒 AES-256-GCM encryption',
          '🧩 Sender self-decryption copy',
        ].map((item) => (
          <span key={item} className="text-text-muted text-[11px] font-mono">{item}</span>
        ))}
      </div>
    </div>
  );
}
