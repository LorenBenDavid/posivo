import { useRef, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Colors, Typography, Spacing, Radius } from '../../src/constants/theme';
import type { AnalysisResultStatus, AnalysisFeedback } from '../../src/types';

const RESULT_CONFIG: Record<AnalysisResultStatus, {
  bg: string; icon: string; title: string; titleColor: string;
}> = {
  GOOD_FORM:        { bg: Colors.success,  icon: '🏆', title: 'Great Form!',         titleColor: Colors.surface },
  BAD_FORM:         { bg: Colors.warning,  icon: '⚠️', title: 'Form Issues Detected', titleColor: Colors.surface },
  NOT_A_SQUAT:      { bg: Colors.error,    icon: '✕',  title: 'Not a Squat',          titleColor: Colors.surface },
  ANALYSIS_UNCLEAR: { bg: '#F1C40F',       icon: '?',  title: 'Analysis Unclear',     titleColor: Colors.textPrimary },
  VIDEO_REJECTED:   { bg: Colors.warning,  icon: '🎥', title: 'Video Quality Too Low', titleColor: Colors.surface },
};

const FALLBACK_FEEDBACK: AnalysisFeedback = {
  errorName: 'Form Issues Detected',
  whatRexSaw: "Coach Rex couldn't reach the analysis server.",
  whyItMatters: 'Detailed angle-by-angle feedback is unavailable for this session.',
  fix1: 'Make sure the backend is running and reachable from your device.',
  fix2: 'Re-record the video and try again with good lighting and a side view.',
  fix3: 'If this keeps happening, check the network connection between your phone and Mac.',
  ipfRule: 'See Coach Rex chat for general squat guidance.',
};

const IPF_CHECKLIST = [
  { label: 'Full depth (hip crease below knee)', key: 'depth' },
  { label: 'Knees tracking over toes', key: 'knees' },
  { label: 'Flat feet throughout', key: 'feet' },
  { label: 'Neutral spine maintained', key: 'spine' },
  { label: 'Controlled bar path', key: 'bar' },
];

