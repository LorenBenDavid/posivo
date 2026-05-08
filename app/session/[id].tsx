import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, Modal,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Colors, Typography, Spacing, Radius, Shadow } from '../../src/constants/theme';
import type { ExerciseType } from '../../src/types';

type SetLog = {
  setNumber: number;
  weightKg: number;
  reps: number;
  rpe?: number;
  completed: boolean;
};

type ExerciseWithSets = {
  id: string;
  sessionId: string;
  name: string;
  exerciseType: ExerciseType;
  slotOrder: number;
  plannedSets: number;
  plannedReps: number;
  plannedWeightKg: number;
  sets: SetLog[];
};

const buildInitialSets = (count: number, weightKg: number, reps: number): SetLog[] =>
  Array.from({ length: count }, (_, i) => ({
    setNumber: i + 1,
    weightKg,
    reps,
    rpe: undefined,
    completed: false,
  }));

const MOCK_SESSION = {
  id: '1',
  sessionOrder: 1,
  mainLift: 'Squat',
  dayLabel: 'Day 1 · Monday',
  exercises: [
    { id: 'e1', sessionId: '1', name: 'Back Squat', exerciseType: 'MAIN' as const, slotOrder: 1, plannedSets: 4, plannedReps: 5, plannedWeightKg: 60, sets: buildInitialSets(4, 60, 5) },
    { id: 'e2', sessionId: '1', name: 'Romanian Deadlift', exerciseType: 'ACCESSORY' as const, slotOrder: 2, plannedSets: 3, plannedReps: 8, plannedWeightKg: 50, sets: buildInitialSets(3, 50, 8) },
    { id: 'e3', sessionId: '1', name: 'Leg Press', exerciseType: 'ACCESSORY' as const, slotOrder: 3, plannedSets: 3, plannedReps: 10, plannedWeightKg: 80, sets: buildInitialSets(3, 80, 10) },
    { id: 'e4', sessionId: '1', name: 'Bulgarian Split Squat', exerciseType: 'ACCESSORY' as const, slotOrder: 4, plannedSets: 3, plannedReps: 8, plannedWeightKg: 20, sets: buildInitialSets(3, 20, 8) },
  ] as ExerciseWithSets[],
};

const RPE_LABELS: Record<number, string> = {
  1: 'Very easy', 2: 'Easy', 3: 'Light', 4: 'Moderate', 5: 'Comfortable',
  6: 'Challenging', 7: 'Hard', 8: 'Very hard', 9: 'Near max', 10: 'Maximum', 11: 'Failure',
};

const RPE_COLOR = (rpe: number) => {
  if (rpe <= 6) return Colors.success;
  if (rpe <= 9) return Colors.warning;
  return Colors.error;
};

const isExerciseComplete = (ex: ExerciseWithSets) => ex.sets.every(s => s.completed);

