import { createClient } from '@blinkdotnew/sdk';
import { apiClient } from './api';

const blink = createClient({
  projectId: 'expo-armwrestling-tracker-app-in44flzb',
  authRequired: false,
});

export interface Workout {
  id: string;
  userId: string;
  title: string;
  type: string;
  duration: number;
  intensity: string;
  notes?: string;
  date: number;
  synced: boolean;
  createdAt: number;
  updatedAt: number;
}

class WorkoutsDB {
  async create(workout: Omit<Workout, 'id' | 'createdAt' | 'updatedAt'>): Promise<Workout> {
    const now = Date.now();
    const id = `workout_${now}_${Math.random().toString(36).substring(2, 9)}`;

    const newWorkout = {
      id,
      userId: workout.userId,
      title: workout.title,
      type: workout.type,
      duration: workout.duration.toString(),
      intensity: workout.intensity,
      notes: workout.notes || '',
      date: workout.date.toString(),
      synced: '0',
      createdAt: now.toString(),
      updatedAt: now.toString(),
    };

    await blink.db.workouts.create(newWorkout);

    return {
      ...workout,
      id,
      synced: false,
      createdAt: now,
      updatedAt: now,
    };
  }

  async list(userId: string): Promise<Workout[]> {
    try {
      const workouts = await blink.db.workouts.list({
        where: { userId },
        orderBy: { date: 'desc' },
      });

      return workouts.map((w: any) => ({
        id: w.id as string,
        userId: w.userId as string,
        title: w.title as string,
        type: w.type as string,
        duration: Number(w.duration),
        intensity: w.intensity as string,
        notes: w.notes as string,
        date: Number(w.date),
        synced: Number(w.synced) > 0,
        createdAt: Number(w.createdAt),
        updatedAt: Number(w.updatedAt),
      }));
    } catch (error) {
      console.error('Error listing workouts:', error);
      return [];
    }
  }

  async update(id: string, updates: Partial<Workout>): Promise<void> {
    const updateData: any = {
      updatedAt: Date.now().toString(),
      synced: '0',
    };

    if (updates.title) updateData.title = updates.title;
    if (updates.type) updateData.type = updates.type;
    if (updates.duration !== undefined) updateData.duration = updates.duration.toString();
    if (updates.intensity) updateData.intensity = updates.intensity;
    if (updates.notes !== undefined) updateData.notes = updates.notes;
    if (updates.date !== undefined) updateData.date = updates.date.toString();

    await blink.db.workouts.update(id, updateData);
  }

  async delete(id: string): Promise<void> {
    await blink.db.workouts.delete(id);
  }

  async getUnsynced(userId: string): Promise<Workout[]> {
    const allWorkouts = await this.list(userId);
    return allWorkouts.filter(w => !w.synced);
  }

  async markAsSynced(id: string): Promise<void> {
    await blink.db.workouts.update(id, {
      synced: '1',
      updatedAt: Date.now().toString(),
    });
  }
}

export const workoutsDB = new WorkoutsDB();

export async function syncToCloud(userId: string): Promise<{ success: boolean; synced: number }> {
  try {
    const unsynced = await workoutsDB.getUnsynced(userId);
    
    if (unsynced.length === 0) {
      return { success: true, synced: 0 };
    }

    const response = await apiClient.createWorkout({ workouts: unsynced });
    
    for (const workout of unsynced) {
      await workoutsDB.markAsSynced(workout.id);
    }

    console.log(`[Workouts] Synced ${unsynced.length} workouts to cloud`);
    return { success: true, synced: unsynced.length };
  } catch (error) {
    console.error('[Workouts] Sync failed:', error);
    return { success: false, synced: 0 };
  }
}

export async function syncFromCloud(userId: string): Promise<boolean> {
  try {
    const response = await apiClient.getWorkouts();
    console.log('[Workouts] Fetched from cloud:', response);
    return true;
  } catch (error) {
    console.error('[Workouts] Fetch failed:', error);
    return false;
  }
}

export async function autoSync(userId: string): Promise<boolean> {
  const syncUp = await syncToCloud(userId);
  const syncDown = await syncFromCloud(userId);
  return syncUp.success && syncDown;
}

export async function forceSyncAndRefresh(userId: string): Promise<Workout[]> {
  await autoSync(userId);
  return workoutsDB.list(userId);
}
