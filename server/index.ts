import dns from 'node:dns';
try {
  dns.setDefaultResultOrder('ipv4first');
} catch {}

import http from 'node:http';
import crypto from 'node:crypto';
import express, { type Request, type Response, type NextFunction } from 'express';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB, getDBStatus } from './db';
import { CreditError, creditEntry } from './creditRules';
import { createCreditSession, listWalletEntries, performSessionAction, publishHostedSession, requestHostedSlot, reviewCreditDispute } from './wallet';
import { STARTER_CREDITS } from '../src/lib/credits';
import { ChatUnavailableError, conversationId as chatConversationId, createChat, getChatPeerId, listChatMessages, listChats, readChatMessages, saveChatMessage } from './chat';
import type { Message, MessageReceipt, Session, User } from '../src/types';
import {
  UserModel,
  SessionModel,
  TransactionModel,
  ReviewModel,
  ConversationModel,
  MessageModel,
  DisputeModel,
  SkillCategoryModel,
} from './models';
import {
  MOCK_USERS,
  INITIAL_SESSIONS,
  INITIAL_TRANSACTIONS,
  INITIAL_REVIEWS,
  INITIAL_CONVERSATIONS,
  INITIAL_MESSAGES,
  INITIAL_DISPUTES,
  SKILL_CATEGORIES,
} from '../src/data/mockData';

dotenv.config();

const app = express();
const httpServer = http.createServer(app);
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// Initialize Socket.IO on Node.js HTTP server
const io = new SocketIOServer(httpServer, {
  pingInterval: 10000,
  pingTimeout: 5000,
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

// Track online users: userId -> Set of socket IDs
const onlineUsers = new Map<string, Set<string>>();

const broadcastOnlineUsers = () => {
  io.emit('users:online', Array.from(onlineUsers.keys()));
};

// Empty in-memory fallback cache (never pre-seeded with fake mock data)
let cachedUsers: any[] = [];
let cachedReviews: any[] = [];
let cachedDisputes: any[] = [];
let cachedCategories = [...SKILL_CATEGORIES];

const isDBReady = () => mongoose.connection.readyState === 1;

// ── Auth Helpers & Middleware ──
const AUTH_SECRET =
  process.env.AUTH_SECRET ||
  crypto.createHash('sha256').update(process.cwd()).digest('hex');

interface AuthRequest extends Request {
  authUserId?: string;
}

const hashPassword = (password: string): string => {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
};

const verifyPassword = (password: string, stored: string): boolean => {
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
};

const signToken = (userId: string): string => {
  const payload = Buffer.from(
    JSON.stringify({
      sub: userId,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
};

const verifyToken = (token: string): { sub: string } | null => {
  try {
    const [payloadB64, sigB64] = token.split('.');
    if (!payloadB64 || !sigB64) return null;
    const expectedSig = crypto
      .createHmac('sha256', AUTH_SECRET)
      .update(payloadB64)
      .digest('base64url');
    const actualBuf = Buffer.from(sigB64);
    const expectedBuf = Buffer.from(expectedSig);
    if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
      return null;
    }
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!decoded?.sub || !decoded?.exp || decoded.exp < Date.now()) {
      return null;
    }
    return { sub: decoded.sub };
  } catch {
    return null;
  }
};

const requireAuth = (req: AuthRequest, res: Response, next: NextFunction) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const payload = token ? verifyToken(token) : null;
  if (!payload?.sub) {
    return res.status(401).json({ error: 'Authentication required. Please sign in or sign up.' });
  }
  req.authUserId = payload.sub;
  next();
};

const sanitizeUser = (userDoc: any) => {
  if (!userDoc) return userDoc;
  const plain = typeof userDoc.toObject === 'function' ? userDoc.toObject() : { ...userDoc };
  delete plain.passwordHash;
  return plain;
};

const liveProfile = (user: User) => {
  const { email, creditsAvailable, creditsHeld, ...profile } = user;
  return profile;
};

const sendChatMessage = async (userId: string, payload: Parameters<typeof saveChatMessage>[1]) => {
  const emitMessage = (msg: Message) => {
    io.to(`chat:${msg.conversationId}`).to(`user:${msg.senderId}`).to(`user:${msg.receiverId}`)
      .emit('message:receive', msg);
  };
  return saveChatMessage(userId, payload, emitMessage);
};

const markChatRead = async (userId: string, conversationId: string, ids: unknown, peerId: string) => {
  if (!Array.isArray(ids) || ids.length > 250 || ids.some((id) => typeof id !== 'string' || !id)) {
    throw new Error('Invalid message list.');
  }
  const messageIds = await readChatMessages(userId, peerId, ids);
  const receipt: MessageReceipt = { conversationId, readerId: userId, messageIds };
  if (messageIds.length) io.to(`user:${peerId}`).to(`user:${userId}`).emit('message:read_ack', receipt);
  return receipt;
};

io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  const userId = typeof token === 'string' && verifyToken(token)?.sub;
  if (!userId) return next(new Error('Authentication required.'));
  socket.data.userId = userId;
  next();
});

