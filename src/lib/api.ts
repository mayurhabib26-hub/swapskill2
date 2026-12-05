import { User, Session, CreditTransaction, Conversation, Message, MessageReceipt, Review, DisputeReport } from '../types';
import type { SessionAction } from './credits';
import type { HostedSessionInput } from './hostedSessions';

export const BACKEND_ORIGIN = (import.meta.env.VITE_BACKEND_URL || '').trim().replace(/\/+$/, '');
const API_BASE = `${BACKEND_ORIGIN}/api`;
export const AUTH_TOKEN_KEY = 'swapskill_auth_token';

export const getAuthToken = (): string | null => {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setAuthToken = (token: string | null) => {
  try {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {}
};

const authHeaders = (json = false): Record<string, string> => {
  const headers: Record<string, string> = {};
  if (json) headers['Content-Type'] = 'application/json';
  const token = getAuthToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
};

export const api = {
  // Health
  checkHealth: async () => {
    const res = await fetch(`${API_BASE}/health`);
    if (!res.ok) throw new Error('Failed to reach backend');
    return res.json();
  },

  // Auth
  signup: async (payload: { name: string; email: string; password: string }): Promise<{ user: User; token: string }> => {
    const res = await fetch(`${API_BASE}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Failed to sign up');
    return data;
  },

  login: async (payload: { email: string; password: string }): Promise<{ user: User; token: string }> => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Invalid email or password');
    return data;
  },

  getMe: async (): Promise<{ user: User }> => {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: authHeaders(),
    });
    if (!res.ok) {
      const err: any = new Error('Unauthorized');
      err.status = res.status;
      throw err;
    }
    return res.json();
  },

  // Users
  getUsers: async (signal?: AbortSignal): Promise<User[]> => {
    const res = await fetch(`${API_BASE}/users`, { headers: authHeaders(), cache: 'no-store', signal });
    if (!res.ok) throw new Error('Failed to fetch users');
    return res.json();
  },

  getUser: async (id: string): Promise<User> => {
    const res = await fetch(`${API_BASE}/users/${id}`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to fetch user');
    return res.json();
  },

  updateUser: async (id: string, updates: Partial<User>): Promise<User> => {
    const res = await fetch(`${API_BASE}/users/${id}`, {
      method: 'PUT',
      headers: authHeaders(true),
      body: JSON.stringify(updates),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      throw new Error(`Failed to update user (${res.status}): ${errText}`);
    }
    return res.json();
  },

  // Sessions
  getSessions: async (signal?: AbortSignal): Promise<Session[]> => {
    const res = await fetch(`${API_BASE}/sessions`, { headers: authHeaders(), cache: 'no-store', signal });
    if (!res.ok) throw new Error('Failed to fetch sessions');
    return res.json();
  },

  createSession: async (session: Partial<Session>): Promise<Session> => {
    const res = await fetch(`${API_BASE}/sessions`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(session),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Failed to create session');
    return res.json();
  },

  publishHostedSession: async (input: HostedSessionInput): Promise<Session[]> => {
    const res = await fetch(`${API_BASE}/sessions/hosted`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(input),
    });
    const result = await res.json().catch(() => null);
    if (!res.ok) throw new Error(result?.error || 'Could not publish the session. Please try again.');
    if (!Array.isArray(result) || !result.length) throw new Error('The server did not confirm the published session.');
    return result;
  },

  requestHostedSlot: async (id: string): Promise<{ session: Session; slot: Session }> => {
    const res = await fetch(`${API_BASE}/sessions/${id}/request`, {
      method: 'POST',
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Failed to request time slot');
    return res.json();
  },

  updateSession: async (id: string, action: SessionAction): Promise<{ session: Session; slot?: Session }> => {
    const res = await fetch(`${API_BASE}/sessions/${id}`, {
      method: 'PUT',
      headers: authHeaders(true),
      body: JSON.stringify({ action }),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Failed to update session');
    return res.json();
  },

  // Transactions
  getTransactions: async (): Promise<CreditTransaction[]> => {
    const res = await fetch(`${API_BASE}/transactions`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to fetch transactions');
    return res.json();
  },

  // Reviews
  getReviews: async (): Promise<Review[]> => {
    const res = await fetch(`${API_BASE}/reviews`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to fetch reviews');
    return res.json();
  },

  createReview: async (review: Review): Promise<Review> => {
    const res = await fetch(`${API_BASE}/reviews`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(review),
    });
    if (!res.ok) throw new Error('Failed to add review');
    return res.json();
  },

  // Conversations & Messages
  getConversations: async (): Promise<Conversation[]> => {
    const res = await fetch(`${API_BASE}/conversations`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to fetch conversations');
    return res.json();
  },

  createConversation: async (participantId: string): Promise<Conversation> => {
    const res = await fetch(`${API_BASE}/conversations`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify({ participantId }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'Failed to create conversation');
    }
    return res.json();
  },

  getAllMessages: async (signal?: AbortSignal): Promise<Record<string, Message[]>> => {
    const res = await fetch(`${API_BASE}/messages`, { headers: authHeaders(), signal });
    if (!res.ok) throw new Error('Failed to fetch all messages');
    return res.json();
  },

  getMessages: async (conversationId: string): Promise<Message[]> => {
    const res = await fetch(`${API_BASE}/messages/${encodeURIComponent(conversationId)}`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to fetch messages');
    return res.json();
  },

  sendMessage: async (
    msg: Pick<Message, 'conversationId' | 'text' | 'timestamp'> & { clientMessageId: string },
  ): Promise<Message> => {
    const res = await fetch(`${API_BASE}/messages`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(msg),
    });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Failed to send message');
    return res.json();
  },

  markMessagesRead: async (conversationId: string, messageIds: string[]): Promise<MessageReceipt> => {
    const res = await fetch(`${API_BASE}/messages/${encodeURIComponent(conversationId)}/read`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify({ messageIds }),
    });
    if (!res.ok) throw new Error('Failed to save read receipt');
    return res.json();
  },

  // Disputes
  getDisputes: async (): Promise<DisputeReport[]> => {
    const res = await fetch(`${API_BASE}/disputes`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to fetch disputes');
    return res.json();
  },

  updateDispute: async (id: string, action: 'resolve' | 'refund' | 'dismiss'): Promise<DisputeReport> => {
    const res = await fetch(`${API_BASE}/disputes/${id}`, {
      method: 'PUT',
      headers: authHeaders(true),
      body: JSON.stringify({ action }),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Failed to update dispute');
    return res.json();
  },
};
