import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Modal, Alert, ActivityIndicator, FlatList } from 'react-native';
import { useTheme } from '@/lib/theme';
import { Plus, X, Trophy, Trash2 } from 'lucide-react-native';
import { recordsDB, Record } from '@/lib/records';
import { useAuth } from '@/contexts/AuthContext';
import { useState, useEffect } from 'react';

export default function Records() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [records, setRecords] = useState<Record[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [formData, setFormData] = useState({ exerciseName: '', weight: '', reps: '', notes: '' });

  useEffect(() => {
    if (user?.id) {
      loadRecords();
    }
  }, [user?.id]);

  const loadRecords = async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const data = await recordsDB.list(user.id);
      setRecords(data);
    } catch (error) {
      console.error('Error loading records:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddRecord = async () => {
    if (!formData.exerciseName || !formData.weight) {
      Alert.alert('Error', 'Please fill in exercise name and weight');
      return;
    }

    if (!user?.id) return;

    try {
      const newRecord = await recordsDB.create(user.id, {
        exerciseName: formData.exerciseName,
        weight: parseFloat(formData.weight),
        reps: formData.reps ? parseInt(formData.reps) : undefined,
        notes: formData.notes,
        date: Date.now(),
      });

      setRecords([newRecord, ...records]);
      setModalVisible(false);
      setFormData({ exerciseName: '', weight: '', reps: '', notes: '' });
    } catch (error) {
      Alert.alert('Error', 'Failed to add record');
    }
  };

  const handleDeleteRecord = (id: string) => {
    Alert.alert('Delete Record', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await recordsDB.delete(id);
            setRecords(records.filter(r => r.id !== id));
          } catch (error) {
            Alert.alert('Error', 'Failed to delete record');
          }
        },
      },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}> 
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Records</Text>
        <Pressable style={[styles.addButton, { backgroundColor: colors.primary }]} onPress={() => setModalVisible(true)}>
          <Plus size={24} color="#FFFFFF" />
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : records.length === 0 ? (
        <View style={styles.emptyState}>
          <Trophy size={64} color={colors.textSecondary} strokeWidth={1.5} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No records yet</Text>
          <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>Log your personal bests</Text>
        </View>
      ) : (
        <FlatList
          data={records}
          keyExtractor={r => r.id}
          renderItem={({ item: record }) => (
            <View style={[styles.recordCard, { backgroundColor: colors.card, borderColor: colors.border }]}> 
              <View style={styles.recordHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.recordTitle, { color: colors.text }]}>{record.exerciseName}</Text>
                  <View style={styles.recordMeta}>
                    <Text style={[styles.recordValue, { color: colors.primary }]}>{record.weight} {record.unit || 'kg'}</Text>
                    {record.reps && (
                      <Text style={[styles.recordMetaText, { color: colors.textSecondary }]}>× {record.reps} reps</Text>
                    )}
                  </View>
                </View>
                <Pressable onPress={() => handleDeleteRecord(record.id)}>
                  <Trash2 size={18} color={colors.error} />
                </Pressable>
              </View>
              {record.notes && (
                <Text style={[styles.notes, { color: colors.textSecondary }]}>{record.notes}</Text>
              )}
              <Text style={[styles.date, { color: colors.textSecondary }]}>
                {new Date(record.date).toLocaleDateString()}
              </Text>
            </View>
          )}
          contentContainerStyle={styles.list}
        />
      )}

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { backgroundColor: colors.background }]}> 
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>New Record</Text>
            <Pressable onPress={() => setModalVisible(false)}>
              <X size={24} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Exercise Name *</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
                placeholder="e.g., Armwrestling Left Hand"
                placeholderTextColor={colors.textSecondary}
                value={formData.exerciseName}
                onChangeText={text => setFormData({ ...formData, exerciseName: text })}
              />
            </View>

            <View style={styles.row}>
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: colors.text }]}>Weight *</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
                  placeholder="100"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="decimal-pad"
                  value={formData.weight}
                  onChangeText={text => setFormData({ ...formData, weight: text })}
                />
              </View>

              <View style={[styles.formGroup, { flex: 1, marginLeft: 12 }]}>
                <Text style={[styles.label, { color: colors.text }]}>Reps</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
                  placeholder="5"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="numeric"
                  value={formData.reps}
                  onChangeText={text => setFormData({ ...formData, reps: text })}
                />
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Notes</Text>
              <TextInput
                style={[styles.input, styles.textArea, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
                placeholder="Add notes about this record..."
                placeholderTextColor={colors.textSecondary}
                multiline
                numberOfLines={4}
                value={formData.notes}
                onChangeText={text => setFormData({ ...formData, notes: text })}
              />
            </View>
          </ScrollView>

          <View style={styles.modalButtons}>
            <Pressable style={[styles.button, { backgroundColor: colors.primary }]} onPress={handleAddRecord}>
              <Text style={styles.buttonText}>Add Record</Text>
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
  emptySubtext: { fontSize: 14, marginTop: 8 },
  recordCard: { padding: 16, borderRadius: 12, marginBottom: 12, borderWidth: 1 },
  recordHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  recordTitle: { fontSize: 16, fontWeight: '700' },
  recordMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  recordMetaText: { fontSize: 13, marginLeft: 8 },
  recordValue: { fontSize: 14, fontWeight: '700' },
  notes: { fontSize: 13, marginVertical: 8, fontStyle: 'italic' },
  date: { fontSize: 12 },
  modal: { flex: 1 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 24, paddingTop: 60 },
  modalTitle: { fontSize: 24, fontWeight: '800' },
  modalContent: { flex: 1, paddingHorizontal: 24 },
  formGroup: { marginBottom: 20 },
  row: { flexDirection: 'row', gap: 12 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  input: { padding: 12, borderRadius: 8, fontSize: 16, borderWidth: 1 },
  textArea: { height: 100, textAlignVertical: 'top' },
  modalButtons: { padding: 24 },
  button: { padding: 16, borderRadius: 12, alignItems: 'center' },
  buttonText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
});
