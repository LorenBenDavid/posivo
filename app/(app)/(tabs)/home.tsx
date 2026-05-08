import { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Colors, Typography, Spacing, Radius, Shadow } from '../../../src/constants/theme';
import type { Session, SessionStatus, BlockType } from '../../../src/types';

const MOCK_PROGRAM = {
  weekNumber: 1,
  blockType: 'accumulation' as BlockType,
  blockWeek: 1,
  rexSummaryMessage: "Welcome! I've built your Week 1 program starting conservatively at RPE 6-7. Focus on technique and getting comfortable with the movements.",
  sessions: [
    { id: '1', sessionOrder: 1, status: 'AVAILABLE' as SessionStatus, mainLift: 'squat', dayLabel: 'Monday', exercises: [], programId: '1', dayNumber: 1 },
    { id: '2', sessionOrder: 2, status: 'LOCKED' as SessionStatus, mainLift: 'deadlift', dayLabel: 'Wednesday', exercises: [], programId: '1', dayNumber: 3 },
    { id: '3', sessionOrder: 3, status: 'LOCKED' as SessionStatus, mainLift: 'bench', dayLabel: 'Friday', exercises: [], programId: '1', dayNumber: 5 },
  ] as (Session & { dayLabel: string; mainLift: string })[],
};

const LIFT_COLORS: Record<string, { color: string; glow: string }> = {
  squat:    { color: Colors.squat,    glow: Colors.squatGlow },
  deadlift: { color: Colors.deadlift, glow: Colors.deadliftGlow },
  bench:    { color: Colors.bench,    glow: Colors.benchGlow },
};

const LIFT_LABEL: Record<string, string> = {
  squat: 'Squat', deadlift: 'Deadlift', bench: 'Bench',
};

const STATUS_CONFIG: Record<SessionStatus, { color: string; bg: string; label: string; cta: string; dot: string }> = {
  LOCKED:      { color: Colors.textTertiary,  bg: Colors.surface,       label: 'Locked',       cta: '',               dot: Colors.textTertiary },
  AVAILABLE:   { color: Colors.primaryLight,   bg: Colors.primaryGlow,   label: 'Available',    cta: 'Start Session',  dot: Colors.primaryLight },
  IN_PROGRESS: { color: Colors.gold,           bg: Colors.goldGlow,      label: 'In Progress',  cta: 'Continue',       dot: Colors.gold },
  COMPLETED:   { color: Colors.success,        bg: Colors.successGlow,   label: 'Completed',    cta: 'View Summary',   dot: Colors.success },
  SKIPPED:     { color: Colors.textTertiary,   bg: Colors.surface,       label: 'Skipped',      cta: '',               dot: Colors.textTertiary },
};

export default function HomeScreen() {
  const [program] = useState(MOCK_PROGRAM);
  const blockLabel = program.blockType.charAt(0).toUpperCase() + program.blockType.slice(1);

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerLabel}>CURRENT CYCLE</Text>
            <Text style={styles.greeting}>Week {program.weekNumber}</Text>
            <Text style={styles.blockLabel}>{blockLabel} Block · Week {program.blockWeek}</Text>
          </View>

          <TouchableOpacity style={styles.streakBadge}>
            <LinearGradient
              colors={['rgba(245,158,11,0.2)', 'rgba(245,158,11,0.1)']}
              style={styles.streakGradient}
            >
              <Text style={styles.streakEmoji}>🔥</Text>
              <Text style={styles.streakCount}>3</Text>
              <Text style={styles.streakUnit}>day streak</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Rex AI Card */}
        <View style={styles.rexCardWrapper}>
          <LinearGradient
            colors={['rgba(99,102,241,0.12)', 'rgba(79,70,229,0.04)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.rexCard}
          >
            <View style={styles.rexCardBorder} />
            <View style={styles.rexHeader}>
              <LinearGradient
                colors={['#818CF8', '#6366F1']}
                style={styles.rexAvatar}
              >
                <Text style={styles.rexAvatarText}>R</Text>
              </LinearGradient>
              <View>
                <Text style={styles.rexName}>Coach Rex</Text>
                <View style={styles.rexStatusRow}>
                  <View style={styles.rexStatusDot} />
                  <Text style={styles.rexStatus}>AI · Active</Text>
                </View>
              </View>
            </View>
            <Text style={styles.rexMessage}>{program.rexSummaryMessage}</Text>

            <TouchableOpacity style={styles.rexCta}>
              <Text style={styles.rexCtaText}>Ask Coach Rex</Text>
              <Text style={styles.rexCtaArrow}>→</Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>

        {/* Sessions header */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>This Week's Sessions</Text>
          <View style={styles.sectionPill}>
            <Text style={styles.sectionPillText}>{program.sessions.length} sessions</Text>
          </View>
        </View>

        {/* Session cards */}
        {program.sessions.map((session, index) => (
          <SessionCard key={session.id} session={session} index={index} />
        ))}

        {/* Quick stats */}
        <View style={styles.statsRow}>
          <StatChip label="Volume" value="0 kg" color={Colors.cyan} />
          <StatChip label="RPE Avg" value="—" color={Colors.gold} />
          <StatChip label="PRs" value="0" color={Colors.success} />
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
}

function SessionCard({
  session,
  index,
}: {
  session: typeof MOCK_PROGRAM.sessions[0];
  index: number;
}) {
  const config = STATUS_CONFIG[session.status];
  const liftColors = LIFT_COLORS[session.mainLift] ?? LIFT_COLORS.squat;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    if (session.status === 'SKIPPED' || session.status === 'LOCKED') return;
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.97, duration: 80, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 80, useNativeDriver: true }),
    ]).start();
    router.push(`/session/${session.id}`);
  };

  const isAvailable = session.status === 'AVAILABLE';

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }], marginBottom: 10 }}>
      <TouchableOpacity onPress={handlePress} activeOpacity={0.85}>
        <View style={[styles.sessionCard, isAvailable && styles.sessionCardActive]}>
          {/* Left color stripe */}
          <View style={[styles.sessionStripe, { backgroundColor: liftColors.color }]} />

          {/* Number + content */}
          <View style={styles.sessionInner}>
            <View style={styles.sessionLeft}>
              <View style={[styles.sessionIndex, { borderColor: liftColors.color + '50' }]}>
                <Text style={[styles.sessionIndexText, { color: liftColors.color }]}>
                  {session.sessionOrder}
                </Text>
              </View>

              <View style={styles.sessionInfo}>
                <Text style={styles.sessionTitle}>
                  {LIFT_LABEL[session.mainLift]} Day
                </Text>
                <Text style={styles.sessionDay}>{session.dayLabel}</Text>
              </View>
            </View>

            <View style={styles.sessionRight}>
              {session.status !== 'LOCKED' && (
                <View style={[styles.statusDot, { backgroundColor: config.dot }]} />
              )}
              {session.status === 'LOCKED' ? (
                <Text style={styles.lockIcon}>🔒</Text>
              ) : (
                <View>
                  <Text style={[styles.statusLabel, { color: config.color }]}>
                    {config.label}
                  </Text>
                  {config.cta !== '' && (
                    <Text style={[styles.ctaText, { color: config.color }]}>{config.cta}</Text>
                  )}
                </View>
              )}
            </View>
          </View>

          {/* Glow for available */}
          {isAvailable && (
            <View style={[styles.sessionGlow, { backgroundColor: liftColors.glow }]} />
          )}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

