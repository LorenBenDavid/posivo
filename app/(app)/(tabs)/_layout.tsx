import { Tabs } from 'expo-router';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Typography } from '../../../src/constants/theme';

const TAB_ICONS: Record<string, { active: string; inactive: string }> = {
  home:     { active: '⬡', inactive: '⬡' },
  progress: { active: '↗', inactive: '↗' },
  chat:     { active: '◈', inactive: '◈' },
  profile:  { active: '◎', inactive: '◎' },
};

const TAB_LABELS: Record<string, string> = {
  home: 'Home',
  progress: 'Progress',
  chat: 'Coach',
  profile: 'Profile',
};

const TAB_SYMBOLS: Record<string, string> = {
  home: '🏠',
  progress: '📈',
  chat: '💬',
  profile: '👤',
};

function TabIcon({ name, focused }: { name: string; focused: boolean }) {
  return (
    <View style={tabStyles.wrapper}>
      {focused && <View style={tabStyles.activeIndicator} />}
      <View style={[tabStyles.iconContainer, focused && tabStyles.iconContainerActive]}>
        {focused ? (
          <LinearGradient
            colors={['rgba(99,102,241,0.25)', 'rgba(99,102,241,0.1)']}
            style={tabStyles.iconGradient}
          >
            <Text style={tabStyles.iconEmoji}>{TAB_SYMBOLS[name]}</Text>
          </LinearGradient>
        ) : (
          <Text style={tabStyles.iconEmoji}>{TAB_SYMBOLS[name]}</Text>
        )}
      </View>
      <Text style={[tabStyles.label, focused && tabStyles.labelActive]}>
        {TAB_LABELS[name]}
      </Text>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Colors.surface,
          borderTopColor: Colors.border,
          borderTopWidth: 1,
          height: 88,
          paddingBottom: 24,
          paddingTop: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.3,
          shadowRadius: 12,
          elevation: 20,
        },
        tabBarActiveTintColor: Colors.primaryLight,
        tabBarInactiveTintColor: Colors.textTertiary,
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon name="home" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon name="progress" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon name="chat" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon name="profile" focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const tabStyles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    gap: 3,
    paddingTop: 2,
    position: 'relative',
  },
  activeIndicator: {
    position: 'absolute',
    top: -8,
    width: 24,
    height: 2,
    borderRadius: 1,
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
  },
  iconContainer: {
    width: 40,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainerActive: {
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  iconGradient: {
    width: 40,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderActive,
  },
  iconEmoji: { fontSize: 20 },
  label: { fontSize: 10, color: Colors.textTertiary, fontWeight: '500', letterSpacing: 0.2 },
  labelActive: { color: Colors.primaryLight, fontWeight: '700' },
});
