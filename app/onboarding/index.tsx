import { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Animated,
  TextInput, ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../../src/lib/supabase';
import { Colors, Typography, Spacing, Radius, Shadow } from '../../src/constants/theme';
import type { Gender, ExperienceLevel, TrainingGoal, FocusLift } from '../../src/types';

const TOTAL_STEPS = 10;

type OnboardingData = {
  firstName: string;
  lastName: string;
  gender: Gender | '';
  age: string;
  weightKg: string;
  heightCm: string;
  experienceLevel: ExperienceLevel | '';
  trainingDaysPerWeek: 2 | 3 | 4 | 5 | 0;
  goal: TrainingGoal | '';
  focusLifts: FocusLift[];
};

const INITIAL: OnboardingData = {
  firstName: '', lastName: '', gender: '', age: '', weightKg: '',
  heightCm: '', experienceLevel: '', trainingDaysPerWeek: 0, goal: '', focusLifts: [],
};

export default function OnboardingScreen() {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<OnboardingData>(INITIAL);
  const [loading, setLoading] = useState(false);
  const slideAnim = useRef(new Animated.Value(0)).current;

  const animateNext = (direction: 1 | -1) => {
    Animated.sequence([
      Animated.timing(slideAnim, { toValue: -30 * direction, duration: 150, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 30 * direction, duration: 0, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 80, friction: 10, useNativeDriver: true }),
    ]).start();
  };

  const goNext = () => {
    if (step < TOTAL_STEPS) {
      animateNext(1);
      setStep(s => s + 1);
    } else {
      handleSubmit();
    }
  };

  const goBack = () => {
    if (step > 1) {
      animateNext(-1);
      setStep(s => s - 1);
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    console.log('[Onboarding] === handleSubmit START ===');
    try {
      console.log('[Onboarding] step 1: calling supabase.auth.getSession()');
      const sessionResult = await supabase.auth.getSession();
      console.log('[Onboarding] step 1 result:', JSON.stringify({
        hasSession: !!sessionResult.data.session,
        hasUser: !!sessionResult.data.session?.user,
        userId: sessionResult.data.session?.user?.id ?? null,
        accessTokenPrefix: sessionResult.data.session?.access_token?.slice(0, 20) ?? null,
        error: sessionResult.error ?? null,
      }));

      const user = sessionResult.data.session?.user;
      if (!user) {
        console.warn('[Onboarding] No active session — redirecting to sign-in');
        Alert.alert('Sign in required', 'Please sign in to continue.', [
          { text: 'OK', onPress: () => router.replace('/(auth)') },
        ]);
        setLoading(false);
        return;
      }

      const profilePayload = {
        user_id: user.id,
        first_name: data.firstName.trim(),
        last_name: data.lastName.trim(),
        gender: data.gender,
        age: Number(data.age),
        weight_kg: Number(data.weightKg),
        height_cm: Number(data.heightCm),
        experience_level: data.experienceLevel,
        training_days_per_week: data.trainingDaysPerWeek,
        goal: data.goal,
        focus_lifts: data.focusLifts,
      };
      console.log('[Onboarding] step 2: profilePayload =', JSON.stringify(profilePayload));

      console.log('[Onboarding] step 3: upsert user_profiles');
      const profileResult = await supabase
        .from('user_profiles')
        .upsert(profilePayload)
        .select();
      console.log('[Onboarding] step 3 result:', JSON.stringify({
        data: profileResult.data,
        error: profileResult.error,
        status: profileResult.status,
        statusText: profileResult.statusText,
        count: profileResult.count,
      }));

      if (profileResult.error) {
        Alert.alert('Save Error', `${profileResult.error.message} (code: ${profileResult.error.code})`);
        setLoading(false);
        return;
      }

      console.log('[Onboarding] step 4: verify read-back from user_profiles');
      const verifyResult = await supabase
        .from('user_profiles')
        .select('user_id, first_name, created_at')
        .eq('user_id', user.id);
      console.log('[Onboarding] step 4 result:', JSON.stringify({
        data: verifyResult.data,
        error: verifyResult.error,
        rowCount: verifyResult.data?.length ?? 0,
      }));

      console.log('[Onboarding] step 5: upsert user_settings');
      const settingsResult = await supabase
        .from('user_settings')
        .upsert({ user_id: user.id, coach_name: 'Coach Rex' })
        .select();
      console.log('[Onboarding] step 5 result:', JSON.stringify({
        data: settingsResult.data,
        error: settingsResult.error,
        status: settingsResult.status,
      }));

      console.log('[Onboarding] === handleSubmit DONE — navigating to loading ===');
      router.replace('/onboarding/loading');
    } catch (e) {
      console.error('[Onboarding] Unexpected error in handleSubmit:', e);
      Alert.alert('Error', `Unexpected: ${(e as Error).message}`);
      setLoading(false);
    }
  };

  const canProceed = () => {
    switch (step) {
      case 1: return data.firstName.trim().length >= 2;
      case 2: return data.lastName.trim().length >= 2;
      case 3: return data.gender !== '';
      case 4: return Number(data.age) >= 13 && Number(data.age) <= 80;
      case 5: return Number(data.weightKg) >= 30 && Number(data.weightKg) <= 250;
      case 6: return Number(data.heightCm) >= 100 && Number(data.heightCm) <= 250;
      case 7: return data.experienceLevel !== '';
      case 8: return data.trainingDaysPerWeek !== 0;
      case 9: return data.goal !== '';
      case 10: return data.focusLifts.length >= 1;
      default: return false;
    }
  };

  const toggleLift = (lift: FocusLift) => {
    setData(d => ({
      ...d,
      focusLifts: d.focusLifts.includes(lift)
        ? d.focusLifts.filter(l => l !== lift)
        : [...d.focusLifts, lift],
    }));
  };

  return (
    <View style={styles.container}>
      {/* Progress bar */}
      <View style={styles.progressContainer}>
        <TouchableOpacity onPress={goBack} disabled={step === 1} style={styles.backBtn}>
          <Text style={[styles.backBtnText, step === 1 && styles.hidden]}>←</Text>
        </TouchableOpacity>
        <View style={styles.progressBarBg}>
          <Animated.View style={[styles.progressBarFill, { width: `${(step / TOTAL_STEPS) * 100}%` }]} />
        </View>
        <Text style={styles.stepLabel}>{step}/{TOTAL_STEPS}</Text>
      </View>

      {/* Step content */}
      <Animated.View style={[styles.stepContainer, { transform: [{ translateX: slideAnim }] }]}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.stepScroll}>
          {step === 1 && (
            <StepWrapper title="What's your first name?" emoji="👋">
              <TextInput
                style={styles.input}
                placeholder="First name"
                placeholderTextColor={Colors.textSecondary}
                value={data.firstName}
                onChangeText={v => setData(d => ({ ...d, firstName: v }))}
                autoCapitalize="words"
                autoFocus
              />
            </StepWrapper>
          )}

          {step === 2 && (
            <StepWrapper title="And your last name?" emoji="✍️">
              <TextInput
                style={styles.input}
                placeholder="Last name"
                placeholderTextColor={Colors.textSecondary}
                value={data.lastName}
                onChangeText={v => setData(d => ({ ...d, lastName: v }))}
                autoCapitalize="words"
                autoFocus
              />
            </StepWrapper>
          )}

          {step === 3 && (
            <StepWrapper title="How do you identify?" emoji="🏳️">
              {(['male', 'female', 'non-binary', 'prefer_not_to_say'] as Gender[]).map(g => (
                <SelectOption
                  key={g}
                  label={g === 'prefer_not_to_say' ? 'Prefer not to say' : g.charAt(0).toUpperCase() + g.slice(1).replace('-', ' ')}
                  selected={data.gender === g}
                  onPress={() => setData(d => ({ ...d, gender: g }))}
                />
              ))}
            </StepWrapper>
          )}

          {step === 4 && (
            <StepWrapper title="How old are you?" emoji="🎂">
              <View style={styles.inputRow}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Age"
                  placeholderTextColor={Colors.textSecondary}
                  value={data.age}
                  onChangeText={v => setData(d => ({ ...d, age: v }))}
                  keyboardType="number-pad"
                  autoFocus
                />
                <Text style={styles.unit}>years</Text>
              </View>
            </StepWrapper>
          )}

          {step === 5 && (
            <StepWrapper title="What's your body weight?" emoji="⚖️">
              <View style={styles.inputRow}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Weight"
                  placeholderTextColor={Colors.textSecondary}
                  value={data.weightKg}
                  onChangeText={v => setData(d => ({ ...d, weightKg: v }))}
                  keyboardType="decimal-pad"
                  autoFocus
                />
                <Text style={styles.unit}>kg</Text>
              </View>
            </StepWrapper>
          )}

          {step === 6 && (
            <StepWrapper title="How tall are you?" emoji="📏">
              <View style={styles.inputRow}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Height"
                  placeholderTextColor={Colors.textSecondary}
                  value={data.heightCm}
                  onChangeText={v => setData(d => ({ ...d, heightCm: v }))}
                  keyboardType="number-pad"
                  autoFocus
                />
                <Text style={styles.unit}>cm</Text>
              </View>
            </StepWrapper>
          )}

          {step === 7 && (
            <StepWrapper title="What's your experience level?" emoji="🏆">
              {[
                { value: 'beginner' as ExperienceLevel, label: 'Beginner', desc: '0–6 months of training' },
                { value: 'intermediate' as ExperienceLevel, label: 'Intermediate', desc: '6 months – 2 years' },
                { value: 'advanced' as ExperienceLevel, label: 'Advanced', desc: '2+ years, competition-focused' },
              ].map(opt => (
                <SelectOption
                  key={opt.value}
                  label={opt.label}
                  description={opt.desc}
                  selected={data.experienceLevel === opt.value}
                  onPress={() => setData(d => ({ ...d, experienceLevel: opt.value }))}
                />
              ))}
            </StepWrapper>
          )}

          {step === 8 && (
            <StepWrapper title="How many days per week can you train?" emoji="📅">
              <View style={styles.segmentedRow}>
                {([2, 3, 4, 5] as const).map(d => (
                  <TouchableOpacity
                    key={d}
                    style={[styles.segmentBtn, data.trainingDaysPerWeek === d && styles.segmentBtnActive]}
                    onPress={() => setData(prev => ({ ...prev, trainingDaysPerWeek: d }))}
                  >
                    <Text style={[styles.segmentBtnText, data.trainingDaysPerWeek === d && styles.segmentBtnTextActive]}>
                      {d}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </StepWrapper>
          )}

          {step === 9 && (
            <StepWrapper title="What's your primary goal?" emoji="🎯">
              {[
                { value: 'strength' as TrainingGoal, label: 'Strength', desc: 'Maximize 1RM performance' },
                { value: 'hypertrophy' as TrainingGoal, label: 'Hypertrophy', desc: 'Build muscle size and volume' },
                { value: 'neutral' as TrainingGoal, label: 'Balanced', desc: 'Combination of strength and size' },
              ].map(opt => (
                <SelectOption
                  key={opt.value}
                  label={opt.label}
                  description={opt.desc}
                  selected={data.goal === opt.value}
                  onPress={() => setData(d => ({ ...d, goal: opt.value }))}
                />
              ))}
            </StepWrapper>
          )}

          {step === 10 && (
            <StepWrapper title="Which lifts do you want to focus on?" emoji="💪">
              <Text style={styles.multiHint}>Select all that apply</Text>
              {(['squat', 'deadlift', 'bench'] as FocusLift[]).map(lift => (
                <SelectOption
                  key={lift}
                  label={lift.charAt(0).toUpperCase() + lift.slice(1)}
                  selected={data.focusLifts.includes(lift)}
                  onPress={() => toggleLift(lift)}
                  multi
                />
              ))}
            </StepWrapper>
          )}
        </ScrollView>
      </Animated.View>

      {/* CTA */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.nextBtn, !canProceed() && styles.nextBtnDisabled]}
          onPress={goNext}
          disabled={!canProceed() || loading}
        >
          {loading
            ? <ActivityIndicator color={Colors.surface} />
            : <Text style={styles.nextBtnText}>{step === TOTAL_STEPS ? 'Build My Program' : 'Next'}</Text>
          }
        </TouchableOpacity>
      </View>
    </View>
  );
}

function StepWrapper({ title, emoji, children }: { title: string; emoji: string; children: React.ReactNode }) {
  return (
    <View style={stepStyles.wrapper}>
      <Text style={stepStyles.emoji}>{emoji}</Text>
      <Text style={stepStyles.title}>{title}</Text>
      <View style={stepStyles.content}>{children}</View>
    </View>
  );
}

function SelectOption({
  label, description, selected, onPress, multi,
}: {
  label: string; description?: string; selected: boolean; onPress: () => void; multi?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[optStyles.option, selected && optStyles.optionSelected]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={optStyles.optionLeft}>
        <Text style={[optStyles.optionLabel, selected && optStyles.optionLabelSelected]}>{label}</Text>
        {description && <Text style={optStyles.optionDesc}>{description}</Text>}
      </View>
      <View style={[optStyles.check, selected && optStyles.checkSelected]}>
        {selected && <Text style={optStyles.checkMark}>{multi ? '✓' : '●'}</Text>}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  backBtn: { width: 32 },
  backBtnText: { fontSize: 22, color: Colors.primary },
  hidden: { opacity: 0 },
  progressBarBg: {
    flex: 1,
    height: 4,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 2,
  },
  stepLabel: { ...Typography.caption, color: Colors.textSecondary, width: 32, textAlign: 'right' },
  stepContainer: { flex: 1 },
  stepScroll: { paddingHorizontal: Spacing.xl, paddingBottom: Spacing.xl },
  input: {
    height: 56,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    fontSize: 16,
    color: Colors.textPrimary,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  unit: { ...Typography.body, color: Colors.textSecondary, width: 36 },
  segmentedRow: { flexDirection: 'row', gap: Spacing.sm },
  segmentBtn: {
    flex: 1,
    height: 64,
    borderRadius: Radius.md,
    borderWidth: 2,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  segmentBtnActive: { borderColor: Colors.primary, backgroundColor: Colors.primary },
  segmentBtnText: { fontSize: 20, fontWeight: '700', color: Colors.textSecondary },
  segmentBtnTextActive: { color: Colors.surface },
  multiHint: { ...Typography.caption, color: Colors.textSecondary, marginBottom: Spacing.sm },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: 40,
    paddingTop: Spacing.md,
  },
  nextBtn: {
    backgroundColor: Colors.primary,
    height: 56,
    borderRadius: Radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  nextBtnDisabled: { opacity: 0.4 },
  nextBtnText: { color: Colors.surface, fontSize: 17, fontWeight: '600' },
});

const stepStyles = StyleSheet.create({
  wrapper: { paddingTop: Spacing.xl, gap: Spacing.lg },
  emoji: { fontSize: 48 },
  title: { ...Typography.h2, color: Colors.textPrimary, lineHeight: 32 },
  content: { gap: Spacing.sm },
});

const optStyles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 2,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  optionSelected: { borderColor: Colors.primary, backgroundColor: '#EBF4FF' },
  optionLeft: { flex: 1, gap: 2 },
  optionLabel: { ...Typography.body, color: Colors.textPrimary, fontWeight: '500' },
  optionLabelSelected: { color: Colors.primary, fontWeight: '600' },
  optionDesc: { ...Typography.caption, color: Colors.textSecondary },
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkSelected: { borderColor: Colors.primary, backgroundColor: Colors.primary },
  checkMark: { color: Colors.surface, fontSize: 12, fontWeight: '700' },
});
