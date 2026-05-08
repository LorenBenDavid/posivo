export const Colors = {
  // Backgrounds
  bg: '#060914',
  bgDeep: '#030610',
  surface: '#0D1225',
  surfaceElevated: '#141B35',
  surfaceGlass: 'rgba(13, 18, 37, 0.85)',

  // Primary — electric indigo (premium AI)
  primary: '#6366F1',
  primaryLight: '#818CF8',
  primaryDim: '#4338CA',
  primaryGlow: 'rgba(99, 102, 241, 0.3)',
  primaryGlowStrong: 'rgba(99, 102, 241, 0.5)',

  // Accents
  cyan: '#22D3EE',
  cyanGlow: 'rgba(34, 211, 238, 0.25)',
  gold: '#F59E0B',
  goldGlow: 'rgba(245, 158, 11, 0.25)',

  // Status
  success: '#10B981',
  successGlow: 'rgba(16, 185, 129, 0.25)',
  warning: '#F59E0B',
  warningGlow: 'rgba(245, 158, 11, 0.2)',
  error: '#EF4444',
  errorGlow: 'rgba(239, 68, 68, 0.25)',

  // Text
  textPrimary: '#F1F5F9',
  textSecondary: 'rgba(241, 245, 249, 0.45)',
  textTertiary: 'rgba(241, 245, 249, 0.22)',
  textOnPrimary: '#FFFFFF',

  // Borders
  border: 'rgba(255, 255, 255, 0.06)',
  borderMedium: 'rgba(255, 255, 255, 0.1)',
  borderActive: 'rgba(99, 102, 241, 0.5)',

  // Overlays
  overlay: 'rgba(6, 9, 20, 0.85)',

  // Lift colors
  squat: '#6366F1',
  squatGlow: 'rgba(99, 102, 241, 0.3)',
  bench: '#10B981',
  benchGlow: 'rgba(16, 185, 129, 0.25)',
  deadlift: '#F59E0B',
  deadliftGlow: 'rgba(245, 158, 11, 0.2)',

  // Gradients (arrays for LinearGradient)
  gradientPrimary: ['#6366F1', '#4F46E5'] as const,
  gradientCyan: ['#22D3EE', '#0EA5E9'] as const,
  gradientGold: ['#F59E0B', '#D97706'] as const,
  gradientDark: ['#141B35', '#0D1225'] as const,
  gradientBg: ['#060914', '#0A0F20'] as const,
  gradientCard: ['rgba(20,27,53,0.9)', 'rgba(13,18,37,0.95)'] as const,
  gradientPrimaryCard: ['rgba(99,102,241,0.15)', 'rgba(79,70,229,0.05)'] as const,
};

export const Typography = {
  display: { fontSize: 40, fontWeight: '800' as const, letterSpacing: -1 },
  h1: { fontSize: 32, fontWeight: '800' as const, letterSpacing: -0.5 },
  h2: { fontSize: 24, fontWeight: '700' as const, letterSpacing: -0.3 },
  h3: { fontSize: 18, fontWeight: '600' as const, letterSpacing: -0.2 },
  h4: { fontSize: 15, fontWeight: '600' as const, letterSpacing: 0 },
  body: { fontSize: 16, fontWeight: '400' as const, letterSpacing: 0 },
  bodyMedium: { fontSize: 16, fontWeight: '500' as const, letterSpacing: 0 },
  caption: { fontSize: 13, fontWeight: '400' as const, letterSpacing: 0.1 },
  captionBold: { fontSize: 13, fontWeight: '600' as const, letterSpacing: 0.3 },
  small: { fontSize: 11, fontWeight: '400' as const, letterSpacing: 0.2 },
  label: { fontSize: 11, fontWeight: '700' as const, letterSpacing: 1.2, textTransform: 'uppercase' as const },
  mono: { fontSize: 14, fontWeight: '600' as const, letterSpacing: 0.5, fontVariant: ['tabular-nums'] as any },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const Radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
};

export const Shadow = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 8,
  },
  primary: {
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 10,
  },
  cyan: {
    shadowColor: '#22D3EE',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  gold: {
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
};