// ── Socket.IO Real-Time Communication ──
io.on('connection', (socket) => {
  console.log(`[Socket.IO] Client connected: ${socket.id}`);

  const userId: string = socket.data.userId;
  socket.join(`user:${userId}`);
  const userSockets = onlineUsers.get(userId) ?? new Set<string>();
  userSockets.add(socket.id);
  onlineUsers.set(userId, userSockets);
  broadcastOnlineUsers();

  socket.on('conversation:join', (conversationId: string) => {
    if (getChatPeerId(conversationId, userId)) socket.join(`chat:${conversationId}`);
  });
  socket.on('conversation:leave', (conversationId: string) => {
    if (getChatPeerId(conversationId, userId)) socket.leave(`chat:${conversationId}`);
  });

  // Real-time chat message send + MongoDB persistence
  socket.on('message:send', async (msgPayload: Partial<Message>, ack?: (res: any) => void) => {
    try {
      const message = await sendChatMessage(userId, msgPayload);
      if (typeof ack === 'function') ack({ ok: true, message });
    } catch (error: any) {
      console.error('[Socket.IO] Error handling message:send:', error.message);
      if (typeof ack === 'function') ack({ ok: false, error: error.message });
    }
  });

  // Typing indicators
  const sendTypingUpdate = (conversationId: string, isTyping: boolean) => {
    const peerId = getChatPeerId(conversationId, userId);
    if (!peerId) return;
    socket.to(`user:${peerId}`).emit('typing:update', { conversationId, userId, isTyping });
  };
  socket.on('typing:start', (conversationId: string) => sendTypingUpdate(conversationId, true));
  socket.on('typing:stop', (conversationId: string) => sendTypingUpdate(conversationId, false));

  // Read receipts
  // Disconnect cleanup
  socket.on('disconnect', () => {
    userSockets.delete(socket.id);
    if (userSockets.size === 0) {
      onlineUsers.delete(userId);
      broadcastOnlineUsers();
    }
    console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
  });
});

// ── Health Check ──
app.get('/api/health', async (_req: Request, res: Response) => {
  const dbStatus = getDBStatus();
  res.json({
    status: isDBReady() ? 'ok' : 'connecting',
    database: isDBReady() ? 'connected' : 'connecting_or_retrying',
    socketIo: 'active',
    onlineUsers: onlineUsers.size,
    dbStatus,
    timestamp: new Date().toISOString(),
  });
});

