import React, { useEffect, useState } from 'react';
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
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useApp } from '../context/AppContext';
import { DoseStatus } from '../types';
import { CarePlanBanner } from '../components/CarePlanBanner';
import { DoseCard } from '../components/DoseCard';
import { spacing, radius } from '../theme/colors';
import { format } from 'date-fns';
import { greeting } from '../utils/time';
import { RootStackParamList } from '../navigation/types';
import { formatLocalDate } from '../utils/scheduling';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function TodayScreen() {
  const { state, activePatient, medicationsForActive, todayDoses, giveDose, skipDose, themeColors: colors } = useApp();
  const styles = createStyles(colors);
  const navigation = useNavigation<Nav>();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const updateClock = () => setNow(new Date());
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  const dateLabel = format(now, 'EEEE, MMMM d, yyyy').toUpperCase();
  const timeLabel = format(
    now,
    state.settings.timeFormat === '24h' ? 'HH:mm:ss' : 'h:mm:ss a'
  );

  const todayDate = formatLocalDate(now);
  const recordsForToday = todayDoses
    .filter((dose) => formatLocalDate(new Date(dose.plannedTime)) === todayDate)
    .map((dose) => {
      if (!['pending', 'due_soon', 'overdue'].includes(dose.status)) return dose;
      const minutesUntilDose = (new Date(dose.plannedTime).getTime() - now.getTime()) / 60_000;
      const schedule = state.schedules.find((item) => item.id === dose.scheduleId);
      const status: DoseStatus = minutesUntilDose < 0
        ? 'overdue'
        : schedule?.remindersEnabled && minutesUntilDose <= schedule.headsUpMinutes
          ? 'due_soon'
          : 'pending';
      return { ...dose, status };
    });

  const pendingOrOverdue = recordsForToday
    .filter((d) => ['overdue', 'due_soon', 'pending'].includes(d.status))
    .sort((a, b) => a.plannedTime.localeCompare(b.plannedTime));

  const medCount = medicationsForActive.length;
  const plannedCount = recordsForToday.length;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle={state.settings.theme === 'dark' ? 'light-content' : 'dark-content'} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerMain}>
            <Text style={styles.dayLabel}>{dateLabel}</Text>
            <View style={styles.liveTimeRow} accessibilityLiveRegion="polite">
              <View style={styles.liveDot} />
              <Text style={styles.liveTime}>{timeLabel}</Text>
            </View>
            <Text style={styles.greeting}>
              {greeting(state.settings)}, {'\n'}
              {activePatient?.name || 'there'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.avatar}
            onPress={() => navigation.navigate('Settings')}
            accessibilityRole="button"
            accessibilityLabel={
              activePatient ? `Open ${activePatient.name}'s profile` : 'Open account settings'
            }
          >
            {activePatient ? (
              <Text style={styles.avatarText}>
                {activePatient.initials ||
                  activePatient.name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part[0]?.toUpperCase() ?? '')
                    .join('')}
              </Text>
            ) : (
              <Ionicons name="person-outline" size={21} color={colors.white} />
            )}
          </TouchableOpacity>
        </View>

        <CarePlanBanner settings={state.settings} />

        {/* Today section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Today</Text>
          <Text style={styles.sectionMeta}>
            {medCount} medicines · {plannedCount} doses today
          </Text>
        </View>

        {pendingOrOverdue.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons
              name={recordsForToday.length === 0 ? 'calendar-clear-outline' : 'checkmark-circle-outline'}
              size={40}
              color={colors.primary}
            />
            <Text style={styles.emptyText}>
              {recordsForToday.length === 0
                ? 'No doses scheduled for today.'
                : 'All scheduled doses for today are complete.'}
            </Text>
            {recordsForToday.length === 0 && (
              <TouchableOpacity
                style={styles.emptyAdd}
                onPress={() => navigation.navigate('AddMedication')}
              >
                <Text style={styles.emptyAddText}>Add a medication</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          pendingOrOverdue.map((dose) => {
            const med = medicationsForActive.find((m) => m.id === dose.medicationId);
            if (!med) return null;
            return (
              <DoseCard
                key={dose.id}
                medication={med}
                dose={dose}
                settings={state.settings}
                onGiveDose={() => giveDose(dose.id)}
                onSkipDose={() => skipDose(dose.id)}
                onPress={() =>
                  navigation.navigate('MedicationDetail', { medicationId: med.id })
                }
              />
            );
          })
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.9}
        onPress={() => navigation.navigate('AddMedication')}
      >
        <Ionicons name="add" size={28} color={colors.white} />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const createStyles = (colors: import('../theme/colors').AppColors) => StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingHorizontal: spacing.md,
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginTop: 8,
    marginBottom: 20,
  },
  headerMain: {
    flex: 1,
  },
  dayLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  liveTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.primary,
    marginRight: 7,
  },
  liveTime: {
    fontSize: 17,
    fontVariant: ['tabular-nums'],
    fontWeight: '700',
    color: colors.primary,
  },
  greeting: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.textPrimary,
    lineHeight: 34,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 15,
  },
  sectionHeader: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sectionMeta: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 40,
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
    fontSize: 14,
    fontWeight: '700',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    alignSelf: 'center',
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.fab,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
});
