import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { Colors, Typography, Spacing, Radius, Shadow } from '../../../src/constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_WIDTH = SCREEN_WIDTH - Spacing.xl * 2;

// Mock data — replace with real API data
const MOCK_WEEKLY_VOLUME = [
  { week: 'W1', squat: 4800, bench: 2400, deadlift: 3600 },
  { week: 'W2', squat: 5200, bench: 2600, deadlift: 3900 },
  { week: 'W3', squat: 5600, bench: 2800, deadlift: 4200 },
  { week: 'W4', squat: 4200, bench: 2000, deadlift: 3200 }, // deload
  { week: 'W5', squat: 6000, bench: 3000, deadlift: 4500 },
  { week: 'W6', squat: 6400, bench: 3200, deadlift: 4800 },
];

const MOCK_RPE_TREND = [
  { week: 'W1', avgRpe: 6.2 },
  { week: 'W2', avgRpe: 6.8 },
  { week: 'W3', avgRpe: 7.4 },
  { week: 'W4', avgRpe: 4.5 },
  { week: 'W5', avgRpe: 7.1 },
  { week: 'W6', avgRpe: 7.8 },
];

const MOCK_LIFT_PROGRESS = [
  { lift: 'Squat', startWeight: 60, currentWeight: 82.5, pr: 85, unit: 'kg', emoji: '🏋️' },
  { lift: 'Deadlift', startWeight: 80, currentWeight: 107.5, pr: 110, unit: 'kg', emoji: '⬆️' },
  { lift: 'Bench Press', startWeight: 50, currentWeight: 65, pr: 67.5, unit: 'kg', emoji: '🪑' },
];

const MOCK_STATS = {
  totalSessions: 18,
  totalVolume: 142600,
  currentStreak: 3,
  weekNumber: 6,
  blockType: 'Intensification',
  completionRate: 89,
};

type TimeFilter = '4W' | '8W' | '12W';