export default function SessionScreen() {
  const params = useLocalSearchParams<{ id: string; locked?: string }>();
  const isLocked = params.locked === '1';

  const [exercises, setExercises] = useState<ExerciseWithSets[]>(MOCK_SESSION.exercises);
  const [rpeTarget, setRpeTarget] = useState<{ exerciseId: string; setNumber: number } | null>(null);
  const [selectedRpe, setSelectedRpe] = useState(7);

  const updateSet = (exerciseId: string, setNumber: number, updates: Partial<SetLog>) => {
    setExercises(prev =>
      prev.map(ex =>
        ex.id !== exerciseId
          ? ex
          : { ...ex, sets: ex.sets.map(s => s.setNumber === setNumber ? { ...s, ...updates } : s) }
      )
    );
  };

  const openRpeFor = (exerciseId: string, setNumber: number) => {
    setSelectedRpe(7);
    setRpeTarget({ exerciseId, setNumber });
  };

  const submitRpe = () => {
    if (!rpeTarget) return;
    updateSet(rpeTarget.exerciseId, rpeTarget.setNumber, { rpe: selectedRpe, completed: true });
    setRpeTarget(null);
  };

  const allCompleted = exercises.every(isExerciseComplete);
  const completedExerciseCount = exercises.filter(isExerciseComplete).length;
  const progress = completedExerciseCount / exercises.length;

  const handleCompleteSession = () => {
    Alert.alert(
      'Complete Session',
      'Are you sure you want to complete this session?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Complete', onPress: () => router.replace('/(app)/(tabs)/home') },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>
            Session {MOCK_SESSION.sessionOrder} · {MOCK_SESSION.mainLift}
          </Text>
          <Text style={styles.headerSub}>{MOCK_SESSION.dayLabel}</Text>
        </View>
        {isLocked ? (
          <View style={styles.skipBtn}><Text style={styles.lockBadge}>🔒</Text></View>
        ) : (
          <TouchableOpacity
            style={styles.skipBtn}
            onPress={() => Alert.alert('Skip Session', 'Skip this session?', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Skip', style: 'destructive', onPress: () => router.back() },
            ])}
          >
            <Text style={styles.skipBtnText}>Skip</Text>
          </TouchableOpacity>
        )}
      </View>

      {isLocked && (
        <View style={styles.lockedBanner}>
          <Text style={styles.lockedBannerTitle}>🔒 Session locked</Text>
          <Text style={styles.lockedBannerBody}>Complete your previous session first</Text>
        </View>
      )}

      {!isLocked && (
        <>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
          </View>
          <Text style={styles.progressLabel}>
            {completedExerciseCount}/{exercises.length} exercises complete
          </Text>
        </>
      )}

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {exercises.map(exercise => (
          <ExerciseCard
            key={exercise.id}
            exercise={exercise}
            isLocked={isLocked}
            onUpdateSet={(setNumber, updates) => updateSet(exercise.id, setNumber, updates)}
            onOpenRpe={(setNumber) => openRpeFor(exercise.id, setNumber)}
          />
        ))}
        <View style={styles.bottomSpacer} />
      </ScrollView>

      {!isLocked && allCompleted && (
        <View style={styles.footerBtn}>
          <TouchableOpacity style={styles.completeBtn} onPress={handleCompleteSession}>
            <Text style={styles.completeBtnText}>Complete Session ✓</Text>
          </TouchableOpacity>
        </View>
      )}

      {isLocked && (
        <View style={styles.footerBtn}>
          <TouchableOpacity
            style={[styles.completeBtn, styles.completeBtnDisabled]}
            onPress={() => Alert.alert('Locked', 'Complete your previous session first')}
            activeOpacity={0.7}
          >
            <Text style={styles.completeBtnText}>🔒 Start Session</Text>
          </TouchableOpacity>
        </View>
      )}

      <Modal visible={rpeTarget !== null} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>How hard was that set?</Text>
            <Text style={styles.modalSubtitle}>Rate of Perceived Exertion</Text>

            <View style={styles.rpeGrid}>
              {Array.from({ length: 11 }, (_, i) => i + 1).map(rpe => (
                <TouchableOpacity
                  key={rpe}
                  style={[
                    styles.rpePickBtn,
                    { borderColor: RPE_COLOR(rpe) },
                    selectedRpe === rpe && { backgroundColor: RPE_COLOR(rpe) },
                  ]}
                  onPress={() => setSelectedRpe(rpe)}
                >
                  <Text style={[styles.rpePickNum, selectedRpe === rpe && styles.rpePickNumActive]}>
                    {rpe}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.rpeInfo}>
              <Text style={[styles.rpeSelectedNum, { color: RPE_COLOR(selectedRpe) }]}>
                RPE {selectedRpe}
              </Text>
              <Text style={styles.rpeLabel}>{RPE_LABELS[selectedRpe]}</Text>
            </View>

            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setRpeTarget(null)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirmBtn} onPress={submitRpe}>
                <Text style={styles.modalConfirmText}>Log Set</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function ExerciseCard({
  exercise, isLocked, onUpdateSet, onOpenRpe,
}: {
  exercise: ExerciseWithSets;
  isLocked: boolean;
  onUpdateSet: (setNumber: number, updates: Partial<SetLog>) => void;
  onOpenRpe: (setNumber: number) => void;
}) {
  const completed = isExerciseComplete(exercise);
  const isSquat = exercise.name.toLowerCase().includes('squat');

  return (
    <View style={[exStyles.card, completed && exStyles.cardCompleted]}>
      <View style={exStyles.header}>
        <View style={exStyles.headerLeft}>
          <View style={[exStyles.typePill, exercise.exerciseType === 'MAIN' && exStyles.typePillMain]}>
            <Text style={[exStyles.typeText, exercise.exerciseType === 'MAIN' && exStyles.typeTextMain]}>
              {exercise.exerciseType === 'MAIN' ? 'Main Lift' : 'Accessory'}
            </Text>
          </View>
          <Text style={exStyles.name}>{exercise.name}</Text>
        </View>
        {completed && <Text style={exStyles.checkmark}>✓</Text>}
      </View>

      <Text style={exStyles.plan}>
        Planned: {exercise.plannedSets} × {exercise.plannedReps} @ {exercise.plannedWeightKg}kg
      </Text>

      {!isLocked && isSquat && !completed && (
        <TouchableOpacity style={exStyles.analyzeBtn} onPress={() => router.push('/analysis/capture')}>
          <Text style={exStyles.analyzeBtnText}>📹 Analyze Form</Text>
        </TouchableOpacity>
      )}

      <View style={exStyles.setsList}>
        {exercise.sets.map(set => (
          <SetRow
            key={set.setNumber}
            set={set}
            isLocked={isLocked}
            onChange={(updates) => onUpdateSet(set.setNumber, updates)}
            onLogRpe={() => onOpenRpe(set.setNumber)}
          />
        ))}
      </View>

      {completed && (
        <View style={exStyles.summaryBox}>
          <Text style={exStyles.summaryTitle}>Summary</Text>
          {exercise.sets.map(s => (
            <Text key={s.setNumber} style={exStyles.summaryLine}>
              Set {s.setNumber}: {s.weightKg} kg × {s.reps} reps · <Text style={{ color: RPE_COLOR(s.rpe ?? 0), fontWeight: '700' }}>RPE {s.rpe}</Text>
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

function SetRow({
  set, isLocked, onChange, onLogRpe,
}: {
  set: SetLog;
  isLocked: boolean;
  onChange: (updates: Partial<SetLog>) => void;
  onLogRpe: () => void;
}) {
  const [weight, setWeight] = useState(set.weightKg.toString());
  const [reps, setReps] = useState(set.reps.toString());

  if (set.completed) {
    return (
      <View style={[setStyles.row, setStyles.rowCompleted]}>
        <Text style={setStyles.setLabel}>Set {set.setNumber}</Text>
        <Text style={setStyles.completedText}>
          {set.weightKg} kg × {set.reps} reps
        </Text>
        <View style={[setStyles.rpeBadge, { borderColor: RPE_COLOR(set.rpe ?? 0), backgroundColor: RPE_COLOR(set.rpe ?? 0) + '15' }]}>
          <Text style={[setStyles.rpeBadgeText, { color: RPE_COLOR(set.rpe ?? 0) }]}>
            RPE {set.rpe}
          </Text>
        </View>
      </View>
    );
  }

  if (isLocked) {
    return (
      <View style={[setStyles.row, setStyles.rowLocked]}>
        <Text style={setStyles.setLabel}>Set {set.setNumber}</Text>
        <Text style={setStyles.plannedText}>
          {set.weightKg} kg × {set.reps} reps
        </Text>
        <Text style={setStyles.plannedRpe}>RPE —</Text>
      </View>
    );
  }

  return (
    <View style={setStyles.row}>
      <Text style={setStyles.setLabel}>Set {set.setNumber}</Text>
      <View style={setStyles.inputs}>
        <TextInput
          style={setStyles.input}
          value={weight}
          onChangeText={(v) => { setWeight(v); onChange({ weightKg: Number(v) || 0 }); }}
          keyboardType="decimal-pad"
          selectTextOnFocus
        />
        <Text style={setStyles.inputUnit}>kg</Text>
        <Text style={setStyles.times}>×</Text>
        <TextInput
          style={setStyles.input}
          value={reps}
          onChangeText={(v) => { setReps(v); onChange({ reps: Number(v) || 0 }); }}
          keyboardType="number-pad"
          selectTextOnFocus
        />
        <Text style={setStyles.inputUnit}>reps</Text>
      </View>
      <TouchableOpacity style={setStyles.rpeBtn} onPress={onLogRpe}>
        <Text style={setStyles.rpeBtnText}>RPE</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: { width: 40 },
  backBtnText: { fontSize: 24, color: Colors.primary },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { ...Typography.h3, color: Colors.textPrimary },
  headerSub: { ...Typography.caption, color: Colors.textSecondary },
  skipBtn: { width: 40, alignItems: 'flex-end' },
  skipBtnText: { color: Colors.textSecondary, fontSize: 14 },
  lockBadge: { fontSize: 18 },
  lockedBanner: {
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 4,
  },
  lockedBannerTitle: { ...Typography.body, fontWeight: '700', color: Colors.textPrimary },
  lockedBannerBody: { ...Typography.caption, color: Colors.textSecondary },
  progressBar: { height: 4, backgroundColor: Colors.surfaceElevated },
  progressFill: { height: '100%', backgroundColor: Colors.primary },
  progressLabel: { ...Typography.caption, color: Colors.textSecondary, paddingHorizontal: Spacing.xl, paddingVertical: Spacing.sm },
  scroll: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.sm },
  footerBtn: { padding: Spacing.xl, paddingBottom: 40 },
  completeBtn: {
    backgroundColor: Colors.success,
    height: 56,
    borderRadius: Radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  completeBtnDisabled: { backgroundColor: Colors.textSecondary, opacity: 0.7 },
  completeBtnText: { color: Colors.surface, fontSize: 17, fontWeight: '600' },
  bottomSpacer: { height: 20 },
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  modalTitle: { ...Typography.h3, color: Colors.textPrimary, textAlign: 'center' },
  modalSubtitle: { ...Typography.caption, color: Colors.textSecondary, textAlign: 'center' },
  rpeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    justifyContent: 'center',
  },
  rpePickBtn: {
    width: 52,
    height: 52,
    borderRadius: Radius.sm,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.surface,
  },
  rpePickNum: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
  rpePickNumActive: { color: Colors.surface },
  rpeInfo: { alignItems: 'center', gap: 4 },
  rpeSelectedNum: { fontSize: 24, fontWeight: '800' },
  rpeLabel: { ...Typography.body, color: Colors.textSecondary },
  modalBtns: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.sm },
  modalCancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: Radius.pill,
    borderWidth: 2,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCancelText: { ...Typography.body, color: Colors.textPrimary, fontWeight: '500' },
  modalConfirmBtn: {
    flex: 2,
    height: 48,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalConfirmText: { color: Colors.surface, fontSize: 16, fontWeight: '600' },
});

const exStyles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    gap: Spacing.sm,
    ...Shadow.sm,
  },
  cardCompleted: { backgroundColor: '#F0FBF4', borderWidth: 1, borderColor: Colors.success + '40' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerLeft: { gap: 4 },
  typePill: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  typePillMain: { backgroundColor: Colors.primary + '20' },
  typeText: { fontSize: 10, fontWeight: '600', color: Colors.textSecondary, textTransform: 'uppercase' },
  typeTextMain: { color: Colors.primary },
  name: { ...Typography.h3, color: Colors.textPrimary },
  checkmark: { fontSize: 22, color: Colors.success },
  plan: { ...Typography.caption, color: Colors.textSecondary },
  analyzeBtn: {
    height: 36,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    borderColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  analyzeBtnText: { color: Colors.primary, fontSize: 13, fontWeight: '600' },
  setsList: { gap: 6, marginTop: 4 },
  summaryBox: {
    marginTop: 4,
    padding: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: Radius.sm,
    gap: 4,
  },
  summaryTitle: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  summaryLine: { ...Typography.caption, color: Colors.textPrimary },
});

const setStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 8,
    gap: Spacing.sm,
  },
  rowCompleted: { backgroundColor: '#EAF7EF' },
  rowLocked: { opacity: 0.6 },
  setLabel: { ...Typography.caption, fontWeight: '700', color: Colors.textSecondary, width: 48 },
  inputs: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 },
  input: {
    width: 52,
    height: 36,
    backgroundColor: Colors.surface,
    borderRadius: Radius.sm,
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
    textAlign: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  inputUnit: { fontSize: 11, color: Colors.textSecondary },
  times: { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' },
  rpeBtn: {
    paddingHorizontal: 12,
    height: 36,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rpeBtnText: { color: Colors.surface, fontSize: 12, fontWeight: '700' },
  completedText: { flex: 1, ...Typography.caption, color: Colors.textPrimary, fontWeight: '500' },
  plannedText: { flex: 1, ...Typography.caption, color: Colors.textPrimary },
  plannedRpe: { ...Typography.caption, color: Colors.textSecondary, fontStyle: 'italic' },
  rpeBadge: {
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  rpeBadgeText: { fontSize: 11, fontWeight: '700' },
});
