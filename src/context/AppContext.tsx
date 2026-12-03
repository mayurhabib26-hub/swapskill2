import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  User,
  Session,
  CreditTransaction,
  Conversation,
  Message,
  MessageReceipt,
  Review,
  DisputeReport,
} from '../types';
import { api, AUTH_TOKEN_KEY, getAuthToken, setAuthToken } from '../lib/api';
import { socket } from '../lib/socket';
import type { SessionAction } from '../lib/credits';
import { hostedOfferingId, sessionDateTime, type HostedSessionInput } from '../lib/hostedSessions';
import { getNotificationPreferences } from '../lib/notificationPreferences';

const EMPTY_STUDENT_USER: User = {
  id: '',
  name: 'Guest Student',
  email: '',
  avatar: '',
  role: 'student',
  university: '',
  major: '',
  year: 'Freshman (1st Year)',
  bio: '',
  rating: 5.0,
  reviewCount: 0,
  creditsAvailable: 0,
  creditsHeld: 0,
  skillsTeaching: [],
  skillsLearning: [],
  languages: ['English'],
  availability: [],
  joinedDate: '',
  verifiedStudent: false,
};

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  type: 'success' | 'info' | 'warning' | 'error';
}

export interface TypingState {
  userId: string;
}

type HostSessionInput = HostedSessionInput & { addToProfileSkills?: boolean };
type LiveProfile = Omit<User, 'email' | 'creditsAvailable' | 'creditsHeld'>;

function compareMessages(a: Message, b: Message) {
  const time = (message: Message) => Date.parse(message.createdAt || message.timestamp) || 0;
  return time(a) - time(b) || (a.orderKey || a.id).localeCompare(b.orderKey || b.id);
}

function mergeMessageHistory(previous: Message[], incoming: Message[]) {
  const byId = new Map(previous.map((message) => [message.id, message]));
  for (const message of incoming) {
    const old = byId.get(message.id);
    byId.set(message.id, old ? { ...old, ...message, read: old.read || message.read } : message);
  }
  return [...byId.values()].sort(compareMessages);
}

function applySnapshot<T extends { id: string }>(
  snapshot: T[], previous: T[], updates: Map<string, number>, since: number,
) {
  const merged = new Map(snapshot.map((item) => [item.id, item]));
  for (const item of previous) {
    if ((updates.get(item.id) ?? 0) > since) merged.set(item.id, item);
  }
  return [...merged.values()];
}

const isOlder = (incoming: { updatedAt?: string }, current: { updatedAt?: string }) =>
  Boolean(incoming.updatedAt && current.updatedAt && incoming.updatedAt < current.updatedAt);

type SessionBooking = Pick<Session, 'teacherId' | 'skillName' | 'skillCategory' | 'scheduledDate' | 'scheduledTime' |
  'startsAt' | 'durationMinutes' | 'meetingMode' | 'learningGoal' | 'notes'>;

