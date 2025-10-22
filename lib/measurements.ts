import { createClient } from '@blinkdotnew/sdk';
import { apiClient } from './api';

const blink = createClient({
  projectId: 'expo-armwrestling-tracker-app-in44flzb',
  authRequired: false,
});

export interface Measurement {
  id: string;
  userId: string;
  weight: number;
  bodyFat?: number;
  biceps?: number;
  forearms?: number;
  chest?: number;
  waist?: number;
  notes?: string;
  unit: 'kg' | 'lb';
  measuredAt: number;
  createdAt: number;
  updatedAt: number;
  synced: number;
}

// Local DB operations
export const measurementsDB = {
  // Create new measurement
  create: async (measurement: Omit<Measurement, 'id' | 'createdAt' | 'updatedAt' | 'synced'>): Promise<Measurement> => {
    const now = Date.now();
    const newMeasurement: Measurement = {
      ...measurement,
      id: `meas_${now}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: now,
      updatedAt: now,
      synced: 0, // Mark as not synced
    };

    await blink.db.measurements.create(newMeasurement);
    
    // Trigger background sync (placeholder)
    syncToCloud([newMeasurement]).catch(console.error);
    
    return newMeasurement;
  },

  // List all measurements for user
  list: async (userId: string): Promise<Measurement[]> => {
    const measurements = await blink.db.measurements.list({
      where: { userId },
      orderBy: { measuredAt: 'desc' },
    });
    return measurements as Measurement[];
  },

  // Update measurement
  update: async (id: string, updates: Partial<Measurement>): Promise<void> => {
    await blink.db.measurements.update(id, {
      ...updates,
      updatedAt: Date.now(),
      synced: 0, // Mark as not synced after update
    });
    
    // Trigger background sync (placeholder)
    const updated = await blink.db.measurements.list({ where: { id } });
    if (updated.length > 0) {
      syncToCloud([updated[0] as Measurement]).catch(console.error);
    }
  },

  // Delete measurement
  delete: async (id: string): Promise<void> => {
    await blink.db.measurements.delete(id);
    
    // TODO: Mark as deleted in cloud sync
    console.log('[Measurements] Delete sync placeholder - id:', id);
  },

  // Get unsynced measurements
  getUnsynced: async (userId: string): Promise<Measurement[]> => {
    const measurements = await blink.db.measurements.list({
      where: { 
        AND: [
          { userId },
          { synced: "0" }
        ]
      },
    });
    return measurements as Measurement[];
  },

  // Mark measurements as synced
  markAsSynced: async (ids: string[]): Promise<void> => {
    for (const id of ids) {
      await blink.db.measurements.update(id, { synced: 1 });
    }
  },
};

// Cloud sync operations (placeholders for .NET API)
export const syncToCloud = async (measurements: Measurement[]): Promise<void> => {
  try {
    // Placeholder: Send to .NET API
    const result = await apiClient.syncMeasurements(measurements);
    
    if (result.success) {
      // Mark as synced in local DB
      const ids = measurements.map(m => m.id);
      await measurementsDB.markAsSynced(ids);
      console.log(`[Sync] Successfully synced ${result.syncedCount} measurements to cloud`);
    }
  } catch (error) {
    console.error('[Sync] Failed to sync measurements:', error);
    // Keep synced = 0 so we can retry later
  }
};

export const syncFromCloud = async (userId: string): Promise<void> => {
  try {
    // Get last sync timestamp
    const localMeasurements = await measurementsDB.list(userId);
    const lastSync = localMeasurements.length > 0 
      ? Math.max(...localMeasurements.map(m => m.updatedAt))
      : 0;

    // Placeholder: Fetch from .NET API
    const cloudMeasurements = await apiClient.fetchMeasurements(userId, lastSync);
    
    // Merge cloud measurements into local DB
    for (const measurement of cloudMeasurements) {
      // Check if exists locally
      const existing = await blink.db.measurements.list({
        where: { id: measurement.id },
      });
      
      if (existing.length === 0) {
        // New measurement from cloud
        await blink.db.measurements.create({
          ...measurement,
          synced: 1,
        });
      } else {
        // Update if cloud version is newer
        const local = existing[0] as Measurement;
        if (measurement.updatedAt > local.updatedAt) {
          await blink.db.measurements.update(measurement.id, {
            ...measurement,
            synced: 1,
          });
        }
      }
    }
    
    console.log(`[Sync] Fetched ${cloudMeasurements.length} measurements from cloud`);
  } catch (error) {
    console.error('[Sync] Failed to fetch measurements from cloud:', error);
  }
};

// Auto-sync with retry and backoff
const SYNC_RETRY_DELAYS = [1000, 3000, 5000]; // Retry delays in ms
let syncRetryCount = 0;

export const autoSync = async (userId: string, retryAttempt: number = 0): Promise<{ success: boolean; error?: string }> => {
  try {
    console.log(`[AutoSync] Starting sync for user ${userId} (attempt ${retryAttempt + 1})`);
    
    // Sync local changes to cloud
    const unsynced = await measurementsDB.getUnsynced(userId);
    if (unsynced.length > 0) {
      console.log(`[AutoSync] Syncing ${unsynced.length} unsynced measurements`);
      await syncToCloud(unsynced);
    }
    
    // Fetch updates from cloud
    await syncFromCloud(userId);
    
    // Reset retry count on success
    syncRetryCount = 0;
    console.log('[AutoSync] Sync completed successfully');
    return { success: true };
    
  } catch (error) {
    console.error(`[AutoSync] Failed (attempt ${retryAttempt + 1}):`, error);
    
    // Retry with exponential backoff
    if (retryAttempt < SYNC_RETRY_DELAYS.length) {
      const delay = SYNC_RETRY_DELAYS[retryAttempt];
      console.log(`[AutoSync] Retrying in ${delay}ms...`);
      
      await new Promise(resolve => setTimeout(resolve, delay));
      return autoSync(userId, retryAttempt + 1);
    }
    
    // Max retries reached
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Sync failed after multiple attempts'
    };
  }
};

// Force sync and refresh - returns updated measurements
export const forceSyncAndRefresh = async (userId: string): Promise<Measurement[]> => {
  await autoSync(userId);
  return await measurementsDB.list(userId);
};