export default function ProgressScreen() {
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('8W');
  const [volumeLift, setVolumeLift] = useState<'squat' | 'bench' | 'deadlift'>('squat');

  const liftColor = { squat: Colors.primary, bench: Colors.success, deadlift: Colors.warning };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Progress</Text>
          <View style={styles.filterRow}>
            {(['4W', '8W', '12W'] as TimeFilter[]).map(f => (
              <TouchableOpacity
                key={f}
                style={[styles.filterBtn, timeFilter === f && styles.filterBtnActive]}
                onPress={() => setTimeFilter(f)}
              >
                <Text style={[styles.filterBtnText, timeFilter === f && styles.filterBtnTextActive]}>
                  {f}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Stats row */}
        <View style={styles.statsRow}>
          <StatCard emoji="📅" label="Sessions" value={String(MOCK_STATS.totalSessions)} />
          <StatCard emoji="🔥" label="Streak" value={`${MOCK_STATS.currentStreak}d`} />
          <StatCard emoji="✅" label="Completion" value={`${MOCK_STATS.completionRate}%`} />
          <StatCard emoji="📦" label="Block" value={`W${MOCK_STATS.weekNumber}`} />
        </View>

        {/* Block progress */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Current Block</Text>
          <View style={styles.blockInfo}>
            <View>
              <Text style={styles.blockName}>{MOCK_STATS.blockType}</Text>
              <Text style={styles.blockSub}>Week {MOCK_STATS.weekNumber} of 12</Text>
            </View>
            <View style={styles.blockBadge}>
              <Text style={styles.blockBadgeText}>Week {MOCK_STATS.weekNumber}</Text>
            </View>
          </View>
          <View style={styles.blockProgressBg}>
            <View style={[styles.blockProgressFill, { width: `${(MOCK_STATS.weekNumber / 12) * 100}%` }]} />
          </View>
          <View style={styles.blockLabels}>
            {['Accum.', 'Intensif.', 'Peak', 'Deload', 'PR'].map((label, i) => (
              <Text key={i} style={styles.blockLabel}>{label}</Text>
            ))}
          </View>
        </View>

        {/* Lift PRs */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Lift Progress</Text>
          {MOCK_LIFT_PROGRESS.map(lift => (
            <LiftProgressRow key={lift.lift} {...lift} />
          ))}
        </View>

        {/* Volume chart */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Weekly Volume</Text>
            <View style={styles.liftToggleRow}>
              {(['squat', 'bench', 'deadlift'] as const).map(l => (
                <TouchableOpacity
                  key={l}
                  style={[styles.liftToggle, volumeLift === l && { backgroundColor: liftColor[l] + '20', borderColor: liftColor[l] }]}
                  onPress={() => setVolumeLift(l)}
                >
                  <Text style={[styles.liftToggleText, volumeLift === l && { color: liftColor[l] }]}>
                    {l.charAt(0).toUpperCase() + l.slice(0, 3)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <VolumeChart data={MOCK_WEEKLY_VOLUME} lift={volumeLift} color={liftColor[volumeLift]} />
        </View>

        {/* RPE Trend */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Average RPE Trend</Text>
          <RPEChart data={MOCK_RPE_TREND} />
          <View style={styles.rpeZones}>
            <View style={styles.rpeZone}>
              <View style={[styles.rpeZoneDot, { backgroundColor: Colors.success }]} />
              <Text style={styles.rpeZoneText}>Target (6–7)</Text>
            </View>
            <View style={styles.rpeZone}>
              <View style={[styles.rpeZoneDot, { backgroundColor: Colors.warning }]} />
              <Text style={styles.rpeZoneText}>High (8–9)</Text>
            </View>
            <View style={styles.rpeZone}>
              <View style={[styles.rpeZoneDot, { backgroundColor: Colors.error }]} />
              <Text style={styles.rpeZoneText}>Max (10–11)</Text>
            </View>
          </View>
        </View>

        {/* Total volume */}
        <View style={[styles.card, styles.totalVolumeCard]}>
          <Text style={styles.totalVolumeLabel}>Total Volume Lifted</Text>
          <Text style={styles.totalVolumeValue}>
            {(MOCK_STATS.totalVolume / 1000).toFixed(1)}
            <Text style={styles.totalVolumeUnit}> tonnes</Text>
          </Text>
          <Text style={styles.totalVolumeSub}>across {MOCK_STATS.totalSessions} sessions</Text>
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
    </View>
  );
}

function StatCard({ emoji, label, value }: { emoji: string; label: string; value: string }) {
  return (
    <View style={statStyles.card}>
      <Text style={statStyles.emoji}>{emoji}</Text>
      <Text style={statStyles.value}>{value}</Text>
      <Text style={statStyles.label}>{label}</Text>
    </View>
  );
}

function LiftProgressRow({ lift, startWeight, currentWeight, pr, unit, emoji }: {
  lift: string; startWeight: number; currentWeight: number; pr: number; unit: string; emoji: string;
}) {
  const gain = currentWeight - startWeight;
  const pct = Math.round((gain / startWeight) * 100);
  const progress = currentWeight / (pr * 1.1);

  return (
    <View style={liftStyles.row}>
      <View style={liftStyles.left}>
        <Text style={liftStyles.emoji}>{emoji}</Text>
        <View>
          <Text style={liftStyles.name}>{lift}</Text>
          <Text style={liftStyles.sub}>Started at {startWeight}{unit}</Text>
        </View>
      </View>
      <View style={liftStyles.right}>
        <Text style={liftStyles.current}>{currentWeight}{unit}</Text>
        <Text style={liftStyles.gain}>+{gain}{unit} (+{pct}%)</Text>
      </View>
      <View style={liftStyles.barBg}>
        <View style={[liftStyles.barFill, { width: `${Math.min(progress * 100, 100)}%` }]} />
        <View style={[liftStyles.prMarker, { left: `${(1 / 1.1) * 100}%` }]} />
      </View>
      <View style={liftStyles.prRow}>
        <Text style={liftStyles.prLabel}>PR: {pr}{unit}</Text>
        <Text style={liftStyles.current2}>{currentWeight}{unit}</Text>
      </View>
    </View>
  );
}

function VolumeChart({ data, lift, color }: {
  data: typeof MOCK_WEEKLY_VOLUME; lift: 'squat' | 'bench' | 'deadlift'; color: string;
}) {
  const values = data.map(d => d[lift]);
  const max = Math.max(...values);

  return (
    <View style={chartStyles.container}>
      <View style={chartStyles.bars}>
        {data.map((d, i) => {
          const h = (d[lift] / max) * 100;
          return (
            <View key={i} style={chartStyles.barCol}>
              <Text style={chartStyles.barValue}>{(d[lift] / 1000).toFixed(1)}t</Text>
              <View style={chartStyles.barBg}>
                <View style={[chartStyles.barFill, { height: `${h}%`, backgroundColor: color }]} />
              </View>
              <Text style={chartStyles.barLabel}>{d.week}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function RPEChart({ data }: { data: typeof MOCK_RPE_TREND }) {
  const max = 11;
  const chartH = 80;

  const getRpeColor = (rpe: number) => {
    if (rpe <= 6) return Colors.success;
    if (rpe <= 9) return Colors.warning;
    return Colors.error;
  };

  return (
    <View style={rpeChartStyles.container}>
      {/* Y-axis lines */}
      {[4, 6, 8, 10].map(y => (
        <View key={y} style={[rpeChartStyles.gridLine, { bottom: (y / max) * chartH }]}>
          <Text style={rpeChartStyles.gridLabel}>{y}</Text>
        </View>
      ))}

      {/* Bars */}
      <View style={rpeChartStyles.bars}>
        {data.map((d, i) => {
          const h = (d.avgRpe / max) * chartH;
          return (
            <View key={i} style={rpeChartStyles.barCol}>
              <Text style={[rpeChartStyles.rpeValue, { color: getRpeColor(d.avgRpe) }]}>
                {d.avgRpe}
              </Text>
              <View style={rpeChartStyles.barBg}>
                <View style={[rpeChartStyles.barFill, { height: h, backgroundColor: getRpeColor(d.avgRpe) }]} />
              </View>
              <Text style={rpeChartStyles.barLabel}>{d.week}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingHorizontal: Spacing.xl },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: Spacing.lg,
  },
  title: { ...Typography.h2, color: Colors.textPrimary },
  filterRow: { flexDirection: 'row', gap: Spacing.xs },
  filterBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  filterBtnActive: { borderColor: Colors.primary, backgroundColor: Colors.primary + '15' },
  filterBtnText: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '600' },
  filterBtnTextActive: { color: Colors.primary },
  statsRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.md },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    ...Shadow.sm,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.md },
  cardTitle: { ...Typography.h3, color: Colors.textPrimary, marginBottom: Spacing.md },
  blockInfo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  blockName: { ...Typography.h3, color: Colors.textPrimary },
  blockSub: { ...Typography.caption, color: Colors.textSecondary },
  blockBadge: {
    backgroundColor: Colors.primary + '20',
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  blockBadgeText: { color: Colors.primary, fontWeight: '700', fontSize: 13 },
  blockProgressBg: {
    height: 8,
    backgroundColor: Colors.neutral,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: Spacing.xs,
  },
  blockProgressFill: { height: '100%', backgroundColor: Colors.primary, borderRadius: 4 },
  blockLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  blockLabel: { fontSize: 9, color: Colors.textSecondary },
  liftToggleRow: { flexDirection: 'row', gap: Spacing.xs },
  liftToggle: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  liftToggleText: { fontSize: 11, fontWeight: '600', color: Colors.textSecondary },
  rpeZones: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.sm },
  rpeZone: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rpeZoneDot: { width: 8, height: 8, borderRadius: 4 },
  rpeZoneText: { ...Typography.caption, color: Colors.textSecondary },
  totalVolumeCard: { alignItems: 'center', backgroundColor: Colors.primary, gap: 4 },
  totalVolumeLabel: { ...Typography.caption, color: 'rgba(255,255,255,0.8)', fontWeight: '600' },
  totalVolumeValue: { fontSize: 40, fontWeight: '800', color: Colors.surface },
  totalVolumeUnit: { fontSize: 18, fontWeight: '400' },
  totalVolumeSub: { ...Typography.caption, color: 'rgba(255,255,255,0.7)' },
});

const statStyles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    alignItems: 'center',
    gap: 2,
    ...Shadow.sm,
  },
  emoji: { fontSize: 18 },
  value: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  label: { fontSize: 9, color: Colors.textSecondary },
});

const liftStyles = StyleSheet.create({
  row: { marginBottom: Spacing.md, gap: Spacing.xs },
  left: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  emoji: { fontSize: 22, width: 30 },
  name: { ...Typography.body, fontWeight: '600', color: Colors.textPrimary },
  sub: { ...Typography.caption, color: Colors.textSecondary },
  right: { position: 'absolute', right: 0, top: 0, alignItems: 'flex-end' },
  current: { ...Typography.body, fontWeight: '700', color: Colors.primary },
  current2: { ...Typography.caption, color: Colors.primary, fontWeight: '600' },
  gain: { ...Typography.caption, color: Colors.success },
  barBg: {
    height: 8,
    backgroundColor: Colors.neutral,
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: Spacing.xs,
    position: 'relative',
  },
  barFill: { height: '100%', backgroundColor: Colors.primary, borderRadius: 4 },
  prMarker: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: Colors.success,
  },
  prRow: { flexDirection: 'row', justifyContent: 'space-between' },
  prLabel: { fontSize: 10, color: Colors.success, fontWeight: '600' },
});

const chartStyles = StyleSheet.create({
  container: { height: 140 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', height: 120, gap: Spacing.xs },
  barCol: { flex: 1, alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' },
  barValue: { fontSize: 8, color: Colors.textSecondary },
  barBg: { width: '100%', height: 80, justifyContent: 'flex-end', backgroundColor: Colors.neutral, borderRadius: 4, overflow: 'hidden' },
  barFill: { width: '100%', borderRadius: 4 },
  barLabel: { fontSize: 9, color: Colors.textSecondary },
});

const rpeChartStyles = StyleSheet.create({
  container: { height: 120, position: 'relative', marginBottom: Spacing.sm },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: Colors.neutral,
  },
  gridLabel: { position: 'absolute', left: 0, fontSize: 9, color: Colors.textSecondary, top: -8 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', height: 80, gap: Spacing.xs, marginLeft: 20, flex: 1 },
  barCol: { flex: 1, alignItems: 'center', gap: 4, justifyContent: 'flex-end' },
  rpeValue: { fontSize: 9, fontWeight: '700' },
  barBg: { width: '100%', height: 80, justifyContent: 'flex-end' },
  barFill: { width: '100%', borderRadius: 4 },
  barLabel: { fontSize: 9, color: Colors.textSecondary },
});
