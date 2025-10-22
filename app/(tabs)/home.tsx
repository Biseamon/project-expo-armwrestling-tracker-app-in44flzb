import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/lib/theme';
import { Target, TrendingUp, Award, Plus } from 'lucide-react-native';
import SyncErrorBanner from '@/components/SyncErrorBanner';

export default function Home() {
  const { profile } = useAuth();
  const { colors } = useTheme();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SyncErrorBanner />
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <View>
            <Text style={[styles.greeting, { color: colors.textSecondary }]}>Welcome back,</Text>
            <Text style={[styles.username, { color: colors.text }]}>Champion</Text>
          </View>
          {!profile?.isPremium && (
            <Pressable style={[styles.premiumBadge, { backgroundColor: colors.primary }]}>
              <Text style={styles.premiumText}>Upgrade</Text>
            </Pressable>
          )}\n        </View>

        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Target size={24} color={colors.primary} />
            <Text style={[styles.statValue, { color: colors.text }]}>12</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Workouts</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <TrendingUp size={24} color={colors.success} />
            <Text style={[styles.statValue, { color: colors.text }]}>+15%</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Strength</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Award size={24} color={colors.primary} />
            <Text style={[styles.statValue, { color: colors.text }]}>5</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Goals Hit</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Quick Actions</Text>
          <Pressable style={[styles.actionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.actionIcon, { backgroundColor: colors.primary + '20' }]}>
              <Plus size={24} color={colors.primary} />
            </View>
            <View style={styles.actionContent}>
              <Text style={[styles.actionTitle, { color: colors.text }]}>Log Workout</Text>
              <Text style={[styles.actionDescription, { color: colors.textSecondary }]}>
                Record your training session
              </Text>
            </View>
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Active Cycle</Text>
          <View style={[styles.cycleCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.cycleTitle, { color: colors.text }]}>Strength Building Phase</Text>
            <Text style={[styles.cycleDate, { color: colors.textSecondary }]}>Week 3 of 8</Text>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { backgroundColor: colors.primary, width: '37.5%' },
                ]}
              />
            </View>
          </View>
        </View>
      </ScrollView>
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
  greeting: {
    fontSize: 16,
  },
  username: {
    fontSize: 28,
    fontWeight: '800',
    marginTop: 4,
  },
  premiumBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  premiumText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    gap: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  section: {
    padding: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  actionCard: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  actionDescription: {
    fontSize: 14,
    marginTop: 2,
  },
  cycleCard: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
  },
  cycleTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  cycleDate: {
    fontSize: 14,
    marginTop: 4,
    marginBottom: 12,
  },
  progressBar: {
    height: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
});
