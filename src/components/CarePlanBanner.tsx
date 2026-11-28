import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { getThemeColors, radius, spacing } from '../theme/colors';
import { AppSettings } from '../types';
import { format } from 'date-fns';

interface Props {
  settings: AppSettings;
}

export function CarePlanBanner({ settings }: Props) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const time = format(now, settings.timeFormat === '24h' ? 'HH:mm:ss' : 'h:mm:ss a');
  const date = format(now, 'MMM d, yyyy');
  const colors = getThemeColors(settings.theme);
  const styles = createStyles(colors);

  return (
    <View style={styles.banner}>
      <Text style={styles.label}>TODAY'S CARE PLAN</Text>
      <Text style={styles.title}>Stay on track, one dose{'\n'}at a time.</Text>
      <Text style={styles.subtitle}>
        Times below follow this device clock. Always follow your prescription.
      </Text>
      <View style={styles.clockBox}>
        <Text style={styles.clockLabel}>Live clock</Text>
        <Text style={styles.clockTime}>{time}</Text>
        <Text style={styles.clockDate}>{date}</Text>
      </View>
    </View>
  );
}

const createStyles = (colors: import('../theme/colors').AppColors) => StyleSheet.create({
  banner: {
    backgroundColor: colors.cardDark,
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  label: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 8,
  },
  title: {
    color: colors.white,
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 28,
    marginBottom: 8,
  },
  subtitle: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 16,
  },
  clockBox: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: radius.md,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  clockLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    marginBottom: 2,
  },
  clockTime: {
    color: colors.white,
    fontSize: 20,
    fontWeight: '700',
  },
  clockDate: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 12,
    marginTop: 1,
  },
});