export default function AnalysisResultScreen() {
  const {
    resultStatus = 'GOOD_FORM',
    confidence = '0.91',
    feedback: feedbackParam = '',
    reason = '',
  } = useLocalSearchParams<{
    resultStatus: AnalysisResultStatus;
    confidence: string;
    feedback?: string;
    reason?: string;
  }>();

  const feedback = useMemo<AnalysisFeedback>(() => {
    if (!feedbackParam) return FALLBACK_FEEDBACK;
    try {
      return JSON.parse(feedbackParam) as AnalysisFeedback;
    } catch {
      return FALLBACK_FEEDBACK;
    }
  }, [feedbackParam]);

  const config = RESULT_CONFIG[resultStatus];
  const slideAnim = useRef(new Animated.Value(40)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacityAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 60, friction: 10, useNativeDriver: true }),
    ]).start();
  }, []);

  const isGood = resultStatus === 'GOOD_FORM';
  const isBad = resultStatus === 'BAD_FORM';
  const isRetry = resultStatus === 'NOT_A_SQUAT' || resultStatus === 'ANALYSIS_UNCLEAR' || resultStatus === 'VIDEO_REJECTED';

  return (
    <View style={styles.container}>
      {/* Result hero */}
      <View style={[styles.hero, { backgroundColor: config.bg }]}>
        <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
          <Text style={styles.closeBtnText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.heroIcon}>{config.icon}</Text>
        <Text style={[styles.heroTitle, { color: config.titleColor }]}>{config.title}</Text>
        {!isRetry && (
          <Text style={[styles.confidenceText, { color: config.titleColor, opacity: 0.8 }]}>
            {Math.round(Number(confidence) * 100)}% confidence
          </Text>
        )}
      </View>

      <Animated.View style={[styles.content, { opacity: opacityAnim, transform: [{ translateY: slideAnim }] }]}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          {isGood && (
            <>
              <Text style={styles.sectionTitle}>IPF Compliance Check</Text>
              <View style={styles.checklistCard}>
                {IPF_CHECKLIST.map(item => (
                  <View key={item.key} style={styles.checklistRow}>
                    <Text style={styles.checklistCheck}>✓</Text>
                    <Text style={styles.checklistLabel}>{item.label}</Text>
                  </View>
                ))}
              </View>
              <View style={styles.rexMessage}>
                <View style={styles.rexRow}>
                  <View style={styles.rexAvatar}><Text style={styles.rexAvatarText}>R</Text></View>
                  <Text style={styles.rexName}>Coach Rex</Text>
                </View>
                <Text style={styles.rexText}>
                  {feedback.whatRexSaw ?? 'Excellent work! Your squat technique is solid and IPF-compliant.'}
                </Text>
                {feedback.fix1 && (
                  <Text style={[styles.rexText, { color: Colors.textSecondary, marginTop: Spacing.sm }]}>
                    💡 {feedback.fix1}
                  </Text>
                )}
              </View>
            </>
          )}

          {isBad && (
            <>
              <Text style={styles.errorName}>{feedback.errorName ?? 'Form Issues Detected'}</Text>
              {feedback.ipfRule && (
                <View style={styles.ipfRuleCard}>
                  <Text style={styles.ipfRuleLabel}>IPF Rule Violated</Text>
                  <Text style={styles.ipfRuleText}>{feedback.ipfRule}</Text>
                </View>
              )}

              <View style={styles.rexMessage}>
                <View style={styles.rexRow}>
                  <View style={styles.rexAvatar}><Text style={styles.rexAvatarText}>R</Text></View>
                  <Text style={styles.rexName}>Coach Rex</Text>
                </View>
                {feedback.whatRexSaw && <Text style={styles.rexText}>{feedback.whatRexSaw}</Text>}
                {feedback.whyItMatters && (
                  <Text style={[styles.rexText, { color: Colors.warning }]}>
                    ⚠️ {feedback.whyItMatters}
                  </Text>
                )}
              </View>

              {(feedback.fix1 || feedback.fix2 || feedback.fix3) && (
                <>
                  <Text style={styles.sectionTitle}>3 Fixes from Coach Rex</Text>
                  {[feedback.fix1, feedback.fix2, feedback.fix3]
                    .filter((fix): fix is string => Boolean(fix))
                    .map((fix, i) => (
                      <View key={i} style={styles.fixCard}>
                        <View style={styles.fixNumber}><Text style={styles.fixNumberText}>{i + 1}</Text></View>
                        <Text style={styles.fixText}>{fix}</Text>
                      </View>
                    ))}
                </>
              )}
            </>
          )}

          {isRetry && (
            <View style={styles.retrySection}>
              <Text style={styles.retryMessage}>
                {resultStatus === 'NOT_A_SQUAT'
                  ? "This doesn't look like a squat. Please upload a squat video and make sure your full body is visible."
                  : resultStatus === 'ANALYSIS_UNCLEAR'
                  ? "Rex couldn't get a clear read. Try recording from a side or 45-degree angle with good lighting."
                  : "Video quality too low. Ensure good lighting and use a steady camera angle."}
              </Text>
              {reason ? <Text style={styles.retryReason}>Reason: {reason}</Text> : null}
              <TouchableOpacity style={styles.retryBtn} onPress={() => router.replace('/analysis/capture')}>
                <Text style={styles.retryBtnText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          )}

          {!isRetry && (
            <View style={styles.savedNotice}>
              <Text style={styles.savedNoticeText}>✓ Saved to My Videos</Text>
            </View>
          )}

          <TouchableOpacity style={styles.doneBtn} onPress={() => router.back()}>
            <Text style={styles.doneBtnText}>Done</Text>
          </TouchableOpacity>

          <View style={{ height: 32 }} />
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  hero: {
    paddingTop: 60,
    paddingBottom: Spacing.xl,
    paddingHorizontal: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  closeBtn: { position: 'absolute', top: 60, left: Spacing.xl },
  closeBtnText: { fontSize: 24, color: 'rgba(255,255,255,0.8)' },
  heroIcon: { fontSize: 56 },
  heroTitle: { ...Typography.h2, textAlign: 'center' },
  confidenceText: { ...Typography.caption },
  content: { flex: 1 },
  scroll: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.lg },
  sectionTitle: { ...Typography.h3, color: Colors.textPrimary, marginBottom: Spacing.sm },
  checklistCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  checklistRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  checklistCheck: { color: Colors.success, fontWeight: '700', fontSize: 18, width: 24 },
  checklistLabel: { ...Typography.body, color: Colors.textPrimary },
  rexMessage: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  rexRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  rexAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rexAvatarText: { color: Colors.surface, fontWeight: '700', fontSize: 13 },
  rexName: { ...Typography.caption, fontWeight: '600', color: Colors.primary },
  rexText: { ...Typography.body, color: Colors.textPrimary, lineHeight: 22 },
  errorName: { ...Typography.h3, color: Colors.warning, marginBottom: Spacing.sm },
  ipfRuleCard: {
    backgroundColor: Colors.warning + '15',
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: Colors.warning,
    marginBottom: Spacing.md,
  },
  ipfRuleLabel: { fontSize: 11, fontWeight: '700', color: Colors.warning, textTransform: 'uppercase', marginBottom: 4 },
  ipfRuleText: { ...Typography.body, color: Colors.textPrimary },
  fixCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    flexDirection: 'row',
    gap: Spacing.sm,
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  fixNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  fixNumberText: { color: Colors.surface, fontWeight: '700' },
  fixText: { ...Typography.body, color: Colors.textPrimary, flex: 1, lineHeight: 22 },
  retrySection: { alignItems: 'center', gap: Spacing.lg, paddingVertical: Spacing.xl },
  retryMessage: { ...Typography.body, color: Colors.textPrimary, textAlign: 'center', lineHeight: 24 },
  retryReason: { ...Typography.caption, color: Colors.textSecondary, textAlign: 'center' },
  retryBtn: {
    backgroundColor: Colors.primary,
    height: 48,
    borderRadius: Radius.pill,
    paddingHorizontal: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  retryBtnText: { color: Colors.surface, fontWeight: '600', fontSize: 16 },
  savedNotice: {
    backgroundColor: Colors.success + '20',
    borderRadius: Radius.md,
    padding: Spacing.sm,
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  savedNoticeText: { color: Colors.success, fontWeight: '600' },
  doneBtn: {
    backgroundColor: Colors.primary,
    height: 56,
    borderRadius: Radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  doneBtnText: { color: Colors.surface, fontSize: 17, fontWeight: '600' },
});
