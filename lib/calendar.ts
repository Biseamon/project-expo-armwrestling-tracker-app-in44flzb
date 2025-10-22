export interface WorkoutEvent {
  id: string;
  workoutId: string;
  userId: string;
  title: string;
  date: number;
  startTime: number;
  endTime: number;
  intensity: string;
  notes: string;
  notificationId?: string;
  synced: number;
  created_at: number;
  updated_at: number;
}

const workoutEvents: Map<string, WorkoutEvent> = new Map();

export const calendarDB = {
  async create(data: Omit<WorkoutEvent, 'id' | 'created_at' | 'updated_at' | 'synced'>) {
    const id = `event_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    const now = Date.now();

    const event: WorkoutEvent = {
      ...data,
      id,
      synced: 0,
      created_at: now,
      updated_at: now,
    };

    workoutEvents.set(id, event);
    return event;
  },

  async list(
    userId: string,
    options?: {
      startDate?: number;
      endDate?: number;
    }
  ): Promise<WorkoutEvent[]> {
    let events = Array.from(workoutEvents.values()).filter((e) => e.userId === userId);

    if (options?.startDate) {
      events = events.filter((e) => e.date >= options.startDate!);
    }

    if (options?.endDate) {
      events = events.filter((e) => e.date <= options.endDate!);
    }

    return events.sort((a, b) => a.date - b.date);
  },

  async getByDate(userId: string, date: number): Promise<WorkoutEvent[]> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    return this.list(userId, {
      startDate: startOfDay.getTime(),
      endDate: endOfDay.getTime(),
    });
  },

  async update(id: string, updates: Partial<WorkoutEvent>) {
    const event = workoutEvents.get(id);
    if (!event) return null;

    const updated: WorkoutEvent = {
      ...event,
      ...updates,
      id: event.id,
      synced: 0,
      updated_at: Date.now(),
    };

    workoutEvents.set(id, updated);
    return updated;
  },

  async delete(id: string) {
    workoutEvents.delete(id);
  },

  async getUnsynced(userId: string): Promise<WorkoutEvent[]> {
    return Array.from(workoutEvents.values()).filter(
      (e) => e.userId === userId && e.synced === 0
    );
  },

  async markAsSynced(id: string) {
    const event = workoutEvents.get(id);
    if (event) {
      event.synced = 1;
      event.updated_at = Date.now();
    }
  },
};

export function getMonthEvents(
  userId: string,
  year: number,
  month: number
): Map<string, WorkoutEvent[]> {
  const events = new Map<string, WorkoutEvent[]>();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day);
    const dateStr = date.toISOString().split('T')[0];
    
    const dayEvents = Array.from(workoutEvents.values())
      .filter((e) => e.userId === userId)
      .filter((e) => {
        const eventDate = new Date(e.date);
        return (
          eventDate.getFullYear() === year &&
          eventDate.getMonth() === month &&
          eventDate.getDate() === day
        );
      });

    if (dayEvents.length > 0) {
      events.set(dateStr, dayEvents);
    }
  }

  return events;
}

export function formatTimeRange(startTime: number, endTime: number): string {
  const start = new Date(startTime);
  const end = new Date(endTime);

  const startHours = start.getHours().toString().padStart(2, '0');
  const startMinutes = start.getMinutes().toString().padStart(2, '0');
  const endHours = end.getHours().toString().padStart(2, '0');
  const endMinutes = end.getMinutes().toString().padStart(2, '0');

  return `${startHours}:${startMinutes} - ${endHours}:${endMinutes}`;
}
