import type { CreditTransaction, Session } from '../src/types';
import { sessionCreditCost, type SessionAction } from '../src/lib/credits';

export class CreditError extends Error {
  constructor(message: string, public status = 409) {
    super(message);
  }
}

interface WalletChange {
  userId: string;
  available: number;
  held: number;
  type: CreditTransaction['type'];
}

export function planSessionAction(session: Session, userId: string, action: SessionAction | 'review-refund', now = Date.now()) {
  const teacher = userId === session.teacherId;
  const learner = userId === session.learnerId;
  if (session.creditHeld && (!session.learnerId || session.learnerId === session.teacherId ||
      !Number.isSafeInteger(session.creditCost) || session.creditCost < 1)) {
    throw new CreditError('The credit reservation needs to be reviewed before this booking can be changed.');
  }
  const active = session.status === 'accepted' || session.status === 'awaiting_confirmation' || session.status === 'completed';
  const changes: WalletChange[] = [];
  const updates: Partial<Session> = {};
  const addChange = (userId: string, available: number, held: number, type: WalletChange['type']) => {
    changes.push({ userId, available, held, type });
  };

  if (action === 'review-refund') {
    if (session.status === 'cancelled' && !session.creditHeld) return { updates, changes };
    if (!active || !session.creditHeld) throw new CreditError('This session has no credits available to refund.');
    updates.status = 'cancelled';
    updates.creditHeld = false;
    updates.noShowReported = false;
    addChange(session.learnerId, session.creditCost, -session.creditCost, 'refunded');
  } else {
    if (!teacher && !learner) throw new CreditError('You are not part of this session.', 403);
    switch (action) {
      case 'accept':
        if (!teacher || session.status !== 'requested') throw new CreditError('Only the teacher can accept a pending request.');
        if (session.hostedSlotId && session.startsAt && Date.parse(session.startsAt) <= now) {
          throw new CreditError('This time slot has passed. Decline the request to return the credits.');
        }
        updates.status = 'accepted';
        if (!session.creditHeld) {
          // Requests made before escrow moved to booking may still need a hold.
          updates.creditCost = sessionCreditCost(session.durationMinutes);
          updates.creditHeld = true;
          addChange(session.learnerId, -updates.creditCost, updates.creditCost, 'held');
        }
        break;
      case 'decline':
      case 'cancel':
        if (session.status === 'open' && session.slotReserved) {
          throw new CreditError('Manage the associated booking to cancel this slot.');
        }
        if (action === 'decline' && (!teacher || session.status !== 'requested')) {
          throw new CreditError('Only the teacher can decline a pending request.');
        }
        if (action === 'cancel' && !active && session.status !== 'open' && session.status !== 'requested') {
          throw new CreditError('This session can no longer be cancelled.');
        }
        if (active && learner && session.startsAt && now >= Date.parse(session.startsAt)) {
          throw new CreditError('This session has started. Report a teacher no-show if they missed it.');
        }
        updates.status = action === 'decline' ? 'declined' : 'cancelled';
        updates.creditHeld = false;
        updates.noShowReported = false;
        if (session.creditHeld) addChange(session.learnerId, session.creditCost, -session.creditCost, 'refunded');
        break;
      case 'complete': {
        if (session.status === 'settled') break;
        if (!active || !session.creditHeld || session.noShowReported) {
          throw new CreditError('This session is not ready to confirm.');
        }
        updates.teacherConfirmed = teacher || session.teacherConfirmed;
        updates.learnerConfirmed = learner || session.learnerConfirmed;
        const bothConfirmed = updates.teacherConfirmed && updates.learnerConfirmed;
        updates.status = bothConfirmed ? 'settled' : 'awaiting_confirmation';
        if (bothConfirmed) {
          updates.creditHeld = false;
          addChange(session.learnerId, 0, -session.creditCost, 'released');
          addChange(session.teacherId, session.creditCost, 0, 'earned');
        }
        break;
      }
      case 'report-no-show':
        if (!learner || !active || !session.creditHeld || session.learnerConfirmed || session.noShowReported) {
          throw new CreditError('This session is not eligible for a no-show report.');
        }
        if (session.startsAt && now < Date.parse(session.startsAt) + session.durationMinutes * 60_000) {
          throw new CreditError('You can report a no-show after the scheduled session ends.');
        }
        updates.noShowReported = true;
        break;
    }
  }
  return { updates, changes };
}

const descriptions = {
  starter: 'Registration starter credits',
  held: 'Credits reserved for booking',
  released: 'Credits spent on completed lesson',
  refunded: 'Held credits returned',
  earned: 'Credits earned by teaching',
};

export function creditEntry(userId: string, type: CreditTransaction['type'], amount: number, session?: Session): CreditTransaction {
  return {
    id: session ? `wallet_${session.id}_${type}_${userId}` : `wallet_starter_${userId}`,
    userId,
    date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    type,
    sessionId: session?.id,
    sessionTitle: session?.title || session?.skillName,
    amount: type === 'held' || type === 'released' ? -amount : amount,
    status: type === 'held' ? 'escrow' : 'completed',
    description: session ? `${descriptions[type]} for ${session.skillName}.` : descriptions[type],
  };
}
