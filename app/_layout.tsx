import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { ThemeProvider } from '@/lib/theme';
import { AuthProvider } from '@/contexts/AuthContext';
import { autoSync } from '@/lib/measurements';
import { registerForPushNotificationsAsync } from '@/lib/notifications';
import { syncManager } from '@/lib/sync-manager';
import { createClient } from '@blinkdotnew/sdk';

const blink = createClient({
  projectId: 'expo-armwrestling-tracker-app-in44flzb',
  authRequired: false,
});

export default function RootLayout() {
  useFrameworkReady();
  const [syncAttempted, setSyncAttempted] = useState(false);

  // Initialize sync manager and network monitoring on app start
  useEffect(() => {
    const initializeApp = async () => {
      try {
        // Initialize sync manager for network-triggered sync
        await syncManager.initialize();
        console.log('[App] Sync manager initialized');

        // Register for push notifications
        await registerForPushNotificationsAsync();
        console.log('[App] Push notifications registered');
      } catch (error) {
        console.error('[App] Initialization error:', error);
      }
    };

    initializeApp();

    return () => {
      syncManager.cleanup();
    };
  }, []);

  // Run autoSync on app cold start (before auth completes)
  useEffect(() => {
    const runColdStartSync = async () => {
      if (syncAttempted) return;
      setSyncAttempted(true);

      try {
        // Check if we have a cached user
        const user = await blink.auth.me().catch(() => null);
        
        if (user?.id) {
          console.log('[App] Running cold start sync...');
          const result = await autoSync(user.id);
          
          if (result.success) {
            console.log('[App] Cold start sync completed');
          } else {
            console.error('[App] Cold start sync failed:', result.error);
          }
        } else {
          console.log('[App] No cached user found, skipping cold start sync');
        }
      } catch (error) {
        console.error('[App] Cold start sync error:', error);
      }
    };

    runColdStartSync();
  }, [syncAttempted]);

  return (
    <ThemeProvider>
      <AuthProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="+not-found" />
        </Stack>
        <StatusBar style="auto" />
      </AuthProvider>
    </ThemeProvider>
  );
}
