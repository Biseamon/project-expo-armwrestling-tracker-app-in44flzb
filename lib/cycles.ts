import { blink } from './supabase'
import { apiClient } from './api'

export interface Cycle {
  id: string
  userId: string
  name: string
  startDate: number
  endDate: number
  goals?: string
  synced: number
  createdAt: number
  updatedAt: number
}

export const cyclesDB = {
  async create(cycle: Omit<Cycle, 'id' | 'createdAt' | 'updatedAt' | 'synced'>): Promise<Cycle> {
    const now = Date.now()
    const newCycle: Cycle = {
      ...cycle,
      id: `cycle_${now}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: now,
      updatedAt: now,
      synced: 0
    }

    await blink.db.cycles.create(newCycle)
    console.log('[CyclesDB] Created cycle:', newCycle.id)
    return newCycle
  },

  async list(userId: string): Promise<Cycle[]> {
    const result = await blink.db.cycles.list({
      where: { userId },
      orderBy: { startDate: 'desc' }
    })
    return result as Cycle[]
  },

  async update(id: string, updates: Partial<Cycle>): Promise<void> {
    await blink.db.cycles.update(id, {
      ...updates,
      updatedAt: Date.now(),
      synced: 0
    })
    console.log('[CyclesDB] Updated cycle:', id)
  },

  async delete(id: string): Promise<void> {
    await blink.db.cycles.delete(id)
    console.log('[CyclesDB] Deleted cycle:', id)
  },

  async getUnsynced(userId: string): Promise<Cycle[]> {
    const result = await blink.db.cycles.list({
      where: { userId, synced: "0" }
    })
    return result as Cycle[]
  },

  async markAsSynced(ids: string[]): Promise<void> {
    for (const id of ids) {
      await blink.db.cycles.update(id, { synced: 1, updatedAt: Date.now() })
    }
    console.log('[CyclesDB] Marked as synced:', ids.length)
  }
}

export async function syncToCloud(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const unsynced = await cyclesDB.getUnsynced(userId)
    if (unsynced.length === 0) {
      console.log('[Cycles Sync] No unsynced cycles')
      return { success: true }
    }

    console.log('[Cycles Sync] Syncing to cloud:', unsynced.length, 'cycles')
    const result = await apiClient.syncCycles(userId, unsynced)
    
    if (result.success) {
      await cyclesDB.markAsSynced(unsynced.map(c => c.id))
      console.log('[Cycles Sync] Successfully synced to cloud')
    }

    return result
  } catch (error) {
    console.error('[Cycles Sync] Error:', error)
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
  }
}

export async function syncFromCloud(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    console.log('[Cycles Sync] Fetching from cloud...')
    const cloudCycles = await apiClient.fetchCycles(userId)
    
    for (const cycle of cloudCycles) {
      const existing = await blink.db.cycles.list({ where: { id: cycle.id } })
      if (existing.length === 0) {
        await blink.db.cycles.create({ ...cycle, synced: 1 })
      } else {
        await blink.db.cycles.update(cycle.id, { ...cycle, synced: 1 })
      }
    }

    console.log('[Cycles Sync] Successfully synced from cloud:', cloudCycles.length)
    return { success: true }
  } catch (error) {
    console.error('[Cycles Sync] Error:', error)
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
  }
}

export async function autoSync(userId: string, retryCount = 0): Promise<{ success: boolean; error?: string }> {
  const maxRetries = 3
  const retryDelays = [1000, 3000, 5000]

  try {
    await syncToCloud(userId)
    await syncFromCloud(userId)
    return { success: true }
  } catch (error) {
    console.error(`[Cycles AutoSync] Attempt ${retryCount + 1} failed:`, error)
    
    if (retryCount < maxRetries - 1) {
      await new Promise(resolve => setTimeout(resolve, retryDelays[retryCount]))
      return autoSync(userId, retryCount + 1)
    }

    return { success: false, error: error instanceof Error ? error.message : 'Sync failed after retries' }
  }
}

export async function forceSyncAndRefresh(userId: string): Promise<Cycle[]> {
  await autoSync(userId)
  return cyclesDB.list(userId)
}
