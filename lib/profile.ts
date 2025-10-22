import { createClient } from '@blinkdotnew/sdk';
import { apiClient } from './api';
import * as FileSystem from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

const blink = createClient({
  projectId: 'expo-armwrestling-tracker-app-in44flzb',
  authRequired: false,
});

export interface UserProfile {
  id: string;
  userId: string;
  profilePhoto?: string;
  weightUnit: 'kg' | 'lbs';
  isPremium: boolean;
  hasCompletedOnboarding: boolean;
  createdAt: number;
  updatedAt: number;
}

class ProfileDB {
  async getOrCreate(userId: string): Promise<UserProfile | null> {
    try {
      const profiles = await blink.db.userProfiles.list({
        where: { userId },
        limit: 1,
      });

      if (profiles && profiles.length > 0) {
        const p = profiles[0];
        return {
          id: p.id as string,
          userId: p.userId as string,
          profilePhoto: p.profilePhoto as string | undefined,
          weightUnit: (p.weightUnit as 'kg' | 'lbs') || 'kg',
          isPremium: Number(p.isPremium) > 0,
          hasCompletedOnboarding: Number(p.hasCompletedOnboarding) > 0,
          createdAt: p.createdAt as number,
          updatedAt: p.updatedAt as number,
        };
      }

      const now = Date.now();
      const newProfile = {
        id: `profile_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
        userId,
        weightUnit: 'kg',
        isPremium: '0',
        hasCompletedOnboarding: '0',
        createdAt: now.toString(),
        updatedAt: now.toString(),
      };

      await blink.db.userProfiles.create(newProfile);

      return {
        id: newProfile.id,
        userId: newProfile.userId,
        weightUnit: 'kg',
        isPremium: false,
        hasCompletedOnboarding: false,
        createdAt: now,
        updatedAt: now,
      };
    } catch (error) {
      console.error('Error getting/creating profile:', error);
      return null;
    }
  }

  async update(profileId: string, updates: Partial<UserProfile>): Promise<void> {
    try {
      const updateData: any = {
        updatedAt: Date.now().toString(),
      };

      if (updates.profilePhoto !== undefined) {
        updateData.profilePhoto = updates.profilePhoto;
      }
      if (updates.weightUnit !== undefined) {
        updateData.weightUnit = updates.weightUnit;
      }
      if (updates.isPremium !== undefined) {
        updateData.isPremium = updates.isPremium ? '1' : '0';
      }
      if (updates.hasCompletedOnboarding !== undefined) {
        updateData.hasCompletedOnboarding = updates.hasCompletedOnboarding ? '1' : '0';
      }

      await blink.db.userProfiles.update(profileId, updateData);
    } catch (error) {
      console.error('Error updating profile:', error);
      throw error;
    }
  }

  async uploadProfilePhoto(userId: string): Promise<string | null> {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (!permissionResult.granted) {
        throw new Error('Permission to access media library is required');
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled) {
        return null;
      }

      const asset = result.assets[0];
      const fileExtension = asset.uri.split('.').pop() || 'jpg';
      const fileName = `profile_${userId}_${Date.now()}.${fileExtension}`;

      const fileInfo = await FileSystem.getInfoAsync(asset.uri);
      if (!fileInfo.exists) {
        throw new Error('Selected image file not found');
      }

      const blob = await fetch(asset.uri).then(r => r.blob());
      const file = new File([blob], fileName, { type: `image/${fileExtension}` });

      const { publicUrl } = await blink.storage.upload(
        file,
        `profiles/${fileName}`,
        { upsert: true }
      );

      return publicUrl;
    } catch (error) {
      console.error('Error uploading profile photo:', error);
      throw error;
    }
  }
}

export const profileDB = new ProfileDB();

export async function syncProfileToCloud(profile: UserProfile): Promise<boolean> {
  try {
    const response = await apiClient.syncProfile({
      id: profile.id,
      userId: profile.userId,
      profilePhoto: profile.profilePhoto,
      weightUnit: profile.weightUnit,
      isPremium: profile.isPremium,
      hasCompletedOnboarding: profile.hasCompletedOnboarding,
      updatedAt: profile.updatedAt,
    });

    console.log('[Profile] Synced to cloud:', response);
    return true;
  } catch (error) {
    console.error('[Profile] Cloud sync failed:', error);
    return false;
  }
}