// ── Authentication Routes (Public) ──
app.post('/api/auth/signup', async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanName = String(name).trim();

    if (!isDBReady()) return res.status(503).json({ error: 'Registration is temporarily unavailable. Please try again shortly.' });
    if (await UserModel.exists({ email: cleanEmail })) {
      return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    }

    const userPayload = {
      id: 'usr_' + crypto.randomUUID(),
      name: cleanName,
      email: cleanEmail,
      passwordHash: hashPassword(String(password)),
      avatar: '',
      role: 'student' as const,
      university: '',
      major: '',
      year: 'Freshman (1st Year)',
      bio: '',
      rating: 5.0,
      reviewCount: 0,
      creditsAvailable: STARTER_CREDITS,
      creditsHeld: 0,
      skillsTeaching: [],
      skillsLearning: [],
      languages: ['English'],
      availability: [],
      joinedDate: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      verifiedStudent: true,
    };

    const starter = creditEntry(userPayload.id, 'starter', STARTER_CREDITS);
    const createdUser = await mongoose.connection.transaction(async (db) => {
      const [user] = await UserModel.create([userPayload], { session: db });
      await TransactionModel.create([starter], { session: db });
      return user;
    });

    const safeUser = sanitizeUser(createdUser);
    const token = signToken(safeUser.id);
    io.emit('user:created', liveProfile(safeUser));
    return res.status(201).json({ user: safeUser, token });
  } catch (error: any) {
    if (error.code === 11000) return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    res.status(500).json({ error: 'Signup failed. Please try again.' });
  }
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body || {};
    if (!email?.trim() || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    let userDoc: any = null;

    if (isDBReady()) {
      userDoc = await UserModel.findOne({ email: cleanEmail }).select('+passwordHash').lean();
    } else {
      userDoc = cachedUsers.find((u) => u.email?.toLowerCase() === cleanEmail) || null;
    }

    if (!userDoc) {
      return res.status(401).json({ error: 'No student account found with this email. Please sign up first.' });
    }

    if (userDoc.passwordHash && !verifyPassword(String(password), userDoc.passwordHash)) {
      return res.status(401).json({ error: 'Incorrect email or password.' });
    }

    const safeUser = sanitizeUser(userDoc);
    const token = signToken(safeUser.id);
    return res.json({ user: safeUser, token });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Login failed.' });
  }
});

app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    if (!isDBReady()) return res.status(503).json({ error: 'The profile is temporarily unavailable.' });
    const userDoc = await UserModel.findOne({ id: req.authUserId }).lean();

    if (!userDoc) {
      return res.status(404).json({ error: 'User session no longer exists in database.' });
    }
    return res.json({ user: sanitizeUser(userDoc) });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ── Users (Protected) ──
app.get('/api/users', requireAuth, async (_req: Request, res: Response) => {
  try {
    if (!isDBReady()) return res.status(503).json({ error: 'The directory is temporarily unavailable.' });
    const users = await UserModel.find().lean();
    res.json(users.map(sanitizeUser));
  } catch (error: any) {
    res.status(500).json({ error: 'Could not load the directory.' });
  }
});

app.get('/api/users/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    if (isDBReady()) {
      const user = await UserModel.findOne({ id: req.params.id }).lean();
      if (user) return res.json(sanitizeUser(user));
    }
    const found = cachedUsers.find((u) => u.id === req.params.id);
    if (!found) return res.status(404).json({ error: 'User not found' });
    res.json(sanitizeUser(found));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

const editableProfileFields = ['name', 'avatar', 'university', 'major', 'year', 'bio',
  'skillsTeaching', 'skillsLearning', 'languages', 'availability', 'portfolioLinks'];

