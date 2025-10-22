import NetInfo from '@react-native-community/netinfo';
import { measurementsDB } from './measurements';
import { workoutsDB } from './workouts';
import { goalsDB } from './goals';
import { recordsDB } from './records';
import { cyclesDB } from './cycles';

export interface SyncError {
  id: string;
  itemType: 'measurement' | 'workout' | 'goal' | 'record' | 'cycle';
  itemId: string;
  error: string;
  timestamp: number;
  retryCount: number;
  lastRetryTime?: number;
}

const MAX_RETRY_ATTEMPTS = 5;
const BASE_RETRY_DELAY = 2000; // 2 seconds
const MAX_RETRY_DELAY = 60000; // 60 seconds
const JITTER_FACTOR = 0.1; // 10% jitter

// Calculate exponential backoff with jitter
function calculateBackoff(retryCount: number): number {
  const exponentialDelay = BASE_RETRY_DELAY * Math.pow(2, Math.min(retryCount, 4));
  const cappedDelay = Math.min(exponentialDelay, MAX_RETRY_DELAY);
  const jitter = cappedDelay * JITTER_FACTOR * (Math.random() - 0.5);
  return Math.max(BASE_RETRY_DELAY, cappedDelay + jitter);
}

class SyncManager {
  private syncErrors: Map<string, SyncError> = new Map();
  private isOnline = true;
  private isSyncing = false;
  private syncSubscription: any;
  private retryTimers: Map<string, any> = new Map();

  async initialize() {
    // Check initial network state
    const netInfo = await NetInfo.fetch();
    this.isOnline = netInfo.isConnected ?? false;
    console.log('[SyncManager] Initial network state:', this.isOnline);

    // Subscribe to network changes
    this.syncSubscription = NetInfo.addEventListener((state) => {
      const wasOnline = this.isOnline;
      this.isOnline = state.isConnected ?? false;

      console.log('[SyncManager] Network state changed:', this.isOnline);

      // When network comes back online, trigger sync
      if (!wasOnline && this.isOnline) {
        console.log('[SyncManager] Network restored, triggering sync');
        // Note: triggerFullSync requires a userId; callers should call triggerFullSync when they have userId
      }
    });
  }

  cleanup() {
    if (this.syncSubscription) {
      this.syncSubscription();
    }
    // Clear all retry timers
    this.retryTimers.forEach((timer) => clearTimeout(timer));
    this.retryTimers.clear();
  }

  isConnected(): boolean {
    return this.isOnline;
  }

  async triggerFullSync(userId: string): Promise<{ success: boolean; errors: SyncError[] }> {
    if (this.isSyncing) {
      console.log('[SyncManager] Sync already in progress');
      return { success: false, errors: Array.from(this.syncErrors.values()) };
    }

    if (!this.isOnline) {
      console.warn('[SyncManager] No network connection, deferring sync');
      return { success: false, errors: Array.from(this.syncErrors.values()) };
    }

    this.isSyncing = true;
    try {
      // Attempt to sync all unsynced items with retry logic
      const errors = await this.syncAllItems(userId);
      return { success: errors.length === 0, errors };
    } finally {
      this.isSyncing = false;
    }
  }

