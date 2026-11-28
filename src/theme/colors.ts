export const colors = {
  // Primary teal from screens
  primary: '#0D7377',
  primaryDark: '#0A5C5F',
  primaryLight: '#14919B',
  accent: '#0D7377',

  // Backgrounds (cream / off-white from screens)
  background: '#F5F3EF',
  backgroundSecondary: '#FFFFFF',
  card: '#FFFFFF',
  cardDark: '#1A2A2E',

  // Text
  textPrimary: '#1A1A1A',
  textSecondary: '#6B6B6B',
  textMuted: '#9A9A9A',
  textOnPrimary: '#FFFFFF',
  textOnDark: '#F5F3EF',

  // Status
  overdue: '#C45C26',
  overdueBg: '#FDF0E9',
  dueSoon: '#D4A017',
  dueSoonBg: '#FDF8E8',
  taken: '#2E7D32',
  takenBg: '#E8F5E9',
  skipped: '#757575',
  missed: '#B71C1C',

  // Borders & dividers
  border: '#E8E4DF',
  borderLight: '#F0EDE8',

  // Dark mode
  darkBackground: '#0F1C1E',
  darkCard: '#1A2A2E',
  darkText: '#F5F3EF',
  darkTextSecondary: '#A0A8AA',

  // Misc
  white: '#FFFFFF',
  black: '#000000',
  error: '#D32F2F',
  success: '#2E7D32',
  warning: '#ED6C02',
  fab: '#0D7377',
  tabActive: '#0D7377',
  tabInactive: '#9A9A9A',
};

export type AppColors = typeof colors;

export function getThemeColors(theme: 'light' | 'dark'): AppColors {
  if (theme === 'light') return colors;
  return {
    ...colors,
    primary: '#39B7B5',
    primaryDark: '#17888B',
    primaryLight: '#66D2CE',
    accent: '#39B7B5',
    fab: '#39B7B5',
    tabActive: '#39B7B5',
    background: '#10191B',
    backgroundSecondary: '#172326',
    card: '#1B2A2D',
    textPrimary: '#F3F7F6',
    textSecondary: '#B1BEBD',
    textMuted: '#849492',
    border: '#344548',
    borderLight: '#293A3D',
    overdue: '#FF9A68',
    overdueBg: '#3A2922',
    dueSoon: '#E8C65B',
    dueSoonBg: '#393522',
    taken: '#72C987',
    takenBg: '#203628',
    skipped: '#A8B1B0',
    missed: '#FF7777',
    tabInactive: '#849492',
  };
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
};

export const typography = {
  greeting: {
    fontSize: 28,
    fontWeight: '700' as const,
    letterSpacing: -0.5,
  },
  title: {
    fontSize: 22,
    fontWeight: '700' as const,
  },
  section: {
    fontSize: 18,
    fontWeight: '600' as const,
  },
  body: {
    fontSize: 15,
    fontWeight: '400' as const,
  },
  caption: {
    fontSize: 13,
    fontWeight: '400' as const,
  },
  small: {
    fontSize: 12,
    fontWeight: '500' as const,
  },
};
