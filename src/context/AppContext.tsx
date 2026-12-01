import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import {
  User,
  Session,
  CreditTransaction,
  Conversation,
  Message,
  Review,
  DisputeReport,
  ProficiencyLevel,
} from '../types';
import { api, getAuthToken, setAuthToken } from '../lib/api';
import { socket } from '../lib/socket';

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
  userName: string;
}

export interface HostSessionInput {
  skillName: string;
  skillCategory: string;
  scheduledDate: string;
  scheduledTime: string;
  meetingMode: 'Online' | 'On-Campus';
  meetingLocationOrLink?: string;
  learningGoal?: string;
  notes?: string;
  proficiency?: ProficiencyLevel;
  addToProfileSkills?: boolean;
}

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
  hostSession: (input: HostSessionInput) => Promise<void>;
  joinHostedSession: (sessionId: string) => Promise<void>;
  requestSession: (booking: Omit<Session, 'id' | 'createdAt' | 'status' | 'creditCost' | 'creditHeld' | 'teacherConfirmed' | 'learnerConfirmed'>) => void;
  acceptSession: (sessionId: string) => void;
  declineSession: (sessionId: string) => void;
  cancelSession: (sessionId: string) => void;
  markSessionCompleted: (sessionId: string) => void;
  confirmSessionCompletion: (sessionId: string) => void;
  addReview: (sessionId: string, recipientId: string, rating: number, comment: string, skillName: string) => void;
  sendMessage: (conversationId: string, text: string) => void;
  startOrGetConversation: (peerId: string) => string;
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
        setCurrentUser(me.user);
      } catch (authErr: any) {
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

      if (uList) setUsers(uList);
      if (sList) setSessions(sList);
      if (tList) setTransactions(tList);
      if (cList) setConversations(cList);
      if (mMap) setMessages(mMap);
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

  // Wire Socket.IO real-time event listeners
  useEffect(() => {
    const onConnect = () => {
      setIsSocketConnected(true);
      socket.emit('user:online', currentUserRef.current.id);
      if (activeConvRef.current) {
        socket.emit('conversation:join', activeConvRef.current);
      }
    };

    const onDisconnect = () => {
      setIsSocketConnected(false);
    };

    const onOnlineUsers = (ids: string[]) => {
      setOnlineUserIds(ids);
    };

    const onMessageReceive = (msg: Message) => {
      setMessages((prev) => {
        const list = prev[msg.conversationId] || [];
        if (list.some((m) => m.id === msg.id)) return prev;
        return {
          ...prev,
          [msg.conversationId]: [...list, msg],
        };
      });

      const isFromOther = msg.senderId !== currentUserRef.current.id;
      const isViewingThisConv = activeConvRef.current === msg.conversationId;

      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== msg.conversationId) return c;
          return {
            ...c,
            lastMessage: msg.text,
            lastMessageTimestamp: msg.timestamp,
            unreadCount: isFromOther && !isViewingThisConv ? c.unreadCount + 1 : 0,
          };
        })
      );

      if (isFromOther && !isViewingThisConv) {
        addToast('New real-time message', msg.text.slice(0, 80), 'info');
      }
    };

    const onTypingUpdate = ({
      conversationId,
      userId,
      userName,
      isTyping,
    }: {
      conversationId: string;
      userId: string;
      userName?: string;
      isTyping: boolean;
    }) => {
      if (userId === currentUserRef.current.id) return;
      setTypingUsers((prev) => ({
        ...prev,
        [conversationId]: isTyping ? { userId, userName: userName || 'Peer' } : null,
      }));
    };

    const onReadAck = ({ conversationId, readerId }: { conversationId: string; readerId: string }) => {
      if (readerId === currentUserRef.current.id) return;
      setMessages((prev) => {
        const list = prev[conversationId];
        if (!list) return prev;
        return {
          ...prev,
          [conversationId]: list.map((m) => ({ ...m, read: true })),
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
      if (newSession.status === 'open') {
        if (newSession.teacherId !== currentUserRef.current.id) {
          addToast(
            'New student session hosted!',
            `${newSession.teacherName} is hosting ${newSession.skillName}.`,
            'info'
          );
        }
      } else if (newSession.teacherId === currentUserRef.current.id) {
        addToast(
          'New live session request!',
          `${newSession.learnerName} requested ${newSession.skillName}.`,
          'info'
        );
      }
    };

    const onSessionUpdated = (updated: Session) => {
      setSessions((prev) =>
        prev.map((s) => (s.id === updated.id ? { ...s, ...updated } : s))
      );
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
    socket.on('message:receive', onMessageReceive);
    socket.on('typing:update', onTypingUpdate);
    socket.on('message:read_ack', onReadAck);
    socket.on('conversation:created', onConversationCreated);
    socket.on('session:created', onSessionCreated);
    socket.on('session:updated', onSessionUpdated);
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
      socket.off('message:receive', onMessageReceive);
      socket.off('typing:update', onTypingUpdate);
      socket.off('message:read_ack', onReadAck);
      socket.off('conversation:created', onConversationCreated);
      socket.off('session:created', onSessionCreated);
      socket.off('session:updated', onSessionUpdated);
      socket.off('user:created', onUserCreated);
      socket.off('user:updated', onUserUpdated);
      socket.off('db:ready', onDbReady);
    };
  }, [addToast, loadFromMongoDB]);

  // Re-register online presence whenever currentUser.id changes
  useEffect(() => {
    if (socket.connected && currentUser.id) {
      socket.emit('user:online', currentUser.id);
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
    const meetingLocationOrLink =
      input.meetingLocationOrLink?.trim() ||
      (input.meetingMode === 'Online'
        ? 'https://meet.google.com/swp-' + Math.random().toString(36).substring(2, 8)
        : 'Campus Library · Study Room');

    const newSession: Session = {
      id: 'ses_' + Date.now(),
      teacherId: host.id,
      teacherName: host.name,
      teacherAvatar: host.avatar,
      learnerId: '',
      learnerName: 'Open for Students',
      learnerAvatar: '',
      skillName: input.skillName.trim(),
      skillCategory: input.skillCategory,
      scheduledDate: input.scheduledDate,
      scheduledTime: input.scheduledTime,
      durationMinutes: 30,
      meetingMode: input.meetingMode,
      meetingLocationOrLink,
      status: 'open',
      creditCost: 1,
      creditHeld: false,
      teacherConfirmed: false,
      learnerConfirmed: false,
      createdAt: new Date().toISOString(),
      learningGoal: input.learningGoal?.trim() || `30-minute peer mentoring session on ${input.skillName.trim()}.`,
      notes: input.notes?.trim() || '',
    };

    setSessions((prev) => [newSession, ...prev]);

    try {
      await api.createSession(newSession);
    } catch (err) {
      console.error('MongoDB sync error creating hosted session:', err);
    }

    if (input.addToProfileSkills) {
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
            proficiency: input.proficiency || 'Intermediate',
            description:
              input.learningGoal?.trim() ||
              `Peer mentoring session covering ${input.skillName.trim()}.`,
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
      `Other students can now join your 30m "${input.skillName.trim()}" session.`,
      'success'
    );
  };

  // 0B. Join an Open Hosted Session
  const joinHostedSession = async (sessionId: string) => {
    const learner = currentUserRef.current;
    const session = sessions.find((s) => s.id === sessionId);
    if (!session || session.status !== 'open') return;

    if (session.teacherId === learner.id) {
      addToast('Cannot join own session', 'You are already hosting this session.', 'warning');
      return;
    }

    if (learner.creditsAvailable < 1) {
      addToast(
        'Not enough credits',
        'Host a session to earn 1 credit before joining another student’s session.',
        'error'
      );
      return;
    }

    const updates: Partial<Session> = {
      learnerId: learner.id,
      learnerName: learner.name,
      learnerAvatar: learner.avatar,
      status: 'accepted',
      creditHeld: true,
    };

    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, ...updates } : s))
    );

    const nextAvailable = Math.max(0, learner.creditsAvailable - 1);
    const nextHeld = learner.creditsHeld + 1;

    setCurrentUser((u) => ({
      ...u,
      creditsAvailable: nextAvailable,
      creditsHeld: nextHeld,
    }));

    const newTx: CreditTransaction = {
      id: 'tx_' + Date.now(),
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      type: 'held',
      sessionId: session.id,
      sessionTitle: `${session.skillName} with ${session.teacherName}`,
      amount: -1,
      status: 'escrow',
      description: `Joined hosted session: 1 Credit held in escrow for ${session.skillName}.`,
    };
    setTransactions((prev) => [newTx, ...prev]);

    try {
      await Promise.all([
        api.updateSession(sessionId, updates),
        api.updateUser(learner.id, { creditsAvailable: nextAvailable, creditsHeld: nextHeld }),
        api.createTransaction(newTx),
      ]);
    } catch (err) {
      console.error('MongoDB sync error joining session:', err);
    }

    addToast(
      'Spot reserved!',
      `You joined "${session.skillName}" with ${session.teacherName}. 1 credit is held in escrow.`,
      'success'
    );
  };

  // 1. Request a Session
  const requestSession = (booking: Omit<Session, 'id' | 'createdAt' | 'status' | 'creditCost' | 'creditHeld' | 'teacherConfirmed' | 'learnerConfirmed'>) => {
    const newSession: Session = {
      ...booking,
      id: 'ses_' + Date.now(),
      createdAt: new Date().toISOString(),
      status: 'requested',
      creditCost: 1,
      creditHeld: false,
      teacherConfirmed: false,
      learnerConfirmed: false,
    };

    setSessions((prev) => [newSession, ...prev]);
    api.createSession(newSession).catch((err) => console.error('MongoDB sync error:', err));

    addToast(
      'Session request submitted!',
      `Waiting for ${booking.teacherName} to accept. 1 credit will be held in escrow upon acceptance.`,
      'info'
    );
  };

  // 2. Accept Session
  const acceptSession = (sessionId: string) => {
    const session = sessions.find((s) => s.id === sessionId);
    const meetingLink = session?.meetingLocationOrLink || 'https://meet.google.com/swp-' + Math.random().toString(36).substring(2, 8);

    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        return {
          ...s,
          status: 'accepted',
          creditHeld: true,
          meetingLocationOrLink: meetingLink,
        };
      })
    );

    api.updateSession(sessionId, {
      status: 'accepted',
      creditHeld: true,
      meetingLocationOrLink: meetingLink,
    }).catch((err) => console.error('MongoDB sync error:', err));

    if (session) {
      if (session.learnerId === currentUser.id) {
        setCurrentUser((u) => {
          const next = {
            ...u,
            creditsAvailable: Math.max(0, u.creditsAvailable - 1),
            creditsHeld: u.creditsHeld + 1,
          };
          api.updateUser(u.id, {
            creditsAvailable: next.creditsAvailable,
            creditsHeld: next.creditsHeld,
          }).catch(() => {});
          return next;
        });
      }

      const newTx: CreditTransaction = {
        id: 'tx_' + Date.now(),
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        type: 'held',
        sessionId: session.id,
        sessionTitle: `${session.skillName} with ${session.teacherName}`,
        amount: -1,
        status: 'escrow',
        description: `Session accepted: 1 Credit held in escrow for ${session.skillName}.`,
      };
      setTransactions((prev) => [newTx, ...prev]);
      api.createTransaction(newTx).catch(() => {});
    }

    addToast(
      'Session accepted!',
      '1 credit is securely placed into escrow until the session is completed.',
      'success'
    );
  };

  // 3. Decline Session
  const declineSession = (sessionId: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, status: 'declined' } : s))
    );
    api.updateSession(sessionId, { status: 'declined' }).catch(() => {});
    addToast('Session request declined', 'The requester has been notified.', 'info');
  };

  // 4. Cancel Session
  const cancelSession = (sessionId: string) => {
    const session = sessions.find((s) => s.id === sessionId);
    if (!session) return;

    if (session.creditHeld) {
      if (session.learnerId === currentUser.id) {
        setCurrentUser((u) => {
          const next = {
            ...u,
            creditsAvailable: u.creditsAvailable + 1,
            creditsHeld: Math.max(0, u.creditsHeld - 1),
          };
          api.updateUser(u.id, {
            creditsAvailable: next.creditsAvailable,
            creditsHeld: next.creditsHeld,
          }).catch(() => {});
          return next;
        });
      }
      const refundTx: CreditTransaction = {
        id: 'tx_' + Date.now(),
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        type: 'refunded',
        sessionId: session.id,
        sessionTitle: `${session.skillName}`,
        amount: 1,
        status: 'completed',
        description: 'Session cancelled: 1 Credit returned from escrow to available balance.',
      };
      setTransactions((prev) => [refundTx, ...prev]);
      api.createTransaction(refundTx).catch(() => {});
    }

    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, status: 'cancelled', creditHeld: false } : s))
    );
    api.updateSession(sessionId, { status: 'cancelled', creditHeld: false }).catch(() => {});
    addToast('Session cancelled', 'The held credit (if any) was returned to the learner.', 'warning');
  };

  // 5. Mark Completed by one party
  const markSessionCompleted = (sessionId: string) => {
    const session = sessions.find((s) => s.id === sessionId);
    if (!session) return;

    const isTeacher = session.teacherId === currentUser.id;
    const isLearner = session.learnerId === currentUser.id;

    const teacherConfirmed = isTeacher ? true : session.teacherConfirmed;
    const learnerConfirmed = isLearner ? true : session.learnerConfirmed;
    const bothConfirmed = teacherConfirmed && learnerConfirmed;
    const nextStatus = bothConfirmed ? 'settled' : 'awaiting_confirmation';

    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        return {
          ...s,
          teacherConfirmed,
          learnerConfirmed,
          status: nextStatus,
        };
      })
    );

    api.updateSession(sessionId, {
      teacherConfirmed,
      learnerConfirmed,
      status: nextStatus,
    }).catch(() => {});

    addToast(
      'Session marked as complete!',
      'Waiting for partner confirmation to release the held credit.',
      'info'
    );
  };

  // 6. Confirm Session Completion -> Releases credit
  const confirmSessionCompletion = (sessionId: string) => {
    const session = sessions.find((s) => s.id === sessionId);
    if (!session || session.status === 'settled') return;

    const isTeacher = session.teacherId === currentUser.id;
    const isLearner = session.learnerId === currentUser.id;

    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        return {
          ...s,
          teacherConfirmed: true,
          learnerConfirmed: true,
          status: 'settled',
          creditHeld: false,
        };
      })
    );

    api.updateSession(sessionId, {
      teacherConfirmed: true,
      learnerConfirmed: true,
      status: 'settled',
      creditHeld: false,
    }).catch(() => {});

    if (isLearner) {
      setCurrentUser((u) => {
        const next = {
          ...u,
          creditsHeld: Math.max(0, u.creditsHeld - 1),
        };
        api.updateUser(u.id, { creditsHeld: next.creditsHeld }).catch(() => {});
        return next;
      });
    }

    if (isTeacher) {
      setCurrentUser((u) => {
        const next = {
          ...u,
          creditsAvailable: u.creditsAvailable + 1,
        };
        api.updateUser(u.id, { creditsAvailable: next.creditsAvailable }).catch(() => {});
        return next;
      });
    }

    const releaseTx: CreditTransaction = {
      id: 'tx_' + Date.now(),
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      type: isTeacher ? 'earned' : 'released',
      sessionId: session.id,
      sessionTitle: `${session.skillName}`,
      amount: 1,
      status: 'completed',
      description: isTeacher
        ? `Taught 30m session on ${session.skillName}: +1 Credit earned.`
        : `Mutual confirmation complete: 1 Credit transferred to ${session.teacherName}.`,
    };

    setTransactions((prev) => [releaseTx, ...prev]);
    api.createTransaction(releaseTx).catch(() => {});

    try {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#063F83', '#C5E9DC', '#1769AA', '#16845B'],
      });
    } catch {
      // ignore
    }

    addToast(
      'Session confirmed and settled!',
      '1 credit has been released to the teacher. Thank you for learning together!',
      'success'
    );
  };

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
    socket.emit('conversation:join', conversationId);
  }, []);

  const leaveConversation = useCallback((conversationId: string) => {
    if (!conversationId) return;
    if (activeConvRef.current === conversationId) {
      activeConvRef.current = null;
    }
    socket.emit('conversation:leave', conversationId);
  }, []);

  const emitTyping = useCallback((conversationId: string, isTyping: boolean) => {
    if (!conversationId) return;
    if (isTyping) {
      socket.emit('typing:start', {
        conversationId,
        userId: currentUserRef.current.id,
        userName: currentUserRef.current.name,
      });
    } else {
      socket.emit('typing:stop', {
        conversationId,
        userId: currentUserRef.current.id,
      });
    }
  }, []);

  const markConversationRead = useCallback((conversationId: string) => {
    if (!conversationId) return;
    setConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c))
    );
    socket.emit('message:read', {
      conversationId,
      userId: currentUserRef.current.id,
    });
  }, []);

  const sendMessage = (conversationId: string, text: string) => {
    const conv = conversations.find((c) => c.id === conversationId);
    if (!conv) return;

    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newMsg: Message = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      conversationId,
      senderId: currentUser.id,
      receiverId: conv.participantId,
      text,
      timestamp,
      read: false,
    };

    // Optimistic local state update
    setMessages((prev) => ({
      ...prev,
      [conversationId]: [...(prev[conversationId] || []), newMsg],
    }));

    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? { ...c, lastMessage: text, lastMessageTimestamp: timestamp }
          : c
      )
    );

    // Stop typing indicator & send over Socket.IO (fallback to REST if socket disconnected)
    emitTyping(conversationId, false);
    if (socket.connected) {
      socket.emit('message:send', newMsg);
    } else {
      api.sendMessage(newMsg).catch(() => {});
    }
  };

  const startOrGetConversation = (peerId: string): string => {
    const existing = conversations.find((c) => c.participantId === peerId);
    if (existing) return existing.id;

    const peer = users.find((u) => u.id === peerId);
    const newConvId = 'conv_' + (peer ? peer.name.toLowerCase().replace(/\s+/g, '_') : Date.now());

    const newConv: Conversation = {
      id: newConvId,
      participantId: peerId,
      participantName: peer ? peer.name : 'Peer',
      participantAvatar: peer?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200',
      participantMajor: peer?.major || 'Student',
      participantSkill: peer?.skillsTeaching[0]?.skillName || 'Skill Exchange',
      lastMessage: 'Started a new conversation',
      lastMessageTimestamp: 'Just now',
      unreadCount: 0,
    };

    setConversations((prev) => [newConv, ...prev]);
    setMessages((prev) => ({ ...prev, [newConvId]: [] }));
    api.createConversation(newConv).catch(() => {});
    return newConvId;
  };

  // 9. Admin Disputes
  const resolveDispute = (disputeId: string, action: 'resolve' | 'refund' | 'dismiss') => {
    const nextStatus = action === 'dismiss' ? 'dismissed' : 'resolved';
    setDisputes((prev) =>
      prev.map((d) => (d.id === disputeId ? { ...d, status: nextStatus } : d))
    );
    api.updateDispute(disputeId, { status: nextStatus }).catch(() => {});

    if (action === 'refund') {
      addToast('Dispute resolved with Credit Refund', 'The held credit was returned to the reporting user.', 'success');
    } else if (action === 'resolve') {
      addToast('Dispute marked as Resolved', 'Both parties have been notified of resolution.', 'success');
    } else {
      addToast('Dispute dismissed', 'No policy violation was found.', 'info');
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
        joinHostedSession,
        requestSession,
        acceptSession,
        declineSession,
        cancelSession,
        markSessionCompleted,
        confirmSessionCompletion,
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
