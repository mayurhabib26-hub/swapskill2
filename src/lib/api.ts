import { User, Session, CreditTransaction, Conversation, Message, Review, DisputeReport } from '../types';

const API_BASE = '/api';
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
  getUsers: async (): Promise<User[]> => {
    const res = await fetch(`${API_BASE}/users`, { headers: authHeaders() });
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

  createUser: async (user: User): Promise<User> => {
    const res = await fetch(`${API_BASE}/users`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(user),
    });
    if (!res.ok) throw new Error('Failed to create user');
    return res.json();
  },

  // Sessions
  getSessions: async (): Promise<Session[]> => {
    const res = await fetch(`${API_BASE}/sessions`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to fetch sessions');
    return res.json();
  },

  createSession: async (session: Session): Promise<Session> => {
    const res = await fetch(`${API_BASE}/sessions`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(session),
    });
    if (!res.ok) throw new Error('Failed to create session');
    return res.json();
  },

  updateSession: async (id: string, updates: Partial<Session>): Promise<Session> => {
    const res = await fetch(`${API_BASE}/sessions/${id}`, {
      method: 'PUT',
      headers: authHeaders(true),
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error('Failed to update session');
    return res.json();
  },

  // Transactions
  getTransactions: async (): Promise<CreditTransaction[]> => {
    const res = await fetch(`${API_BASE}/transactions`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to fetch transactions');
    return res.json();
  },

  createTransaction: async (tx: CreditTransaction): Promise<CreditTransaction> => {
    const res = await fetch(`${API_BASE}/transactions`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(tx),
    });
    if (!res.ok) throw new Error('Failed to record transaction');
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

  createConversation: async (conv: Conversation): Promise<Conversation> => {
    const res = await fetch(`${API_BASE}/conversations`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(conv),
    });
    if (!res.ok) throw new Error('Failed to create conversation');
    return res.json();
  },

  getAllMessages: async (): Promise<Record<string, Message[]>> => {
    const res = await fetch(`${API_BASE}/messages`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to fetch all messages');
    return res.json();
  },

  getMessages: async (conversationId: string): Promise<Message[]> => {
    const res = await fetch(`${API_BASE}/messages/${conversationId}`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to fetch messages');
    return res.json();
  },

  sendMessage: async (msg: Message): Promise<Message> => {
    const res = await fetch(`${API_BASE}/messages`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(msg),
    });
    if (!res.ok) throw new Error('Failed to send message');
    return res.json();
  },

  // Disputes
  getDisputes: async (): Promise<DisputeReport[]> => {
    const res = await fetch(`${API_BASE}/disputes`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to fetch disputes');
    return res.json();
  },

  updateDispute: async (id: string, updates: Partial<DisputeReport>): Promise<DisputeReport> => {
    const res = await fetch(`${API_BASE}/disputes/${id}`, {
      method: 'PUT',
      headers: authHeaders(true),
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error('Failed to update dispute');
    return res.json();
  },
};
