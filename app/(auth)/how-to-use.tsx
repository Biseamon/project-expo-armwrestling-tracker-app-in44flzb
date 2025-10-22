import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/lib/theme';
import { ChevronRight, Zap, BarChart3, Calendar, Target, Download, Settings } from 'lucide-react-native';

interface GuideSection {
  id: string;
  title: string;
  icon: React.ReactNode;
  description: string;
  details: string[];
}

export default function HowToUseScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const [expandedSection, setExpandedSection] = useState<string | null>('home');

  const guideSections: GuideSection[] = [
    {
      id: 'home',
      title: 'Dashboard Overview',
      icon: <Zap size={24} color={colors.primary} />,
      description: 'Your central hub for tracking progress and upcoming workouts',
      details: [
        'Quick stats show your recent measurements and upcoming workouts',
        'Recent activity feeds your latest updates',
        'Quick action buttons for common tasks',
        'Sync status indicator shows if data is up to date',
      ],
    },
    {
      id: 'measurements',
      title: 'Body Measurements',
      icon: <BarChart3 size={24} color={colors.primary} />,
      description: 'Track your physical progress over time',
      details: [
        'Log weight, body fat, and muscle measurements',
        'View history of all measurements',
        'Charts show trends in your progress',
        'Sync measurements to cloud for backup',
        'Free users: weight tracking only',
        'Premium: advanced body composition analysis',
      ],
    },
    {
      id: 'workouts',
      title: 'Workouts & Records',
      icon: <Zap size={24} color={colors.primary} />,
      description: 'Log your training sessions and personal records',
      details: [
        'Add workouts with duration, intensity, and notes',
        'Track personal records for different exercises',
        'View your workout history',
        'Sync all data with cloud for persistence',
        'Edit or delete workouts as needed',
      ],
    },
    {
      id: 'calendar',
      title: 'Calendar & Scheduling',
      icon: <Calendar size={24} color={colors.primary} />,
      description: 'Plan and organize your training schedule',
      details: [
        'View all workouts on a calendar',
        'Schedule upcoming workouts',
        'Set custom notification times before workouts',
        'See all events for a specific day',
        'Notifications appear on your device',
      ],
    },
    {
      id: 'goals',
      title: 'Goals & Cycles',
      icon: <Target size={24} color={colors.primary} />,
      description: 'Set targets and organize training cycles',
      details: [
        'Create goals with specific targets and deadlines',
        'Organize training into cycles',
        'Track progress towards your objectives',
        'Goals help keep you motivated and focused',
        'Complete cycles to start new training phases',
      ],
    },
    {
      id: 'progress',
      title: 'Progress Analytics',
      icon: <BarChart3 size={24} color={colors.primary} />,
      description: 'Visualize your improvement with graphs',
      details: [
        'Free features: strength and frequency charts',
        'Premium features: endurance and technique analysis',
        'Charts update from your logged data',
        'Swipe to view different time periods',
        'Export graphs for sharing',
      ],
    },
    {
      id: 'sync',
      title: 'Cloud Sync & Backup',
      icon: <Download size={24} color={colors.primary} />,
      description: 'Never lose your data',
      details: [
        'Data syncs automatically when online',
        'Manual sync button available on most screens',
        'Works offline - data syncs when connection returns',
        'All data encrypted and secure',
        'Export your data anytime as CSV or JSON',
      ],
    },
    {
      id: 'settings',
      title: 'Settings & Preferences',
      icon: <Settings size={24} color={colors.primary} />,
      description: 'Customize your experience',
      details: [
        'Toggle between kg/lb weight units',
        'Upload and manage profile photo',
        'Switch between light and dark themes',
        'Manage notification preferences',
        'View app information and version',
        'Premium subscription management',
      ],
    },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Header */}
        <View style={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 16 }}>
          <Text style={{ fontSize: 32, fontWeight: 'bold', color: colors.text, marginBottom: 8 }}>
            How to Use
          </Text>
          <Text style={{ fontSize: 14, color: colors.secondaryText }}>
            Learn how to get the most out of the app
          </Text>
        </View>

        {/* Guide Sections */}
        <View style={{ paddingHorizontal: 12 }}>
          {guideSections.map((section) => (
            <TouchableOpacity
              key={section.id}
              onPress={() =>
                setExpandedSection(
                  expandedSection === section.id ? null : section.id
                )
              }
              style={{
                backgroundColor: colors.card,
                borderRadius: 12,
                marginBottom: 12,
                overflow: 'hidden',
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              {/* Section Header */}
              <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
                <View style={{ marginRight: 12 }}>{section.icon}</View>

                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text }}>
                    {section.title}
                  </Text>
                  <Text
                    style={{
                      fontSize: 13,
                      color: colors.secondaryText,
                      marginTop: 4,
                    }}
                  >
                    {section.description}
                  </Text>
                </View>

                <ChevronRight
                  size={20}
                  color={colors.secondaryText}
                  style={{
                    transform: [
                      {
                        rotate:
                          expandedSection === section.id
                            ? '90deg'
                            : '0deg',
                      },
                    ],
                  }}
                />
              </View>

              {/* Expanded Details */}
              {expandedSection === section.id && (
                <View
                  style={{
                    backgroundColor: colors.background,
                    borderTopWidth: 1,
                    borderTopColor: colors.border,
                    paddingVertical: 12,
                  }}
                >
                  {section.details.map((detail, index) => (
                    <View
                      key={index}
                      style={{
                        flexDirection: 'row',
                        paddingHorizontal: 16,
                        paddingVertical: 8,
                      }}
                    >
                      <View
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: 3,
                          backgroundColor: colors.primary,
                          marginTop: 6,
                          marginRight: 12,
                        }}
                      />
                      <Text
                        style={{
                          flex: 1,
                          fontSize: 13,
                          color: colors.text,
                          lineHeight: 20,
                        }}
                      >
                        {detail}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Tips Section */}
        <View style={{ paddingHorizontal: 20, marginTop: 20 }}>
          <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: 12 }}>
            Pro Tips
          </Text>

          <View
            style={{
              backgroundColor: colors.primary + '15',
              borderLeftWidth: 4,
              borderLeftColor: colors.primary,
              borderRadius: 8,
              padding: 12,
              marginBottom: 12,
            }}
          >
            <Text style={{ fontSize: 13, color: colors.text, lineHeight: 20 }}>
              💡 Enable notifications to get reminders for scheduled workouts
            </Text>
          </View>

          <View
            style={{
              backgroundColor: colors.primary + '15',
              borderLeftWidth: 4,
              borderLeftColor: colors.primary,
              borderRadius: 8,
              padding: 12,
              marginBottom: 12,
            }}
          >
            <Text style={{ fontSize: 13, color: colors.text, lineHeight: 20 }}>
              📊 Log measurements regularly to see better trend graphs
            </Text>
          </View>

          <View
            style={{
              backgroundColor: colors.primary + '15',
              borderLeftWidth: 4,
              borderLeftColor: colors.primary,
              borderRadius: 8,
              padding: 12,
            }}
          >
            <Text style={{ fontSize: 13, color: colors.text, lineHeight: 20 }}>
              ☁️ Keep the app online to sync your data safely to the cloud
            </Text>
          </View>
        </View>

        {/* Action Button */}
        <View style={{ paddingHorizontal: 20, marginTop: 24 }}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={{
              backgroundColor: colors.primary,
              borderRadius: 8,
              paddingVertical: 12,
            }}
          >
            <Text
              style={{
                textAlign: 'center',
                color: colors.primaryText,
                fontWeight: '600',
                fontSize: 14,
              }}
            >
              Got it, Let's Go!
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}
