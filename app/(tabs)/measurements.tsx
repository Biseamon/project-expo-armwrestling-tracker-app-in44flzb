import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/contexts/AuthContext';
import { measurementsDB, forceSyncAndRefresh, Measurement as MeasurementType } from '@/lib/measurements';

export default function MeasurementsScreen() {
  const { user } = useAuth();
  const [measurements, setMeasurements] = useState<MeasurementType[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [formData, setFormData] = useState({
    weight: '',
    bodyFat: '',
    biceps: '',
    forearms: '',
    chest: '',
    waist: '',
    notes: '',
  });

  useEffect(() => {
    if (user?.id) {
      loadMeasurements();
    }
  }, [user]);

  const loadMeasurements = async () => {
    if (!user?.id) return;
    
    setLoading(true);
    try {
      const data = await measurementsDB.list(user.id);
      setMeasurements(data);
    } catch (error) {
      console.error('Error loading measurements:', error);
      Alert.alert('Error', 'Failed to load measurements');
    } finally {
      setLoading(false);
    }
  };

  const handleAddMeasurement = async () => {
    if (!formData.weight) {
      Alert.alert('Error', 'Weight is required');
      return;
    }

    if (!user?.id) {
      Alert.alert('Error', 'Please sign in to add measurements');
      return;
    }

    try {
      const newMeasurement = await measurementsDB.create({
        userId: user.id,
        weight: parseFloat(formData.weight),
        bodyFat: formData.bodyFat ? parseFloat(formData.bodyFat) : undefined,
        biceps: formData.biceps ? parseFloat(formData.biceps) : undefined,
        forearms: formData.forearms ? parseFloat(formData.forearms) : undefined,
        chest: formData.chest ? parseFloat(formData.chest) : undefined,
        waist: formData.waist ? parseFloat(formData.waist) : undefined,
        notes: formData.notes || undefined,
        unit: 'kg', // TODO: Get from user profile
        measuredAt: Date.now(),
      });

      setMeasurements([newMeasurement, ...measurements]);
      setFormData({
        weight: '',
        bodyFat: '',
        biceps: '',
        forearms: '',
        chest: '',
        waist: '',
        notes: '',
      });
      setShowAddForm(false);
      Alert.alert('Success', 'Measurement added successfully');
    } catch (error) {
      console.error('Error adding measurement:', error);
      Alert.alert('Error', 'Failed to add measurement');
    }
  };

  const handleDeleteMeasurement = (id: string) => {
    Alert.alert(
      'Delete Measurement',
      'Are you sure you want to delete this measurement?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await measurementsDB.delete(id);
              setMeasurements(measurements.filter((m) => m.id !== id));
            } catch (error) {
              console.error('Error deleting measurement:', error);
              Alert.alert('Error', 'Failed to delete measurement');
            }
          },
        },
      ]
    );
  };

  const handleManualSync = async () => {
    if (!user?.id) {
      Alert.alert('Error', 'Please sign in to sync measurements');
      return;
    }

    setSyncing(true);
    try {
      const updatedMeasurements = await forceSyncAndRefresh(user.id);
      setMeasurements(updatedMeasurements);
      Alert.alert('Success', 'Measurements synced successfully');
    } catch (error) {
      console.error('Error syncing measurements:', error);
      Alert.alert('Error', 'Failed to sync measurements');
    } finally {
      setSyncing(false);
    }
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const unsyncedCount = measurements.filter(m => Number(m.synced) === 0).length;

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.title}>Body Measurements</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4CAF50" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.title}>Body Measurements</Text>
          {unsyncedCount > 0 && (
            <View style={styles.unsyncedBadge}>
              <Text style={styles.unsyncedText}>{unsyncedCount} unsynced</Text>
            </View>
          )}
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.syncButton}
            onPress={handleManualSync}
            disabled={syncing}
          >
            <Ionicons
              name={syncing ? 'sync' : 'cloud-upload-outline'}
              size={20}
              color="#fff"
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setShowAddForm(!showAddForm)}
          >
            <Ionicons
              name={showAddForm ? 'close' : 'add'}
              size={24}
              color="#fff"
            />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.content}>
        {showAddForm && (
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Add New Measurement</Text>

            <Text style={styles.label}>Weight (kg) *</Text>
            <TextInput
              style={styles.input}
              value={formData.weight}
              onChangeText={(text) =>
                setFormData({ ...formData, weight: text })
              }
              placeholder="Enter weight"
              keyboardType="decimal-pad"
              placeholderTextColor="#999"
            />

            <Text style={styles.label}>Body Fat %</Text>
            <TextInput
              style={styles.input}
              value={formData.bodyFat}
              onChangeText={(text) =>
                setFormData({ ...formData, bodyFat: text })
              }
              placeholder="Enter body fat percentage"
              keyboardType="decimal-pad"
              placeholderTextColor="#999"
            />

            <Text style={styles.label}>Biceps (cm)</Text>
            <TextInput
              style={styles.input}
              value={formData.biceps}
              onChangeText={(text) =>
                setFormData({ ...formData, biceps: text })
              }
              placeholder="Average bicep measurement"
              keyboardType="decimal-pad"
              placeholderTextColor="#999"
            />

            <Text style={styles.label}>Forearms (cm)</Text>
            <TextInput
              style={styles.input}
              value={formData.forearms}
              onChangeText={(text) =>
                setFormData({ ...formData, forearms: text })
              }
              placeholder="Average forearm measurement"
              keyboardType="decimal-pad"
              placeholderTextColor="#999"
            />

            <View style={styles.row}>
              <View style={styles.halfInput}>
                <Text style={styles.label}>Chest (cm)</Text>
                <TextInput
                  style={styles.input}
                  value={formData.chest}
                  onChangeText={(text) =>
                    setFormData({ ...formData, chest: text })
                  }
                  placeholder="Chest"
                  keyboardType="decimal-pad"
                  placeholderTextColor="#999"
                />
              </View>
              <View style={styles.halfInput}>
                <Text style={styles.label}>Waist (cm)</Text>
                <TextInput
                  style={styles.input}
                  value={formData.waist}
                  onChangeText={(text) =>
                    setFormData({ ...formData, waist: text })
                  }
                  placeholder="Waist"
                  keyboardType="decimal-pad"
                  placeholderTextColor="#999"
                />
              </View>
            </View>

            <Text style={styles.label}>Notes</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={formData.notes}
              onChangeText={(text) =>
                setFormData({ ...formData, notes: text })
              }
              placeholder="Additional notes..."
              multiline
              numberOfLines={3}
              placeholderTextColor="#999"
            />

            <TouchableOpacity
              style={styles.submitButton}
              onPress={handleAddMeasurement}
            >
              <Text style={styles.submitButtonText}>Add Measurement</Text>
            </TouchableOpacity>
          </View>
        )}

        {measurements.length === 0 && !showAddForm ? (
          <View style={styles.emptyState}>
            <Ionicons name="body-outline" size={64} color="#ccc" />
            <Text style={styles.emptyText}>No measurements yet</Text>
            <Text style={styles.emptySubtext}>
              Track your body measurements to monitor progress
            </Text>
          </View>
        ) : (
          measurements.map((measurement) => (
            <View key={measurement.id} style={styles.measurementCard}>
              <View style={styles.cardHeader}>
                <View style={styles.headerWithBadge}>
                  <View>
                    <Text style={styles.dateText}>
                      {formatDate(measurement.measuredAt)}
                    </Text>
                    <Text style={styles.weightText}>
                      {measurement.weight} {measurement.unit}
                    </Text>
                  </View>
                  {Number(measurement.synced) === 0 && (
                    <View style={styles.unsyncedDot} />
                  )}
                </View>
                <TouchableOpacity
                  onPress={() => handleDeleteMeasurement(measurement.id)}
                >
                  <Ionicons name="trash-outline" size={20} color="#ff4444" />
                </TouchableOpacity>
              </View>

              <View style={styles.measurementGrid}>
                {measurement.bodyFat && (
                  <View style={styles.measurementItem}>
                    <Text style={styles.measurementLabel}>Body Fat</Text>
                    <Text style={styles.measurementValue}>
                      {measurement.bodyFat}%
                    </Text>
                  </View>
                )}
                {measurement.biceps && (
                  <View style={styles.measurementItem}>
                    <Text style={styles.measurementLabel}>Biceps</Text>
                    <Text style={styles.measurementValue}>
                      {measurement.biceps} cm
                    </Text>
                  </View>
                )}
                {measurement.forearms && (
                  <View style={styles.measurementItem}>
                    <Text style={styles.measurementLabel}>Forearms</Text>
                    <Text style={styles.measurementValue}>
                      {measurement.forearms} cm
                    </Text>
                  </View>
                )}
                {measurement.chest && (
                  <View style={styles.measurementItem}>
                    <Text style={styles.measurementLabel}>Chest</Text>
                    <Text style={styles.measurementValue}>
                      {measurement.chest} cm
                    </Text>
                  </View>
                )}
                {measurement.waist && (
                  <View style={styles.measurementItem}>
                    <Text style={styles.measurementLabel}>Waist</Text>
                    <Text style={styles.measurementValue}>
                      {measurement.waist} cm
                    </Text>
                  </View>
                )}
              </View>

              {measurement.notes && (
                <View style={styles.notesContainer}>
                  <Text style={styles.notesLabel}>Notes:</Text>
                  <Text style={styles.notesText}>{measurement.notes}</Text>
                </View>
              )}
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  unsyncedBadge: {
    backgroundColor: '#ff9800',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  unsyncedText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  syncButton: {
    backgroundColor: '#2196F3',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButton: {
    backgroundColor: '#4CAF50',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  formCard: {
    backgroundColor: '#fff',
    margin: 16,
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#1a1a1a',
    backgroundColor: '#fafafa',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfInput: {
    flex: 1,
  },
  submitButton: {
    backgroundColor: '#4CAF50',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },
  measurementCard: {
    backgroundColor: '#fff',
    margin: 16,
    marginBottom: 8,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerWithBadge: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  unsyncedDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ff9800',
    marginTop: 6,
  },
  dateText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  weightText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#4CAF50',
  },
  measurementGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  measurementItem: {
    width: '30%',
    minWidth: 100,
  },
  measurementLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 4,
  },
  measurementValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  notesContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  notesLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 4,
  },
  notesText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
});
