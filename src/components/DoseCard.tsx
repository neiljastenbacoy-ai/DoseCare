import React from 'react';
import { Alert, View, Text, StyleSheet, TouchableOpacity, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getThemeColors, radius, spacing } from '../theme/colors';
import { Medication, DoseRecord, AppSettings } from '../types';
import { formatTime, overdueMinutes } from '../utils/time';

interface Props {
  medication: Medication;
  dose: DoseRecord;
  settings: AppSettings;
  onGiveDose?: () => void;
  onSkipDose?: () => void;
  onPress?: () => void;
  expanded?: boolean;
}

export function DoseCard({ medication, dose, settings, onGiveDose, onSkipDose, onPress }: Props) {
  const colors = getThemeColors(settings.theme);
  const styles = createStyles(colors);
  const isOverdue = dose.status === 'overdue';
  const isDueSoon = dose.status === 'due_soon';
  const isTaken = dose.status === 'taken';

  const statusLabel = isOverdue
    ? `OVERDUE BY ${overdueMinutes(dose.plannedTime, settings)} MIN`
    : isDueSoon
    ? 'DUE SOON'
    : isTaken
    ? 'TAKEN'
    : dose.status.toUpperCase();

  const statusColor = isOverdue
    ? colors.overdue
    : isDueSoon
    ? colors.dueSoon
    : isTaken
    ? colors.taken
    : colors.textMuted;

  return (
    <Pressable onPress={onPress} style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconWrap}>
          <Ionicons name="medical-outline" size={20} color={colors.primary} />
        </View>
        <View style={styles.headerText}>
          <View style={styles.titleRow}>
            {(isOverdue || isDueSoon) && (
              <View style={[styles.badge, { backgroundColor: isOverdue ? colors.overdueBg : colors.dueSoonBg }]}>
                <View style={[styles.dot, { backgroundColor: statusColor }]} />
                <Text style={[styles.badgeText, { color: statusColor }]}>{statusLabel.split(' ')[0]}</Text>
              </View>
            )}
            <Text style={styles.name} numberOfLines={1}>
              {medication.name}
            </Text>
          </View>
          <Text style={styles.strength}>
            {medication.strength}
            {medication.strength && medication.doseUnit ? ' · ' : ''}
            {medication.doseAmount} {medication.doseUnit}
          </Text>
        </View>
        <TouchableOpacity
          hitSlop={12}
          style={styles.moreBtn}
          onPress={(event) => {
            event.stopPropagation();
            onPress?.();
          }}
          accessibilityRole="button"
          accessibilityLabel={`View ${medication.name} details`}
        >
          <Ionicons name="ellipsis-horizontal" size={18} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <View style={styles.metaRow}>
        <View>
          {(isOverdue || isDueSoon) && (
            <Text style={[styles.statusLine, { color: statusColor }]}>
              {statusLabel}
            </Text>
          )}
          <Text style={styles.instructions} numberOfLines={1}>
            {medication.instructions || '—'}
          </Text>
          {dose.actualTime && isTaken && (
            <Text style={styles.lastGiven}>
              Last given {formatTime(dose.actualTime, settings)}
            </Text>
          )}
        </View>
        <Text style={styles.plannedTime}>{formatTime(dose.plannedTime, settings)}</Text>
      </View>

      {(isOverdue || isDueSoon || dose.status === 'pending') && onGiveDose && (
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.skipBtn}
            onPress={(event) => {
              event.stopPropagation();
              Alert.alert(
                'Skip this dose?',
                `Record the ${medication.name} dose as skipped?`,
                [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Skip dose', style: 'destructive', onPress: onSkipDose },
                ]
              );
            }}
            activeOpacity={0.85}
          >
            <Text style={styles.skipBtnText}>Skip</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.giveBtn}
            onPress={(event) => {
              event.stopPropagation();
              onGiveDose();
            }}
            activeOpacity={0.85}
          >
            <Text style={styles.giveBtnText}>Give dose</Text>
          </TouchableOpacity>
        </View>
      )}
    </Pressable>
  );
}

const createStyles = (colors: import('../theme/colors').AppColors) => StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerText: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    gap: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  name: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.textPrimary,
    flexShrink: 1,
  },
  strength: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 1,
  },
  moreBtn: {
    padding: 4,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 12,
    paddingLeft: 48,
  },
  statusLine: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  instructions: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  lastGiven: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
  },
  plannedTime: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  giveBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  giveBtnText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    marginLeft: 48,
  },
  skipBtn: {
    paddingHorizontal: 16,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipBtnText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
});