interface AppContextType {
  currentUser: User;
  users: User[];
  sessions: Session[];
  transactions: CreditTransaction[];
  conversations: Conversation[];
  messages: Record<string, Message[]>;
  reviews: Review[];
  disputes: DisputeReport[];
  toasts: ToastMessage[];
  isMongoConnected: boolean;
  isDbLoading: boolean;
  isAuthenticated: boolean;
  isAuthChecking: boolean;
  isSocketConnected: boolean;
  onlineUserIds: string[];
  typingUsers: Record<string, TypingState | null>;
  addToast: (title: string, description?: string, type?: ToastMessage['type']) => void;
  removeToast: (id: string) => void;
  registerStudent: (name: string, email: string, password: string) => Promise<User>;
  loginWithCredentials: (email: string, password: string) => Promise<User>;
  logoutUser: () => void;
  refreshFromDatabase: () => Promise<void>;
  hostSession: (input: HostSessionInput) => Promise<string | undefined>;
  requestHostedSlot: (sessionId: string) => Promise<boolean>;
  requestSession: (booking: SessionBooking) => Promise<boolean>;
  acceptSession: (sessionId: string) => void;
  declineSession: (sessionId: string) => void;
  cancelSession: (sessionId: string) => void;
  markSessionCompleted: (sessionId: string) => void;
  reportNoShow: (sessionId: string) => void;
  addReview: (sessionId: string, recipientId: string, rating: number, comment: string, skillName: string) => void;
  sendMessage: (conversationId: string, text: string) => Promise<boolean>;
  startOrGetConversation: (peerId: string) => Promise<string | undefined>;
  joinConversation: (conversationId: string) => void;
  leaveConversation: (conversationId: string) => void;
  emitTyping: (conversationId: string, isTyping: boolean) => void;
  markConversationRead: (conversationId: string, history: Message[]) => void;
  updateCurrentUserProfile: (updated: Partial<User>) => Promise<void>;
  switchUserRole: (role: 'student' | 'admin') => void;
  resolveDispute: (disputeId: string, action: 'resolve' | 'refund' | 'dismiss') => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User>(EMPTY_STUDENT_USER);
  const [users, setUsers] = useState<User[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [threads, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Record<string, Message[]>>({});
  const [reviews, setReviews] = useState<Review[]>([]);
  const [disputes, setDisputes] = useState<DisputeReport[]>([]);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isMongoConnected, setIsMongoConnected] = useState<boolean>(false);
  const [isDbLoading, setIsDbLoading] = useState<boolean>(true);
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(() => Boolean(getAuthToken()));
  const [isSocketConnected, setIsSocketConnected] = useState<boolean>(socket.connected);
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
  const [typingUsers, setTypingUsers] = useState<Record<string, TypingState | null>>({});

  const currentUserRef = useRef(currentUser);
  currentUserRef.current = currentUser;

  const activeConvRef = useRef<string | null>(null);
  const receivedMessageIds = useRef(new Set<string>());
  const pendingReadIds = useRef(new Set<string>());
  const walletLoadVersion = useRef(0);
  const snapshotVersion = useRef(0);
  const changes = useRef({ sequence: 0, users: new Map<string, number>(), sessions: new Map<string, number>() });

  const conversations = useMemo(() => threads.map((thread) => {
    const history = messages[thread.id];
    const latest = history?.at(-1);
    if (!latest) return thread;
    return {
      ...thread,
      lastMessage: latest.text,
      lastMessageTimestamp: latest.timestamp,
      unreadCount: history.filter((message) => message.receiverId === currentUser.id && !message.read).length,
    };
  }).sort((a, b) => {
    const aLast = messages[a.id]?.at(-1);
    const bLast = messages[b.id]?.at(-1);
    return aLast && bLast ? compareMessages(bLast, aLast) : Number(Boolean(bLast)) - Number(Boolean(aLast));
  }), [threads, messages, currentUser.id]);

  const upsertSession = useCallback((session: Session) => {
    changes.current.sessions.set(session.id, ++changes.current.sequence);
    setSessions((prev) => prev.some((item) => item.id === session.id)
      ? prev.map((item) => item.id === session.id && !isOlder(session, item) ? session : item)
      : [session, ...prev]);
  }, []);

  const upsertProfile = useCallback((profile: LiveProfile) => {
    changes.current.users.set(profile.id, ++changes.current.sequence);
    setUsers((previous) => {
      const existing = previous.find((item) => item.id === profile.id);
      return existing
        ? previous.map((item) => item.id === profile.id && !isOlder(profile, item) ? { ...item, ...profile } : item)
        : [...previous, { email: '', creditsAvailable: 0, creditsHeld: 0, ...profile }];
    });
    setCurrentUser((previous) => previous.id === profile.id && !isOlder(profile, previous) ? { ...previous, ...profile } : previous);
  }, []);

  const refreshWallet = useCallback(async () => {
    const token = getAuthToken();
    if (!token) return;
    const version = ++walletLoadVersion.current;
    const [me, entries] = await Promise.all([
      api.getMe().catch(() => null),
      api.getTransactions().catch(() => null),
    ]);
    if (getAuthToken() !== token || walletLoadVersion.current !== version) return;
    if (me) setCurrentUser((prev) => prev.id === me.user.id
      ? { ...prev, creditsAvailable: me.user.creditsAvailable, creditsHeld: me.user.creditsHeld }
      : prev);
    if (entries) setTransactions(entries);
  }, []);

  const clearAccountData = useCallback(() => {
    activeConvRef.current = null;
    receivedMessageIds.current.clear();
    pendingReadIds.current.clear();
    changes.current.users.clear();
    changes.current.sessions.clear();
    setCurrentUser(EMPTY_STUDENT_USER);
    setUsers([]);
    setSessions([]);
    setTransactions([]);
    setConversations([]);
    setMessages({});
    setReviews([]);
    setDisputes([]);
    setToasts([]);
    setOnlineUserIds([]);
    setTypingUsers({});
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((title: string, description?: string, type: ToastMessage['type'] = 'info') => {
    const id = 'toast_' + Date.now() + Math.random().toString(36).substring(2, 5);
    setToasts((prev) => [...prev, { id, title, description, type }]);
    setTimeout(() => {
      removeToast(id);
    }, 4500);
  }, [removeToast]);

  const loadFromMongoDB = useCallback(async (): Promise<boolean> => {
    const token = getAuthToken();
    const version = ++snapshotVersion.current;
    const isCurrent = () => getAuthToken() === token && snapshotVersion.current === version;
    const since = changes.current.sequence;
    const walletVersion = walletLoadVersion.current;
    try {
      const health = await api.checkHealth();
      if (!isCurrent()) return true;
      const dbOk = health.status === 'ok';
      setIsMongoConnected(dbOk);

      if (!token) {
        setCurrentUser(EMPTY_STUDENT_USER);
        setIsDbLoading(false);
        setIsAuthChecking(false);
        return dbOk;
      }

      if (!dbOk) {
        setIsDbLoading(false);
        return false;
      }

      // Verify existing auth token against database
      try {
        const me = await api.getMe();
        if (!isCurrent()) return true;
        setCurrentUser((previous) => {
          if (previous.id !== me.user.id) return me.user;
          const profile = (changes.current.users.get(me.user.id) ?? 0) > since ? previous : me.user;
          const wallet = walletLoadVersion.current !== walletVersion ? previous : me.user;
          return { ...profile, creditsAvailable: wallet.creditsAvailable, creditsHeld: wallet.creditsHeld };
        });
      } catch (authErr: any) {
        if (!isCurrent()) return true;
        if (authErr?.status === 401 || authErr?.status === 404) {
          setAuthToken(null);
          clearAccountData();
          setIsDbLoading(false);
          setIsAuthChecking(false);
          return true;
        }
        throw authErr;
      }

      const [uList, sList, tList, cList, mMap, rList, dList] = await Promise.all([
        api.getUsers().catch(() => null),
        api.getSessions().catch(() => null),
        api.getTransactions().catch(() => null),
        api.getConversations().catch(() => null),
        api.getAllMessages().catch(() => null),
        api.getReviews().catch(() => null),
        api.getDisputes().catch(() => null),
      ]);

      if (!isCurrent()) return true;
      if (uList) setUsers((prev) => applySnapshot(uList, prev, changes.current.users, since));
      if (sList) setSessions((prev) => applySnapshot(sList, prev, changes.current.sessions, since));
      if (tList && walletVersion === walletLoadVersion.current) setTransactions(tList);
      if (cList) setConversations((prev) => {
        const loaded = new Set(cList.map((thread) => thread.id));
        return [...cList, ...prev.filter((thread) => !loaded.has(thread.id))];
      });
      if (mMap) setMessages((prev) => {
        const merged = { ...prev, ...mMap };
        for (const [id, history] of Object.entries(mMap)) {
          merged[id] = mergeMessageHistory(prev[id] || [], history);
        }
        return merged;
      });
      if (rList) setReviews(rList);
      if (dList) setDisputes(dList);
      setIsDbLoading(false);
      setIsAuthChecking(false);
      return true;
    } catch (err) {
      if (!isCurrent()) return true;
      console.info('[MongoDB] Backend API not reached yet:', err);
      setIsMongoConnected(false);
      setIsDbLoading(false);
      setIsAuthChecking(false);
      return false;
    }
  }, [clearAccountData]);

  // Remove stale legacy mock-data localStorage caches & fetch live state from MongoDB
  useEffect(() => {
    const legacyKeys = [
      'swapskill_current_user',
      'swapskill_users',
      'swapskill_sessions',
      'swapskill_transactions',
      'swapskill_conversations',
      'swapskill_messages',
      'swapskill_reviews',
      'swapskill_disputes',
    ];
    for (const key of legacyKeys) {
      try {
        localStorage.removeItem(key);
      } catch {}
    }

    let isMounted = true;
    let retryTimer: ReturnType<typeof setInterval> | null = null;

    const init = async () => {
      const ok = await loadFromMongoDB();
      if (!ok && isMounted) {
        retryTimer = setInterval(async () => {
          const connected = await loadFromMongoDB();
          if (connected && retryTimer) {
            clearInterval(retryTimer);
            retryTimer = null;
          }
        }, 15_000);
      }
    };

    init();
    return () => {
      isMounted = false;
      if (retryTimer) clearInterval(retryTimer);
    };
  }, [loadFromMongoDB]);

  const recordMessage = useCallback((message: Message) => {
    const userId = currentUserRef.current.id;
    if (!userId || (message.senderId !== userId && message.receiverId !== userId)) return;
    if (receivedMessageIds.current.has(message.id)) return;
    receivedMessageIds.current.add(message.id);

    const id = message.conversationId;
    const isIncoming = message.receiverId === userId;
    const isViewing = activeConvRef.current === id && document.visibilityState === 'visible';
    setMessages((prev) => {
      const list = prev[id] || [];
      return { ...prev, [id]: mergeMessageHistory(list, [message]) };
    });
    setConversations((prev) => {
      const existing = prev.find((conv) => conv.id === id);
      const conversation: Conversation = existing || {
        id,
        participantId: isIncoming ? message.senderId : message.receiverId,
        participantName: 'Peer',
        participantAvatar: '',
        participantMajor: 'Student',
        participantSkill: 'Skill Exchange',
        lastMessage: '',
        lastMessageTimestamp: '',
        unreadCount: 0,
      };
      return existing ? prev : [conversation, ...prev];
    });

    if (isIncoming && !message.read && !isViewing && getNotificationPreferences(userId).messages) {
      addToast('New message', message.text.slice(0, 80), 'info');
    }
  }, [addToast]);

  const applyReadReceipt = useCallback(({ conversationId, readerId, messageIds }: MessageReceipt) => {
    const ids = new Set(messageIds);
    setMessages((prev) => {
      const list = prev[conversationId];
      if (!list?.some((message) => !message.read && message.receiverId === readerId && ids.has(message.id))) return prev;
      return { ...prev, [conversationId]: list.map((message) => message.receiverId === readerId && ids.has(message.id)
        ? { ...message, read: true } : message) };
    });
  }, []);

  // Wire Socket.IO real-time event listeners
  useEffect(() => {
    const onConnect = () => {
      setIsSocketConnected(true);
      if (activeConvRef.current) {
        socket.emit('conversation:join', activeConvRef.current);
      }
      void loadFromMongoDB();
    };

    const onDisconnect = () => {
      setIsSocketConnected(false);
      setOnlineUserIds([]);
      setTypingUsers({});
    };

    const onOnlineUsers = (ids: string[]) => {
      setOnlineUserIds(ids);
    };

    const onTypingUpdate = ({
      conversationId,
      userId,
      isTyping,
    }: {
      conversationId: string;
      userId: string;
      isTyping: boolean;
    }) => {
      if (userId === currentUserRef.current.id) return;
      setTypingUsers((prev) => ({
        ...prev,
        [conversationId]: isTyping ? { userId } : null,
      }));
    };

    const onConversationCreated = (conv: Conversation) => {
      setConversations((prev) => {
        if (prev.some((c) => c.id === conv.id)) return prev;
        return [conv, ...prev];
      });
    };

    const onSessionCreated = (newSession: Session) => {
      upsertSession(newSession);
      const userId = currentUserRef.current.id;
      if (newSession.status === 'requested' && newSession.teacherId === userId && getNotificationPreferences(userId).sessionRequests) {
        addToast(
          'New session request',
          `${newSession.learnerName} requested ${newSession.title || newSession.skillName}.`,
          'info'
        );
      }
    };

    const onSessionUpdated = (updated: Session) => {
      upsertSession(updated);
      if (updated.status === 'declined' && updated.learnerId === currentUserRef.current.id) {
        addToast('Request declined', 'Your held credits were returned.', 'info');
      }
    };

    const onSessionConfirmed = (session: Session) => {
      addToast('Session confirmed', `${session.title || session.skillName} · ${sessionDateTime(session)}`, 'success');
    };

    const onWalletUpdated = (notice: { id: string; transaction: CreditTransaction }) => {
      const userId = currentUserRef.current.id;
      if (!userId || notice.id !== userId) return;
      void refreshWallet();
      const { transaction } = notice;
      if ((transaction.type === 'earned' || transaction.type === 'refunded') && getNotificationPreferences(userId).credits) {
        addToast(transaction.type === 'earned' ? 'Credits earned' : 'Credits returned', transaction.description, 'success');
      }
    };

    const onDbReady = () => {
      loadFromMongoDB();
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onDisconnect);
    socket.on('users:online', onOnlineUsers);
    socket.on('message:receive', recordMessage);
    socket.on('typing:update', onTypingUpdate);
    socket.on('message:read_ack', applyReadReceipt);
    socket.on('conversation:created', onConversationCreated);
    socket.on('session:created', onSessionCreated);
    socket.on('session:updated', onSessionUpdated);
    socket.on('session:confirmed', onSessionConfirmed);
    socket.on('wallet:updated', onWalletUpdated);
    socket.on('user:created', upsertProfile);
    socket.on('user:updated', upsertProfile);
    socket.on('db:ready', onDbReady);

    if (socket.connected) {
      onConnect();
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onDisconnect);
      socket.off('users:online', onOnlineUsers);
      socket.off('message:receive', recordMessage);
      socket.off('typing:update', onTypingUpdate);
      socket.off('message:read_ack', applyReadReceipt);
      socket.off('conversation:created', onConversationCreated);
      socket.off('session:created', onSessionCreated);
      socket.off('session:updated', onSessionUpdated);
      socket.off('session:confirmed', onSessionConfirmed);
      socket.off('wallet:updated', onWalletUpdated);
      socket.off('user:created', upsertProfile);
      socket.off('user:updated', upsertProfile);
      socket.off('db:ready', onDbReady);
    };
  }, [addToast, applyReadReceipt, loadFromMongoDB, recordMessage, refreshWallet, upsertProfile, upsertSession]);

  // Keep the live connection scoped to a signed-in account.
  useEffect(() => {
    if (!currentUser.id || !getAuthToken()) return;
    socket.connect();
    return () => { socket.disconnect(); };
  }, [currentUser.id]);

  useEffect(() => {
    const onAccountChange = (event: StorageEvent) => {
      if (event.key !== AUTH_TOKEN_KEY) return;
      socket.disconnect();
      clearAccountData();
      setIsAuthChecking(Boolean(event.newValue));
      void loadFromMongoDB();
    };
    window.addEventListener('storage', onAccountChange);
    return () => window.removeEventListener('storage', onAccountChange);
  }, [clearAccountData, loadFromMongoDB]);

  useEffect(() => {
    if (!currentUser.id || isSocketConnected) return;

    let refreshing = false;
    const recover = async () => {
      if (refreshing || !getAuthToken() || !navigator.onLine || document.visibilityState !== 'visible' || socket.connected) return;
      if (!socket.active) socket.connect();
      refreshing = true;
      try {
        await loadFromMongoDB();
      } finally {
        refreshing = false;
      }
    };
    const timer = window.setInterval(recover, 60_000);
    window.addEventListener('online', recover);
    document.addEventListener('visibilitychange', recover);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('online', recover);
      document.removeEventListener('visibilitychange', recover);
    };
  }, [currentUser.id, isSocketConnected, loadFromMongoDB]);

  // Persist active user ID only (all records live in MongoDB)
  useEffect(() => {
    try {
      if (currentUser.id) {
        localStorage.setItem('swapskill_current_user_id', currentUser.id);
      } else {
        localStorage.removeItem('swapskill_current_user_id');
      }
    } catch (e) {
      console.warn('[Storage] Error saving current user id:', e);
    }
  }, [currentUser.id]);

  const registerStudent = async (name: string, email: string, password: string): Promise<User> => {
    const { user, token } = await api.signup({ name, email, password });
    setAuthToken(token);
    setCurrentUser(user);
    setIsAuthChecking(false);
    await loadFromMongoDB();
    await refreshWallet();
    return user;
  };

  const loginWithCredentials = async (email: string, password: string): Promise<User> => {
    const { user, token } = await api.login({ email, password });
    setAuthToken(token);
    setCurrentUser(user);
    setIsAuthChecking(false);
    await loadFromMongoDB();
    return user;
  };

  const logoutUser = () => {
    setAuthToken(null);
    socket.disconnect();
    clearAccountData();
    try {
      localStorage.removeItem('swapskill_current_user_id');
    } catch {}
  };

  const refreshFromDatabase = async () => {
    await loadFromMongoDB();
  };

  const switchUserRole = (role: 'student' | 'admin') => {
    if (!currentUserRef.current.id) return;
    setCurrentUser((prev) => {
      const next = { ...prev, role };
      api.updateUser(prev.id, { role }).catch(() => {});
      return next;
    });
  };

  const updateCurrentUserProfile = async (updated: Partial<User>) => {
    const currentId = currentUserRef.current.id;
    const token = getAuthToken();
    if (!currentId || !token) throw new Error('Sign in to update your profile.');
    try {
      const { email, creditsAvailable, creditsHeld, ...saved } = await api.updateUser(currentId, updated);
      if (getAuthToken() !== token) return;
      upsertProfile(saved);
      addToast('Profile updated successfully!', undefined, 'success');
    } catch (err: any) {
      console.error('MongoDB sync error:', err);
      addToast('Save Warning', 'Could not sync update to database: ' + (err.message || ''), 'error');
      throw err;
    }
  };

  // 0A. Host an Open Session for Other Students
  const hostSession = async (input: HostSessionInput) => {
    const host = currentUserRef.current;
    const token = getAuthToken();
    if (!host.id) {
      addToast(
        'Sign up or create profile first',
        'Please create your student profile before hosting a session.',
        'warning'
      );
      throw new Error('No active student profile in database.');
    }
    const { addToProfileSkills, ...terms } = input;
    const slots = await api.publishHostedSession(terms);
    if (getAuthToken() !== token) return;
    slots.forEach(upsertSession);

    if (addToProfileSkills) {
      const teaching = currentUserRef.current.skillsTeaching;
      const alreadyTeaches = teaching.some(
        (st) => st.skillName.toLowerCase() === input.skillName.trim().toLowerCase()
      );
      if (!alreadyTeaches) {
        const nextTeaching = [
          ...teaching,
          {
            id: 'ts_' + Date.now(),
            skillName: input.skillName.trim(),
            category: input.skillCategory,
            proficiency: input.skillLevel,
            description: input.description,
            sessionCount: 0,
          },
        ];
        try {
          const { email, creditsAvailable, creditsHeld, ...saved } =
            await api.updateUser(host.id, { skillsTeaching: nextTeaching });
          if (getAuthToken() === token) upsertProfile(saved);
        } catch {
          addToast('Session published', 'The skill could not be added to your profile.', 'warning');
        }
      }
    }

    addToast(
      'Session hosted & published!',
      `Learners can now find "${input.title}" in Explore Skills.`,
      'success'
    );
    return slots[0] && hostedOfferingId(slots[0]);
  };

  const requestSession = async (booking: SessionBooking) => {
    try {
      const session = await api.createSession({ ...booking, status: 'requested' });
      upsertSession(session);
      await refreshWallet();
      addToast('Booking requested', `${session.creditCost} credits held while the teacher responds.`, 'success');
      return true;
    } catch (error) {
      addToast('Could not book session', error instanceof Error ? error.message : 'Please try again.', 'error');
      return false;
    }
  };

  const requestHostedSlot = async (id: string) => {
    try {
      const { session, slot } = await api.requestHostedSlot(id);
      upsertSession(slot);
      upsertSession(session);
      await refreshWallet();
      addToast('Request sent', `${session.creditCost} credits held while the teacher responds.`, 'success');
      return true;
    } catch (error) {
      addToast('Could not request slot', error instanceof Error ? error.message : 'Please try again.', 'error');
      return false;
    }
  };

  const changeSession = async (id: string, action: SessionAction) => {
    try {
      const { session, slot } = await api.updateSession(id, action);
      upsertSession(session);
      if (slot) upsertSession(slot);
      await refreshWallet();
      const message = {
        accept: 'Session confirmed.',
        decline: 'Booking declined.',
        cancel: 'Session cancelled.',
        complete: session.status === 'settled' ? 'Credits transferred to the teacher.' : 'Completion recorded. Waiting for your partner.',
        'report-no-show': 'No-show reported. An admin will review the booking.',
      }[action];
      if (action !== 'accept' || !socket.connected) addToast(message, undefined, 'success');
    } catch (error) {
      addToast('Could not update session', error instanceof Error ? error.message : 'Please try again.', 'error');
    }
  };

  const acceptSession = (id: string) => changeSession(id, 'accept');
  const declineSession = (id: string) => changeSession(id, 'decline');
  const cancelSession = (id: string) => changeSession(id, 'cancel');
  const markSessionCompleted = (id: string) => changeSession(id, 'complete');
  const reportNoShow = (id: string) => changeSession(id, 'report-no-show');

  // 7. Add Review
  const addReview = (sessionId: string, recipientId: string, rating: number, comment: string, skillName: string) => {
    const newRev: Review = {
      id: 'rev_' + Date.now(),
      sessionId,
      authorId: currentUser.id,
      authorName: currentUser.name,
      authorAvatar: currentUser.avatar,
      recipientId,
      rating,
      comment,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      skillName,
    };

    setReviews((prev) => [newRev, ...prev]);
    api.createReview(newRev).catch(() => {});
    addToast('Review submitted!', 'Thank you for giving valuable feedback to your peer.', 'success');
  };

  // 8. Real-Time Chat & Messaging via Socket.IO
  const joinConversation = useCallback((conversationId: string) => {
    const token = getAuthToken();
    if (!conversationId || !token) return;
    activeConvRef.current = conversationId;
    if (socket.connected) socket.emit('conversation:join', conversationId);
    void api.getMessages(conversationId).then((history) => {
      if (getAuthToken() !== token) return;
      setMessages((previous) => ({
        ...previous, [conversationId]: mergeMessageHistory(previous[conversationId] || [], history),
      }));
    }).catch(() => {});
  }, []);

  const leaveConversation = useCallback((conversationId: string) => {
    if (!conversationId) return;
    if (activeConvRef.current === conversationId) {
      activeConvRef.current = null;
      if (socket.connected) socket.emit('conversation:leave', conversationId);
    }
  }, []);

  const emitTyping = useCallback((conversationId: string, isTyping: boolean) => {
    if (!conversationId || !socket.connected) return;
    socket.volatile.emit(isTyping ? 'typing:start' : 'typing:stop', conversationId);
  }, []);

  const markConversationRead = useCallback((conversationId: string, history: Message[]) => {
    const token = getAuthToken();
    const userId = currentUserRef.current.id;
    if (!token || activeConvRef.current !== conversationId || document.visibilityState !== 'visible') return;
    const pending = pendingReadIds.current;
    const ids = history.filter((message) => message.receiverId === userId && !message.read && !pending.has(message.id))
      .map((message) => message.id);
    for (let offset = 0; offset < ids.length; offset += 250) {
      const batch = ids.slice(offset, offset + 250);
      batch.forEach((id) => pending.add(id));
      void api.markMessagesRead(conversationId, batch).then((receipt) => {
        if (getAuthToken() === token) applyReadReceipt(receipt);
      }).catch(() => {}).finally(() => batch.forEach((id) => pending.delete(id)));
    }
  }, [applyReadReceipt]);

  const sendMessage = async (conversationId: string, text: string) => {
    const token = getAuthToken();
    if (!token) return false;
    emitTyping(conversationId, false);
    try {
      const payload = { conversationId, text, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
      const message = await api.sendMessage(payload);
      if (getAuthToken() !== token) return false;
      recordMessage(message);
      return true;
    } catch (error) {
      addToast('Could not send message', error instanceof Error ? error.message : 'Please try again.', 'error');
      return false;
    }
  };

  const startOrGetConversation = async (peerId: string) => {
    const existing = conversations.find((c) => c.participantId === peerId);
    if (existing) return existing.id;

    const token = getAuthToken();
    try {
      const conversation = await api.createConversation(peerId);
      if (!token || token !== getAuthToken()) return;
      setConversations((prev) => prev.some((c) => c.id === conversation.id) ? prev : [conversation, ...prev]);
      return conversation.id;
    } catch (error) {
      addToast('Could not open chat', error instanceof Error ? error.message : 'Please try again.', 'error');
    }
  };

const resolveDispute = async (disputeId: string, action: 'resolve' | 'refund' | 'dismiss') => {
    try {
      const dispute = await api.updateDispute(disputeId, action);
      setDisputes((prev) => prev.map((item) => item.id === dispute.id ? dispute : item));
      addToast(action === 'refund' ? 'Held credits returned to the learner.' : 'Dispute reviewed.', undefined, 'success');
    } catch (error) {
      addToast('Could not review dispute', error instanceof Error ? error.message : 'Please try again.', 'error');
    }
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        users,
        sessions,
        transactions,
        conversations,
        messages,
        reviews,
        disputes,
        toasts,
        isMongoConnected,
        isDbLoading,
        isAuthenticated: Boolean(currentUser.id),
        isAuthChecking,
        isSocketConnected,
        onlineUserIds,
        typingUsers,
        addToast,
        removeToast,
        registerStudent,
        loginWithCredentials,
        logoutUser,
        refreshFromDatabase,
        hostSession,
        requestHostedSlot,
        requestSession,
        acceptSession,
        declineSession,
        cancelSession,
        markSessionCompleted,
        reportNoShow,
        addReview,
        sendMessage,
        startOrGetConversation,
        joinConversation,
        leaveConversation,
        emitTyping,
        markConversationRead,
        updateCurrentUserProfile,
        switchUserRole,
        resolveDispute,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
