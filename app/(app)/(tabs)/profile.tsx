import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../../../src/lib/supabase';
import { Colors, Typography, Spacing, Radius, Shadow } from '../../../src/constants/theme';

const MOCK_USER = {
  firstName: 'Alex',
  lastName: 'Johnson',
  experienceLevel: 'intermediate',
  weekNumber: 1,
};

export default function ProfileScreen() {
  const handleSignOut = async () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await supabase.auth.signOut();
          router.replace('/(auth)/splash');
        },
      },
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This permanently deletes your account, profile, programs, sessions, chat history, and video analyses. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Forever',
          style: 'destructive',
          onPress: () => Alert.alert(
            'Are you absolutely sure?',
            'Type-of-no-return moment. All your data will be erased.',
            [
              { text: 'Keep my account', style: 'cancel' },
              {
                text: 'Yes, delete everything',
                style: 'destructive',
                onPress: async () => {
                  const { error } = await supabase.rpc('delete_user_account');
                  if (error) {
                    console.error('[Profile] Delete account error:', JSON.stringify(error));
                    Alert.alert('Delete failed', error.message);
                    return;
                  }
                  await supabase.auth.signOut().catch(() => {});
                  router.replace('/(auth)');
                },
              },
            ]
          ),
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.screenTitle}>Profile</Text>
        </View>

        {/* Avatar */}
        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {MOCK_USER.firstName.charAt(0)}{MOCK_USER.lastName.charAt(0)}
            </Text>
          </View>
          <Text style={styles.userName}>{MOCK_USER.firstName} {MOCK_USER.lastName}</Text>
          <Text style={styles.userLevel}>{MOCK_USER.experienceLevel.charAt(0).toUpperCase() + MOCK_USER.experienceLevel.slice(1)} · Week {MOCK_USER.weekNumber}</Text>
        </View>

        {/* Settings sections */}
        <SettingsSection title="Coach">
          <SettingsRow icon="✏️" label="Coach Name" value="Coach Rex" onPress={() => {}} />
        </SettingsSection>

        <SettingsSection title="Training">
          <SettingsRow icon="📊" label="My Videos" onPress={() => router.push('/profile/videos')} />
          <SettingsRow icon="📈" label="Progress" onPress={() => {}} />
        </SettingsSection>

        <SettingsSection title="Privacy">
          <SettingsRow icon="🤝" label="Dataset Contribution" value="Off" onPress={() => {}} />
          <SettingsRow icon="📥" label="Export My Data" onPress={() => {}} />
        </SettingsSection>

        <SettingsSection title="Notifications">
          <SettingsRow icon="🔔" label="Session Reminders" toggle defaultToggle onPress={() => {}} />
          <SettingsRow icon="💬" label="Coach Messages" toggle defaultToggle onPress={() => {}} />
        </SettingsSection>

        <SettingsSection title="Account">
          <SettingsRow icon="🚪" label="Sign Out" destructive onPress={handleSignOut} />
          <SettingsRow icon="🗑️" label="Delete Account" destructive onPress={handleDeleteAccount} />
        </SettingsSection>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
}

function SettingsSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={sectionStyles.container}>
      <Text style={sectionStyles.title}>{title}</Text>
      <View style={sectionStyles.card}>{children}</View>
    </View>
  );
}

function SettingsRow({
  icon, label, value, onPress, toggle, defaultToggle, destructive,
}: {
  icon: string; label: string; value?: string; onPress: () => void;
  toggle?: boolean; defaultToggle?: boolean; destructive?: boolean;
}) {
  return (
    <TouchableOpacity style={rowStyles.row} onPress={onPress} activeOpacity={0.7}>
      <View style={rowStyles.left}>
        <Text style={rowStyles.icon}>{icon}</Text>
        <Text style={[rowStyles.label, destructive && rowStyles.labelDestructive]}>{label}</Text>
      </View>
      <View style={rowStyles.right}>
        {value && <Text style={rowStyles.value}>{value}</Text>}
        {toggle && <Switch value={defaultToggle} trackColor={{ true: Colors.primary }} />}
        {!toggle && <Text style={rowStyles.arrow}>›</Text>}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingHorizontal: Spacing.xl },
  header: { paddingTop: 60, paddingBottom: Spacing.lg },
  screenTitle: { ...Typography.h2, color: Colors.textPrimary },
  avatarSection: { alignItems: 'center', paddingBottom: Spacing.xl, gap: Spacing.sm },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { color: Colors.surface, fontSize: 28, fontWeight: '700' },
  userName: { ...Typography.h3, color: Colors.textPrimary },
  userLevel: { ...Typography.caption, color: Colors.textSecondary },
  bottomSpacer: { height: 32 },
});

const sectionStyles = StyleSheet.create({
  container: { marginBottom: Spacing.lg },
  title: { ...Typography.caption, color: Colors.textSecondary, marginBottom: Spacing.sm, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, overflow: 'hidden', ...Shadow.sm },
});

const rowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  icon: { fontSize: 20, width: 28 },
  label: { ...Typography.body, color: Colors.textPrimary },
  labelDestructive: { color: Colors.error },
  right: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  value: { ...Typography.caption, color: Colors.textSecondary },
  arrow: { color: Colors.textSecondary, fontSize: 20, fontWeight: '300' },
});
