const defaults = { sessionRequests: true, messages: true, credits: true };
const keyForUser = (userId: string) => `swapskill_notifications:${userId}`;

export type NotificationPreferences = typeof defaults;

export function getNotificationPreferences(userId: string): NotificationPreferences {
  if (!userId) return defaults;
  try {
    const saved = JSON.parse(localStorage.getItem(keyForUser(userId)) || '{}');
    return {
      sessionRequests: saved?.sessionRequests !== false,
      messages: saved?.messages !== false,
      credits: saved?.credits !== false,
    };
  } catch {
    return defaults;
  }
}

export function saveNotificationPreferences(userId: string, preferences: NotificationPreferences) {
  localStorage.setItem(keyForUser(userId), JSON.stringify(preferences));
}
