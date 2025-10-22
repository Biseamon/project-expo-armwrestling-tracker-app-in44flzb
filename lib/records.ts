import { createClient } from '@blinkdotnew/sdk';
import { apiClient } from './api';

const blink = createClient({ projectId: 'expo-armwrestling-tracker-app-in44flzb', authRequired: false });

export interface Record {
  id: string;
  userId: string;
  exerciseName: string;
  weight: number;
  reps?: number;
  notes?: string;
  unit?: string;
  date: number;
  synced: boolean;
  createdAt: number;
  updatedAt: number;
}

class RecordsDB {
  async create(userId: string, data: Omit<Record, 'id' | 'createdAt' | 'updatedAt' | 'synced'>): Promise<Record> {
    const now = Date.now();
    const id = `record_${now}_${Math.random().toString(36).slice(2, 9)}`;

    const payload: any = {
      id,
      userId,
      exerciseName: data.exerciseName,
      weight: data.weight.toString(),
      reps: data.reps?.toString() || null,
      notes: data.notes || '',
      unit: data.unit || 'kg',
      date: data.date.toString(),
      synced: '0',
      createdAt: now.toString(),
      updatedAt: now.toString(),
    };

    await blink.db.records.create(payload);

    return {
      ...data,
      id,
      synced: false,
      createdAt: now,
      updatedAt: now,
    } as Record;
  }

  async list(userId: string): Promise<Record[]> {
    try {
      const rows = await blink.db.records.list({ where: { userId }, orderBy: { date: 'desc' } });
      return rows.map((r: any) => ({
        id: r.id,
        userId: r.userId,
        exerciseName: r.exerciseName,
        weight: Number(r.weight),
        reps: r.reps ? Number(r.reps) : undefined,
        notes: r.notes,
        unit: r.unit || 'kg',
        date: Number(r.date),
        synced: Number(r.synced) > 0,
        createdAt: Number(r.createdAt),
        updatedAt: Number(r.updatedAt),
      }));
    } catch (error) {
      console.error('Error listing records:', error);
      return [];
    }
  }

  async delete(id: string) {
    await blink.db.records.delete(id);
  }

  async getUnsynced(userId: string) {
    const all = await this.list(userId);
    return all.filter(r => !r.synced);
  }

  async markAsSynced(id: string) {
    await blink.db.records.update(id, { synced: '1', updatedAt: Date.now().toString() });
  }
}

export const recordsDB = new RecordsDB();

export async function syncToCloud(userId: string) {
  try {
    const unsynced = await recordsDB.getUnsynced(userId);
    if (unsynced.length === 0) return { success: true, synced: 0 };
    const res = await apiClient.createRecord({ records: unsynced });
    for (const r of unsynced) await recordsDB.markAsSynced(r.id);
    return { success: true, synced: unsynced.length };
  } catch (error) {
    console.error('[Records] sync failed', error);
    return { success: false, synced: 0 };
  }
}

export async function syncFromCloud(userId: string) {
  try {
    const res = await apiClient.getRecords();
    console.log('[Records] fetched from cloud', res);
    return true;
  } catch (error) {
    console.error('[Records] fetch failed', error);
    return false;
  }
}
