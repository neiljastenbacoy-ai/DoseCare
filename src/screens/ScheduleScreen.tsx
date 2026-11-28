import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '../context/AppContext';
import { spacing, radius } from '../theme/colors';
import { getNow } from '../utils/time';
import { format } from 'date-fns';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { dateAtTime, getScheduleTimes, scheduleAppliesOnDate } from '../utils/scheduling';

type Nav = NativeStackNavigationProp<RootStackParamList>;

interface Slot {
  time: string;
  medicationId: string;
  name: string;
  strength: string;
  doseLabel: string;
}

export function ScheduleScreen() {
  const { state, medicationsForActive, themeColors: colors } = useApp();
  const styles = createStyles(colors);
  const navigation = useNavigation<Nav>();
  const [dayOffset, setDayOffset] = useState(0);
  const now = useMemo(() => {
    const date = getNow(state.settings);
    date.setDate(date.getDate() + dayOffset);
    return date;
  }, [state.settings, dayOffset]);

  const slots = useMemo(() => {
    const list: Slot[] = [];
    const schedules = state.schedules.filter((schedule) =>
      medicationsForActive.some((med) => med.id === schedule.medicationId)
    );

    schedules.forEach((schedule) => {
      if (!scheduleAppliesOnDate(schedule, now)) return;
      const med = medicationsForActive.find((m) => m.id === schedule.medicationId);
      if (!med) return;
      getScheduleTimes(schedule).forEach((time) => {
        list.push({
          time,
          medicationId: med.id,
          name: med.name,
          strength: med.strength,
          doseLabel: `${med.doseAmount} ${med.doseUnit}`,
        });
      });
    });

    return list.sort((a, b) => a.time.localeCompare(b.time));
  }, [medicationsForActive, state.schedules, now]);

  const morning = slots.filter((s) => parseInt(s.time.split(':')[0], 10) < 12);
  const afternoon = slots.filter((s) => {
    const hour = parseInt(s.time.split(':')[0], 10);
    return hour >= 12 && hour < 17;
  });
  const evening = slots.filter((s) => parseInt(s.time.split(':')[0], 10) >= 17);

  const dateLabel = format(now, 'MMMM d, yyyy');

  const renderGroup = (title: string, items: Slot[]) => items.length === 0 ? null : (
    <View style={styles.group} key={title}>
      <Text style={styles.groupTitle}>{title}</Text>
      {items.map((slot, idx) => (
        <View key={`${slot.medicationId}-${slot.time}-${idx}`} style={styles.row}>
          <Text style={styles.time}>
            {state.settings.timeFormat === '24h'
              ? slot.time
              : format(dateAtTime(now, slot.time), 'h:mm a')}
          </Text>
          <View style={styles.rowContent}>
            <Text style={styles.medName}>{slot.name}</Text>
            <Text style={styles.medMeta}>
              {slot.strength ? `${slot.strength} · ` : ''}
              {slot.doseLabel}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.addBtn}
            accessibilityRole="button"
            accessibilityLabel={`View ${slot.name} details`}
            onPress={() => navigation.navigate('MedicationDetail', { medicationId: slot.medicationId })}
          >
            <Ionicons name="chevron-forward" size={18} color={colors.primary} />
          </TouchableOpacity>
        </View>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle={state.settings.theme === 'dark' ? 'light-content' : 'dark-content'} />
      <View style={styles.header}>
        <Text style={styles.title}>Schedule</Text>
        <TouchableOpacity
          style={styles.headerAdd}
          onPress={() => navigation.navigate('AddMedication')}
        >
          <Ionicons name="add" size={22} color={colors.white} />
        </TouchableOpacity>
      </View>

      <View style={styles.dateNav}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Previous day"
          onPress={() => setDayOffset((value) => value - 1)}
        >
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.dateCenter}>
          <Text style={styles.dateToday}>
            {dayOffset === 0
              ? 'Today'
              : dayOffset === -1
                ? 'Yesterday'
                : dayOffset === 1
                  ? 'Tomorrow'
                  : format(now, 'EEEE')}
          </Text>
          <Text style={styles.dateSub}>{dateLabel}</Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Next day"
          onPress={() => setDayOffset((value) => value + 1)}
        >
          <Ionicons name="chevron-forward" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {slots.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="calendar-clear-outline" size={38} color={colors.textMuted} />
            <Text style={styles.emptyText}>Nothing scheduled for this day.</Text>
            <TouchableOpacity
              style={styles.emptyAdd}
              onPress={() => navigation.navigate('AddMedication')}
            >
              <Text style={styles.emptyAddText}>Add a medication</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {renderGroup('MORNING', morning)}
            {renderGroup('AFTERNOON', afternoon)}
            {renderGroup('EVENING', evening)}
          </>
        )}
        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: import('../theme/colors').AppColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: 8,
    paddingBottom: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  headerAdd: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    marginBottom: 16,
  },
  dateCenter: { alignItems: 'center' },
  dateToday: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  dateSub: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  scroll: { paddingHorizontal: spacing.md },
  group: { marginBottom: 20 },
  groupTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  time: {
    width: 72,
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  rowContent: { flex: 1 },
  medName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  medMeta: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  addBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 12,
  },
  emptyText: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  emptyAdd: {
    marginTop: 4,
    paddingHorizontal: 18,
    paddingVertical: 10,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
  },
  emptyAddText: {
    color: colors.white,
    fontWeight: '700',
  },
});
