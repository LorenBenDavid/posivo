import { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Animated,
} from 'react-native';
import { router } from 'expo-router';
import { Colors, Typography, Spacing, Radius, Shadow } from '../../../src/constants/theme';
import type { Session, SessionStatus, BlockType } from '../../../src/types';

// Mock data — replace with API call
const MOCK_PROGRAM = {
  weekNumber: 1,
  blockType: 'accumulation' as BlockType,
  blockWeek: 1,
  rexSummaryMessage: "Welcome! I've built your Week 1 program starting conservatively at RPE 6-7. Focus on technique and getting comfortable with the movements.",
  sessions: [
    { id: '1', sessionOrder: 1, status: 'AVAILABLE' as SessionStatus, mainLift: 'squat', dayLabel: 'Day 1 · Monday', exercises: [], programId: '1', dayNumber: 1 },
    { id: '2', sessionOrder: 2, status: 'LOCKED' as SessionStatus, mainLift: 'deadlift', dayLabel: 'Day 2 · Wednesday', exercises: [], programId: '1', dayNumber: 3 },
    { id: '3', sessionOrder: 3, status: 'LOCKED' as SessionStatus, mainLift: 'bench', dayLabel: 'Day 3 · Friday', exercises: [], programId: '1', dayNumber: 5 },
  ] as (Session & { dayLabel: string; mainLift: string })[],
};

const LIFT_EMOJI: Record<string, string> = { squat: '🏋️', deadlift: '⬆️', bench: '🪑' };

const STATUS_CONFIG: Record<SessionStatus, { color: string; bg: string; label: string; cta: string }> = {
  LOCKED:      { color: Colors.textSecondary, bg: Colors.neutral,  label: '🔒 Locked',       cta: 'Preview Plan' },
  AVAILABLE:   { color: Colors.primary,       bg: '#EBF4FF',        label: '▶ Available',     cta: 'Start Session' },
  IN_PROGRESS: { color: Colors.warning,       bg: '#FFF8ED',        label: '● In Progress',   cta: 'Continue' },
  COMPLETED:   { color: Colors.success,       bg: '#EAF7EF',        label: '✓ Completed',     cta: 'View Summary' },
  SKIPPED:     { color: Colors.textSecondary, bg: Colors.neutral,  label: '— Skipped',       cta: '' },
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
            <Text style={styles.greeting}>Week {program.weekNumber}</Text>
            <Text style={styles.blockLabel}>{blockLabel} Block · Week {program.blockWeek}</Text>
          </View>
          <View style={styles.streakBadge}>
            <Text style={styles.streakEmoji}>🔥</Text>
            <Text style={styles.streakCount}>3</Text>
          </View>
        </View>

        {/* Rex message */}
        <View style={styles.rexCard}>
          <View style={styles.rexAvatarRow}>
            <View style={styles.rexAvatar}>
              <Text style={styles.rexAvatarText}>R</Text>
            </View>
            <Text style={styles.rexName}>Coach Rex</Text>
          </View>
          <Text style={styles.rexMessage}>{program.rexSummaryMessage}</Text>
        </View>

        {/* Sessions */}
        <Text style={styles.sectionTitle}>This Week's Sessions</Text>
        {program.sessions.map((session) => (
          <SessionCard key={session.id} session={session} />
        ))}

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
}

function SessionCard({ session }: { session: typeof MOCK_PROGRAM.sessions[0] }) {
  const config = STATUS_CONFIG[session.status];
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    if (session.status === 'SKIPPED') return;
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.97, duration: 80, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 80, useNativeDriver: true }),
    ]).start();
    const lockedParam = session.status === 'LOCKED' ? '?locked=1' : '';
    router.push(`/session/${session.id}${lockedParam}`);
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        style={[styles.sessionCard, { backgroundColor: config.bg }]}
        onPress={handlePress}
        activeOpacity={0.7}
      >
        <View style={styles.sessionLeft}>
          <Text style={styles.sessionEmoji}>
            {session.status === 'LOCKED' ? '🔒' : LIFT_EMOJI[session.mainLift]}
          </Text>
          <View>
            <Text style={[styles.sessionTitle, { opacity: session.status === 'LOCKED' ? 0.5 : 1 }]}>
              Session {session.sessionOrder} · {session.mainLift.charAt(0).toUpperCase() + session.mainLift.slice(1)}
            </Text>
            <Text style={[styles.sessionDay, { opacity: session.status === 'LOCKED' ? 0.5 : 1 }]}>
              {session.dayLabel}
            </Text>
          </View>
        </View>

        <View style={styles.sessionRight}>
          <View style={[styles.statusPill, { borderColor: config.color }]}>
            <Text style={[styles.statusText, { color: config.color }]}>{config.label}</Text>
          </View>
          {config.cta !== '' && (
            <Text style={[styles.ctaText, { color: config.color }]}>{config.cta} →</Text>
          )}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingHorizontal: Spacing.xl },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingTop: 60,
    paddingBottom: Spacing.lg,
  },
  greeting: { ...Typography.h2, color: Colors.textPrimary },
  blockLabel: { ...Typography.caption, color: Colors.textSecondary, marginTop: 4 },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 4,
    ...Shadow.sm,
  },
  streakEmoji: { fontSize: 18 },
  streakCount: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
  rexCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
    ...Shadow.sm,
  },
  rexAvatarRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  rexAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rexAvatarText: { color: Colors.surface, fontWeight: '700', fontSize: 16 },
  rexName: { ...Typography.caption, fontWeight: '600', color: Colors.primary },
  rexMessage: { ...Typography.body, color: Colors.textPrimary, lineHeight: 22 },
  sectionTitle: { ...Typography.h3, color: Colors.textPrimary, marginBottom: Spacing.sm },
  sessionCard: {
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...Shadow.sm,
  },
  sessionLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flex: 1 },
  sessionEmoji: { fontSize: 28 },
  sessionTitle: { ...Typography.body, fontWeight: '600', color: Colors.textPrimary },
  sessionDay: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
  sessionRight: { alignItems: 'flex-end', gap: 4 },
  statusPill: {
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  statusText: { fontSize: 11, fontWeight: '600' },
  ctaText: { fontSize: 12, fontWeight: '600' },
  bottomSpacer: { height: 32 },
});
