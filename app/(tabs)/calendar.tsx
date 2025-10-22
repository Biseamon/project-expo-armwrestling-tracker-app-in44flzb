import { useState, useEffect, useContext } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, Modal, TextInput } from 'react-native';
import { Calendar } from 'react-native-calendars';
import { AuthContext } from '@/contexts/AuthContext';
import { WorkoutEvent, calendarDB, formatTimeRange } from '@/lib/calendar';
import { scheduleWorkoutReminder, registerForPushNotificationsAsync } from '@/lib/notifications';
import { useTheme } from '@/lib/theme';
import { Clock, Plus, X, Bell } from 'lucide-react-native';

export default function CalendarScreen() {
  const { user } = useContext(AuthContext);
  const { colors, isDark } = useTheme();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [dayEvents, setDayEvents] = useState<WorkoutEvent[]>([]);
  const [allEvents, setAllEvents] = useState<WorkoutEvent[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventStartTime, setNewEventStartTime] = useState('10:00');
  const [newEventEndTime, setNewEventEndTime] = useState('11:00');
  const [newEventIntensity, setNewEventIntensity] = useState('moderate');
  const [loading, setLoading] = useState(false);
  const [notificationMinutes, setNotificationMinutes] = useState('30');

  useEffect(() => {
    if (!user?.id) return;
    loadEvents();
    registerForPushNotificationsAsync().catch(console.error);
  }, [user?.id]);

  useEffect(() => {
    loadDayEvents();
  }, [selectedDate, allEvents]);

  async function loadEvents() {
    if (!user?.id) return;
    try {
      const events = await calendarDB.list(user.id);
      setAllEvents(events);
    } catch (error) {
      console.error('Failed to load calendar events:', error);
    }
  }

  async function loadDayEvents() {
    if (!user?.id) return;
    try {
      const date = new Date(selectedDate + 'T00:00:00Z');
      const events = await calendarDB.getByDate(user.id, date.getTime());
      setDayEvents(events.sort((a, b) => a.startTime - b.startTime));
    } catch (error) {
      console.error('Failed to load day events:', error);
    }
  }

  async function handleAddEvent() {
    if (!user?.id || !newEventTitle.trim()) {
      Alert.alert('Error', 'Please enter a workout title');
      return;
    }

    setLoading(true);
    try {
      const date = new Date(selectedDate + 'T00:00:00Z');
      const [startHour, startMin] = newEventStartTime.split(':').map(Number);
      const [endHour, endMin] = newEventEndTime.split(':').map(Number);

      const startTime = new Date(date);
      startTime.setHours(startHour, startMin, 0, 0);

      const endTime = new Date(date);
      endTime.setHours(endHour, endMin, 0, 0);

      if (endTime <= startTime) {
        Alert.alert('Error', 'End time must be after start time');
        setLoading(false);
        return;
      }

      const event = await calendarDB.create({
        workoutId: `workout_${Date.now()}`,
        userId: user.id,
        title: newEventTitle,
        date: date.getTime(),
        startTime: startTime.getTime(),
        endTime: endTime.getTime(),
        intensity: newEventIntensity,
        notes: '',
      });

      // Schedule notification
      await scheduleWorkoutReminder(
        user.id,
        event.workoutId,
        newEventTitle,
        startTime.getTime(),
        parseInt(notificationMinutes) || 30
      );

      setAllEvents([...allEvents, event]);
      setNewEventTitle('');
      setNewEventStartTime('10:00');
      setNewEventEndTime('11:00');
      setNewEventIntensity('moderate');
      setNotificationMinutes('30');
      setShowAddModal(false);
      Alert.alert('Success', 'Workout scheduled');
    } catch (error) {
      console.error('Failed to add event:', error);
      Alert.alert('Error', 'Failed to schedule workout');
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteEvent(eventId: string) {
    Alert.alert('Delete Workout', 'Are you sure?', [
      { text: 'Cancel', onPress: () => {} },
      {
        text: 'Delete',
        onPress: async () => {
          try {
            await calendarDB.delete(eventId);
            setAllEvents(allEvents.filter((e) => e.id !== eventId));
          } catch (error) {
            console.error('Failed to delete event:', error);
          }
        },
      },
    ]);
  }

  const markedDates = allEvents.reduce(
    (acc, event) => {
      const dateStr = new Date(event.date).toISOString().split('T')[0];
      acc[dateStr] = { marked: true, dotColor: colors.primary };
      return acc;
    },
    { [selectedDate]: { selected: true, selectedColor: colors.primary } }
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Header */}
        <View style={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 28, fontWeight: 'bold', color: colors.text }}>Calendar</Text>
            <TouchableOpacity
              onPress={() => setShowAddModal(true)}
              style={{
                backgroundColor: colors.primary,
                padding: 10,
                borderRadius: 10,
              }}
            >
              <Plus size={24} color={colors.primaryText} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Calendar */}
        <View style={{ marginHorizontal: 12, marginBottom: 20 }}>
          <Calendar
            current={selectedDate}
            onDayPress={(day) => setSelectedDate(day.dateString)}
            markedDates={markedDates}
            theme={{
              backgroundColor: colors.background,
              calendarBackground: colors.card,
              textSectionTitleColor: colors.text,
              selectedDayBackgroundColor: colors.primary,
              selectedDayTextColor: colors.primaryText,
              todayTextColor: colors.primary,
              dayTextColor: colors.text,
              textDisabledColor: colors.border,
              dotColor: colors.primary,
              selectedDotColor: colors.primaryText,
              monthTextColor: colors.text,
              textMonthFontWeight: '600' as any,
              textDayFontSize: 14,
              textMonthFontSize: 16,
            }}
          />
        </View>

        {/* Selected Day Events */}
        <View style={{ paddingHorizontal: 20 }}>
          <Text style={{ fontSize: 18, fontWeight: '600', color: colors.text, marginBottom: 12 }}>
            {new Date(selectedDate + 'T00:00:00Z').toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </Text>

          {dayEvents.length === 0 ? (
            <View
              style={{
                paddingVertical: 32,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ color: colors.secondaryText, fontSize: 14 }}>
                No workouts scheduled
              </Text>
            </View>
          ) : (
            dayEvents.map((event) => (
              <View
                key={event.id}
                style={{
                  backgroundColor: colors.card,
                  borderRadius: 12,
                  padding: 16,
                  marginBottom: 12,
                  borderLeftWidth: 4,
                  borderLeftColor: colors.primary,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: 8 }}>
                      {event.title}
                    </Text>

                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                      <Clock size={14} color={colors.secondaryText} />
                      <Text style={{ color: colors.secondaryText, fontSize: 13, marginLeft: 6 }}>
                        {formatTimeRange(event.startTime, event.endTime)}
                      </Text>
                    </View>

                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <View
                        style={{
                          backgroundColor: colors.primary,
                          paddingHorizontal: 8,
                          paddingVertical: 4,
                          borderRadius: 6,
                        }}
                      >
                        <Text style={{ fontSize: 12, color: colors.primaryText, fontWeight: '600' }}>
                          {event.intensity}
                        </Text>
                      </View>
                      <View
                        style={{
                          marginLeft: 8,
                          flexDirection: 'row',
                          alignItems: 'center',
                          backgroundColor: colors.primary + '20',
                          paddingHorizontal: 8,
                          paddingVertical: 4,
                          borderRadius: 6,
                        }}
                      >
                        <Bell size={12} color={colors.primary} />
                        <Text style={{ fontSize: 12, color: colors.primary, marginLeft: 4 }}>30 min</Text>
                      </View>
                    </View>
                  </View>

                  <TouchableOpacity
                    onPress={() => handleDeleteEvent(event.id)}
                    style={{ padding: 8 }}
                  >
                    <X size={20} color={colors.danger} />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Add Event Modal */}
      <Modal visible={showAddModal} animationType="slide" transparent={true}>
        <View style={{ flex: 1, backgroundColor: colors.background }}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 20 }}
          >
            {/* Header */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <Text style={{ fontSize: 24, fontWeight: 'bold', color: colors.text }}>
                Schedule Workout
              </Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {/* Form */}
            <View style={{ gap: 16 }}>
              <View>
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 8 }}>
                  Workout Title
                </Text>
                <TextInput
                  style={{
                    backgroundColor: colors.card,
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: 8,
                    paddingHorizontal: 12,
                    paddingVertical: 12,
                    color: colors.text,
                    fontSize: 14,
                  }}
                  placeholder="Enter workout name"
                  placeholderTextColor={colors.secondaryText}
                  value={newEventTitle}
                  onChangeText={setNewEventTitle}
                />
              </View>

              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 8 }}>
                    Start Time
                  </Text>
                  <TextInput
                    style={{
                      backgroundColor: colors.card,
                      borderWidth: 1,
                      borderColor: colors.border,
                      borderRadius: 8,
                      paddingHorizontal: 12,
                      paddingVertical: 12,
                      color: colors.text,
                      fontSize: 14,
                    }}
                    placeholder="HH:MM"
                    value={newEventStartTime}
                    onChangeText={setNewEventStartTime}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 8 }}>
                    End Time
                  </Text>
                  <TextInput
                    style={{
                      backgroundColor: colors.card,
                      borderWidth: 1,
                      borderColor: colors.border,
                      borderRadius: 8,
                      paddingHorizontal: 12,
                      paddingVertical: 12,
                      color: colors.text,
                      fontSize: 14,
                    }}
                    placeholder="HH:MM"
                    value={newEventEndTime}
                    onChangeText={setNewEventEndTime}
                  />
                </View>
              </View>

              <View>
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 8 }}>
                  Intensity
                </Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {['light', 'moderate', 'intense'].map((intensity) => (
                    <TouchableOpacity
                      key={intensity}
                      onPress={() => setNewEventIntensity(intensity)}
                      style={{
                        flex: 1,
                        paddingVertical: 12,
                        borderRadius: 8,
                        backgroundColor:
                          newEventIntensity === intensity
                            ? colors.primary
                            : colors.card,
                        borderWidth: 1,
                        borderColor:
                          newEventIntensity === intensity
                            ? colors.primary
                            : colors.border,
                      }}
                    >
                      <Text
                        style={{
                          textAlign: 'center',
                          fontSize: 13,
                          fontWeight: '600',
                          color:
                            newEventIntensity === intensity
                              ? colors.primaryText
                              : colors.text,
                          textTransform: 'capitalize',
                        }}
                      >
                        {intensity}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View>
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 8 }}>
                  Notify Before (minutes)
                </Text>
                <TextInput
                  style={{
                    backgroundColor: colors.card,
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: 8,
                    paddingHorizontal: 12,
                    paddingVertical: 12,
                    color: colors.text,
                    fontSize: 14,
                  }}
                  placeholder="30"
                  keyboardType="numeric"
                  value={notificationMinutes}
                  onChangeText={setNotificationMinutes}
                />
              </View>

              {/* Buttons */}
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 24 }}>
                <TouchableOpacity
                  onPress={() => setShowAddModal(false)}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    borderRadius: 8,
                    backgroundColor: colors.card,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                >
                  <Text style={{ textAlign: 'center', color: colors.text, fontWeight: '600' }}>
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleAddEvent}
                  disabled={loading}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    borderRadius: 8,
                    backgroundColor: colors.primary,
                    opacity: loading ? 0.7 : 1,
                  }}
                >
                  <Text style={{ textAlign: 'center', color: colors.primaryText, fontWeight: '600' }}>
                    {loading ? 'Scheduling...' : 'Schedule'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
