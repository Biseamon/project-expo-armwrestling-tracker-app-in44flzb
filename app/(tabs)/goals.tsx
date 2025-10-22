import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Modal, Alert, ActivityIndicator, FlatList } from 'react-native';
import { useTheme } from '@/lib/theme';
import { Plus, X, Target, Trash2 } from 'lucide-react-native';
import { goalsDB, Goal } from '@/lib/goals';
import { useAuth } from '@/contexts/AuthContext';

export default function Goals() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [formData, setFormData] = useState({ title: '', type: 'strength' as const, target: '', current: '0', deadline: '' });

  useEffect(() => {
    if (user?.id) {
      loadGoals();
    }
  }, [user?.id]);

  const loadGoals = async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const data = await goalsDB.list(user.id);
      setGoals(data);
    } catch (error) {
      console.error('Error loading goals:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddGoal = async () => {
    if (!formData.title || !formData.target || !formData.deadline) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    if (!user?.id) return;

    try {
      const newGoal = await goalsDB.create(user.id, {
        title: formData.title,
        type: formData.type,
        target: parseFloat(formData.target),
        current: parseFloat(formData.current),
        deadline: new Date(formData.deadline).getTime(),
      });

      setGoals([newGoal, ...goals]);
      setModalVisible(false);
      setFormData({ title: '', type: 'strength', target: '', current: '0', deadline: '' });
    } catch (error) {
      Alert.alert('Error', 'Failed to add goal');
    }
  };

  const handleDeleteGoal = (id: string) => {
    Alert.alert('Delete Goal', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await goalsDB.delete(id);
            setGoals(goals.filter(g => g.id !== id));
          } catch (error) {
            Alert.alert('Error', 'Failed to delete goal');
          }
        },
      },
    ]);
  };

  const getProgressPercent = (current: number, target: number) => {
    if (!target || target === 0) return 0;
    return Math.min(Math.round((current / target) * 100), 100);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}> 
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Goals</Text>
        <Pressable style={[styles.addButton, { backgroundColor: colors.primary }]} onPress={() => setModalVisible(true)}>
          <Plus size={24} color="#FFFFFF" />
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : goals.length === 0 ? (
        <View style={styles.emptyState}>
          <Target size={64} color={colors.textSecondary} strokeWidth={1.5} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No goals yet</Text>
        </View>
      ) : (
        <FlatList
          data={goals}
          keyExtractor={g => g.id}
          renderItem={({ item: goal }) => {
            const progress = getProgressPercent(goal.current, goal.target);
            const isCompleted = goal.current >= goal.target;
            return (
              <View style={[styles.goalCard, { backgroundColor: colors.card, borderColor: colors.border }]}> 
                <View style={styles.goalHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.goalTitle, { color: colors.text }]}>{goal.title}</Text>
                    <Text style={[styles.goalType, { color: colors.textSecondary }]}>
                      {goal.type} • {new Date(goal.deadline).toLocaleDateString()}
                    </Text>
                  </View>
                  <Pressable onPress={() => handleDeleteGoal(goal.id)}>
                    <Trash2 size={18} color={colors.error} />
                  </Pressable>
                </View>

                <View style={styles.progressSection}>
                  <Text style={[styles.progressText, { color: colors.textSecondary }]}>
                    {goal.current} / {goal.target}
                  </Text>
                  <View style={[styles.progressBar, { backgroundColor: colors.border }]}> 
                    <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: isCompleted ? '#10b981' : colors.primary }]} />
                  </View>
                  <Text style={[styles.progressPercent, { color: colors.primary }]}>{progress}%</Text>
                </View>
              </View>
            );
          }}
          contentContainerStyle={styles.list}
        />
      )}

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { backgroundColor: colors.background }]}> 
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>New Goal</Text>
            <Pressable onPress={() => setModalVisible(false)}>
              <X size={24} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Title *</Text>
              <TextInput style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]} placeholder="e.g., Bench Press 100kg" placeholderTextColor={colors.textSecondary} value={formData.title} onChangeText={text => setFormData({ ...formData, title: text })} />
            </View>

            <View style={styles.row}>
              <View style={[styles.formGroup, { flex: 1 }]}> 
                <Text style={[styles.label, { color: colors.text }]}>Type</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeScroll}>
                  {(['strength', 'endurance', 'weight', 'technique'] as const).map(type => (
                    <Pressable key={type} style={[styles.typeButton, formData.type === type ? { backgroundColor: colors.primary } : { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]} onPress={() => setFormData({ ...formData, type })}>
                      <Text style={{ fontSize: 12, fontWeight: '600', color: formData.type === type ? '#FFF' : colors.text }}>{type}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            </View>

            <View style={styles.row}>
              <View style={[styles.formGroup, { flex: 1 }]}> 
                <Text style={[styles.label, { color: colors.text }]}>Target *</Text>
                <TextInput style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]} placeholder="100" placeholderTextColor={colors.textSecondary} keyboardType="decimal-pad" value={formData.target} onChangeText={text => setFormData({ ...formData, target: text })} />
              </View>

              <View style={[styles.formGroup, { flex: 1, marginLeft: 12 }]}> 
                <Text style={[styles.label, { color: colors.text }]}>Current</Text>
                <TextInput style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]} placeholder="0" placeholderTextColor={colors.textSecondary} keyboardType="decimal-pad" value={formData.current} onChangeText={text => setFormData({ ...formData, current: text })} />
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Deadline *</Text>
              <TextInput style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]} placeholder="YYYY-MM-DD" placeholderTextColor={colors.textSecondary} value={formData.deadline} onChangeText={text => setFormData({ ...formData, deadline: text })} />
            </View>
          </ScrollView>

          <View style={styles.modalButtons}>
            <Pressable style={[styles.button, { backgroundColor: colors.primary }]} onPress={handleAddGoal}>
              <Text style={styles.buttonText}>Add Goal</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 24, paddingTop: 60 },
  title: { fontSize: 32, fontWeight: '800' },
  addButton: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { paddingHorizontal: 24, paddingVertical: 12 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: 18, fontWeight: '600', marginTop: 16 },
  goalCard: { padding: 16, borderRadius: 12, marginBottom: 12, borderWidth: 1 },
  goalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  goalTitle: { fontSize: 16, fontWeight: '700' },
  goalType: { fontSize: 12, marginTop: 4 },
  progressSection: { gap: 8 },
  progressText: { fontSize: 12 },
  progressBar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%' },
  progressPercent: { fontSize: 12, fontWeight: '600' },
  modal: { flex: 1 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 24, paddingTop: 60 },
  modalTitle: { fontSize: 24, fontWeight: '800' },
  modalContent: { flex: 1, paddingHorizontal: 24 },
  formGroup: { marginBottom: 20 },
  row: { flexDirection: 'row', gap: 12 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  input: { padding: 12, borderRadius: 8, fontSize: 16, borderWidth: 1 },
  typeScroll: { flexDirection: 'row' },
  typeButton: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6, marginRight: 8, borderWidth: 1 },
  modalButtons: { padding: 24 },
  button: { padding: 16, borderRadius: 12, alignItems: 'center' },
  buttonText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
});
