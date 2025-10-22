import { createClient } from '@blinkdotnew/sdk';

const blink = createClient({
  projectId: 'expo-armwrestling-tracker-app-in44flzb',
});

export interface Feedback {
  id: string;
  userId: string;
  message: string;
  rating?: number;
  category?: string;
  created_at: number;
}

export const feedbackDB = {
  async create(data: Omit<Feedback, 'id' | 'created_at'>) {
    try {
      const feedback = await blink.db.feedback.create({
        userId: data.userId,
        message: data.message,
      });
      return feedback;
    } catch (error) {
      console.error('[Feedback] Failed to save:', error);
      throw error;
    }
  },

  async list(userId: string): Promise<Feedback[]> {
    try {
      const feedbacks = await blink.db.feedback.list({
        where: { userId },
      });
      return feedbacks;
    } catch (error) {
      console.error('[Feedback] Failed to fetch:', error);
      return [];
    }
  },

  async delete(id: string) {
    try {
      await blink.db.feedback.delete(id);
    } catch (error) {
      console.error('[Feedback] Failed to delete:', error);
      throw error;
    }
  },
};

// Placeholder for sending feedback to backend API
export async function syncFeedbackToCloud(userId: string, message: string) {
  try {
    console.log('[Feedback] Syncing feedback to cloud:', { userId, message });

    // Placeholder API call to .NET backend
    // POST /api/feedback
    // { userId, message }

    return { success: true };
  } catch (error) {
    console.error('[Feedback] Cloud sync failed:', error);
    return { success: false, error };
  }
}
