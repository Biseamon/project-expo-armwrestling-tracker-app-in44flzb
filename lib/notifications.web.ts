// Web shim for notifications - not available on web
export interface ScheduledNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  triggerType: 'time' | 'daily' | 'weekly';
  triggerTime?: number;
  dayOfWeek?: number;
  enabled: boolean;
  created_at: number;
  updated_at: number;
}

export const notificationsDB = {
  async create() { return null; },
  async list() { return []; },
  async update() { return null; },
  async delete() { return true; },
  async getUnsynced() { return []; },
  async markAsSynced() { return true; },
};

export const scheduleWorkoutReminder = async () => '';
export const scheduleDailyReminder = async () => '';
export const scheduleWeeklyReminder = async () => '';
export const cancelNotification = async () => {};
export const cancelAllNotifications = async () => {};
export const registerForPushNotificationsAsync = async () => null;
