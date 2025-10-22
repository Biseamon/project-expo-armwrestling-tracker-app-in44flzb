import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function registerForPushNotificationsAsync() {
  if (!Device.isDevice) {
    console.log('Must use physical device for push notifications');
    return;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.log('Failed to get push notification permissions');
    return;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });

    await Notifications.setNotificationChannelAsync('workout', {
      name: 'Workout Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }
}

export interface ScheduledNotification {
  id: string;
  workoutId: string;
  userId: string;
  title: string;
  body: string;
  scheduledTime: number;
  notificationId?: string;
  created_at: number;
  updated_at: number;
}

const scheduledNotifications: Map<string, ScheduledNotification> = new Map();
const notificationSubscriptions: Map<string, Notifications.EventSubscription> = new Map();

export const notificationsDB = {
  async schedule(data: Omit<ScheduledNotification, 'id' | 'created_at' | 'updated_at'>) {
    const id = `notif_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    const now = Date.now();

    const notification: ScheduledNotification = {
      ...data,
      id,
      created_at: now,
      updated_at: now,
    };

    try {
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: data.title,
          body: data.body,
          sound: true,
          priority: 'high',
        },
        trigger: {
          seconds: Math.max(1, Math.floor((data.scheduledTime - Date.now()) / 1000)),
        },
      });

      notification.notificationId = notificationId;
      scheduledNotifications.set(id, notification);
      return notification;
    } catch (error) {
      console.error('Failed to schedule notification:', error);
      throw error;
    }
  },

  async list(userId: string): Promise<ScheduledNotification[]> {
    return Array.from(scheduledNotifications.values()).filter(
      (n) => n.userId === userId
    );
  },

  async cancel(id: string) {
    const notification = scheduledNotifications.get(id);
    if (notification?.notificationId) {
      await Notifications.cancelScheduledNotificationAsync(notification.notificationId);
    }
    scheduledNotifications.delete(id);
  },

  async cancelByWorkoutId(workoutId: string) {
    const toCancel = Array.from(scheduledNotifications.values()).filter(
      (n) => n.workoutId === workoutId
    );
    for (const notif of toCancel) {
      await this.cancel(notif.id);
    }
  },

  async update(id: string, updates: Partial<ScheduledNotification>) {
    const notification = scheduledNotifications.get(id);
    if (!notification) return null;

    await this.cancel(id);
    return this.schedule({
      workoutId: updates.workoutId || notification.workoutId,
      userId: notification.userId,
      title: updates.title || notification.title,
      body: updates.body || notification.body,
      scheduledTime: updates.scheduledTime || notification.scheduledTime,
    });
  },

  subscribeToNotifications(callback: (notification: Notifications.Notification) => void) {
    const subscription = Notifications.addNotificationResponseReceivedListener(
      ({ notification }) => {
        callback(notification);
      }
    );
    notificationSubscriptions.set(`sub_${Date.now()}`, subscription);
    return () => subscription.remove();
  },
};

export async function scheduleWorkoutReminder(
  userId: string,
  workoutId: string,
  workoutTitle: string,
  scheduledTime: number,
  minutesBefore: number = 30
) {
  const reminderTime = scheduledTime - minutesBefore * 60 * 1000;

  if (reminderTime <= Date.now()) {
    console.warn('Reminder time is in the past, scheduling for immediate notification');
    return notificationsDB.schedule({
      userId,
      workoutId,
      title: 'Workout Reminder',
      body: `${workoutTitle} is starting now!`,
      scheduledTime: Date.now() + 1000,
    });
  }

  return notificationsDB.schedule({
    userId,
    workoutId,
    title: 'Upcoming Workout',
    body: `${workoutTitle} in ${minutesBefore} minutes`,
    scheduledTime: reminderTime,
  });
}
