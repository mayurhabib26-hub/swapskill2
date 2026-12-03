export const STARTER_CREDITS = 2;
export const SESSION_DURATIONS = [30, 60, 90] as const;
export type SessionDuration = (typeof SESSION_DURATIONS)[number];
export type SessionAction = 'accept' | 'decline' | 'cancel' | 'complete' | 'report-no-show';

export const isSessionDuration = (minutes: unknown): minutes is SessionDuration =>
  SESSION_DURATIONS.some((duration) => duration === minutes);

export const sessionCreditCost = (minutes: number) => minutes / 15;

export const sessionStart = (date: string, time: string) => new Date(`${date}T${time}`);

export const sessionDateInput = (offsetDays = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};
