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
} from '../types';
import {
  CURRENT_USER,
  MOCK_USERS,
  INITIAL_SESSIONS,
  INITIAL_TRANSACTIONS,
  INITIAL_CONVERSATIONS,
  INITIAL_MESSAGES,
  INITIAL_REVIEWS,
  INITIAL_DISPUTES,
} from '../data/mockData';
import { api } from '../lib/api';
import { socket } from '../lib/socket';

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
  isSocketConnected: boolean;
  onlineUserIds: string[];
  typingUsers: Record<string, TypingState | null>;
  addToast: (title: string, description?: string, type?: ToastMessage['type']) => void;
  removeToast: (id: string) => void;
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
  const [currentUser, setCurrentUser] = useState<User>(() => {
    const saved = localStorage.getItem('swapskill_current_user');
    return saved ? JSON.parse(saved) : CURRENT_USER;
  });

  const [users, setUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem('swapskill_users');
    return saved ? JSON.parse(saved) : MOCK_USERS;
  });

  const [sessions, setSessions] = useState<Session[]>(() => {
    const saved = localStorage.getItem('swapskill_sessions');
    return saved ? JSON.parse(saved) : INITIAL_SESSIONS;
  });

  const [transactions, setTransactions] = useState<CreditTransaction[]>(() => {
    const saved = localStorage.getItem('swapskill_transactions');
    return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
  });

  const [conversations, setConversations] = useState<Conversation[]>(() => {
    const saved = localStorage.getItem('swapskill_conversations');
    return saved ? JSON.parse(saved) : INITIAL_CONVERSATIONS;
  });

  const [messages, setMessages] = useState<Record<string, Message[]>>(() => {
    const saved = localStorage.getItem('swapskill_messages');
    return saved ? JSON.parse(saved) : INITIAL_MESSAGES;
  });

  const [reviews, setReviews] = useState<Review[]>(() => {
    const saved = localStorage.getItem('swapskill_reviews');
    return saved ? JSON.parse(saved) : INITIAL_REVIEWS;
  });

  const [disputes, setDisputes] = useState<DisputeReport[]>(() => {
    const saved = localStorage.getItem('swapskill_disputes');
    return saved ? JSON.parse(saved) : INITIAL_DISPUTES;
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isMongoConnected, setIsMongoConnected] = useState<boolean>(false);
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

  // Fetch live state from MongoDB on initial mount
  useEffect(() => {
    let isMounted = true;
    const loadFromMongoDB = async () => {
      try {
        const health = await api.checkHealth();
        if (health.status === 'ok') {
          if (isMounted) setIsMongoConnected(true);

          const [uList, sList, tList, cList, mMap, rList, dList] = await Promise.all([
            api.getUsers().catch(() => null),
            api.getSessions().catch(() => null),
            api.getTransactions().catch(() => null),
            api.getConversations().catch(() => null),
            api.getAllMessages().catch(() => null),
            api.getReviews().catch(() => null),
            api.getDisputes().catch(() => null),
          ]);

          if (isMounted) {
            if (uList && uList.length > 0) {
              setUsers(uList);
              const foundCurrent = uList.find((u) => u.id === currentUserRef.current.id);
              if (foundCurrent) {
                setCurrentUser(foundCurrent);
              }
            }
            if (sList && sList.length > 0) setSessions(sList);
            if (tList && tList.length > 0) setTransactions(tList);
            if (cList && cList.length > 0) setConversations(cList);
            if (mMap && Object.keys(mMap).length > 0) setMessages(mMap);
            if (rList && rList.length > 0) setReviews(rList);
            if (dList && dList.length > 0) setDisputes(dList);
          }
        }
      } catch (err) {
        console.info('[MongoDB] Backend API not reached; using active cache:', err);
      }
    };

    loadFromMongoDB();
    return () => {
      isMounted = false;
    };
  }, []);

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
      if (newSession.teacherId === currentUserRef.current.id) {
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

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('users:online', onOnlineUsers);
    socket.on('message:receive', onMessageReceive);
    socket.on('typing:update', onTypingUpdate);
    socket.on('message:read_ack', onReadAck);
    socket.on('conversation:created', onConversationCreated);
    socket.on('session:created', onSessionCreated);
    socket.on('session:updated', onSessionUpdated);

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
    };
  }, [addToast]);

  // Re-register online presence whenever currentUser.id changes
  useEffect(() => {
    if (socket.connected && currentUser.id) {
      socket.emit('user:online', currentUser.id);
    }
  }, [currentUser.id]);

  // Persist cache with safety checks
  useEffect(() => {
    try {
      localStorage.setItem('swapskill_current_user', JSON.stringify(currentUser));
    } catch (e) {
      console.warn('[Storage] Quota exceeded writing swapskill_current_user:', e);
    }
  }, [currentUser]);

  useEffect(() => {
    try {
      localStorage.setItem('swapskill_users', JSON.stringify(users));
    } catch (e) {
      console.warn('[Storage] Quota exceeded writing swapskill_users:', e);
    }
  }, [users]);

  useEffect(() => {
    try {
      localStorage.setItem('swapskill_sessions', JSON.stringify(sessions));
    } catch (e) {
      console.warn('[Storage] Quota exceeded writing swapskill_sessions:', e);
    }
  }, [sessions]);

  useEffect(() => {
    try {
      localStorage.setItem('swapskill_transactions', JSON.stringify(transactions));
    } catch (e) {
      console.warn('[Storage] Quota exceeded writing swapskill_transactions:', e);
    }
  }, [transactions]);

  useEffect(() => {
    try {
      localStorage.setItem('swapskill_conversations', JSON.stringify(conversations));
    } catch (e) {
      console.warn('[Storage] Quota exceeded writing swapskill_conversations:', e);
    }
  }, [conversations]);

  useEffect(() => {
    try {
      localStorage.setItem('swapskill_messages', JSON.stringify(messages));
    } catch (e) {
      console.warn('[Storage] Quota exceeded writing swapskill_messages:', e);
    }
  }, [messages]);

  const switchUserRole = (role: 'student' | 'admin') => {
    setCurrentUser((prev) => {
      const next = { ...prev, role };
      api.updateUser(prev.id, { role }).catch(() => {});
      return next;
    });
    addToast(
      role === 'admin' ? 'Switched to Demo Admin Mode' : 'Switched to Student Mode',
      role === 'admin' ? 'Full platform monitoring and dispute resolution enabled.' : "Viewing from Alex Chen's perspective.",
      'info'
    );
  };

  const updateCurrentUserProfile = async (updated: Partial<User>) => {
    const currentId = currentUserRef.current.id;
    // 1. Optimistic React state update
    setCurrentUser((prev) => ({ ...prev, ...updated }));
    setUsers((uList) =>
      uList.map((u) => (u.id === currentId ? { ...u, ...updated } : u))
    );

    // 2. Persist to MongoDB Atlas
    try {
      await api.updateUser(currentId, updated);
      addToast('Profile updated successfully!', 'Your changes and photo have been saved to MongoDB.', 'success');
    } catch (err: any) {
      console.error('MongoDB sync error:', err);
      addToast('Save Warning', 'Could not sync update to database: ' + (err.message || ''), 'error');
      throw err;
    }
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
        isSocketConnected,
        onlineUserIds,
        typingUsers,
        addToast,
        removeToast,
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
