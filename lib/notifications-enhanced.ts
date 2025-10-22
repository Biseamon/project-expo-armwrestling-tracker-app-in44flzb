import * as Notifications from 'expo-notifications';
import { blink } from '@/lib/supabase';

export interface ScheduledNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  triggerType: 'time' | 'daily' | 'weekly';
  triggerTime?: number; // timestamp for one-time, or time of day for recurring
  dayOfWeek?: number; // 0-6 for weekly (0 = Sunday)
  enabled: boolean;
  created_at: number;
  updated_at: number;
}

// Enhanced notifications module with persistent scheduling
export const notificationsDB = {
  async create(notification: Omit<ScheduledNotification, 'id' | 'created_at' | 'updated_at'>): Promise<ScheduledNotification> {
    try {
      const now = Date.now();
      const record = await blink.db.scheduledNotifications.create({
        id: `notif_${Date.now()}`,
        ...notification,
        created_at: now.toString(),
        updated_at: now.toString(),
        enabled: notification.enabled ? '1' : '0',
      });

      return {
        ...record,
        enabled: Number(record.enabled) > 0,
        created_at: Number(record.created_at),
        updated_at: Number(record.updated_at),
      };
    } catch (error) {
      console.error('[NotificationsDB] Create failed:', error);
      throw error;
    }
  },

  async list(userId: string): Promise<ScheduledNotification[]> {
    try {
      const records = await blink.db.scheduledNotifications.list({
        where: { userId },
      });

      return records.map(r => ({
        ...r,
        enabled: Number(r.enabled) > 0,
        created_at: Number(r.created_at),
        updated_at: Number(r.updated_at),
      }));
    } catch (error) {
      console.error('[NotificationsDB] List failed:', error);
      return [];
    }
  },

  async update(id: string, updates: Partial<ScheduledNotification>): Promise<ScheduledNotification | null> {
    try {
      const now = Date.now();
      const record = await blink.db.scheduledNotifications.update(id, {
        ...updates,
        updated_at: now.toString(),
        enabled: updates.enabled !== undefined ? (updates.enabled ? '1' : '0') : undefined,
      });

      return {
        ...record,
        enabled: Number(record.enabled) > 0,
        created_at: Number(record.created_at),
        updated_at: Number(record.updated_at),
      };
    } catch (error) {
      console.error('[NotificationsDB] Update failed:', error);
      return null;
    }
  },

  async delete(id: string): Promise<boolean> {
    try {
      await blink.db.scheduledNotifications.delete(id);
      // Cancel associated system notification
      await Notifications.dismissNotificationAsync(id);
      return true;
    } catch (error) {
      console.error('[NotificationsDB] Delete failed:', error);
      return false;
    }
  },

  async getUnsynced(userId: string): Promise<ScheduledNotification[]> {
    try {
      const records = await blink.db.scheduledNotifications.list({
        where: { userId, synced: '0' },
      });

      return records.map(r => ({
        ...r,
        enabled: Number(r.enabled) > 0,
        created_at: Number(r.created_at),
        updated_at: Number(r.updated_at),
      }));
    } catch (error) {
      console.error('[NotificationsDB] Get unsynced failed:', error);
      return [];
    }
  },

  async markAsSynced(id: string): Promise<boolean> {
    try {
      await blink.db.scheduledNotifications.update(id, { synced: '1' });
      return true;
    } catch (error) {
      console.error('[NotificationsDB] Mark as synced failed:', error);
      return false;
    }
  },
};

// Notification scheduling helpers
export const scheduleWorkoutReminder = async (
  title: string,
  body: string,
  seconds: number
): Promise<string> => {
  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: 'default',
      badge: 1,
      data: {
        type: 'workout_reminder',
      },
    },
    trigger: {
      seconds: Math.max(5, seconds), // Minimum 5 seconds
      type: 'time',
    },
  });

  console.log('[Notifications] Scheduled reminder:', notificationId);
  return notificationId;
};

export const scheduleDailyReminder = async (
  title: string,
  body: string,
  hour: number,
  minute: number = 0
): Promise<string> => {
  // Calculate seconds until next occurrence of this time
  const now = new Date();
  const trigger = new Date(now);
  trigger.setHours(hour, minute, 0, 0);

  if (trigger <= now) {
    trigger.setDate(trigger.getDate() + 1);
  }

  const secondsUntil = Math.floor((trigger.getTime() - now.getTime()) / 1000);

  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: 'default',
      badge: 1,
      data: {
        type: 'daily_reminder',
      },
    },
    trigger: {
      seconds: Math.max(5, secondsUntil),
      type: 'time',
    },
  });

  console.log('[Notifications] Scheduled daily reminder:', notificationId);
  return notificationId;
};

export const scheduleWeeklyReminder = async (
  title: string,
  body: string,
  dayOfWeek: number, // 0-6
  hour: number,
  minute: number = 0
): Promise<string> => {
  const now = new Date();
  const trigger = new Date(now);
  
  // Calculate days until next occurrence
  const daysUntil = (dayOfWeek + 7 - trigger.getDay()) % 7 || 7;
  trigger.setDate(trigger.getDate() + daysUntil);
  trigger.setHours(hour, minute, 0, 0);

  const secondsUntil = Math.floor((trigger.getTime() - now.getTime()) / 1000);

  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: 'default',
      badge: 1,
      data: {
        type: 'weekly_reminder',
      },
    },
    trigger: {
      seconds: Math.max(5, secondsUntil),
      type: 'time',
    },
  });

  console.log('[Notifications] Scheduled weekly reminder:', notificationId);
  return notificationId;
};

export const cancelNotification = async (notificationId: string): Promise<void> => {
  await Notifications.dismissNotificationAsync(notificationId);
  console.log('[Notifications] Cancelled:', notificationId);
};

export const cancelAllNotifications = async (): Promise<void> => {
  await Notifications.dismissAllNotificationsAsync();
  console.log('[Notifications] Cancelled all notifications');
};

export const registerForPushNotificationsAsync = async () => {
  try {
    const permission = await Notifications.getPermissionsAsync();
    
    if (!permission.granted) {
      const newPermission = await Notifications.requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
          allowAnnouncements: true,
        },
      });

      if (!newPermission.granted) {
        console.log('[Notifications] Permission denied');
        return null;
      }
    }

    console.log('[Notifications] Permission granted');
    return true;
  } catch (error) {
    console.error('[Notifications] Permission request failed:', error);
    return null;
  }
};
