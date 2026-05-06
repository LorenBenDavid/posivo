import { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity, Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Colors, Typography, Spacing, Radius } from '../../src/constants/theme';
import { analyzeVideo, fetchCoachFeedback } from '../../src/lib/analysisApi';
import type { AnalysisResultStatus, AnalysisFeedback } from '../../src/types';

const STEP_LABELS = [
  'Extracting body landmarks',
  'Running form classifier',
  'Generating IPF feedback',
];

export default function AnalysisProcessingScreen() {
  const { uri } = useLocalSearchParams<{ uri: string }>();
  const pulseAnim = useRef(new Animated.Value(0.8)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const [activeStep, setActiveStep] = useState(0);
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    Animated.timing(opacityAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.1, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.8, duration: 800, useNativeDriver: true }),
      ])
    ).start();

    let cancelled = false;

    (async () => {
      if (!uri) {
        setErrorText('No video provided.');
        return;
      }

      try {
        setActiveStep(0);
        const analysis = await analyzeVideo(uri);
        if (cancelled) return;
        setActiveStep(1);

        const status: AnalysisResultStatus = analysis.status;
        const skipCoach = status === 'NOT_A_SQUAT' || status === 'VIDEO_REJECTED';

        let feedback: (AnalysisFeedback & { classification?: string }) | null = null;
        let confidence = analysis.confidence;

        if (!skipCoach) {
          setActiveStep(2);
          feedback = await fetchCoachFeedback({
            status,
            confidence: analysis.confidence,
            bad_frame_pct: analysis.bad_frame_pct,
            feature_means: analysis.feature_means,
          });
        }

        if (cancelled) return;

        router.replace({
          pathname: '/analysis/result',
          params: {
            resultStatus: status,
            confidence: confidence.toFixed(3),
            feedback: feedback ? JSON.stringify(feedback) : '',
            reason: analysis.reason ?? '',
          },
        });
      } catch (e) {
        if (cancelled) return;
        const msg = e instanceof Error ? e.message : String(e);
        console.error('[processing]', msg);
        setErrorText(msg);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [uri]);

  if (errorText) {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.title}>Analysis Failed</Text>
          <Text style={styles.subtitle}>{errorText}</Text>
          <View style={{ flexDirection: 'row', gap: Spacing.md }}>
            <TouchableOpacity style={styles.retryBtn} onPress={() => router.replace('/analysis/capture')}>
              <Text style={styles.retryBtnText}>Try Again</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.retryBtn, styles.retryBtnAlt]} onPress={() => router.back()}>
              <Text style={[styles.retryBtnText, { color: Colors.surface }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.content, { opacity: opacityAnim }]}>
        <Animated.View style={[styles.skeletonWrapper, { transform: [{ scale: pulseAnim }] }]}>
          <Text style={styles.skeletonEmoji}>🦴</Text>
        </Animated.View>

        <Text style={styles.title}>Coach Rex is analyzing{'\n'}your squat...</Text>
        <Text style={styles.subtitle}>Running pose estimation and form classification</Text>

        <View style={styles.steps}>
          {STEP_LABELS.map((label, i) => (
            <ProcessingStep key={i} label={label} active={i <= activeStep} />
          ))}
        </View>
      </Animated.View>
    </View>
  );
}

function ProcessingStep({ label, active }: { label: string; active: boolean }) {
  const opacityAnim = useRef(new Animated.Value(0.3)).current;
  useEffect(() => {
    Animated.timing(opacityAnim, {
      toValue: active ? 1 : 0.3,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [active]);

  return (
    <Animated.View style={[stepStyles.row, { opacity: opacityAnim }]}>
      <Text style={stepStyles.dot}>{active ? '●' : '○'}</Text>
      <Text style={stepStyles.label}>{label}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center' },
  content: { alignItems: 'center', gap: 24, paddingHorizontal: 40 },
  skeletonWrapper: {
    width: 120, height: 120, borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center', alignItems: 'center',
  },
  skeletonEmoji: { fontSize: 60 },
  errorIcon: { fontSize: 56 },
  title: { ...Typography.h2, color: Colors.surface, textAlign: 'center', lineHeight: 34 },
  subtitle: { ...Typography.body, color: 'rgba(255,255,255,0.85)', textAlign: 'center' },
  steps: { gap: 12, alignSelf: 'stretch', marginTop: 8 },
  retryBtn: {
    backgroundColor: Colors.surface,
    height: 48,
    paddingHorizontal: 24,
    borderRadius: Radius.pill,
    justifyContent: 'center', alignItems: 'center',
  },
  retryBtnAlt: { backgroundColor: 'transparent', borderWidth: 1, borderColor: Colors.surface },
  retryBtnText: { color: Colors.primary, fontWeight: '600', fontSize: 16 },
});

const stepStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { color: 'rgba(255,255,255,0.8)', fontSize: 12 },
  label: { ...Typography.body, color: 'rgba(255,255,255,0.85)' },
});