app.put('/api/users/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = req.authUserId!;
  if (req.params.id !== id) return res.status(403).json({ error: 'You can only edit your own profile.' });
  const updates = Object.fromEntries(editableProfileFields
    .filter((field) => Object.hasOwn(req.body || {}, field))
    .map((field) => [field, req.body[field]]));
  if (req.body?.role === 'student') updates.role = 'student';
  try {
    if (!isDBReady()) return res.status(503).json({ error: 'The profile is temporarily unavailable.' });
    const updated = await UserModel.findOneAndUpdate({ id }, { $set: updates }, { returnDocument: 'after', runValidators: true }).lean();
    if (!updated) return res.status(404).json({ error: 'Student profile not found.' });
    const safe = sanitizeUser(updated);
    io.emit('user:updated', liveProfile(safe));
    res.json(safe);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// ── Skill Categories ──
app.get('/api/categories', async (_req: Request, res: Response) => {
  try {
    if (isDBReady()) {
      const categories = await SkillCategoryModel.find().lean();
      if (categories.length > 0) return res.json(categories);
    }
    res.json(cachedCategories);
  } catch (error: any) {
    res.json(cachedCategories);
  }
});

// ── Sessions (Protected) ──
const sessionView = (session: Session, userId?: string): Session => {
  const isParticipant = userId && (session.teacherId === userId || session.learnerId === userId);
  const confirmed = ['accepted', 'awaiting_confirmation', 'completed', 'settled'].includes(session.status);
  return isParticipant && confirmed ? session : { ...session, meetingLocationOrLink: undefined };
};

app.get('/api/sessions', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    if (!isDBReady()) throw new CreditError('Sessions are temporarily unavailable.', 503);
    const userId = req.authUserId!;
    const admin = await UserModel.exists({ id: userId, role: 'admin' });
    const filter = admin ? {} : { $or: [{ status: 'open' as const }, { teacherId: userId }, { learnerId: userId }] };
    const sessions = await SessionModel.find(filter).sort({ createdAt: -1 }).lean<Session[]>();
    res.json(sessions.map((session) => sessionView(session, userId)));
  } catch (error) {
    sendCreditError(res, error);
  }
});

const sendCreditError = (res: Response, error: unknown) => {
  if (error instanceof CreditError) return res.status(error.status).json({ error: error.message });
  console.error('[Wallet]', error);
  return res.status(500).json({ error: 'Could not save the wallet update. Please try again.' });
};

const announceSession = ({ session, slot, notices }: { session: Session; slot?: Session; notices: Awaited<ReturnType<typeof performSessionAction>>['notices'] }, event: 'session:created' | 'session:updated') => {
  if (slot) io.emit('session:updated', sessionView(slot));
  if (session.status === 'open' || !session.learnerId) io.emit(event, sessionView(session));
  else io.to(`user:${session.teacherId}`).to(`user:${session.learnerId}`).emit(event, sessionView(session, session.teacherId));
  for (const notice of notices) io.to(`user:${notice.id}`).emit('wallet:updated', notice);
};

app.post('/api/sessions/hosted', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const published = await publishHostedSession(req.authUserId!, req.body);
    const slots = published.slots.map((slot) => sessionView(slot));
    if (published.updatedProfile) io.emit('user:updated', liveProfile(sanitizeUser(published.updatedProfile)));
    for (const slot of slots) io.emit('session:created', slot);
    res.status(201).json(slots);
  } catch (error) {
    sendCreditError(res, error);
  }
});

app.post('/api/sessions/:id/request', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const result = await requestHostedSlot(req.params.id as string, req.authUserId!);
    announceSession(result, 'session:created');
    res.status(201).json({ session: sessionView(result.session), slot: sessionView(result.slot) });
  } catch (error) {
    sendCreditError(res, error);
  }
});

app.post('/api/sessions', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    if (req.body?.status !== 'requested') throw new CreditError('Use the host form to publish available slots.', 400);
    const result = await createCreditSession(req.authUserId!, req.body || {});
    announceSession(result, 'session:created');
    res.status(201).json(sessionView(result.session, req.authUserId));
  } catch (error) {
    sendCreditError(res, error);
  }
});

app.put('/api/sessions/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const action = req.body?.action;
    const result = await performSessionAction(req.params.id as string, req.authUserId!, action);
    announceSession(result, 'session:updated');
    if (action === 'accept') {
      io.to(`user:${result.session.teacherId}`).to(`user:${result.session.learnerId}`)
        .emit('session:confirmed', sessionView(result.session));
    }
    res.json({ session: sessionView(result.session, req.authUserId), slot: result.slot && sessionView(result.slot) });
  } catch (error) {
    sendCreditError(res, error);
  }
});

app.get('/api/transactions', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = req.authUserId!;
  try {
    if (!isDBReady()) throw new CreditError('The credit wallet is temporarily unavailable.', 503);
    const entries = await listWalletEntries(id);
    res.json(entries);
  } catch (error) {
    sendCreditError(res, error);
  }
});

