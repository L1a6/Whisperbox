import { api } from './axiosInstance';
import type {
  Message,
  MessageResponseApi,
  SendMessageRequest,
  ConversationSummary,
  ConversationSummaryApi,
} from '@/types/message.types';

/**
 * Send an encrypted message bundle to a recipient.
 * The server stores ciphertext ONLY — it never sees plaintext.
 */
export async function sendMessage(payload: SendMessageRequest): Promise<Message> {
  const { data } = await api.post<MessageResponseApi>('/messages', payload);
  return mapMessage(data);
}

/**
 * Get all messages in a conversation with a specific user.
 */
export async function getConversationMessages(
  userId: string,
  limit = 50,
  before?: string,
): Promise<Message[]> {
  const { data } = await api.get<MessageResponseApi[]>(`/conversations/${userId}/messages`, {
    params: { limit, before },
  });
  return data.map(mapMessage);
}

/**
 * Get all conversations (unique senders/recipients) for sidebar.
 */
export async function getConversations(): Promise<ConversationSummary[]> {
  const { data } = await api.get<ConversationSummaryApi[]>('/conversations');
  return data.map(mapConversation);
}

function mapMessage(message: MessageResponseApi): Message {
  return {
    id: message.id,
    senderId: message.from_user_id,
    recipientId: message.to_user_id,
    payload: message.payload,
    delivered: message.delivered,
    createdAt: message.created_at,
  };
}

function mapConversation(conversation: ConversationSummaryApi): ConversationSummary {
  return {
    userId: conversation.user_id,
    displayName: conversation.display_name,
    username: conversation.username,
    lastMessageAt: conversation.last_message_at,
  };
}
