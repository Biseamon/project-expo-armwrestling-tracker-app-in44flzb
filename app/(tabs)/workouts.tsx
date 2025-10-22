import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Modal, Alert, ActivityIndicator } from 'react-native';
import { useTheme } from '@/lib/theme';
import { Plus, Dumbbell, Clock, Flame, X, Trash2, RefreshCw } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useState, useEffect } from 'react';
import { workoutsDB, Workout, forceSyncAndRefresh } from '@/lib/workouts';

export default function Workouts() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  
  const [title, setTitle] = useState('');
  const [type, setType] = useState('strength');
  const [duration, setDuration] = useState('');
  const [intensity, setIntensity] = useState('medium');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (user) {
      loadWorkouts();
    }
  }, [user]);

  const loadWorkouts = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await workoutsDB.list(user.id);
      setWorkouts(data);
    } catch (error) {
      console.error('Error loading workouts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddWorkout = async () => {
    if (!user || !title.trim() || !duration) return;

    try {
      const newWorkout = await workoutsDB.create({
        userId: user.id,
        title: title.trim(),
        type,
        duration: parseInt(duration),
        intensity,
        notes: notes.trim(),
        date: Date.now(),
        synced: false,
      });

      setWorkouts([newWorkout, ...workouts]);
      setShowAddModal(false);
      resetForm();
    } catch (error) {
      console.error('Error adding workout:', error);
      Alert.alert('Error', 'Failed to add workout');
    }
  };

  const handleDeleteWorkout = async (id: string) => {
    Alert.alert('Delete Workout', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await workoutsDB.delete(id);
            setWorkouts(workouts.filter(w => w.id !== id));
          } catch (error) {
            Alert.alert('Error', 'Failed to delete workout');
          }
        },
      },
    ]);
  };

  const handleManualSync = async () => {
    if (!user) return;
    setSyncing(true);
    try {
      const refreshedWorkouts = await forceSyncAndRefresh(user.id);
      setWorkouts(refreshedWorkouts);
    } catch (error) {
      console.error('Sync failed:', error);
    } finally {
      setSyncing(false);
    }
  };

  const resetForm = () => {
    setTitle('');
    setType('strength');
    setDuration('');
    setIntensity('medium');
    setNotes('');
  };

  if (!user) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.text }}>Please sign in</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Workouts</Text>
        <View style={styles.headerActions}>
          <Pressable
            onPress={handleManualSync}
            disabled={syncing}
            style={[styles.syncButton, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            {syncing ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <RefreshCw size={20} color={colors.primary} />
            )}
          </Pressable>
          <Pressable
            style={[styles.addButton, { backgroundColor: colors.primary }]}
            onPress={() => setShowAddModal(true)}
          >
            <Plus size={24} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      <ScrollView style={styles.content}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : workouts.length === 0 ? (
          <View style={styles.emptyState}>
            <Dumbbell size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No workouts yet
            </Text>
            <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
              Start tracking your training sessions
            </Text>
          </View>
        ) : (
          workouts.map((workout) => (
            <View key={workout.id} style={[styles.workoutCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.workoutHeader}>
                <View style={{ flex: 1 }}>
                  <View style={styles.workoutTitleRow}>
                    <Text style={[styles.workoutTitle, { color: colors.text }]}>{workout.title}</Text>
                    {!workout.synced && (
                      <View style={[styles.unsyncedBadge, { backgroundColor: colors.warning }]}>
                        <Text style={styles.unsyncedText}>Local</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.workoutType, { color: colors.textSecondary }]}>{workout.type}</Text>
                </View>
                <Pressable onPress={() => handleDeleteWorkout(workout.id)}>
                  <Trash2 size={20} color={colors.error} />
                </Pressable>
              </View>

              <View style={styles.workoutStats}>
                <View style={styles.statItem}>
                  <Clock size={16} color={colors.textSecondary} />
                  <Text style={[styles.statText, { color: colors.textSecondary }]}>
                    {workout.duration} min
                  </Text>
                </View>
                <View style={styles.statItem}>
                  <Flame size={16} color={colors.textSecondary} />
                  <Text style={[styles.statText, { color: colors.textSecondary }]}>
                    {workout.intensity}
                  </Text>
                </View>
              </View>

              {workout.notes && (
                <Text style={[styles.workoutNotes, { color: colors.textSecondary }]}>{workout.notes}</Text>
              )}

              <Text style={[styles.workoutDate, { color: colors.textSecondary }]}>
                {new Date(workout.date).toLocaleDateString()}
              </Text>
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={showAddModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Add Workout</Text>
              <Pressable onPress={() => { setShowAddModal(false); resetForm(); }}>
                <X size={24} color={colors.text} />
              </Pressable>
            </View>

            <ScrollView style={styles.form}>
              <Text style={[styles.label, { color: colors.text }]}>Title *</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
                value={title}
                onChangeText={setTitle}
                placeholder="e.g., Morning Training"
                placeholderTextColor={colors.textSecondary}
              />

              <Text style={[styles.label, { color: colors.text }]}>Type</Text>
              <View style={styles.typeButtons}>
                {['strength', 'endurance', 'technique', 'mixed'].map((t) => (
                  <Pressable
                    key={t}
                    onPress={() => setType(t)}
                    style={[
                      styles.typeButton,
                      { borderColor: type === t ? colors.primary : colors.border },
                      type === t && { backgroundColor: colors.primary + '20' },
                    ]}
                  >
                    <Text style={[styles.typeButtonText, { color: type === t ? colors.primary : colors.text }]}>
                      {t}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={[styles.label, { color: colors.text }]}>Duration (minutes) *</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
                value={duration}
                onChangeText={setDuration}
                placeholder="e.g., 45"
                keyboardType="numeric"
                placeholderTextColor={colors.textSecondary}
              />

              <Text style={[styles.label, { color: colors.text }]}>Intensity</Text>
              <View style={styles.typeButtons}>
                {['low', 'medium', 'high'].map((i) => (
                  <Pressable
                    key={i}
                    onPress={() => setIntensity(i)}
                    style={[
                      styles.typeButton,
                      { borderColor: intensity === i ? colors.primary : colors.border },
                      intensity === i && { backgroundColor: colors.primary + '20' },
                    ]}
                  >
                    <Text style={[styles.typeButtonText, { color: intensity === i ? colors.primary : colors.text }]}>
                      {i}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={[styles.label, { color: colors.text }]}>Notes</Text>
              <TextInput
                style={[styles.textArea, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
                value={notes}
                onChangeText={setNotes}
                placeholder="Optional notes..."
                placeholderTextColor={colors.textSecondary}
                multiline
                numberOfLines={4}
              />
            </ScrollView>

            <Pressable
              style={[styles.submitButton, { backgroundColor: colors.primary }]}
              onPress={handleAddWorkout}
              disabled={!title.trim() || !duration}
            >
              <Text style={styles.submitButtonText}>Add Workout</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    paddingTop: 60,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 12,
  },
  syncButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  loadingContainer: {
    paddingVertical: 80,
    alignItems: 'center',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    marginTop: 8,
  },
  workoutCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  workoutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  workoutTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  workoutTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  workoutType: {
    fontSize: 14,
    marginTop: 4,
    textTransform: 'capitalize',
  },
  unsyncedBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  unsyncedText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  workoutStats: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 8,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statText: {
    fontSize: 14,
    textTransform: 'capitalize',
  },
  workoutNotes: {
    fontSize: 14,
    marginTop: 8,
  },
  workoutDate: {
    fontSize: 12,
    marginTop: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '800',
  },
  form: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 16,
  },
  textArea: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 16,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  typeButtons: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  typeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  typeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  submitButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