function StatChip({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={[statStyles.chip, { borderColor: color + '30' }]}>
      <Text style={[statStyles.value, { color }]}>{value}</Text>
      <Text style={statStyles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scroll: { paddingHorizontal: Spacing.xl },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingTop: 64,
    paddingBottom: Spacing.lg,
  },
  headerLabel: {
    ...Typography.label,
    color: Colors.primary,
    marginBottom: 6,
  },
  greeting: { ...Typography.h1, color: Colors.textPrimary },
  blockLabel: { ...Typography.caption, color: Colors.textSecondary, marginTop: 4 },

  streakBadge: { marginTop: 4 },
  streakGradient: {
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.goldGlow,
    gap: 2,
  },
  streakEmoji: { fontSize: 20 },
  streakCount: { fontSize: 22, fontWeight: '800', color: Colors.gold },
  streakUnit: { fontSize: 9, fontWeight: '600', color: Colors.textTertiary, letterSpacing: 0.5 },

  rexCardWrapper: { marginBottom: Spacing.lg },
  rexCard: {
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderActive,
    overflow: 'hidden',
    gap: Spacing.sm,
  },
  rexCardBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: Colors.primary,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
  },
  rexHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rexAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  rexAvatarText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  rexName: { ...Typography.h4, color: Colors.textPrimary },
  rexStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 1 },
  rexStatusDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: Colors.success },
  rexStatus: { ...Typography.small, color: Colors.textSecondary },
  rexMessage: { ...Typography.body, color: Colors.textSecondary, lineHeight: 23 },
  rexCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  rexCtaText: { ...Typography.caption, color: Colors.primaryLight, fontWeight: '600' },
  rexCtaArrow: { color: Colors.primaryLight, fontSize: 14 },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  sectionTitle: { ...Typography.h3, color: Colors.textPrimary },
  sectionPill: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionPillText: { ...Typography.small, color: Colors.textSecondary },

  sessionCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  sessionCardActive: {
    borderColor: Colors.borderActive,
  },
  sessionStripe: {
    width: 3,
    alignSelf: 'stretch',
  },
  sessionInner: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: Spacing.md,
  },
  sessionLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sessionIndex: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.surfaceElevated,
  },
  sessionIndexText: { fontSize: 14, fontWeight: '700' },
  sessionInfo: { gap: 2 },
  sessionTitle: { ...Typography.bodyMedium, color: Colors.textPrimary },
  sessionDay: { ...Typography.caption, color: Colors.textSecondary },

  sessionRight: { alignItems: 'flex-end', gap: 3, flexDirection: 'row', alignContent: 'center' },
  statusDot: { width: 6, height: 6, borderRadius: 3, marginTop: 4, marginRight: 4 },
  statusLabel: { fontSize: 12, fontWeight: '700', textAlign: 'right' },
  lockIcon: { fontSize: 16, opacity: 0.4 },
  ctaText: { fontSize: 11, fontWeight: '500', textAlign: 'right' },

  sessionGlow: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 80,
    height: '100%',
  },

  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  bottomSpacer: { height: 32 },
});

const statStyles = StyleSheet.create({
  chip: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    gap: 4,
  },
  value: { fontSize: 20, fontWeight: '700', letterSpacing: -0.5 },
  label: { ...Typography.small, color: Colors.textSecondary },
});
