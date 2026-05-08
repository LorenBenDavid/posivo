import { useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Colors, Typography, Spacing, Radius, Shadow } from '../../src/constants/theme';

const { height } = Dimensions.get('window');

export default function AuthScreen() {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePrimaryPress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.97, duration: 80, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 80, useNativeDriver: true }),
    ]).start(() => router.push('/(auth)/email'));
  };

  return (
    <LinearGradient colors={['#030610', '#060914', '#0C1020']} style={styles.container}>
      {/* Top ambient glow */}
      <View style={styles.topGlow} />

      {/* Hero section */}
      <View style={styles.hero}>
        {/* Floating icon badge */}
        <View style={styles.iconWrapper}>
          <View style={styles.iconGlow} />
          <LinearGradient
            colors={['#818CF8', '#6366F1', '#4F46E5']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.iconBadge}
          >
            <Text style={styles.iconEmoji}>🏋️</Text>
          </LinearGradient>
        </View>

        {/* Wordmark */}
        <View style={styles.wordmarkRow}>
          <Text style={styles.wordmarkP}>P</Text>
          <Text style={styles.wordmarkOSIVO}>OSIVO</Text>
        </View>

        {/* Tagline */}
        <View style={styles.taglineContainer}>
          <Text style={styles.taglineMain}>Train Smarter.</Text>
          <Text style={styles.taglineAccent}>Lift Heavier.</Text>
        </View>

        {/* Feature pills */}
        <View style={styles.pillsRow}>
          {['AI Coach', 'Form Analysis', 'Smart Programs'].map((label) => (
            <View key={label} style={styles.featurePill}>
              <View style={styles.pillDot} />
              <Text style={styles.pillText}>{label}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.description}>
          Coach Rex builds your personalized powerlifting program and analyzes your squat form — powered by AI.
        </Text>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        {/* Primary CTA */}
        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
          <TouchableOpacity onPress={handlePrimaryPress} activeOpacity={0.9}>
            <LinearGradient
              colors={['#818CF8', '#6366F1', '#4338CA']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.primaryBtn, Shadow.primary]}
            >
              <Text style={styles.primaryBtnText}>Get Started Free</Text>
              <Text style={styles.primaryBtnArrow}>→</Text>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>

        {/* Divider */}
        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or continue with</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Social row */}
        <View style={styles.socialRow}>
          {[
            { label: '  Apple', icon: '' },
            { label: 'Google', icon: 'G' },
            { label: 'Phone', icon: '📱' },
          ].map(({ label, icon }) => (
            <TouchableOpacity key={label} style={styles.socialBtn} activeOpacity={0.7}>
              <Text style={styles.socialIcon}>{icon}</Text>
              <Text style={styles.socialBtnText}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity onPress={() => router.push('/(auth)/email')} activeOpacity={0.7}>
          <Text style={styles.signInText}>
            Already have an account?{'  '}
            <Text style={styles.signInLink}>Sign In</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingBottom: 48,
  },
  topGlow: {
    position: 'absolute',
    top: -80,
    alignSelf: 'center',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: Colors.primaryGlow,
  },
  hero: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.lg,
    paddingTop: 60,
  },
  iconWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGlow: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: Colors.primaryGlow,
  },
  iconBadge: {
    width: 88,
    height: 88,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 12,
  },
  iconEmoji: {
    fontSize: 40,
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 0,
  },
  wordmarkP: {
    fontSize: 42,
    fontWeight: '900',
    color: Colors.primaryLight,
    letterSpacing: -2,
  },
  wordmarkOSIVO: {
    fontSize: 42,
    fontWeight: '900',
    color: Colors.textPrimary,
    letterSpacing: -2,
  },
  taglineContainer: {
    alignItems: 'center',
    gap: 4,
    marginTop: -8,
  },
  taglineMain: {
    ...Typography.h2,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  taglineAccent: {
    ...Typography.h2,
    color: Colors.cyan,
    textAlign: 'center',
    textShadowColor: Colors.cyanGlow,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  pillsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  featurePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pillDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  pillText: {
    ...Typography.small,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  description: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: 300,
  },
  actions: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.md,
  },
  primaryBtn: {
    height: 58,
    borderRadius: Radius.lg,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  primaryBtnArrow: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 18,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    ...Typography.caption,
    color: Colors.textTertiary,
    letterSpacing: 0.3,
  },
  socialRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  socialBtn: {
    flex: 1,
    height: 50,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderMedium,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  socialIcon: {
    fontSize: 14,
  },
  socialBtnText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  signInText: {
    ...Typography.caption,
    color: Colors.textTertiary,
    textAlign: 'center',
  },
  signInLink: {
    color: Colors.primaryLight,
    fontWeight: '600',
  },
});
