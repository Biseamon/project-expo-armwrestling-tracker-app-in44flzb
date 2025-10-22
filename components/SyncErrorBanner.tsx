import React, { useEffect, useState, useRef } from 'react';
import { View, Text, Pressable, Animated, StyleSheet } from 'react-native';
import { AlertCircle, X, RotateCw } from 'lucide-react-native';
import { useTheme } from '@/lib/theme';
import { syncManager, SyncError } from '@/lib/sync-manager';
import { useAuth } from '@/contexts/AuthContext';

interface Props {
  visible?: boolean;
}

export default function SyncErrorBanner({ visible: forceVisible }: Props) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [errors, setErrors] = useState<SyncError[]>([]);
  const [isVisible, setIsVisible] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const interval = setInterval(() => {
      const syncErrors = syncManager.getSyncErrors();
      setErrors(syncErrors);
      setIsVisible(Boolean(forceVisible) || syncErrors.length > 0);
    }, 1000); // Poll every second for simplicity

    return () => clearInterval(interval);
  }, [forceVisible]);

  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: isVisible ? 1 : 0,
      useNativeDriver: true,
    }).start();
  }, [isVisible, slideAnim]);

  const handleRetry = async () => {
    if (!user?.id || errors.length === 0 || retrying) return;

    setRetrying(true);
    try {
      for (const err of errors) {
        await syncManager.retryItem(user.id, err);
      }
      setErrors(syncManager.getSyncErrors());
    } catch (e) {
      console.error('[SyncErrorBanner] retry error', e);
    } finally {
      setRetrying(false);
    }
  };

  const handleDismiss = () => {
    syncManager.clearAllSyncErrors();
    setErrors([]);
    setIsVisible(false);
  };

  if (!isVisible || errors.length === 0) return null;

  const errorCount = errors.length;
  const highestRetryCount = Math.max(...errors.map((e) => e.retryCount), 0);

  return (
    <Animated.View
      style={[
        styles.banner,
        {
          backgroundColor: colors.error,
          transform: [
            {
              translateY: slideAnim.interpolate({ inputRange: [0, 1], outputRange: [-120, 0] }),
            },
          ],
        },
      ]}
    >
      <View style={styles.content}>
        <AlertCircle size={20} color="#FFFFFF" />
        <View style={styles.textContainer}>
          <Text style={styles.title}>{errorCount} sync error{errorCount > 1 ? 's' : ''}</Text>
          <Text style={styles.subtitle}>{highestRetryCount >= 3 ? 'Retrying...' : 'Failed to sync data'}</Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Pressable style={[styles.actionButton]} onPress={handleRetry} disabled={retrying}>
          <RotateCw size={16} color="#FFFFFF" />
          <Text style={styles.actionText}>{retrying ? 'Retrying' : 'Retry'}</Text>
        </Pressable>

        <Pressable style={styles.dismissButton} onPress={handleDismiss} disabled={retrying}>
          <X size={18} color="#FFFFFF" />
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 999,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  textContainer: {
    flex: 1,
    marginLeft: 12,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  subtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 6,
  },
  dismissButton: {
    padding: 6,
  },
});
