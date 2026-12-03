import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import {
  User,
  Session,
  CreditTransaction,
  Conversation,
  Message,
  Review,
  DisputeReport,
} from '../types';
import { api, getAuthToken, setAuthToken } from '../lib/api';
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
  markConversationRead: (conversationId: string) => void;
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
  const [conversations, setConversations] = useState<Conversation[]>([]);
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
  const walletLoadVersion = useRef(0);

  const upsertSession = useCallback((session: Session) => {
    setSessions((prev) => prev.some((item) => item.id === session.id)
      ? prev.map((item) => item.id === session.id ? session : item)
      : [session, ...prev]);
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
    try {
      const health = await api.checkHealth();
      const dbOk = health.status === 'ok';
      setIsMongoConnected(dbOk);

      const token = getAuthToken();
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
        if (getAuthToken() !== token) return true;
        setCurrentUser(me.user);
      } catch (authErr: any) {
        if (getAuthToken() !== token) return true;
        if (authErr?.status === 401 || authErr?.status === 404) {
          setAuthToken(null);
          setCurrentUser(EMPTY_STUDENT_USER);
          setUsers([]);
          setSessions([]);
          setTransactions([]);
          setConversations([]);
          setMessages({});
          setReviews([]);
          setDisputes([]);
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

      if (getAuthToken() !== token) return true;
      if (uList) setUsers(uList);
      if (sList) setSessions(sList);
      if (tList) setTransactions(tList);
      if (cList) setConversations((prev) => [...cList, ...prev.filter((c) => !cList.some((loaded) => loaded.id === c.id))]);
      if (mMap) setMessages((prev) => {
        const merged = { ...prev, ...mMap };
        for (const [id, history] of Object.entries(mMap)) {
          const storedIds = new Set(history.map((message) => message.id));
          merged[id] = history.concat((prev[id] || []).filter((message) => !storedIds.has(message.id)));
        }
        return merged;
      });
      if (rList) setReviews(rList);
      if (dList) setDisputes(dList);
      setIsDbLoading(false);
      setIsAuthChecking(false);
      return true;
    } catch (err) {
      console.info('[MongoDB] Backend API not reached yet:', err);
      setIsMongoConnected(false);
      setIsDbLoading(false);
      setIsAuthChecking(false);
      return false;
    }
  }, []);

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
        }, 3000);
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
    const isViewing = activeConvRef.current === id;
    setMessages((prev) => {
      const list = prev[id] || [];
      return list.some((msg) => msg.id === message.id) ? prev : { ...prev, [id]: [...list, message] };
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
      const unreadCount = isViewing ? 0 : conversation.unreadCount + Number(isIncoming && !message.read);
      return [{ ...conversation, unreadCount, lastMessage: message.text, lastMessageTimestamp: message.timestamp },
        ...prev.filter((conv) => conv.id !== id)];
    });

    if (isIncoming && !message.read) {
      if (isViewing && socket.connected) socket.emit('message:read', id);
      if (!isViewing && getNotificationPreferences(userId).messages) {
        addToast('New message', message.text.slice(0, 80), 'info');
      }
    }
  }, [addToast]);

  // Wire Socket.IO real-time event listeners
  useEffect(() => {
    const onConnect = () => {
      setIsSocketConnected(true);
      socket.emit('user:online', getAuthToken());
      if (currentUserRef.current.id) {
        void refreshWallet();
        const token = getAuthToken();
        void api.getSessions().then((list) => {
          if (getAuthToken() === token) setSessions(list);
        }).catch(() => {});
      }
      if (activeConvRef.current) {
        socket.emit('message:read', activeConvRef.current);
      }
    };

    const onDisconnect = () => {
      setIsSocketConnected(false);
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

    const onReadAck = ({ conversationId, readerId }: { conversationId: string; readerId: string }) => {
      if (readerId === currentUserRef.current.id) {
        setConversations((prev) => prev.map((conv) => conv.id === conversationId ? { ...conv, unreadCount: 0 } : conv));
      }
      setMessages((prev) => {
        const list = prev[conversationId];
        if (!list) return prev;
        return {
          ...prev,
          [conversationId]: list.map((m) => m.receiverId === readerId ? { ...m, read: true } : m),
        };
      });
    };

    const onConversationCreated = (conv: Conversation) => {
      setConversations((prev) => {
        if (prev.some((c) => c.id === conv.id)) return prev;
        return [conv, ...prev];
      });
    };

    const onSessionCreated = (newSession: Session) => {
      setSessions((prev) => {
        if (prev.some((s) => s.id === newSession.id)) return prev;
        return [newSession, ...prev];
      });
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

    const onUserCreated = (newUser: User) => {
      setUsers((prev) => {
        if (prev.some((u) => u.id === newUser.id)) return prev;
        return [newUser, ...prev];
      });
    };

    const onUserUpdated = (updated: User) => {
      setUsers((prev) =>
        prev.map((u) => (u.id === updated.id ? { ...u, ...updated } : u))
      );
      if (updated.id === currentUserRef.current.id) {
        setCurrentUser((prev) => ({ ...prev, ...updated }));
      }
    };

    const onDbReady = () => {
      loadFromMongoDB();
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('users:online', onOnlineUsers);
    socket.on('message:receive', recordMessage);
    socket.on('typing:update', onTypingUpdate);
    socket.on('message:read_ack', onReadAck);
    socket.on('conversation:created', onConversationCreated);
    socket.on('session:created', onSessionCreated);
    socket.on('session:updated', onSessionUpdated);
    socket.on('session:confirmed', onSessionConfirmed);
    socket.on('wallet:updated', onWalletUpdated);
    socket.on('user:created', onUserCreated);
    socket.on('user:updated', onUserUpdated);
    socket.on('db:ready', onDbReady);

    if (socket.connected) {
      onConnect();
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('users:online', onOnlineUsers);
      socket.off('message:receive', recordMessage);
      socket.off('typing:update', onTypingUpdate);
      socket.off('message:read_ack', onReadAck);
      socket.off('conversation:created', onConversationCreated);
      socket.off('session:created', onSessionCreated);
      socket.off('session:updated', onSessionUpdated);
      socket.off('session:confirmed', onSessionConfirmed);
      socket.off('wallet:updated', onWalletUpdated);
      socket.off('user:created', onUserCreated);
      socket.off('user:updated', onUserUpdated);
      socket.off('db:ready', onDbReady);
    };
  }, [addToast, loadFromMongoDB, recordMessage, refreshWallet, upsertSession]);

  // Keep the live connection scoped to a signed-in account.
  useEffect(() => {
    if (!currentUser.id) {
      socket.disconnect();
    } else if (socket.connected) {
      socket.emit('user:online', getAuthToken());
    } else {
      socket.connect();
    }
  }, [currentUser.id]);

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
    if (socket.connected) socket.emit('user:online', null);
    receivedMessageIds.current.clear();
    setTypingUsers({});
    setCurrentUser(EMPTY_STUDENT_USER);
    setUsers([]);
    setSessions([]);
    setTransactions([]);
    setConversations([]);
    setMessages({});
    setReviews([]);
    setDisputes([]);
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
    let currentId = currentUserRef.current.id;
    let isNewUser = false;
    if (!currentId) {
      currentId = 'usr_' + Date.now();
      isNewUser = true;
    }

    const nextUser: User = {
      ...currentUserRef.current,
      ...updated,
      id: currentId,
      creditsAvailable: isNewUser ? 2 : currentUserRef.current.creditsAvailable,
      joinedDate:
        currentUserRef.current.joinedDate ||
        new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    };

    // 1. Optimistic React state update
    setCurrentUser(nextUser);
    setUsers((uList) =>
      uList.some((u) => u.id === currentId)
        ? uList.map((u) => (u.id === currentId ? nextUser : u))
        : [nextUser, ...uList]
    );
    try {
      localStorage.setItem('swapskill_current_user_id', currentId);
    } catch {}

    // 2. Persist to MongoDB Atlas
    try {
      await api.updateUser(currentId, isNewUser ? nextUser : updated);
      addToast('Profile updated successfully!', 'Your changes have been saved to MongoDB.', 'success');
    } catch (err: any) {
      console.error('MongoDB sync error:', err);
      addToast('Save Warning', 'Could not sync update to database: ' + (err.message || ''), 'error');
      throw err;
    }
  };

  // 0A. Host an Open Session for Other Students
  const hostSession = async (input: HostSessionInput) => {
    const host = currentUserRef.current;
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
    slots.forEach(upsertSession);

    if (addToProfileSkills) {
      const alreadyTeaches = host.skillsTeaching.some(
        (st) => st.skillName.toLowerCase() === input.skillName.trim().toLowerCase()
      );
      if (!alreadyTeaches) {
        const nextTeaching = [
          ...host.skillsTeaching,
          {
            id: 'ts_' + Date.now(),
            skillName: input.skillName.trim(),
            category: input.skillCategory,
            proficiency: input.skillLevel,
            description: input.description,
            sessionCount: 0,
          },
        ];
        setCurrentUser((prev) => ({ ...prev, skillsTeaching: nextTeaching }));
        setUsers((uList) =>
          uList.map((u) => (u.id === host.id ? { ...u, skillsTeaching: nextTeaching } : u))
        );
        api.updateUser(host.id, { skillsTeaching: nextTeaching }).catch(() => {});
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
    if (!conversationId) return;
    activeConvRef.current = conversationId;
  }, []);

  const leaveConversation = useCallback((conversationId: string) => {
    if (!conversationId) return;
    if (activeConvRef.current === conversationId) {
      activeConvRef.current = null;
    }
  }, []);

  const emitTyping = useCallback((conversationId: string, isTyping: boolean) => {
    if (!conversationId || !socket.connected) return;
    socket.emit(isTyping ? 'typing:start' : 'typing:stop', conversationId);
  }, []);

  const markConversationRead = useCallback((conversationId: string) => {
    if (!conversationId) return;
    setConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c))
    );
    if (socket.connected) socket.emit('message:read', conversationId);
  }, []);

  const sendMessage = async (conversationId: string, text: string) => {
    emitTyping(conversationId, false);
    try {
      const payload = { conversationId, text, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
      if (socket.connected) {
        const response = await socket.timeout(10000).emitWithAck('message:send', payload);
        if (!response?.ok) throw new Error(response?.error || 'Please try again.');
        recordMessage(response.message);
      } else {
        recordMessage(await api.sendMessage(payload));
      }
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
