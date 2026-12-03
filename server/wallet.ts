import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import type { ClientSession } from 'mongoose';
import type { CreditTransaction, Session } from '../src/types';
import { isSessionDuration, sessionCreditCost, STARTER_CREDITS, type SessionAction } from '../src/lib/credits';
import { DisputeModel, SessionModel, TransactionModel, UserModel } from './models';
import { CreditError, creditEntry, planSessionAction } from './creditRules';
import { HOST_LEVELS, isAvailableSlot, meetLink, type HostedSessionInput } from '../src/lib/hostedSessions';

type WalletNotice = { id: string; creditsAvailable: number; creditsHeld: number; transaction: CreditTransaction };

const requireWalletDB = () => {
  if (mongoose.connection.readyState !== 1) throw new CreditError('The credit wallet is temporarily unavailable. Try again shortly.', 503);
};

async function applyWalletChanges(session: Session, changes: ReturnType<typeof planSessionAction>['changes'], db: ClientSession) {
  const notices: WalletNotice[] = [];
  for (const change of changes) {
    const wallet = await UserModel.findOneAndUpdate(
      { id: change.userId, creditsAvailable: { $gte: Math.max(0, -change.available) }, creditsHeld: { $gte: Math.max(0, -change.held) } },
      { $inc: { creditsAvailable: change.available, creditsHeld: change.held } },
      { session: db, returnDocument: 'after' },
    ).lean();
    if (!wallet) {
      throw new CreditError(change.type === 'held'
        ? `This session requires ${change.held} available credits.`
        : 'The reserved credits could not be found. Contact support to review this booking.');
    }
    const transaction = creditEntry(change.userId, change.type, session.creditCost, session);
    await TransactionModel.create([transaction], { session: db });
    if (change.type === 'released' || change.type === 'refunded') {
      await TransactionModel.updateOne(
        { userId: change.userId, sessionId: session.id, type: 'held' },
        { $set: { status: 'completed' } },
        { session: db },
      );
    }
    notices.push({ id: wallet.id, creditsAvailable: wallet.creditsAvailable, creditsHeld: wallet.creditsHeld, transaction });
  }
  return notices;
}

export async function createCreditSession(userId: string, input: Partial<Session>) {
  requireWalletDB();
  const { durationMinutes, startsAt, skillName, skillCategory, scheduledDate, scheduledTime, meetingMode } = input;
  if (!isSessionDuration(durationMinutes)) throw new CreditError('Choose a 30, 60, or 90 minute session.', 400);
  const start = typeof startsAt === 'string' ? new Date(startsAt) : null;
  if (!start || !Number.isFinite(start.getTime()) || start.getTime() <= Date.now()) {
    throw new CreditError('Choose a future date and time for the session.', 400);
  }
  if (typeof skillName !== 'string' || !skillName.trim() || typeof skillCategory !== 'string' ||
      typeof scheduledDate !== 'string' || typeof scheduledTime !== 'string' ||
      (meetingMode !== 'Online' && meetingMode !== 'On-Campus' && meetingMode !== 'Both')) {
    throw new CreditError('Enter the skill, schedule, and meeting format.', 400);
  }
  const isOpen = input.status === 'open';
  if (!isOpen && input.status !== 'requested') throw new CreditError('Choose a valid booking type.', 400);
  const teacherId = isOpen ? userId : input.teacherId;
  if (typeof teacherId !== 'string' || !teacherId || (!isOpen && teacherId === userId)) {
    throw new CreditError('Choose another user to teach the session.', 400);
  }
  const id = `ses_${randomUUID()}`;

  return mongoose.connection.transaction(async (db) => {
    const teacher = await UserModel.findOne({ id: teacherId }).session(db).lean();
    const learner = isOpen ? null : await UserModel.findOne({ id: userId }).session(db).lean();
    if (!teacher || (!isOpen && !learner)) throw new CreditError('Student profile not found.', 404);
    const booking: Omit<Session, 'createdAt'> = {
      id,
      teacherId,
      teacherName: teacher.name,
      teacherAvatar: teacher.avatar,
      learnerId: learner?.id || '',
      learnerName: learner?.name || 'Open for Students',
      learnerAvatar: learner?.avatar || '',
      skillName: skillName.trim(),
      skillCategory,
      scheduledDate,
      scheduledTime,
      startsAt: start.toISOString(),
      durationMinutes,
      meetingMode,
      meetingLocationOrLink: input.meetingLocationOrLink,
      learningGoal: input.learningGoal,
      notes: input.notes,
      status: isOpen ? 'open' : 'requested',
      creditCost: sessionCreditCost(durationMinutes),
      creditHeld: !isOpen,
      teacherConfirmed: false,
      learnerConfirmed: false,
    };
    const [stored] = await SessionModel.create([booking], { session: db });
    const session = stored.toObject() as unknown as Session;
    const notices = isOpen ? [] : await applyWalletChanges(session, [
      { userId, available: -session.creditCost, held: session.creditCost, type: 'held' },
    ], db);
    return { session, notices };
  });
}

