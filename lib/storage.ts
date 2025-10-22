import AsyncStorage from '@react-native-async-storage/async-storage';

export interface LocalWorkout {
  id: string;
  userId: string;
  title: string;
  type: string;
  duration: number;
  intensity: string;
  notes?: string;
  date: string;
  synced: boolean;
  createdAt: string;
}

export interface LocalCycle {
  id: string;
  userId: string;
  name: string;
  startDate: string;
  endDate: string;
  goals: string[];
  synced: boolean;
  createdAt: string;
}

export interface LocalGoal {
  id: string;
  userId: string;
  title: string;
  type: string;
  target: number;
  current: number;
  deadline: string;
  synced: boolean;
  createdAt: string;
}

export interface LocalMeasurement {
  id: string;
  userId: string;
  weight: number;
  bodyFat?: number;
  armCircumference?: number;
  forearmCircumference?: number;
  date: string;
  synced: boolean;
  createdAt: string;
}

class OfflineStorage {
  private prefix = '@armwrestling_';

  // Workouts
  async getWorkouts(): Promise<LocalWorkout[]> {
    const data = await AsyncStorage.getItem(`${this.prefix}workouts`);
    return data ? JSON.parse(data) : [];
  }

  async saveWorkout(workout: LocalWorkout): Promise<void> {
    const workouts = await this.getWorkouts();
    const index = workouts.findIndex(w => w.id === workout.id);
    if (index >= 0) {
      workouts[index] = workout;
    } else {
      workouts.push(workout);
    }
    await AsyncStorage.setItem(`${this.prefix}workouts`, JSON.stringify(workouts));
  }

  async deleteWorkout(id: string): Promise<void> {
    const workouts = await this.getWorkouts();
    const filtered = workouts.filter(w => w.id !== id);
    await AsyncStorage.setItem(`${this.prefix}workouts`, JSON.stringify(filtered));
  }

  // Cycles
  async getCycles(): Promise<LocalCycle[]> {
    const data = await AsyncStorage.getItem(`${this.prefix}cycles`);
    return data ? JSON.parse(data) : [];
  }

  async saveCycle(cycle: LocalCycle): Promise<void> {
    const cycles = await this.getCycles();
    const index = cycles.findIndex(c => c.id === cycle.id);
    if (index >= 0) {
      cycles[index] = cycle;
    } else {
      cycles.push(cycle);
    }
    await AsyncStorage.setItem(`${this.prefix}cycles`, JSON.stringify(cycles));
  }

  // Goals
  async getGoals(): Promise<LocalGoal[]> {
    const data = await AsyncStorage.getItem(`${this.prefix}goals`);
    return data ? JSON.parse(data) : [];
  }

  async saveGoal(goal: LocalGoal): Promise<void> {
    const goals = await this.getGoals();
    const index = goals.findIndex(g => g.id === goal.id);
    if (index >= 0) {
      goals[index] = goal;
    } else {
      goals.push(goal);
    }
    await AsyncStorage.setItem(`${this.prefix}goals`, JSON.stringify(goals));
  }

  // Measurements
  async getMeasurements(): Promise<LocalMeasurement[]> {
    const data = await AsyncStorage.getItem(`${this.prefix}measurements`);
    return data ? JSON.parse(data) : [];
  }

  async saveMeasurement(measurement: LocalMeasurement): Promise<void> {
    const measurements = await this.getMeasurements();
    measurements.push(measurement);
    await AsyncStorage.setItem(`${this.prefix}measurements`, JSON.stringify(measurements));
  }

  // Sync status
  async getUnsyncedData() {
    const workouts = await this.getWorkouts();
    const cycles = await this.getCycles();
    const goals = await this.getGoals();
    const measurements = await this.getMeasurements();

    return {
      workouts: workouts.filter(w => !w.synced),
      cycles: cycles.filter(c => !c.synced),
      goals: goals.filter(g => !g.synced),
      measurements: measurements.filter(m => !m.synced),
    };
  }

  async markAsSynced(type: 'workouts' | 'cycles' | 'goals' | 'measurements', id: string) {
    let items: any[] = [];
    const key = `${this.prefix}${type}`;

    const data = await AsyncStorage.getItem(key);
    if (data) {
      items = JSON.parse(data);
      const item = items.find(i => i.id === id);
      if (item) {
        item.synced = true;
        await AsyncStorage.setItem(key, JSON.stringify(items));
      }
    }
  }
}

export const offlineStorage = new OfflineStorage();
