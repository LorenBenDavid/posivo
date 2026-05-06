import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Colors, Typography, Spacing, Radius } from '../../src/constants/theme';

const SETUP_TIPS = [
  { emoji: '💡', tip: 'Ensure good lighting — avoid backlit environments' },
  { emoji: '📐', tip: 'Record from the side or 45-degree angle' },
  { emoji: '🧍', tip: 'Make sure your full body is visible in frame' },
  { emoji: '⏱️', tip: 'Video must be 5–60 seconds long' },
];

const validateVideo = (durationMs: number, fileSize: number): string | null => {
  const durationSec = durationMs / 1000;
  if (durationSec < 5) return 'Video too short. Please upload at least 5 seconds of footage.';
  if (durationSec > 60) return 'Video too long. Please trim to under 60 seconds.';
  if (fileSize > 200 * 1024 * 1024) return 'File too large. Please compress your video or trim it.';
  return null;
};

export default function AnalysisCaptureScreen() {
  const handleUpload = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission Required', 'Please allow access to your photo library in Settings.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      quality: 1,
      videoMaxDuration: 60,
    });

    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    const durationMs = asset.duration ?? 0;
    const fileSize = asset.fileSize ?? 0;

    const error = validateVideo(durationMs, fileSize);
    if (error) {
      Alert.alert('Invalid Video', error);
      return;
    }

    router.push({ pathname: '/analysis/processing', params: { uri: asset.uri } });
  };

  const handleRecord = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission Required', 'Please allow camera access in Settings.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['videos'],
      videoMaxDuration: 60,
    });

    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    router.push({ pathname: '/analysis/processing', params: { uri: asset.uri } });
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
        <Text style={styles.closeBtnText}>✕</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Analyze Your Squat</Text>
      <Text style={styles.subtitle}>Coach Rex will review your form and give you IPF-based feedback.</Text>

      {/* Setup tips */}
      <View style={styles.tipsCard}>
        <Text style={styles.tipsTitle}>Before you record</Text>
        {SETUP_TIPS.map((item, i) => (
          <View key={i} style={styles.tipRow}>
            <Text style={styles.tipEmoji}>{item.emoji}</Text>
            <Text style={styles.tipText}>{item.tip}</Text>
          </View>
        ))}
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity style={styles.primaryBtn} onPress={handleUpload}>
          <Text style={styles.primaryBtnIcon}>📁</Text>
          <Text style={styles.primaryBtnText}>Upload from Gallery</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.secondaryBtn} onPress={handleRecord}>
          <Text style={styles.primaryBtnIcon}>🎥</Text>
          <Text style={styles.secondaryBtnText}>Record Now</Text>
        </TouchableOpacity>

        <Text style={styles.formatNote}>Accepts MP4, MOV, AVI · Max 200MB · 5–60 seconds</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, paddingHorizontal: Spacing.xl },
  closeBtn: {
    alignSelf: 'flex-end',
    paddingTop: 60,
    paddingBottom: Spacing.md,
    width: 44,
    height: 100,
    justifyContent: 'flex-end',
  },
  closeBtnText: { fontSize: 22, color: Colors.textSecondary },
  title: { ...Typography.h2, color: Colors.textPrimary, marginBottom: Spacing.sm },
  subtitle: { ...Typography.body, color: Colors.textSecondary, lineHeight: 24, marginBottom: Spacing.xl },
  tipsCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  tipsTitle: { ...Typography.caption, fontWeight: '600', color: Colors.textSecondary, textTransform: 'uppercase', marginBottom: 4 },
  tipRow: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-start' },
  tipEmoji: { fontSize: 18, width: 28 },
  tipText: { ...Typography.body, color: Colors.textPrimary, flex: 1, lineHeight: 22 },
  actions: { gap: Spacing.md },
  primaryBtn: {
    backgroundColor: Colors.primary,
    height: 56,
    borderRadius: Radius.pill,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  primaryBtnIcon: { fontSize: 20 },
  primaryBtnText: { color: Colors.surface, fontSize: 17, fontWeight: '600' },
  secondaryBtn: {
    height: 56,
    borderRadius: Radius.pill,
    borderWidth: 2,
    borderColor: Colors.primary,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  secondaryBtnText: { color: Colors.primary, fontSize: 17, fontWeight: '600' },
  formatNote: { ...Typography.caption, color: Colors.textSecondary, textAlign: 'center' },
});