export async function publishHostedSession(userId: string, input: Partial<HostedSessionInput>) {
  requireWalletDB();
  const { skillName, skillCategory, title, description, topics, skillLevel, durationMinutes, startsAt } = input;
  const link = typeof input.meetingLocationOrLink === 'string' && meetLink(input.meetingLocationOrLink);
  if (typeof skillName !== 'string' || !skillName.trim() || typeof skillCategory !== 'string' ||
      typeof title !== 'string' || !title.trim() || title.length > 120 ||
      typeof description !== 'string' || !description.trim() || description.length > 2000 ||
      !Array.isArray(topics) || !topics.length || topics.length > 12 ||
      topics.some((topic) => typeof topic !== 'string' || !topic.trim() || topic.length > 120) ||
      !skillLevel || !HOST_LEVELS.includes(skillLevel) || !isSessionDuration(durationMinutes)) {
    throw new CreditError('Enter a skill, title, description, topics, level, and duration.', 400);
  }
  if (!link) throw new CreditError('Paste a valid Google Meet meeting link.', 400);
  if (!Array.isArray(startsAt) || !startsAt.length || startsAt.length > 12 ||
      startsAt.some((value) => typeof value !== 'string' || !(Date.parse(value) > Date.now()))) {
    throw new CreditError('Add between 1 and 12 future time slots.', 400);
  }
  const times = startsAt.map((value) => Date.parse(value)).sort((a, b) => a - b);
  if (times.some((time, index) => index > 0 && time - times[index - 1] < durationMinutes * 60_000)) {
    throw new CreditError('The time slots overlap. Leave enough time for each lesson.', 400);
  }
  const hostedSeriesId = `host_${randomUUID()}`;

  return mongoose.connection.transaction(async (db) => {
    const teacher = await UserModel.findOne({ id: userId }).session(db).lean();
    if (!teacher) throw new CreditError('Student profile not found.', 404);
    const slots = times.map((time): Omit<Session, 'createdAt'> => {
      const start = new Date(time);
      return {
        id: `slot_${randomUUID()}`,
        hostedSeriesId,
        slotReserved: false,
        title: title.trim(),
        description: description.trim(),
        topics: topics.map((topic) => topic.trim()),
        skillLevel,
        skillName: skillName.trim(),
        skillCategory,
        teacherId: userId,
        teacherName: teacher.name,
        teacherAvatar: teacher.avatar,
        learnerId: '',
        learnerName: 'Open for Students',
        learnerAvatar: '',
        durationMinutes,
        startsAt: start.toISOString(),
        scheduledDate: start.toISOString().slice(0, 10),
        scheduledTime: start.toISOString().slice(11, 16) + ' UTC',
        meetingMode: 'Online',
        meetingLocationOrLink: link,
        status: 'open',
        creditCost: sessionCreditCost(durationMinutes),
        creditHeld: false,
        teacherConfirmed: false,
        learnerConfirmed: false,
      };
    });
    const stored = await SessionModel.insertMany(slots, { session: db });
    return stored.map((slot) => slot.toObject() as unknown as Session);
  });
}

