import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { supabase } from '../../../src/lib/supabase';
import { Colors, Typography, Spacing, Radius } from '../../../src/constants/theme';

const MOCK_USER = {
  firstName: 'Alex',
  lastName: 'Johnson',
  experienceLevel: 'intermediate',
  weekNumber: 1,
  totalSessions: 18,
  streak: 3,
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
      'This permanently deletes your account, programs, sessions, and analyses. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Forever',
          style: 'destructive',
          onPress: () => Alert.alert(
            'Are you absolutely sure?',
            'All your data will be permanently erased.',
            [
              { text: 'Keep my account', style: 'cancel' },
              {
                text: 'Yes, delete everything',
                style: 'destructive',
                onPress: async () => {
                  const { error } = await supabase.rpc('delete_user_account');
                  if (error) {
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

  const initials = `${MOCK_USER.firstName.charAt(0)}${MOCK_USER.lastName.charAt(0)}`;
  const levelLabel = MOCK_USER.experienceLevel.charAt(0).toUpperCase() + MOCK_USER.experienceLevel.slice(1);

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerLabel}>ACCOUNT</Text>
          <Text style={styles.screenTitle}>Profile</Text>
        </View>

        {/* Avatar card */}
        <LinearGradient
          colors={['rgba(99,102,241,0.12)', 'rgba(79,70,229,0.04)']}
          style={styles.avatarCard}
        >
          <View style={styles.avatarCardTopBorder} />

          <LinearGradient
            colors={['#818CF8', '#6366F1', '#4F46E5']}
            style={styles.avatar}
          >
            <Text style={styles.avatarText}>{initials}</Text>
          </LinearGradient>

          <Text style={styles.userName}>{MOCK_USER.firstName} {MOCK_USER.lastName}</Text>
          <View style={styles.levelBadge}>
            <Text style={styles.levelBadgeText}>{levelLabel} · Week {MOCK_USER.weekNumber}</Text>
          </View>

          {/* Mini stats */}
          <View style={styles.miniStats}>
            <View style={styles.miniStat}>
              <Text style={[styles.miniStatValue, { color: Colors.cyan }]}>
                {MOCK_USER.totalSessions}
              </Text>
              <Text style={styles.miniStatLabel}>Sessions</Text>
            </View>
            <View style={styles.miniStatDivider} />
            <View style={styles.miniStat}>
              <Text style={[styles.miniStatValue, { color: Colors.gold }]}>
                {MOCK_USER.streak}🔥
              </Text>
              <Text style={styles.miniStatLabel}>Streak</Text>
            </View>
            <View style={styles.miniStatDivider} />
            <View style={styles.miniStat}>
              <Text style={[styles.miniStatValue, { color: Colors.success }]}>
                89%
              </Text>
              <Text style={styles.miniStatLabel}>Completion</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Settings sections */}
        <SettingsSection title="Coach">
          <SettingsRow icon="✏️" label="Coach Name" value="Coach Rex" onPress={() => {}} />
        </SettingsSection>

        <SettingsSection title="Training">
          <SettingsRow icon="🎬" label="My Videos" onPress={() => {}} />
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

        <Text style={styles.versionText}>Posivo · v1.0.0 · Powered by AI</Text>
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
        <View style={[rowStyles.iconBox, destructive && rowStyles.iconBoxDestructive]}>
          <Text style={rowStyles.icon}>{icon}</Text>
        </View>
        <Text style={[rowStyles.label, destructive && rowStyles.labelDestructive]}>{label}</Text>
      </View>
      <View style={rowStyles.right}>
        {value && <Text style={rowStyles.value}>{value}</Text>}
        {toggle && (
          <Switch
            value={defaultToggle}
            trackColor={{ true: Colors.primary, false: Colors.surfaceElevated }}
            thumbColor={defaultToggle ? '#FFFFFF' : Colors.textTertiary}
          />
        )}
        {!toggle && (
          <Text style={rowStyles.arrow}>›</Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scroll: { paddingHorizontal: Spacing.xl },

  header: { paddingTop: 64, paddingBottom: Spacing.md },
  headerLabel: { ...Typography.label, color: Colors.primary, marginBottom: 6 },
  screenTitle: { ...Typography.h1, color: Colors.textPrimary },

  avatarCard: {
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.borderActive,
    gap: Spacing.sm,
    overflow: 'hidden',
  },
  avatarCardTopBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: Colors.primary,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 12,
    marginBottom: 4,
  },
  avatarText: { color: '#FFFFFF', fontSize: 32, fontWeight: '800', letterSpacing: -0.5 },
  userName: { ...Typography.h2, color: Colors.textPrimary },
  levelBadge: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  levelBadgeText: { ...Typography.captionBold, color: Colors.textSecondary },

  miniStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.sm,
    width: '100%',
    backgroundColor: Colors.bg,
    borderRadius: Radius.md,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  miniStat: { flex: 1, alignItems: 'center', gap: 3 },
  miniStatValue: { fontSize: 20, fontWeight: '800', letterSpacing: -0.5 },
  miniStatLabel: { ...Typography.small, color: Colors.textSecondary },
  miniStatDivider: { width: 1, height: 32, backgroundColor: Colors.border },

  versionText: {
    ...Typography.small,
    color: Colors.textTertiary,
    textAlign: 'center',
    marginTop: Spacing.md,
    letterSpacing: 0.3,
  },
  bottomSpacer: { height: 32 },
});

const sectionStyles = StyleSheet.create({
  container: { marginBottom: Spacing.md },
  title: {
    ...Typography.label,
    color: Colors.textTertiary,
    marginBottom: Spacing.sm,
    paddingLeft: 4,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
});

const rowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: Radius.xs,
    backgroundColor: Colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconBoxDestructive: { backgroundColor: Colors.errorGlow },
  icon: { fontSize: 16 },
  label: { ...Typography.body, color: Colors.textPrimary },
  labelDestructive: { color: Colors.error },
  right: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  value: { ...Typography.caption, color: Colors.textSecondary },
  arrow: { color: Colors.textTertiary, fontSize: 20, fontWeight: '300' },
});
