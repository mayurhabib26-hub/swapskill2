import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { ConversationModel, MessageModel, UserModel } from './models';
import type { Conversation, Message, User } from '../src/types';

type ChatProfile = Pick<User, 'id' | 'name' | 'avatar' | 'major' | 'skillsTeaching'>;

const cachedThreads = new Map<string, { memberIds: string[] }>();
const cachedMessages = new Map<string, Message>();
const isDBReady = () => mongoose.connection.readyState === 1;

const conversationId = (userId: string, peerId: string) =>
  `chat_${Buffer.from(JSON.stringify([userId, peerId].sort())).toString('base64url')}`;

export const getChatPeerId = (id: string, userId: string): string | undefined => {
  if (typeof id !== 'string' || !id.startsWith('chat_') || !userId) return;
  try {
    const members: unknown = JSON.parse(Buffer.from(id.slice(5), 'base64url').toString());
    if (!Array.isArray(members) || members.length !== 2) return;
    const peerId = members.find((member) => member !== userId);
    if (typeof peerId === 'string' && peerId && id === conversationId(userId, peerId)) return peerId;
  } catch {
    return;
  }
};

const chatView = (id: string, peerId: string, peer?: ChatProfile): Conversation => ({
  id,
  participantId: peerId,
  participantName: peer?.name || 'Peer',
  participantAvatar: peer?.avatar || '',
  participantMajor: peer?.major || 'Student',
  participantSkill: peer?.skillsTeaching?.[0]?.skillName || 'Skill Exchange',
  lastMessage: 'Started a new conversation',
  lastMessageTimestamp: 'Just now',
  unreadCount: 0,
});

export const createChat = async (userId: string, peerId: string, cachedUsers: User[]) => {
  if (typeof peerId !== 'string' || !peerId || userId === peerId) {
    throw new Error('Choose another student to start a chat.');
  }

  const usingDB = isDBReady();
  const profiles = usingDB
    ? await UserModel.find({ id: { $in: [userId, peerId] } }, 'id name avatar major skillsTeaching').lean<ChatProfile[]>()
    : cachedUsers;
  const sender = profiles.find((user) => user.id === userId);
  const peer = profiles.find((user) => user.id === peerId);
  if (!sender || !peer) throw new Error('Student profile not found.');

  const id = conversationId(userId, peerId);
  const senderView = chatView(id, peerId, peer);
  const memberIds = [userId, peerId].sort();
  if (usingDB) {
    await ConversationModel.updateOne({ id }, { $setOnInsert: { ...senderView, memberIds } }, { upsert: true });
  } else {
    cachedThreads.set(id, { memberIds });
  }

  return { senderView, peerView: chatView(id, userId, sender) };
};

const getUserMessages = async (userId: string, peerId?: string): Promise<Message[]> => {
  if (isDBReady()) {
    const pairs = peerId
      ? [{ senderId: userId, receiverId: peerId }, { senderId: peerId, receiverId: userId }]
      : [{ senderId: userId }, { receiverId: userId }];
    return MessageModel.find({ $or: pairs, $nor: [{ senderId: userId, receiverId: userId }] })
      .sort({ createdAt: 1, _id: 1 }).lean<Message[]>();
  }

  return [...cachedMessages.values()].filter((message) => {
    if (message.senderId === message.receiverId) return false;
    return (message.senderId === userId && (!peerId || message.receiverId === peerId)) ||
      (message.receiverId === userId && (!peerId || message.senderId === peerId));
  });
};

const peerFromMessage = (message: Message, userId: string) =>
  message.senderId === userId ? message.receiverId : message.senderId;

export const listChats = async (userId: string, cachedUsers: User[]) => {
  const usingDB = isDBReady();
  const [threads, messages] = await Promise.all([
    usingDB
      ? ConversationModel.find({ memberIds: userId }, 'memberIds').sort({ createdAt: -1 }).lean<{ memberIds: string[] }[]>()
      : [...cachedThreads.values()].filter((thread) => thread.memberIds.includes(userId)),
    getUserMessages(userId),
  ]);

  const messagesByPeer = new Map<string, Message[]>();
  for (const message of messages) {
    const peerId = peerFromMessage(message, userId);
    const history = messagesByPeer.get(peerId);
    if (history) history.push(message);
    else messagesByPeer.set(peerId, [message]);
  }

  const peerIds = new Set<string>();
  // Newest messages first, followed by threads that have no messages yet.
  for (const message of messages.toReversed()) peerIds.add(peerFromMessage(message, userId));
  for (const thread of threads) {
    const peerId = thread.memberIds?.find((memberId) => memberId !== userId);
    if (peerId) peerIds.add(peerId);
  }

  const profiles = usingDB
    ? await UserModel.find({ id: { $in: [...peerIds] } }, 'id name avatar major skillsTeaching').lean<ChatProfile[]>()
    : cachedUsers;
  const profileById = new Map(profiles.map((profile) => [profile.id, profile]));

  // Older conversations used a shared ID based on the recipient's name. Group
  // their messages by the actual sender/recipient pair to recover each chat.
  return [...peerIds].map((peerId) => {
    const id = conversationId(userId, peerId);
    const view = chatView(id, peerId, profileById.get(peerId));
    const history = messagesByPeer.get(peerId);
    const latest = history?.at(-1);
    if (history && latest) {
      view.lastMessage = latest.text;
      view.lastMessageTimestamp = latest.timestamp;
      view.unreadCount = history.filter((message) => message.receiverId === userId && !message.read).length;
      view.legacyIds = [...new Set(history.map((message) => message.conversationId))].filter((oldId) => oldId !== id);
    }
    return view;
  });
};

export const listChatMessages = async (userId: string, peerId?: string) => {
  const grouped: Record<string, Message[]> = {};
  for (const message of await getUserMessages(userId, peerId)) {
    const id = conversationId(userId, peerFromMessage(message, userId));
    (grouped[id] ??= []).push({ ...message, conversationId: id });
  }
  return grouped;
};

export const saveChatMessage = async (userId: string, payload: Partial<Message>, cachedUsers: User[]) => {
  const id = payload?.conversationId;
  const peerId = id && getChatPeerId(id, userId);
  if (!peerId || typeof payload.text !== 'string' || !payload.text.trim()) {
    throw new Error('A conversation and message are required.');
  }
  const usingDB = isDBReady();
  const peerExists = usingDB ? await UserModel.exists({ id: peerId }) : cachedUsers.some((user) => user.id === peerId);
  if (!peerExists) throw new Error('Student profile not found.');

  const message: Message = {
    id: `msg_${randomUUID()}`,
    conversationId: id,
    senderId: userId,
    receiverId: peerId,
    text: payload.text.trim(),
    timestamp: typeof payload.timestamp === 'string' && payload.timestamp.trim()
      ? payload.timestamp
      : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    read: false,
  };

  if (usingDB) {
    await MessageModel.create(message);
  } else {
    cachedMessages.set(message.id, message);
  }
  return message;
};

export const readChatMessages = async (userId: string, peerId: string) => {
  if (isDBReady()) {
    await MessageModel.updateMany({ senderId: peerId, receiverId: userId, read: false }, { $set: { read: true } });
  } else {
    for (const message of cachedMessages.values()) {
      if (message.senderId === peerId && message.receiverId === userId) message.read = true;
    }
  }
};
