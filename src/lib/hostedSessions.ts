import type { Session } from '../types';
import type { SessionDuration } from './credits';

export const HOST_LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const;
export type HostLevel = (typeof HOST_LEVELS)[number];

export interface HostedSessionInput {
  skillName: string;
  skillCategory: string;
  title: string;
  description: string;
  topics: string[];
  skillLevel: HostLevel;
  durationMinutes: SessionDuration;
  startsAt: string[];
  meetingLocationOrLink: string;
}

export const isAvailableSlot = (session: Session, now = Date.now()) =>
  session.status === 'open' && !session.slotReserved && (!session.startsAt || Date.parse(session.startsAt) > now);

export const hostedOfferingId = (session: Session) => session.hostedSeriesId || session.id;

export const sessionDateTime = (session: Session) => session.startsAt
  ? new Date(session.startsAt).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
  : `${session.scheduledDate} · ${session.scheduledTime}`;

export const meetLink = (value: string) => {
  try {
    const url = new URL(value.trim());
    if (url.origin === 'https://meet.google.com' && !url.username && !url.password &&
        /^\/[a-z]{3}-[a-z]{4}-[a-z]{3}\/?$/.test(url.pathname)) {
      return url.origin + url.pathname;
    }
  } catch {
    return undefined;
  }
};