export async function requestHostedSlot(slotId: string, userId: string) {
  requireWalletDB();
  return mongoose.connection.transaction(async (db) => {
    const slot = await SessionModel.findOne({ id: slotId }).session(db).lean<Session | null>();
    if (!slot || !isAvailableSlot(slot) || userId === slot.teacherId) {
      throw new CreditError('This time slot is no longer available to request.');
    }
    if (!isSessionDuration(slot.durationMinutes)) throw new CreditError('This time slot has an unsupported duration.');
    const learner = await UserModel.findOne({ id: userId }).session(db).lean();
    if (!learner) throw new CreditError('Student profile not found.', 404);
    const { _id, __v, createdAt: _created, updatedAt: _updated, slotReserved, ...terms } =
      slot as Session & { _id?: unknown; __v?: number; updatedAt?: string };
    const booking: Omit<Session, 'createdAt'> = {
      ...terms,
      id: `ses_${randomUUID()}`,
      hostedSlotId: slot.id,
      learnerId: userId,
      learnerName: learner.name,
      learnerAvatar: learner.avatar,
      status: 'requested',
      creditCost: sessionCreditCost(slot.durationMinutes),
      creditHeld: true,
      teacherConfirmed: false,
      learnerConfirmed: false,
    };
    const reserved = await SessionModel.findOneAndUpdate({ id: slot.id, status: 'open', slotReserved: { $ne: true } },
      { $set: { slotReserved: true } }, { session: db, returnDocument: 'after' }).lean<Session | null>();
    if (!reserved) throw new CreditError('This time slot is no longer available to request.');
    const [stored] = await SessionModel.create([booking], { session: db });
    const session = stored.toObject() as unknown as Session;
    const notices = await applyWalletChanges(session, [
      { userId, available: -booking.creditCost, held: booking.creditCost, type: 'held' },
    ], db);
    return { session, slot: reserved, notices };
  });
}

async function updateCreditSession(id: string, userId: string, action: SessionAction | 'review-refund', db: ClientSession) {
  const current = await SessionModel.findOne({ id }).session(db).lean<Session | null>();
  if (!current) throw new CreditError('Session not found.', 404);
  const { updates, changes } = planSessionAction(current, userId, action);
  if (action === 'report-no-show') {
    if (await DisputeModel.exists({ id: `no_show_${id}` }).session(db)) throw new CreditError('This no-show has already been reported.');
    await DisputeModel.create([{
      id: `no_show_${id}`,
      reporterId: userId,
      reporterName: current.learnerName,
      reportedUserId: current.teacherId,
      reportedUserName: current.teacherName,
      sessionId: id,
      sessionTitle: current.skillName,
      reason: 'Teacher no-show',
      details: 'Learner reported that the teacher missed the scheduled session.',
      status: 'open',
    }], { session: db });
  }
  const session = Object.keys(updates).length
    ? await SessionModel.findOneAndUpdate({ id }, { $set: updates }, { session: db, returnDocument: 'after' }).lean<Session | null>()
    : current;
  if (!session) throw new CreditError('Session not found.', 404);
  let slot: Session | undefined;
  if (current.hostedSlotId && (updates.status === 'declined' || updates.status === 'cancelled')) {
    const slotUpdates: Partial<Session> = { slotReserved: false };
    if (action === 'cancel' && current.teacherId === userId) slotUpdates.status = 'cancelled';
    slot = (await SessionModel.findOneAndUpdate({ id: current.hostedSlotId },
      { $set: slotUpdates }, { session: db, returnDocument: 'after' }).lean<Session | null>()) || undefined;
  }
  return { session, slot, notices: await applyWalletChanges(session, changes, db) };
}

const sessionActions: SessionAction[] = ['accept', 'decline', 'cancel', 'complete', 'report-no-show'];

