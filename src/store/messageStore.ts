import { create } from 'zustand';
import { sendMessage as apiSendMessage, getConversationMessages } from '@/api/messages.api';
import { getPublicKey } from '@/api/users.api';
import { encryptMessage } from '@/crypto/encryption';
import { decryptMessage } from '@/crypto/decryption';
import { loadKeyPair, importPublicKeyFromBase64 } from '@/crypto/keyManager';
import { validateMessage } from '@/utils/validators';
import type { Message } from '@/types/message.types';

interface MessageState {
  // Map of userId → Message[]
  conversations: Record<string, Message[]>;
  activeConversationId: string | null;
  isSending: boolean;
  isLoadingMessages: boolean;
  error: string | null;

  setActiveConversation: (userId: string) => void;
  loadConversation: (userId: string, currentUserId: string) => Promise<void>;
  sendEncryptedMessage: (
    plaintext: string,
    recipientId: string,
    currentUserId: string,
  ) => Promise<void>;
  clearError: () => void;
}

export const useMessageStore = create<MessageState>((set, get) => ({
  conversations: {},
  activeConversationId: null,
  isSending: false,
  isLoadingMessages: false,
  error: null,

  setActiveConversation: (userId) => {
    set({ activeConversationId: userId });
  },

  /**
   * Load and decrypt all messages in a conversation.
   *
   * For each message:
   *  - If I am the recipient → use encryptedKey
   *  - If I am the sender → use encryptedKeyForSelf
   */
  loadConversation: async (userId, currentUserId) => {
    set({ isLoadingMessages: true, error: null });
    try {
      const messages = await getConversationMessages(userId);
      const keyPair = await loadKeyPair(currentUserId);
      const ordered = [...messages].reverse();

      const decryptedMessages = await Promise.all(
        ordered.map(async (msg): Promise<Message> => {
          if (!keyPair) return msg;
          const keyToUse =
            msg.senderId === currentUserId
              ? msg.payload.encryptedKeyForSelf
              : msg.payload.encryptedKey;

          if (!keyToUse) {
            return msg;
          }

          const result = await decryptMessage(
            msg.payload.ciphertext,
            keyToUse,
            msg.payload.iv,
            keyPair.privateKey,
          );

          if (result.success) {
            return { ...msg, plaintext: result.plaintext };
          } else {
            return { ...msg, plaintext: undefined, decryptionFailed: true };
          }
        }),
      );

      set((state) => ({
        conversations: {
          ...state.conversations,
          [userId]: decryptedMessages,
        },
        isLoadingMessages: false,
      }));
    } catch (err) {
      set({
        isLoadingMessages: false,
        error: 'Failed to load messages. Please try again.',
      });
      console.error('loadConversation error:', err);
    }
  },

  /**
   * Full E2EE send flow:
   * 1. Fetch recipient's public key from server
   * 2. Encrypt message (AES-GCM + RSA-OAEP)
   * 3. Send encrypted bundle to server
   * 4. Optimistically append sent message to local state
   */
  sendEncryptedMessage: async (plaintext, recipientId, currentUserId) => {
    const validationError = validateMessage(plaintext);
    if (validationError) {
      set({ isSending: false, error: validationError });
      throw new Error(validationError);
    }

    set({ isSending: true, error: null });
    try {
      // 1. Fetch recipient's public key
      const recipientPublicKeyBase64 = await getPublicKey(recipientId);
      const recipientPublicKey = await importPublicKeyFromBase64(recipientPublicKeyBase64);

      const keyPair = await loadKeyPair(currentUserId);
      if (!keyPair) {
        throw new Error('Missing local encryption keys. Please log in again.');
      }

      // 2. Encrypt
      const bundle = await encryptMessage(plaintext, recipientPublicKey, keyPair.publicKey);

      // 3. Send to server
      const sentMessage = await apiSendMessage({
        to: recipientId,
        payload: {
          ciphertext: bundle.ciphertext,
          iv: bundle.iv,
          encryptedKey: bundle.encryptedKey,
          encryptedKeyForSelf: bundle.encryptedKeyForSelf,
        },
      });

      // 5. Optimistically add to local state
      // We show the plaintext for sender's own view (it's already decrypted client-side)
      const optimisticMessage: Message = {
        ...sentMessage,
        plaintext, // We know it — we just typed it
      };

      set((state) => {
        const existing = state.conversations[recipientId] ?? [];
        return {
          conversations: {
            ...state.conversations,
            [recipientId]: [...existing, optimisticMessage],
          },
          isSending: false,
        };
      });
    } catch (err) {
      set({
        isSending: false,
        error: 'Failed to send message. The recipient may not have set up their keys yet.',
      });
      console.error('sendEncryptedMessage error:', err);
      throw err;
    }
  },

  clearError: () => set({ error: null }),
}));
