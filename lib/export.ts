import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { measurementsDB, Measurement } from './measurements';
import { workoutsDB, Workout } from './workouts';
import { goalsDB, Goal } from './goals';
import { recordsDB, Record } from './records';
import { calendarDB, WorkoutEvent } from './calendar';

interface ExportData {
  measurements: Measurement[];
  workouts: Workout[];
  goals: Goal[];
  records: Record[];
  events: WorkoutEvent[];
  exportedAt: string;
  appVersion: string;
}

export async function exportDataAsCSV(userId: string): Promise<string> {
  try {
    // Fetch all data
    const measurements = await measurementsDB.list(userId);
    const workouts = await workoutsDB.list(userId);
    const goals = await goalsDB.list(userId);
    const records = await recordsDB.list(userId);
    const events = await calendarDB.list(userId);

    // Create CSV content
    let csvContent = 'Armwrestling Tracker - Data Export\n';
    csvContent += `Exported: ${new Date().toISOString()}\n\n`;

    // Measurements Section
    csvContent += '=== MEASUREMENTS ===\n';
    csvContent += 'Date,Weight,BodyFat,Biceps,Forearms,Chest,Waist,Notes\n';
    measurements.forEach((m) => {
      csvContent += `"${new Date(m.measuredAt).toISOString()}","${m.weight}","${m.bodyFat || ''}","${m.biceps || ''}","${m.forearms || ''}","${m.chest || ''}","${m.waist || ''}","${(m.notes || '').replace(/"/g, '""')}"\n`;
    });

    csvContent += '\n=== WORKOUTS ===\n';
    csvContent += 'Date,Title,Type,Duration(min),Intensity,Notes\n';
    workouts.forEach((w) => {
      csvContent += `"${new Date(w.date).toISOString()}","${w.title}","${w.type}","${w.duration}","${w.intensity || ''}","${(w.notes || '').replace(/"/g, '""')}"\n`;
    });

    csvContent += '\n=== GOALS ===\n';
    csvContent += 'Title,Type,Target,Current,Deadline,Status\n';
    goals.forEach((g) => {
      csvContent += `"${g.title}","${g.type}","${g.target}","${g.current || 0}","${new Date(g.deadline).toISOString()}","active"\n`;
    });

    csvContent += '\n=== RECORDS ===\n';
    csvContent += 'Date,Exercise,Weight,Reps,Notes\n';
    records.forEach((r) => {
      csvContent += `"${new Date(r.date).toISOString()}","${r.exerciseName}","${r.weight}","${r.reps || ''}","${(r.notes || '').replace(/"/g, '""')}"\n`;
    });

    csvContent += '\n=== SCHEDULED WORKOUTS ===\n';
    csvContent += 'Date,Title,Time,Duration,Intensity,Notes\n';
    events.forEach((e) => {
      const start = new Date(e.startTime);
      const end = new Date(e.endTime);
      const duration = (end.getTime() - start.getTime()) / (1000 * 60);
      csvContent += `"${new Date(e.date).toISOString()}","${e.title}","${start.toLocaleTimeString()}","${duration}","${e.intensity}","${(e.notes || '').replace(/"/g, '""')}"\n`;
    });

    return csvContent;
  } catch (error) {
    console.error('[Export] Failed to create CSV:', error);
    throw error;
  }
}

export async function exportDataAsJSON(userId: string): Promise<ExportData> {
  try {
    const measurements = await measurementsDB.list(userId);
    const workouts = await workoutsDB.list(userId);
    const goals = await goalsDB.list(userId);
    const records = await recordsDB.list(userId);
    const events = await calendarDB.list(userId);

    return {
      measurements,
      workouts,
      goals,
      records,
      events,
      exportedAt: new Date().toISOString(),
      appVersion: '1.0.0',
    };
  } catch (error) {
    console.error('[Export] Failed to create JSON:', error);
    throw error;
  }
}

export async function shareExportedData(
  userId: string,
  format: 'csv' | 'json' = 'csv'
): Promise<boolean> {
  try {
    let content: string;
    let filename: string;
    let mimeType: string;

    if (format === 'json') {
      const jsonData = await exportDataAsJSON(userId);
      content = JSON.stringify(jsonData, null, 2);
      filename = `armwrestling_export_${Date.now()}.json`;
      mimeType = 'application/json';
    } else {
      content = await exportDataAsCSV(userId);
      filename = `armwrestling_export_${Date.now()}.csv`;
      mimeType = 'text/csv';
    }

    // Write to temporary file
    const filePath = `${FileSystem.documentDirectory}${filename}`;
    await FileSystem.writeAsStringAsync(filePath, content);

    // Share the file
    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(filePath, {
        mimeType,
        dialogTitle: 'Export Armwrestling Data',
        UTI: format === 'json' ? 'com.json' : 'com.csv',
      });
      return true;
    } else {
      console.log('[Export] Sharing not available on this device');
      return false;
    }
  } catch (error) {
    console.error('[Export] Failed to share data:', error);
    throw error;
  }
}

export async function backupDataToCloud(userId: string, format: 'csv' | 'json' = 'json') {
  try {
    console.log('[Export] Backing up data to cloud:', { userId, format });

    const content = format === 'json'
      ? JSON.stringify(await exportDataAsJSON(userId))
      : await exportDataAsCSV(userId);

    // Placeholder API call to .NET backend
    // POST /api/backup
    // { userId, content, format }

    return { success: true, backupId: `backup_${Date.now()}` };
  } catch (error) {
    console.error('[Export] Cloud backup failed:', error);
    return { success: false, error };
  }
}
