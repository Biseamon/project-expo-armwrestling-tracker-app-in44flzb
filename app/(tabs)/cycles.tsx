import React, { useState, useEffect } from 'react'
import { View, Text, ScrollView, TextInput, TouchableOpacity, Alert, ActivityIndicator, Modal } from 'react-native'
import { useAuth } from '../../contexts/AuthContext'
import { cyclesDB, forceSyncAndRefresh, type Cycle } from '../../lib/cycles'
import { Calendar, Plus, X, Dumbbell, Target, RefreshCw, Trash2 } from 'lucide-react-native'

export default function CyclesScreen() {
  const { user } = useAuth()
  const [cycles, setCycles] = useState<Cycle[]>([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  
  // Form state
  const [name, setName] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [goals, setGoals] = useState('')

  useEffect(() => {
    if (user) {
      loadCycles()
    }
  }, [user])

  const loadCycles = async () => {
    if (!user) return
    try {
      setLoading(true)
      const data = await cyclesDB.list(user.id)
      setCycles(data)
    } catch (error) {
      console.error('Failed to load cycles:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleManualSync = async () => {
    if (!user) return
    try {
      setSyncing(true)
      const refreshedCycles = await forceSyncAndRefresh(user.id)
      setCycles(refreshedCycles)
      Alert.alert('Success', 'Cycles synced successfully')
    } catch (error) {
      console.error('Sync failed:', error)
      Alert.alert('Error', 'Failed to sync cycles')
    } finally {
      setSyncing(false)
    }
  }

  const handleAddCycle = async () => {
    if (!user || !name.trim() || !startDate.trim() || !endDate.trim()) {
      Alert.alert('Error', 'Please fill in all required fields')
      return
    }

    try {
      const start = new Date(startDate).getTime()
      const end = new Date(endDate).getTime()
      
      if (isNaN(start) || isNaN(end)) {
        Alert.alert('Error', 'Invalid date format. Use YYYY-MM-DD')
        return
      }

      if (end <= start) {
        Alert.alert('Error', 'End date must be after start date')
        return
      }

      const newCycle = await cyclesDB.create({
        userId: user.id,
        name: name.trim(),
        startDate: start,
        endDate: end,
        goals: goals.trim() || undefined
      })

      setCycles(prev => [newCycle, ...prev])
      
      // Reset form
      setName('')
      setStartDate('')
      setEndDate('')
      setGoals('')
      setShowAddModal(false)
      
      Alert.alert('Success', 'Cycle added successfully')
    } catch (error) {
      console.error('Failed to add cycle:', error)
      Alert.alert('Error', 'Failed to add cycle')
    }
  }

  const handleDeleteCycle = async (id: string) => {
    Alert.alert(
      'Delete Cycle',
      'Are you sure you want to delete this cycle?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await cyclesDB.delete(id)
              setCycles(prev => prev.filter(c => c.id !== id))
              Alert.alert('Success', 'Cycle deleted')
            } catch (error) {
              console.error('Failed to delete cycle:', error)
              Alert.alert('Error', 'Failed to delete cycle')
            }
          }
        }
      ]
    )
  }

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const getDaysRemaining = (endDate: number) => {
    const now = Date.now()
    const diff = endDate - now
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24))
    return days
  }

  if (!user) {
    return (
      <View className="flex-1 bg-gray-50 items-center justify-center p-6">
        <Dumbbell size={48} color="#9CA3AF" />
        <Text className="text-gray-600 text-center mt-4">Sign in to view your training cycles</Text>
      </View>
    )
  }

  return (
    <View className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="bg-white border-b border-gray-200 px-6 py-4">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-2xl font-bold text-gray-900">Training Cycles</Text>
            <Text className="text-sm text-gray-500 mt-1">Plan and track your training phases</Text>
          </View>
          <TouchableOpacity
            onPress={handleManualSync}
            disabled={syncing}
            className="bg-blue-500 px-4 py-2 rounded-lg flex-row items-center"
          >
            {syncing ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <>
                <RefreshCw size={16} color="white" />
                <Text className="text-white font-semibold ml-2">Sync</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text className="text-gray-500 mt-4">Loading cycles...</Text>
        </View>
      ) : (
        <ScrollView className="flex-1 px-6 py-4">
          {cycles.length === 0 ? (
            <View className="items-center justify-center py-12">
              <Calendar size={64} color="#D1D5DB" />
              <Text className="text-gray-500 text-center mt-4 text-base">No training cycles yet</Text>
              <Text className="text-gray-400 text-center mt-2">Create your first cycle to organize your training</Text>
            </View>
          ) : (
            cycles.map((cycle) => {
              const daysRemaining = getDaysRemaining(cycle.endDate)
              const isActive = daysRemaining >= 0 && Date.now() >= cycle.startDate
              const isPast = daysRemaining < 0

              return (
                <View key={cycle.id} className="bg-white rounded-xl p-4 mb-3 border border-gray-200">
                  <View className="flex-row items-start justify-between mb-3">
                    <View className="flex-1">
                      <View className="flex-row items-center">
                        <Text className="text-lg font-bold text-gray-900">{cycle.name}</Text>
                        {cycle.synced === 0 && (
                          <View className="bg-yellow-100 px-2 py-0.5 rounded ml-2">
                            <Text className="text-yellow-700 text-xs font-semibold">Unsynced</Text>
                          </View>
                        )}
                      </View>
                      {isActive && (
                        <View className="bg-green-100 px-2 py-1 rounded mt-2 self-start">
                          <Text className="text-green-700 text-xs font-semibold">Active</Text>
                        </View>
                      )}
                      {isPast && (
                        <View className="bg-gray-100 px-2 py-1 rounded mt-2 self-start">
                          <Text className="text-gray-600 text-xs font-semibold">Completed</Text>
                        </View>
                      )}
                    </View>
                    <TouchableOpacity
                      onPress={() => handleDeleteCycle(cycle.id)}
                      className="p-2"
                    >
                      <Trash2 size={20} color="#EF4444" />
                    </TouchableOpacity>
                  </View>

                  <View className="space-y-2">
                    <View className="flex-row items-center">
                      <Calendar size={16} color="#6B7280" />
                      <Text className="text-gray-600 ml-2">
                        {formatDate(cycle.startDate)} → {formatDate(cycle.endDate)}
                      </Text>
                    </View>

                    {!isPast && (
                      <View className="flex-row items-center">
                        <Target size={16} color="#6B7280" />
                        <Text className="text-gray-600 ml-2">
                          {daysRemaining} days remaining
                        </Text>
                      </View>
                    )}

                    {cycle.goals && (
                      <View className="mt-2 bg-gray-50 p-3 rounded-lg">
                        <Text className="text-xs font-semibold text-gray-700 mb-1">Goals:</Text>
                        <Text className="text-gray-600 text-sm">{cycle.goals}</Text>
                      </View>
                    )}
                  </View>
                </View>
              )
            })
          )}
        </ScrollView>
      )}

      {/* Add Button */}
      <TouchableOpacity
        onPress={() => setShowAddModal(true)}
        className="absolute bottom-6 right-6 bg-blue-500 w-14 h-14 rounded-full items-center justify-center shadow-lg"
        style={{ elevation: 5 }}
      >
        <Plus size={28} color="white" />
      </TouchableOpacity>

      {/* Add Cycle Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowAddModal(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-white rounded-t-3xl p-6" style={{ maxHeight: '80%' }}>
            <View className="flex-row items-center justify-between mb-6">
              <Text className="text-2xl font-bold text-gray-900">New Training Cycle</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View className="space-y-4">
                <View>
                  <Text className="text-sm font-semibold text-gray-700 mb-2">Cycle Name *</Text>
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="e.g., Strength Building Phase"
                    className="bg-gray-50 border border-gray-300 rounded-lg px-4 py-3 text-gray-900"
                  />
                </View>

                <View>
                  <Text className="text-sm font-semibold text-gray-700 mb-2">Start Date (YYYY-MM-DD) *</Text>
                  <TextInput
                    value={startDate}
                    onChangeText={setStartDate}
                    placeholder="2024-01-01"
                    className="bg-gray-50 border border-gray-300 rounded-lg px-4 py-3 text-gray-900"
                  />
                </View>

                <View>
                  <Text className="text-sm font-semibold text-gray-700 mb-2">End Date (YYYY-MM-DD) *</Text>
                  <TextInput
                    value={endDate}
                    onChangeText={setEndDate}
                    placeholder="2024-03-31"
                    className="bg-gray-50 border border-gray-300 rounded-lg px-4 py-3 text-gray-900"
                  />
                </View>

                <View>
                  <Text className="text-sm font-semibold text-gray-700 mb-2">Goals (Optional)</Text>
                  <TextInput
                    value={goals}
                    onChangeText={setGoals}
                    placeholder="Describe your training goals for this cycle..."
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                    className="bg-gray-50 border border-gray-300 rounded-lg px-4 py-3 text-gray-900"
                  />
                </View>
              </View>

              <TouchableOpacity
                onPress={handleAddCycle}
                className="bg-blue-500 py-4 rounded-lg mt-6"
              >
                <Text className="text-white text-center font-semibold text-base">Add Cycle</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  )
}