export async function performSessionAction(id: string, userId: string, action: SessionAction) {
  requireWalletDB();
  if (!sessionActions.includes(action)) throw new CreditError('Unknown session action.', 400);
  return mongoose.connection.transaction((db) => updateCreditSession(id, userId, action, db));
}

export async function reviewCreditDispute(disputeId: string, userId: string, action: 'refund' | 'resolve' | 'dismiss') {
  requireWalletDB();
  if (!['refund', 'resolve', 'dismiss'].includes(action)) throw new CreditError('Unknown review action.', 400);
  return mongoose.connection.transaction(async (db) => {
    if (!await UserModel.exists({ id: userId, role: 'admin' }).session(db)) throw new CreditError('Admin access required.', 403);
    const dispute = await DisputeModel.findOne({ id: disputeId }).session(db);
    if (!dispute) throw new CreditError('Dispute not found.', 404);
    if (dispute.status === 'resolved' || dispute.status === 'dismissed') throw new CreditError('This dispute has already been reviewed.');
    let result: Awaited<ReturnType<typeof updateCreditSession>> | undefined;
    if (action === 'refund') {
      if (!dispute.sessionId) throw new CreditError('There is no booking linked to this dispute.');
      result = await updateCreditSession(dispute.sessionId, userId, 'review-refund', db);
    } else if (dispute.sessionId && dispute.id === `no_show_${dispute.sessionId}`) {
      const session = await SessionModel.findOneAndUpdate(
        { id: dispute.sessionId }, { $set: { noShowReported: false } }, { session: db, returnDocument: 'after' },
      ).lean<Session | null>();
      if (session) result = { session, slot: undefined, notices: [] };
    }
    dispute.status = action === 'dismiss' ? 'dismissed' : 'resolved';
    await dispute.save({ session: db });
    return { dispute, result };
  });
}

export async function listWalletEntries(userId: string): Promise<CreditTransaction[]> {
  const sessions = await SessionModel.find({ $or: [{ learnerId: userId }, { teacherId: userId }] },
    'id learnerId teacherId creditHeld').lean<Pick<Session, 'id' | 'learnerId' | 'teacherId' | 'creditHeld'>[]>();
  const bySession = new Map(sessions.map((session) => [session.id, session]));
  const rows = await TransactionModel.find({ $or: [
    { userId },
    { userId: { $exists: false }, sessionId: { $in: [...bySession.keys()] } },
  ] }).sort({ createdAt: -1, _id: -1 }).lean<CreditTransaction[]>();

  const owned = new Set(rows.filter((entry) => entry.userId === userId)
    .map((entry) => `${entry.sessionId}:${entry.type}`));
  const entries = rows.filter((entry) => {
    if (entry.userId === userId) return true;
    const session = bySession.get(entry.sessionId || '');
    const owner = entry.type === 'earned' ? session?.teacherId : session?.learnerId;
    const key = `${entry.sessionId}:${entry.type}`;
    if (entry.type === 'starter' || owner !== userId || owned.has(key)) return false;
    owned.add(key);
    return true;
  }).map((entry): CreditTransaction => {
    if (entry.type === 'released') return { ...entry, amount: -Math.abs(entry.amount) };
    if (entry.type === 'held' && bySession.get(entry.sessionId || '')?.creditHeld === false) {
      return { ...entry, status: 'completed' };
    }
    return entry;
  });
  // Older signup bonuses were saved without a wallet owner. Registered
  // accounts can display their guaranteed starter grant without replaying it.
  if (!entries.some((entry) => entry.type === 'starter') && /^usr_\d+$/.test(userId)) {
    const account = await UserModel.findOne({ id: userId }).select('+passwordHash').lean();
    if (account?.passwordHash) {
      const starter = creditEntry(userId, 'starter', STARTER_CREDITS);
      starter.date = new Date(Number(userId.slice(4))).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      entries.push(starter);
    }
  }
  return entries;
}