  private async syncAllItems(userId: string): Promise<SyncError[]> {
    const errors: SyncError[] = [];

    try {
      // Sync measurements
      const unsyncedMeasurements = await measurementsDB.getUnsynced(userId);
      for (const measurement of unsyncedMeasurements) {
        try {
          await measurementsDB.markAsSynced([measurement.id]);
          // Remove error if it was previously recorded
          this.syncErrors.delete(`measurement_${measurement.id}`);
        } catch (error: any) {
          const syncError = this.createSyncError('measurement', measurement.id, error);
          this.syncErrors.set(syncError.id, syncError);
          errors.push(syncError);
          console.error('[SyncManager] Failed to sync measurement:', error);
        }
      }

      // Sync workouts
      const unsyncedWorkouts = await workoutsDB.getUnsynced(userId);
      for (const workout of unsyncedWorkouts) {
        try {
          await workoutsDB.markAsSynced(workout.id);
          this.syncErrors.delete(`workout_${workout.id}`);
        } catch (error: any) {
          const syncError = this.createSyncError('workout', workout.id, error);
          this.syncErrors.set(syncError.id, syncError);
          errors.push(syncError);
        }
      }

      // Sync goals
      const unsyncedGoals = await goalsDB.getUnsynced(userId);
      for (const goal of unsyncedGoals) {
        try {
          await goalsDB.markAsSynced(goal.id);
          this.syncErrors.delete(`goal_${goal.id}`);
        } catch (error: any) {
          const syncError = this.createSyncError('goal', goal.id, error);
          this.syncErrors.set(syncError.id, syncError);
          errors.push(syncError);
        }
      }

      // Sync records
      const unsyncedRecords = await recordsDB.getUnsynced(userId);
      for (const record of unsyncedRecords) {
        try {
          await recordsDB.markAsSynced(record.id);
          this.syncErrors.delete(`record_${record.id}`);
        } catch (error: any) {
          const syncError = this.createSyncError('record', record.id, error);
          this.syncErrors.set(syncError.id, syncError);
          errors.push(syncError);
        }
      }

      // Sync cycles
      const unsyncedCycles = await cyclesDB.getUnsynced(userId);
      for (const cycle of unsyncedCycles) {
        try {
          await cyclesDB.markAsSynced(cycle.id);
          this.syncErrors.delete(`cycle_${cycle.id}`);
        } catch (error: any) {
          const syncError = this.createSyncError('cycle', cycle.id, error);
          this.syncErrors.set(syncError.id, syncError);
          errors.push(syncError);
        }
      }

      if (errors.length === 0) {
        console.log('[SyncManager] All items synced successfully');
      } else {
        console.warn(`[SyncManager] ${errors.length} items failed to sync`);
      }

      return errors;
    } catch (error: any) {
      console.error('[SyncManager] Critical sync error:', error);
      return [];
    }
  }

  private createSyncError(
    itemType: 'measurement' | 'workout' | 'goal' | 'record' | 'cycle',
    itemId: string,
    error: any
  ): SyncError {
    const errorKey = `${itemType}_${itemId}`;
    const existingError = this.syncErrors.get(errorKey);
    const retryCount = (existingError?.retryCount ?? 0) + 1;

    return {
      id: errorKey,
      itemType,
      itemId,
      error: error instanceof Error ? error.message : String(error),
      timestamp: Date.now(),
      retryCount,
      lastRetryTime: existingError?.lastRetryTime,
    };
  }

  async retryItem(userId: string, syncError: SyncError): Promise<boolean> {
    if (syncError.retryCount >= MAX_RETRY_ATTEMPTS) {
      console.warn('[SyncManager] Max retry attempts reached for', syncError.id);
      return false;
    }

    if (!this.isOnline) {
      console.warn('[SyncManager] No connection, scheduling retry');
      // Schedule retry when connection returns
      return false;
    }

    try {
      switch (syncError.itemType) {
        case 'measurement': {
          const measurements = await measurementsDB.list(userId);
          const item = measurements.find((m) => m.id === syncError.itemId);
          if (item) {
            await measurementsDB.markAsSynced([syncError.itemId]);
          }
          break;
        }
        case 'workout': {
          await workoutsDB.markAsSynced(syncError.itemId);
          break;
        }
        case 'goal': {
          await goalsDB.markAsSynced(syncError.itemId);
          break;
        }
        case 'record': {
          await recordsDB.markAsSynced(syncError.itemId);
          break;
        }
        case 'cycle': {
          await cyclesDB.markAsSynced(syncError.itemId);
          break;
        }
      }

      // Success - remove from errors
      this.syncErrors.delete(syncError.id);
      return true;
    } catch (error: any) {
      console.error('[SyncManager] Retry failed for', syncError.id, error);

      // Schedule next retry with backoff
      const nextRetryTime = calculateBackoff(syncError.retryCount);
      console.log(`[SyncManager] Scheduling retry in ${nextRetryTime}ms`);

      const existingTimer = this.retryTimers.get(syncError.id);
      if (existingTimer) clearTimeout(existingTimer);

      const newTimer = setTimeout(() => {
        this.retryItem(userId, { ...syncError, retryCount: syncError.retryCount + 1 });
        this.retryTimers.delete(syncError.id);
      }, nextRetryTime);

      this.retryTimers.set(syncError.id, newTimer);
      return false;
    }
  }

  getSyncErrors(): SyncError[] {
    return Array.from(this.syncErrors.values());
  }

  getSyncErrorsForItem(itemType: string, itemId: string): SyncError | undefined {
    return this.syncErrors.get(`${itemType}_${itemId}`);
  }

  clearSyncError(syncError: SyncError): void {
    this.syncErrors.delete(syncError.id);
  }

  clearAllSyncErrors(): void {
    this.syncErrors.clear();
  }
}

export const syncManager = new SyncManager();