// ── Reviews (Protected) ──
app.get('/api/reviews', requireAuth, async (_req: Request, res: Response) => {
  try {
    if (isDBReady()) {
      const reviews = await ReviewModel.find().sort({ createdAt: -1 }).lean();
      return res.json(reviews);
    }
    res.json(cachedReviews);
  } catch (error: any) {
    res.json(cachedReviews);
  }
});

app.post('/api/reviews', requireAuth, async (req: Request, res: Response) => {
  try {
    if (isDBReady()) {
      const newReview = await ReviewModel.create(req.body);
      return res.status(201).json(newReview);
    }
    cachedReviews.unshift(req.body);
    res.status(201).json(req.body);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// ── Conversations & Messages (Protected) ──
const sendChatError = (res: Response, error: unknown, status: number) => {
  const code = error instanceof ChatUnavailableError ? 503 : status;
  res.status(code).json({ error: error instanceof Error ? error.message : 'Messaging request failed.' });
};

app.get('/api/conversations', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    res.json(await listChats(req.authUserId!));
  } catch (error: any) {
    sendChatError(res, error, 500);
  }
});

app.post('/api/conversations', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { senderView, peerView } = await createChat(req.authUserId!, req.body?.participantId);
    io.to(`user:${req.authUserId}`).emit('conversation:created', senderView);
    io.to(`user:${senderView.participantId}`).emit('conversation:created', peerView);
    res.status(201).json(senderView);
  } catch (error: any) {
    sendChatError(res, error, 400);
  }
});

app.get('/api/messages', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    res.json(await listChatMessages(req.authUserId!));
  } catch (error: any) {
    sendChatError(res, error, 500);
  }
});

app.get('/api/messages/:conversationId', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = req.params.conversationId as string;
  const userId = req.authUserId!;
  const peerId = getChatPeerId(id, userId);
  if (!peerId) return res.status(404).json({ error: 'Conversation not found.' });
  try {
    const messages = await listChatMessages(userId, peerId);
    res.json(messages[id] || []);
  } catch (error: any) {
    sendChatError(res, error, 500);
  }
});

app.post('/api/messages', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    res.status(201).json(await sendChatMessage(req.authUserId!, req.body));
  } catch (error: any) {
    sendChatError(res, error, 400);
  }
});

app.post('/api/messages/:conversationId/read', requireAuth, async (req: AuthRequest, res: Response) => {
  const conversationId = req.params.conversationId as string;
  const userId = req.authUserId!;
  const peerId = getChatPeerId(conversationId, userId);
  if (!peerId) return res.status(404).json({ error: 'Conversation not found.' });
  try {
    res.json(await markChatRead(userId, conversationId, req.body?.messageIds, peerId));
  } catch (error) {
    sendChatError(res, error, 400);
  }
});

// ── Disputes (Protected) ──
app.get('/api/disputes', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    if (isDBReady()) {
      const id = req.authUserId!;
      const isAdmin = await UserModel.exists({ id, role: 'admin' });
      const filter = isAdmin ? {} : { $or: [{ reporterId: id }, { reportedUserId: id }] };
      const disputes = await DisputeModel.find(filter).sort({ createdAt: -1 }).lean();
      return res.json(disputes);
    }
    res.json(cachedDisputes);
  } catch (error: any) {
    res.json(cachedDisputes);
  }
});

app.put('/api/disputes/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { dispute, result } = await reviewCreditDispute(req.params.id as string, req.authUserId!, req.body?.action);
    if (result) announceSession(result, 'session:updated');
    res.json(dispute);
  } catch (error) {
    sendCreditError(res, error);
  }
});

