import { View, Text, StyleSheet, ScrollView, Dimensions, ActivityIndicator } from 'react-native';
import { useTheme } from '@/lib/theme';
import { useAuth } from '@/contexts/AuthContext';
import { TrendingUp, Lock, Activity, Calendar, Zap, Target } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { measurementsDB, Measurement } from '@/lib/measurements';
import { VictoryLine, VictoryChart, VictoryAxis, VictoryTheme, VictoryScatter, VictoryArea } from 'victory-native';

const { width } = Dimensions.get('window');

interface ChartData {
  x: Date;
  y: number;
}

export default function Progress() {
  const { colors } = useTheme();
  const { profile, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [weightData, setWeightData] = useState<ChartData[]>([]);
  const [bodyFatData, setBodyFatData] = useState<ChartData[]>([]);
  const [bicepsData, setBicepsData] = useState<ChartData[]>([]);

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
      
      // Process data for charts (last 30 days)
      const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
      const recentData = data.filter(m => m.measuredAt >= thirtyDaysAgo)
        .sort((a, b) => a.measuredAt - b.measuredAt);

      // Weight progress
      const weights = recentData
        .map(m => ({ x: new Date(m.measuredAt), y: Number(m.weight) }))
        .filter(d => !isNaN(d.y));
      setWeightData(weights);

      // Body fat progress
      const bodyFats = recentData
        .filter(m => m.bodyFat)
        .map(m => ({ x: new Date(m.measuredAt), y: Number(m.bodyFat) }))
        .filter(d => !isNaN(d.y));
      setBodyFatData(bodyFats);

      // Biceps progress
      const biceps = recentData
        .filter(m => m.biceps)
        .map(m => ({ x: new Date(m.measuredAt), y: Number(m.biceps) }))
        .filter(d => !isNaN(d.y));
      setBicepsData(biceps);

    } catch (error) {
      console.error('Error loading measurements:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderChart = (
    title: string,
    subtitle: string,
    data: ChartData[],
    color: string,
    icon: React.ReactNode
  ) => {
    if (data.length === 0) {
      return (
        <View style={[styles.graphCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.graphHeader}>
            {icon}
            <View style={styles.graphHeaderText}>
              <Text style={[styles.graphTitle, { color: colors.text }]}>{title}</Text>
              <Text style={[styles.graphSubtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
            </View>
          </View>
          <View style={styles.graphPlaceholder}>
            <Activity size={32} color={colors.textSecondary} />
            <Text style={[styles.placeholderText, { color: colors.textSecondary }]}>
              No data yet. Add measurements to see your progress!
            </Text>
          </View>
        </View>
      );
    }

    return (
      <View style={[styles.graphCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.graphHeader}>
          {icon}
          <View style={styles.graphHeaderText}>
            <Text style={[styles.graphTitle, { color: colors.text }]}>{title}</Text>
            <Text style={[styles.graphSubtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
          </View>
        </View>
        <View style={styles.chartContainer}>
          <VictoryChart
            width={width - 80}
            height={200}
            theme={VictoryTheme.material}
            padding={{ top: 20, bottom: 40, left: 50, right: 20 }}
          >
            <VictoryAxis
              style={{
                axis: { stroke: colors.border },
                tickLabels: { fill: colors.textSecondary, fontSize: 10 },
                grid: { stroke: colors.border, strokeDasharray: '4,4' }
              }}
              tickFormat={(date) => {
                const d = new Date(date);
                return `${d.getMonth() + 1}/${d.getDate()}`;
              }}
            />
            <VictoryAxis
              dependentAxis
              style={{
                axis: { stroke: colors.border },
                tickLabels: { fill: colors.textSecondary, fontSize: 10 },
                grid: { stroke: colors.border, strokeDasharray: '4,4' }
              }}
            />
            <VictoryArea
              data={data}
              style={{
                data: { 
                  fill: color + '30',
                  stroke: color,
                  strokeWidth: 2
                }
              }}
              interpolation="natural"
            />
            <VictoryScatter
              data={data}
              size={4}
              style={{
                data: { fill: color }
              }}
            />
          </VictoryChart>
        </View>
        {data.length > 0 && (
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Latest</Text>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {data[data.length - 1].y.toFixed(1)}
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Change</Text>
              <Text style={[styles.statValue, { color: data[data.length - 1].y >= data[0].y ? '#10b981' : '#ef4444' }]}>
                {((data[data.length - 1].y - data[0].y) >= 0 ? '+' : '')}
                {(data[data.length - 1].y - data[0].y).toFixed(1)}
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Points</Text>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {data.length}
              </Text>
            </View>
          </View>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Progress</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Progress</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Track your body measurements over time
        </Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Weight Progress (Free) */}
        {renderChart(
          'Weight Progress',
          'Last 30 days',
          weightData,
          '#3b82f6',
          <TrendingUp size={24} color="#3b82f6" />
        )}

        {/* Body Fat Progress (Free) */}
        {renderChart(
          'Body Fat %',
          'Last 30 days',
          bodyFatData,
          '#10b981',
          <Activity size={24} color="#10b981" />
        )}

        {/* Biceps Progress (Free) */}
        {renderChart(
          'Biceps Size',
          'Last 30 days',
          bicepsData,
          '#f59e0b',
          <Zap size={24} color="#f59e0b" />
        )}

        {/* Workout Frequency Placeholder (Free) */}
        <View style={[styles.graphCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.graphHeader}>
            <Calendar size={24} color="#8b5cf6" />
            <View style={styles.graphHeaderText}>
              <Text style={[styles.graphTitle, { color: colors.text }]}>Workout Frequency</Text>
              <Text style={[styles.graphSubtitle, { color: colors.textSecondary }]}>Last 30 days</Text>
            </View>
          </View>
          <View style={styles.graphPlaceholder}>
            <Calendar size={32} color={colors.textSecondary} />
            <Text style={[styles.placeholderText, { color: colors.textSecondary }]}>
              Coming soon: Track your workout consistency
            </Text>
          </View>
        </View>

        {/* Premium Features Locked */}
        {!profile?.isPremium && (
          <View style={[styles.lockedCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Lock size={32} color={colors.primary} />
            <Text style={[styles.lockedTitle, { color: colors.text }]}>Premium Feature</Text>
            <Text style={[styles.lockedText, { color: colors.textSecondary }]}>
              Unlock endurance and technique graphs with Premium
            </Text>
            <View style={styles.lockedFeatures}>
              <View style={styles.featureRow}>
                <Target size={16} color={colors.textSecondary} />
                <Text style={[styles.featureText, { color: colors.textSecondary }]}>
                  Endurance tracking over time
                </Text>
              </View>
              <View style={styles.featureRow}>
                <Target size={16} color={colors.textSecondary} />
                <Text style={[styles.featureText, { color: colors.textSecondary }]}>
                  Technique improvement metrics
                </Text>
              </View>
              <View style={styles.featureRow}>
                <Target size={16} color={colors.textSecondary} />
                <Text style={[styles.featureText, { color: colors.textSecondary }]}>
                  Advanced analytics dashboard
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Premium Graphs (Placeholder) */}
        {profile?.isPremium && (
          <>
            <View style={[styles.graphCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.graphHeader}>
                <Target size={24} color="#ec4899" />
                <View style={styles.graphHeaderText}>
                  <Text style={[styles.graphTitle, { color: colors.text }]}>Endurance Metrics</Text>
                  <Text style={[styles.graphSubtitle, { color: colors.textSecondary }]}>Last 30 days</Text>
                </View>
              </View>
              <View style={styles.graphPlaceholder}>
                <Target size={32} color={colors.textSecondary} />
                <Text style={[styles.placeholderText, { color: colors.textSecondary }]}>
                  Coming soon: Track endurance progress
                </Text>
              </View>
            </View>

            <View style={[styles.graphCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.graphHeader}>
                <Zap size={24} color="#06b6d4" />
                <View style={styles.graphHeaderText}>
                  <Text style={[styles.graphTitle, { color: colors.text }]}>Technique Score</Text>
                  <Text style={[styles.graphSubtitle, { color: colors.textSecondary }]}>Last 30 days</Text>
                </View>
              </View>
              <View style={styles.graphPlaceholder}>
                <Zap size={32} color={colors.textSecondary} />
                <Text style={[styles.placeholderText, { color: colors.textSecondary }]}>
                  Coming soon: Track technique improvements
                </Text>
              </View>
            </View>
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 24,
    paddingTop: 60,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  graphCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  graphHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  graphHeaderText: {
    flex: 1,
  },
  graphTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  graphSubtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  chartContainer: {
    alignItems: 'center',
    marginVertical: 8,
  },
  graphPlaceholder: {
    height: 160,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  placeholderText: {
    fontSize: 14,
    textAlign: 'center',
    maxWidth: 220,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
    marginTop: 8,
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  lockedCard: {
    padding: 32,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    marginBottom: 24,
  },
  lockedTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 16,
  },
  lockedText: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  lockedFeatures: {
    gap: 12,
    alignSelf: 'stretch',
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureText: {
    fontSize: 14,
  },
});
