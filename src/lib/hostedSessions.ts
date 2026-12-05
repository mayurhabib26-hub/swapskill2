import type { Session, SkillOffering } from '../types';
import { isSessionDuration, type SessionDuration } from './credits';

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
  addToProfileSkills?: boolean;
}

export const isAvailableSlot = (session: Session, now = Date.now()) =>
  session.status === 'open' && !session.slotReserved && (!session.startsAt || Date.parse(session.startsAt) > now);

export const hostedOfferingId = (session: Session) => session.hostedSeriesId || session.id;

export function findTeachingSkill<T extends Pick<SkillOffering, 'id' | 'skillName' | 'category'>>(
  skills: readonly T[] | undefined, name: string, category: string,
) {
  const normalize = (value: string) => value.trim().toLowerCase();
  return skills?.find((skill) => normalize(skill.skillName) === normalize(name) &&
    normalize(skill.category) === normalize(category));
}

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

export function validateHostedSession(input: unknown, now = Date.now()):
  { input: HostedSessionInput; error?: never } | { input?: never; error: string } {
  const fields = (input && typeof input === 'object' ? input : {}) as Partial<Record<keyof HostedSessionInput, unknown>>;
  const { skillName, skillCategory, title, description, topics, skillLevel, durationMinutes, startsAt, meetingLocationOrLink, addToProfileSkills } = fields;
  const requiredText = (text: unknown, max: number): text is string =>
    typeof text === 'string' && text.trim().length > 0 && text.trim().length <= max;
  if (!requiredText(skillName, 120)) return { error: 'Enter the skill you’ll teach in 120 characters or fewer.' };
  if (!requiredText(skillCategory, 120)) return { error: 'Choose a skill category.' };
  if (!requiredText(title, 120)) return { error: 'Enter a session title in 120 characters or fewer.' };
  if (!requiredText(description, 2000)) return { error: 'Enter a description in 2,000 characters or fewer.' };
  if (!Array.isArray(topics) || topics.length < 1 || topics.length > 12 || !topics.every((topic) => requiredText(topic, 120))) {
    return { error: 'Enter 1 to 12 topics, with up to 120 characters per topic.' };
  }

  const level = HOST_LEVELS.find((option) => option === skillLevel);
  if (!level || !isSessionDuration(durationMinutes)) return { error: 'Choose a skill level and a session duration.' };
  const link = typeof meetingLocationOrLink === 'string' && meetLink(meetingLocationOrLink);
  if (!link) return { error: 'Paste a valid Google Meet link.' };

  if (!Array.isArray(startsAt) || startsAt.length < 1 || startsAt.length > 12) {
    return { error: 'Add between 1 and 12 future time slots.' };
  }
  const times: number[] = [];
  for (const value of startsAt) {
    const date = typeof value === 'string' && /^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.exec(value);
    const midnight = date ? new Date(`${date[1]}T00:00:00.000Z`) : null;
    const time = date ? Date.parse(value) : NaN;
    if (!date || !midnight || !Number.isFinite(midnight.getTime()) ||
        midnight.toISOString().slice(0, 10) !== date[1] || !(time > now)) {
      return { error: 'Choose a valid future date and start time for every slot.' };
    }
    times.push(time);
  }
  times.sort((a, b) => a - b);
  if (times.some((time, index) => index > 0 && time - times[index - 1] < durationMinutes * 60_000)) {
    return { error: 'The time slots overlap. Leave enough time for each lesson.' };
  }

  return {
    input: {
      skillName: skillName.trim(),
      skillCategory: skillCategory.trim(),
      title: title.trim(),
      description: description.trim(),
      topics: topics.map((topic: string) => topic.trim()),
      skillLevel: level,
      durationMinutes,
      startsAt: times.map((time) => new Date(time).toISOString()),
      meetingLocationOrLink: link,
      addToProfileSkills: addToProfileSkills === true,
    },
  };
}
