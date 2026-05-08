import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Typography, Spacing, Radius } from '../../../src/constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const MOCK_WEEKLY_VOLUME = [
  { week: 'W1', squat: 4800, bench: 2400, deadlift: 3600 },
  { week: 'W2', squat: 5200, bench: 2600, deadlift: 3900 },
  { week: 'W3', squat: 5600, bench: 2800, deadlift: 4200 },
  { week: 'W4', squat: 4200, bench: 2000, deadlift: 3200 },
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
  { lift: 'Squat', startWeight: 60, currentWeight: 82.5, pr: 85, unit: 'kg', color: Colors.squat, glow: Colors.squatGlow },
  { lift: 'Deadlift', startWeight: 80, currentWeight: 107.5, pr: 110, unit: 'kg', color: Colors.deadlift, glow: Colors.deadliftGlow },
  { lift: 'Bench Press', startWeight: 50, currentWeight: 65, pr: 67.5, unit: 'kg', color: Colors.bench, glow: Colors.benchGlow },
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
type LiftKey = 'squat' | 'bench' | 'deadlift';

export default function ProgressScreen() {
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('8W');
  const [volumeLift, setVolumeLift] = useState<LiftKey>('squat');

  const liftColor: Record<LiftKey, string> = {
    squat: Colors.squat,
    bench: Colors.bench,
    deadlift: Colors.deadlift,
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerLabel}>ANALYTICS</Text>
            <Text style={styles.title}>Progress</Text>
          </View>
          <View style={styles.filterRow}>
            {(['4W', '8W', '12W'] as TimeFilter[]).map(f => (
              <TouchableOpacity
                key={f}
                onPress={() => setTimeFilter(f)}
                activeOpacity={0.7}
              >
                {timeFilter === f ? (
                  <LinearGradient
                    colors={['#818CF8', '#6366F1']}
                    style={styles.filterBtnActive}
                  >
                    <Text style={styles.filterBtnTextActive}>{f}</Text>
                  </LinearGradient>
                ) : (
                  <View style={styles.filterBtn}>
                    <Text style={styles.filterBtnText}>{f}</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Stats grid */}
        <View style={styles.statsGrid}>
          <StatCard label="Sessions" value={String(MOCK_STATS.totalSessions)} icon="📅" color={Colors.cyan} />
          <StatCard label="Streak" value={`${MOCK_STATS.currentStreak}d`} icon="🔥" color={Colors.gold} />
          <StatCard label="Completion" value={`${MOCK_STATS.completionRate}%`} icon="✅" color={Colors.success} />
          <StatCard label="Week" value={`W${MOCK_STATS.weekNumber}`} icon="📦" color={Colors.primaryLight} />
        </View>

        {/* Block progress card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardLabel}>CURRENT BLOCK</Text>
              <Text style={styles.cardTitle}>{MOCK_STATS.blockType}</Text>
            </View>
            <LinearGradient
              colors={['rgba(99,102,241,0.25)', 'rgba(99,102,241,0.1)']}
              style={styles.blockBadge}
            >
              <Text style={styles.blockBadgeText}>Week {MOCK_STATS.weekNumber}</Text>
            </LinearGradient>
          </View>

          <Text style={styles.blockSub}>Week {MOCK_STATS.weekNumber} of 12</Text>

          <View style={styles.blockProgressBg}>
            <LinearGradient
              colors={['#818CF8', '#6366F1']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.blockProgressFill, { width: `${(MOCK_STATS.weekNumber / 12) * 100}%` }]}
            />
          </View>

          <View style={styles.blockPhaseRow}>
            {['Accum.', 'Intensif.', 'Peak', 'Deload', 'PR'].map((label, i) => (
              <Text key={i} style={[styles.blockPhaseLabel, i === 1 && styles.blockPhaseLabelActive]}>
                {label}
              </Text>
            ))}
          </View>
        </View>

        {/* Lift progress */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>LIFT PROGRESS</Text>
          <Text style={styles.cardTitle}>Personal Records</Text>
          {MOCK_LIFT_PROGRESS.map(lift => (
            <LiftProgressRow key={lift.lift} {...lift} />
          ))}
        </View>

        {/* Volume chart */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardLabel}>WEEKLY VOLUME</Text>
              <Text style={styles.cardTitle}>Total Load</Text>
            </View>
            <View style={styles.liftToggleRow}>
              {(['squat', 'bench', 'deadlift'] as LiftKey[]).map(l => {
                const active = volumeLift === l;
                return (
                  <TouchableOpacity
                    key={l}
                    onPress={() => setVolumeLift(l)}
                    activeOpacity={0.7}
                    style={[
                      styles.liftToggle,
                      active && { borderColor: liftColor[l], backgroundColor: liftColor[l] + '20' },
                    ]}
                  >
                    <Text style={[styles.liftToggleText, active && { color: liftColor[l] }]}>
                      {l.charAt(0).toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
          <VolumeChart data={MOCK_WEEKLY_VOLUME} lift={volumeLift} color={liftColor[volumeLift]} />
        </View>

        {/* RPE card */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>INTENSITY</Text>
          <Text style={styles.cardTitle}>Average RPE Trend</Text>
          <RPEChart data={MOCK_RPE_TREND} />
          <View style={styles.rpeZonesRow}>
            {[
              { label: 'Target', color: Colors.success },
              { label: 'High', color: Colors.warning },
              { label: 'Max', color: Colors.error },
            ].map(z => (
              <View key={z.label} style={styles.rpeZone}>
                <View style={[styles.rpeZoneDot, { backgroundColor: z.color }]} />
                <Text style={styles.rpeZoneText}>{z.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Total volume hero */}
        <LinearGradient
          colors={['#4F46E5', '#6366F1', '#818CF8']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.totalVolumeCard}
        >
          <View style={styles.totalVolumeGlow} />
          <Text style={styles.totalVolumeLabel}>TOTAL VOLUME LIFTED</Text>
          <Text style={styles.totalVolumeValue}>
            {(MOCK_STATS.totalVolume / 1000).toFixed(1)}
            <Text style={styles.totalVolumeUnit}> t</Text>
          </Text>
          <Text style={styles.totalVolumeSub}>
            across {MOCK_STATS.totalSessions} sessions
          </Text>
        </LinearGradient>

        <View style={{ height: 32 }} />
      </ScrollView>
    </View>
  );
}

function StatCard({ label, value, icon, color }: { label: string; value: string; icon: string; color: string }) {
  return (
    <View style={[statStyles.card, { borderColor: color + '25' }]}>
      <Text style={statStyles.icon}>{icon}</Text>
      <Text style={[statStyles.value, { color }]}>{value}</Text>
      <Text style={statStyles.label}>{label}</Text>
    </View>
  );
}

function LiftProgressRow({
  lift, startWeight, currentWeight, pr, unit, color, glow,
}: {
  lift: string; startWeight: number; currentWeight: number;
  pr: number; unit: string; color: string; glow: string;
}) {
  const gain = currentWeight - startWeight;
  const pct = Math.round((gain / startWeight) * 100);
  const progress = Math.min(currentWeight / (pr * 1.1), 1);

  return (
    <View style={liftStyles.row}>
      <View style={liftStyles.topRow}>
        <View style={[liftStyles.liftDot, { backgroundColor: color }]} />
        <Text style={liftStyles.name}>{lift}</Text>
        <View style={{ flex: 1 }} />
        <Text style={[liftStyles.current, { color }]}>{currentWeight}{unit}</Text>
        <Text style={liftStyles.gain}>  +{gain}{unit} (+{pct}%)</Text>
      </View>

      <View style={liftStyles.barBg}>
        <LinearGradient
          colors={[color, color + 'AA']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[liftStyles.barFill, { width: `${progress * 100}%` }]}
        />
        {/* PR marker */}
        <View style={[liftStyles.prMarker, { left: `${(1 / 1.1) * 100}%` }]} />
      </View>

      <View style={liftStyles.bottomRow}>
        <Text style={liftStyles.sub}>Started at {startWeight}{unit}</Text>
        <Text style={[liftStyles.prLabel, { color }]}>PR {pr}{unit}</Text>
      </View>
    </View>
  );
}

function VolumeChart({
  data,
  lift,
  color,
}: {
  data: typeof MOCK_WEEKLY_VOLUME;
  lift: LiftKey;
  color: string;
}) {
  const values = data.map(d => d[lift]);
  const max = Math.max(...values);

  return (
    <View style={chartStyles.container}>
      {data.map((d, i) => {
        const h = (d[lift] / max) * 100;
        const isLatest = i === data.length - 1;
        return (
          <View key={i} style={chartStyles.barCol}>
            <Text style={[chartStyles.barValue, isLatest && { color }]}>
              {(d[lift] / 1000).toFixed(1)}t
            </Text>
            <View style={chartStyles.barBg}>
              <LinearGradient
                colors={isLatest ? [color, color + 'AA'] : [color + '60', color + '30']}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={[chartStyles.barFill, { height: `${h}%` }]}
              />
            </View>
            <Text style={[chartStyles.barLabel, isLatest && { color, fontWeight: '700' }]}>
              {d.week}
            </Text>
          </View>
        );
      })}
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
    <View style={rpeStyles.container}>
      {[4, 6, 8, 10].map(y => (
        <View key={y} style={[rpeStyles.gridLine, { bottom: (y / max) * chartH }]}>
          <Text style={rpeStyles.gridLabel}>{y}</Text>
        </View>
      ))}
      <View style={rpeStyles.bars}>
        {data.map((d, i) => {
          const h = (d.avgRpe / max) * chartH;
          const c = getRpeColor(d.avgRpe);
          return (
            <View key={i} style={rpeStyles.barCol}>
              <Text style={[rpeStyles.rpeValue, { color: c }]}>{d.avgRpe}</Text>
              <View style={rpeStyles.barBg}>
                <LinearGradient
                  colors={[c, c + '50']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 0, y: 1 }}
                  style={[rpeStyles.barFill, { height: h }]}
                />
              </View>
              <Text style={rpeStyles.barLabel}>{d.week}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scroll: { paddingHorizontal: Spacing.xl },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: 64,
    paddingBottom: Spacing.lg,
  },
  headerLabel: { ...Typography.label, color: Colors.primary, marginBottom: 6 },
  title: { ...Typography.h1, color: Colors.textPrimary },

  filterRow: { flexDirection: 'row', gap: 6 },
  filterBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterBtnActive: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
  },
  filterBtnText: { ...Typography.captionBold, color: Colors.textSecondary },
  filterBtnTextActive: { ...Typography.captionBold, color: '#FFFFFF' },

  statsGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },

  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardLabel: { ...Typography.label, color: Colors.textTertiary, marginBottom: 2 },
  cardTitle: { ...Typography.h3, color: Colors.textPrimary },

  blockBadge: {
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: Colors.borderActive,
  },
  blockBadgeText: { ...Typography.captionBold, color: Colors.primaryLight },
  blockSub: { ...Typography.caption, color: Colors.textSecondary, marginTop: -4 },
  blockProgressBg: {
    height: 6,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  blockProgressFill: { height: '100%', borderRadius: Radius.pill },
  blockPhaseRow: { flexDirection: 'row', justifyContent: 'space-between' },
  blockPhaseLabel: { fontSize: 9, color: Colors.textTertiary, letterSpacing: 0.3 },
  blockPhaseLabelActive: { color: Colors.primaryLight, fontWeight: '700' },

  liftToggleRow: { flexDirection: 'row', gap: 6 },
  liftToggle: {
    width: 30,
    height: 30,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.surfaceElevated,
  },
  liftToggleText: { fontSize: 12, fontWeight: '700', color: Colors.textTertiary },

  rpeZonesRow: { flexDirection: 'row', gap: Spacing.md },
  rpeZone: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  rpeZoneDot: { width: 6, height: 6, borderRadius: 3 },
  rpeZoneText: { ...Typography.small, color: Colors.textSecondary },

  totalVolumeCard: {
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
    marginBottom: Spacing.md,
    overflow: 'hidden',
    gap: 4,
  },
  totalVolumeGlow: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  totalVolumeLabel: { ...Typography.label, color: 'rgba(255,255,255,0.7)' },
  totalVolumeValue: { fontSize: 56, fontWeight: '800', color: '#FFFFFF', letterSpacing: -2 },
  totalVolumeUnit: { fontSize: 24, fontWeight: '400' },
  totalVolumeSub: { ...Typography.caption, color: 'rgba(255,255,255,0.6)' },
});

const statStyles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    gap: 3,
  },
  icon: { fontSize: 16 },
  value: { fontSize: 17, fontWeight: '800', letterSpacing: -0.5 },
  label: { fontSize: 9, color: Colors.textSecondary, letterSpacing: 0.3 },
});

const liftStyles = StyleSheet.create({
  row: { gap: 6, marginBottom: Spacing.sm },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liftDot: { width: 6, height: 6, borderRadius: 3 },
  name: { ...Typography.bodyMedium, color: Colors.textPrimary },
  current: { fontSize: 16, fontWeight: '700' },
  gain: { ...Typography.caption, color: Colors.success },
  barBg: {
    height: 6,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.pill,
    overflow: 'hidden',
    position: 'relative',
  },
  barFill: { height: '100%', borderRadius: Radius.pill },
  prMarker: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: Colors.textTertiary,
  },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between' },
  sub: { ...Typography.small, color: Colors.textTertiary },
  prLabel: { ...Typography.small, fontWeight: '700' },
});

const chartStyles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'flex-end', height: 130, gap: 6 },
  barCol: { flex: 1, alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' },
  barValue: { fontSize: 8, color: Colors.textTertiary },
  barBg: {
    width: '100%',
    height: 90,
    justifyContent: 'flex-end',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 6,
    overflow: 'hidden',
  },
  barFill: { width: '100%', borderRadius: 6 },
  barLabel: { fontSize: 9, color: Colors.textSecondary },
});

const rpeStyles = StyleSheet.create({
  container: { height: 120, position: 'relative', marginBottom: Spacing.sm },
  gridLine: {
    position: 'absolute',
    left: 20,
    right: 0,
    height: 1,
    backgroundColor: Colors.border,
  },
  gridLabel: { position: 'absolute', left: -18, fontSize: 9, color: Colors.textTertiary, top: -7 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', height: 80, gap: 6, marginLeft: 22, flex: 1 },
  barCol: { flex: 1, alignItems: 'center', gap: 4, justifyContent: 'flex-end' },
  rpeValue: { fontSize: 9, fontWeight: '700' },
  barBg: { width: '100%', height: 80, justifyContent: 'flex-end' },
  barFill: { width: '100%', borderRadius: 4 },
  barLabel: { fontSize: 9, color: Colors.textSecondary },
});