// ── Seed Endpoint ──
app.post('/api/seed', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    if (!await UserModel.exists({ id: req.authUserId!, role: 'admin' })) {
      return res.status(403).json({ error: 'Admin access required.' });
    }
    if (!isDBReady()) {
      return res.status(503).json({ error: 'Database is still establishing connection' });
    }
    await Promise.all([
      UserModel.deleteMany({}),
      SessionModel.deleteMany({}),
      TransactionModel.deleteMany({}),
      ReviewModel.deleteMany({}),
      ConversationModel.deleteMany({}),
      MessageModel.deleteMany({}),
      DisputeModel.deleteMany({}),
      SkillCategoryModel.deleteMany({}),
    ]);
    const insertedUsers = await UserModel.insertMany(MOCK_USERS);
    const insertedCategories = await SkillCategoryModel.insertMany(SKILL_CATEGORIES);
    const insertedSessions = await SessionModel.insertMany(INITIAL_SESSIONS);
    const insertedTransactions = await TransactionModel.insertMany(INITIAL_TRANSACTIONS);
    const insertedReviews = await ReviewModel.insertMany(INITIAL_REVIEWS);
    const insertedConversations = await ConversationModel.insertMany(INITIAL_CONVERSATIONS);
    const allMessages = Object.values(INITIAL_MESSAGES).flat();
    const insertedMessages = await MessageModel.insertMany(allMessages);
    const insertedDisputes = await DisputeModel.insertMany(INITIAL_DISPUTES);

    res.json({
      success: true,
      inserted: {
        users: insertedUsers.length,
        categories: insertedCategories.length,
        sessions: insertedSessions.length,
        transactions: insertedTransactions.length,
        reviews: insertedReviews.length,
        conversations: insertedConversations.length,
        messages: insertedMessages.length,
        disputes: insertedDisputes.length,
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

const connectWithRetry = () => {
  connectDB().catch((err) => {
      console.warn('[Server] MongoDB connection failed; retrying in 10s:', err.message);
      setTimeout(connectWithRetry, 10000);
    });
};

let messageChangeStream: ReturnType<typeof MessageModel.watch> | null = null;

const startMessageChangeStream = () => {
  if (messageChangeStream) return;
  try {
    const stream = MessageModel.watch(
      [{ $match: { operationType: { $in: ['insert', 'update', 'replace'] } } }],
      { fullDocument: 'updateLookup' }
    );
    messageChangeStream = stream;

    stream.on('change', (change: any) => {
      const doc = change?.fullDocument;
      if (!doc?.id || !doc?.senderId || !doc?.receiverId || doc.senderId === doc.receiverId) return;
      const convId = chatConversationId(doc.senderId, doc.receiverId);

      if (change.operationType === 'insert') {
        const message: Message = {
          id: doc.id,
          conversationId: convId,
          senderId: doc.senderId,
          receiverId: doc.receiverId,
          text: doc.text,
          timestamp: doc.timestamp,
          read: Boolean(doc.read),
          createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : undefined,
          orderKey: doc._id ? String(doc._id) : undefined,
        };
        io.to(`chat:${convId}`).to(`user:${doc.senderId}`).to(`user:${doc.receiverId}`)
          .emit('message:receive', message);
      } else if (change.operationType === 'update' && doc.read) {
        const receipt: MessageReceipt = {
          conversationId: convId,
          readerId: doc.receiverId,
          messageIds: [doc.id],
        };
        io.to(`user:${doc.senderId}`).to(`user:${doc.receiverId}`).emit('message:read_ack', receipt);
      }
    });

    stream.on('error', (err: any) => {
      console.warn('[MongoDB] Message change stream closed:', err?.message || err);
      messageChangeStream = null;
      stream.close().catch(() => {});
    });

    stream.on('close', () => {
      if (messageChangeStream === stream) messageChangeStream = null;
    });
  } catch (err: any) {
    console.warn('[MongoDB] Message change stream unavailable:', err?.message || err);
    messageChangeStream = null;
  }
};

mongoose.connection.on('connected', () => {
  io.emit('db:ready');
  startMessageChangeStream();
});

// Start HTTP + Socket.IO server immediately
httpServer.listen(PORT, () => {
  console.log(`[Server] SwapSkill Node.js + Socket.IO Backend listening on http://localhost:${PORT}`);
  connectWithRetry();
});
