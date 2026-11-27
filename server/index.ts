import dns from 'node:dns';
try {
  dns.setDefaultResultOrder('ipv4first');
} catch {}

import http from 'node:http';
import express, { Request, Response } from 'express';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB, getDBStatus } from './db';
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

// Initialize Socket.IO on Node.js HTTP server
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

// Track online users: userId -> Set of socket IDs
const onlineUsers = new Map<string, Set<string>>();
const socketToUser = new Map<string, string>();

const broadcastOnlineUsers = () => {
  io.emit('users:online', Array.from(onlineUsers.keys()));
};

// In-memory fallback cache
let cachedUsers = [...MOCK_USERS];
let cachedSessions = [...INITIAL_SESSIONS];
let cachedTransactions = [...INITIAL_TRANSACTIONS];
let cachedReviews = [...INITIAL_REVIEWS];
let cachedConversations = [...INITIAL_CONVERSATIONS];
let cachedMessages: Record<string, any[]> = { ...INITIAL_MESSAGES };
let cachedDisputes = [...INITIAL_DISPUTES];
let cachedCategories = [...SKILL_CATEGORIES];

const isDBReady = () => mongoose.connection.readyState === 1;

// ── Socket.IO Real-Time Communication ──
io.on('connection', (socket) => {
  console.log(`[Socket.IO] Client connected: ${socket.id}`);

  // Register user presence and personal notification room
  socket.on('user:online', (userId: string) => {
    if (!userId) return;

    // Remove previous mapping if user switched roles/accounts on same socket
    const prevUserId = socketToUser.get(socket.id);
    if (prevUserId && prevUserId !== userId) {
      socket.leave(`user:${prevUserId}`);
      const prevSet = onlineUsers.get(prevUserId);
      if (prevSet) {
        prevSet.delete(socket.id);
        if (prevSet.size === 0) onlineUsers.delete(prevUserId);
      }
    }

    socketToUser.set(socket.id, userId);
    socket.join(`user:${userId}`);

    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }
    onlineUsers.get(userId)!.add(socket.id);
    broadcastOnlineUsers();
  });

  // Join & leave conversation rooms
  socket.on('conversation:join', (conversationId: string) => {
    if (!conversationId) return;
    socket.join(`conv:${conversationId}`);
  });

  socket.on('conversation:leave', (conversationId: string) => {
    if (!conversationId) return;
    socket.leave(`conv:${conversationId}`);
  });

  // Real-time chat message send + MongoDB persistence
  socket.on('message:send', async (msgPayload: any, ack?: (res: any) => void) => {
    try {
      const msg = {
        ...msgPayload,
        id: msgPayload.id || `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: msgPayload.timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read: false,
      };

      if (isDBReady()) {
        await MessageModel.findOneAndUpdate(
          { id: msg.id },
          { $setOnInsert: msg },
          { upsert: true, new: true }
        );
        await ConversationModel.findOneAndUpdate(
          { id: msg.conversationId },
          {
            $set: {
              lastMessage: msg.text,
              lastMessageTimestamp: msg.timestamp,
            },
          }
        );
      } else {
        if (!cachedMessages[msg.conversationId]) cachedMessages[msg.conversationId] = [];
        if (!cachedMessages[msg.conversationId].some((m) => m.id === msg.id)) {
          cachedMessages[msg.conversationId].push(msg);
        }
        cachedConversations = cachedConversations.map((c) =>
          c.id === msg.conversationId
            ? { ...c, lastMessage: msg.text, lastMessageTimestamp: msg.timestamp }
            : c
        );
      }

      // Broadcast to active conversation room and both users' personal rooms
      io.to(`conv:${msg.conversationId}`)
        .to(`user:${msg.receiverId}`)
        .to(`user:${msg.senderId}`)
        .emit('message:receive', msg);

      if (typeof ack === 'function') ack({ ok: true, message: msg });
    } catch (error: any) {
      console.error('[Socket.IO] Error handling message:send:', error.message);
      if (typeof ack === 'function') ack({ ok: false, error: error.message });
    }
  });

  // Typing indicators
  socket.on('typing:start', ({ conversationId, userId, userName }: { conversationId: string; userId: string; userName: string }) => {
    if (!conversationId) return;
    socket.to(`conv:${conversationId}`).emit('typing:update', {
      conversationId,
      userId,
      userName,
      isTyping: true,
    });
  });

  socket.on('typing:stop', ({ conversationId, userId }: { conversationId: string; userId: string }) => {
    if (!conversationId) return;
    socket.to(`conv:${conversationId}`).emit('typing:update', {
      conversationId,
      userId,
      isTyping: false,
    });
  });

  // Read receipts
  socket.on('message:read', async ({ conversationId, userId }: { conversationId: string; userId: string }) => {
    if (!conversationId || !userId) return;
    try {
      if (isDBReady()) {
        await MessageModel.updateMany(
          { conversationId, receiverId: userId, read: false },
          { $set: { read: true } }
        );
        await ConversationModel.findOneAndUpdate(
          { id: conversationId },
          { $set: { unreadCount: 0 } }
        );
      }
      io.to(`conv:${conversationId}`).emit('message:read_ack', { conversationId, readerId: userId });
    } catch (error: any) {
      console.error('[Socket.IO] Error handling message:read:', error.message);
    }
  });

  // Disconnect cleanup
  socket.on('disconnect', () => {
    const userId = socketToUser.get(socket.id);
    if (userId) {
      socketToUser.delete(socket.id);
      const userSockets = onlineUsers.get(userId);
      if (userSockets) {
        userSockets.delete(socket.id);
        if (userSockets.size === 0) {
          onlineUsers.delete(userId);
          broadcastOnlineUsers();
        }
      }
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

// ── Users ──
app.get('/api/users', async (_req: Request, res: Response) => {
  try {
    if (isDBReady()) {
      const users = await UserModel.find().lean();
      if (users.length > 0) return res.json(users);
    }
    res.json(cachedUsers);
  } catch (error: any) {
    res.json(cachedUsers);
  }
});

app.get('/api/users/:id', async (req: Request, res: Response) => {
  try {
    if (isDBReady()) {
      const user = await UserModel.findOne({ id: req.params.id }).lean();
      if (user) return res.json(user);
    }
    const found = cachedUsers.find((u) => u.id === req.params.id);
    if (!found) return res.status(404).json({ error: 'User not found' });
    res.json(found);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/users', async (req: Request, res: Response) => {
  try {
    if (isDBReady()) {
      const newUser = await UserModel.create(req.body);
      return res.status(201).json(newUser);
    }
    cachedUsers.push(req.body);
    res.status(201).json(req.body);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

app.put('/api/users/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    console.log(`[Server] PUT /api/users/${id} received, payload size:`, JSON.stringify(req.body).length, 'bytes');

    if (isDBReady()) {
      const updated = await UserModel.findOneAndUpdate(
        { id },
        { $set: req.body },
        { returnDocument: 'after', upsert: true }
      ).lean();
      console.log(`[MongoDB] User ${id} updated/upserted in database successfully.`);
      return res.json(updated);
    }

    const idx = cachedUsers.findIndex((u) => u.id === id);
    if (idx !== -1) {
      cachedUsers[idx] = { ...cachedUsers[idx], ...req.body };
      return res.json(cachedUsers[idx]);
    } else {
      const newUser = { id, ...req.body };
      cachedUsers.push(newUser);
      return res.json(newUser);
    }
  } catch (error: any) {
    console.error(`[Server] Error updating user ${req.params.id}:`, error.message);
    res.status(500).json({ error: error.message });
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

// ── Sessions ──
app.get('/api/sessions', async (_req: Request, res: Response) => {
  try {
    if (isDBReady()) {
      const sessions = await SessionModel.find().sort({ createdAt: -1 }).lean();
      return res.json(sessions);
    }
    res.json(cachedSessions);
  } catch (error: any) {
    res.json(cachedSessions);
  }
});

app.post('/api/sessions', async (req: Request, res: Response) => {
  try {
    let created = req.body;
    if (isDBReady()) {
      created = await SessionModel.create(req.body);
    } else {
      cachedSessions.unshift(req.body);
    }

    // Real-time notification to teacher and learner
    io.to(`user:${created.teacherId}`)
      .to(`user:${created.learnerId}`)
      .emit('session:created', created);

    res.status(201).json(created);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

app.put('/api/sessions/:id', async (req: Request, res: Response) => {
  try {
    let updated: any = null;
    if (isDBReady()) {
      updated = await SessionModel.findOneAndUpdate(
        { id: req.params.id },
        { $set: req.body },
        { new: true }
      ).lean();
    } else {
      const idx = cachedSessions.findIndex((s) => s.id === req.params.id);
      if (idx !== -1) {
        cachedSessions[idx] = { ...cachedSessions[idx], ...req.body };
        updated = cachedSessions[idx];
      }
    }

    if (!updated) {
      return res.status(404).json({ error: 'Session not found' });
    }

    io.to(`user:${updated.teacherId}`)
      .to(`user:${updated.learnerId}`)
      .emit('session:updated', updated);

    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ── Credit Transactions ──
app.get('/api/transactions', async (_req: Request, res: Response) => {
  try {
    if (isDBReady()) {
      const transactions = await TransactionModel.find().sort({ createdAt: -1 }).lean();
      return res.json(transactions);
    }
    res.json(cachedTransactions);
  } catch (error: any) {
    res.json(cachedTransactions);
  }
});

app.post('/api/transactions', async (req: Request, res: Response) => {
  try {
    if (isDBReady()) {
      const newTx = await TransactionModel.create(req.body);
      return res.status(201).json(newTx);
    }
    cachedTransactions.unshift(req.body);
    res.status(201).json(req.body);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// ── Reviews ──
app.get('/api/reviews', async (_req: Request, res: Response) => {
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

app.post('/api/reviews', async (req: Request, res: Response) => {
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

// ── Conversations & Messages ──
app.get('/api/conversations', async (_req: Request, res: Response) => {
  try {
    if (isDBReady()) {
      const conversations = await ConversationModel.find().sort({ lastMessageTimestamp: -1 }).lean();
      return res.json(conversations);
    }
    res.json(cachedConversations);
  } catch (error: any) {
    res.json(cachedConversations);
  }
});

app.post('/api/conversations', async (req: Request, res: Response) => {
  try {
    let conv = req.body;
    if (isDBReady()) {
      conv = await ConversationModel.findOneAndUpdate(
        { id: req.body.id },
        { $setOnInsert: req.body },
        { upsert: true, new: true }
      ).lean();
    } else if (!cachedConversations.some((c) => c.id === req.body.id)) {
      cachedConversations.unshift(req.body);
    }
    io.to(`user:${conv.participantId}`).emit('conversation:created', conv);
    res.status(201).json(conv);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

app.get('/api/messages', async (_req: Request, res: Response) => {
  try {
    if (isDBReady()) {
      const allMessages = await MessageModel.find().sort({ createdAt: 1 }).lean();
      const grouped: Record<string, any[]> = {};
      for (const m of allMessages) {
        if (!grouped[m.conversationId]) grouped[m.conversationId] = [];
        grouped[m.conversationId].push(m);
      }
      return res.json(grouped);
    }
    res.json(cachedMessages);
  } catch (error: any) {
    res.json(cachedMessages);
  }
});

app.get('/api/messages/:conversationId', async (req: Request, res: Response) => {
  try {
    if (isDBReady()) {
      const messages = await MessageModel.find({ conversationId: req.params.conversationId }).sort({ createdAt: 1 }).lean();
      return res.json(messages);
    }
    const msgs = cachedMessages[req.params.conversationId] || [];
    res.json(msgs);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/messages', async (req: Request, res: Response) => {
  try {
    let msg = req.body;
    if (isDBReady()) {
      msg = await MessageModel.create(req.body);
      await ConversationModel.findOneAndUpdate(
        { id: req.body.conversationId },
        {
          $set: {
            lastMessage: req.body.text,
            lastMessageTimestamp: req.body.timestamp || new Date().toISOString(),
          },
        }
      );
    } else {
      const convId = req.body.conversationId;
      if (!cachedMessages[convId]) cachedMessages[convId] = [];
      cachedMessages[convId].push(req.body);
    }

    io.to(`conv:${msg.conversationId}`)
      .to(`user:${msg.receiverId}`)
      .to(`user:${msg.senderId}`)
      .emit('message:receive', msg);

    res.status(201).json(msg);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// ── Disputes ──
app.get('/api/disputes', async (_req: Request, res: Response) => {
  try {
    if (isDBReady()) {
      const disputes = await DisputeModel.find().sort({ createdAt: -1 }).lean();
      return res.json(disputes);
    }
    res.json(cachedDisputes);
  } catch (error: any) {
    res.json(cachedDisputes);
  }
});

app.put('/api/disputes/:id', async (req: Request, res: Response) => {
  try {
    if (isDBReady()) {
      const updated = await DisputeModel.findOneAndUpdate(
        { id: req.params.id },
        { $set: req.body },
        { new: true }
      ).lean();
      return res.json(updated);
    }
    const idx = cachedDisputes.findIndex((d) => d.id === req.params.id);
    if (idx !== -1) {
      cachedDisputes[idx] = { ...cachedDisputes[idx], ...req.body };
      return res.json(cachedDisputes[idx]);
    }
    res.status(404).json({ error: 'Dispute not found' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ── Seed Endpoint ──
app.post('/api/seed', async (_req: Request, res: Response) => {
  try {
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

// Start HTTP + Socket.IO server immediately
httpServer.listen(PORT, () => {
  console.log(`[Server] SwapSkill Node.js + Socket.IO Backend listening on http://localhost:${PORT}`);
  connectDB().catch((err) => {
    console.warn('[Server] Initial connection pending:', err.message);
  });
});
