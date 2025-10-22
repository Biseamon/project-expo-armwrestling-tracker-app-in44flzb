import { createClient } from '@blinkdotnew/sdk';
import { apiClient } from './api';

const blink = createClient({ projectId: 'expo-armwrestling-tracker-app-in44flzb', authRequired: false });

export interface Goal {
  id: string;
  userId: string;
  title: string;
  type: string;
  target: number;
  current: number;
  deadline: number;
  synced: boolean;
  createdAt: number;
  updatedAt: number;
}

class GoalsDB {
  async create(userId: string, data: Omit<Goal, 'id' | 'createdAt' | 'updatedAt' | 'synced'>): Promise<Goal> {
    const now = Date.now();
    const id = `goal_${now}_${Math.random().toString(36).slice(2, 9)}`;

    const payload: any = {
      id,
      userId,
      title: data.title,
      type: data.type,
      target: data.target.toString(),
      current: data.current.toString(),
      deadline: data.deadline.toString(),
      synced: '0',
      createdAt: now.toString(),
      updatedAt: now.toString(),
    };

    await blink.db.goals.create(payload);

    return {
      ...data,
      id,
      synced: false,
      createdAt: now,
      updatedAt: now,
    } as Goal;
  }

  async list(userId: string): Promise<Goal[]> {
    try {
      const rows = await blink.db.goals.list({ where: { userId }, orderBy: { createdAt: 'desc' } });
      return rows.map((g: any) => ({
        id: g.id,
        userId: g.userId,
        title: g.title,
        type: g.type,
        target: Number(g.target),
        current: Number(g.current),
        deadline: Number(g.deadline),
        synced: Number(g.synced) > 0,
        createdAt: Number(g.createdAt),
        updatedAt: Number(g.updatedAt),
      }));
    } catch (error) {
      console.error('Error listing goals:', error);
      return [];
    }
  }

  async delete(id: string) {
    await blink.db.goals.delete(id);
  }

  async getUnsynced(userId: string) {
    const all = await this.list(userId);
    return all.filter(g => !g.synced);
  }

  async markAsSynced(id: string) {
    await blink.db.goals.update(id, { synced: '1', updatedAt: Date.now().toString() });
  }
}

export const goalsDB = new GoalsDB();

export async function syncToCloud(userId: string) {
  try {
    const unsynced = await goalsDB.getUnsynced(userId);
    if (unsynced.length === 0) return { success: true, synced: 0 };
    const res = await apiClient.createGoal({ goals: unsynced });
    for (const g of unsynced) await goalsDB.markAsSynced(g.id);
    return { success: true, synced: unsynced.length };
  } catch (error) {
    console.error('[Goals] sync failed', error);
    return { success: false, synced: 0 };
  }
}

export async function syncFromCloud(userId: string) {
  try {
    const res = await apiClient.getGoals();
    console.log('[Goals] fetched from cloud', res);
    return true;
  } catch (error) {
    console.error('[Goals] fetch failed', error);
    return false;
  }
}
