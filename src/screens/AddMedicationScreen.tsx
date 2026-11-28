import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '../context/AppContext';
import { spacing, radius } from '../theme/colors';
import { MedicationForm } from '../types';
import { createId } from '../utils/id';
import {
  dateAtTime,
  formatLocalDate,
  getScheduleTimes,
  parseLocalDate,
} from '../utils/scheduling';

const FORMS: MedicationForm[] = ['tablet', 'capsule', 'liquid', 'drops', 'injection', 'cream', 'inhaler', 'other'];
const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DAY_INDEX = [1, 2, 3, 4, 5, 6, 0]; // Mon-first mapping to JS day

export function AddMedicationScreen() {
  const navigation = useNavigation();
  const { state, dispatch, themeColors: colors } = useApp();
  const styles = createStyles(colors);

  const [name, setName] = useState('');
  const [strength, setStrength] = useState('');
  const [form, setForm] = useState<MedicationForm>('tablet');
  const [doseAmount, setDoseAmount] = useState('1');
  const [doseUnit, setDoseUnit] = useState('tablet');
  const [quantity, setQuantity] = useState('');
  const [instructions, setInstructions] = useState('');
  const [startDate, setStartDate] = useState(() => formatLocalDate(new Date()));
  const [endDate, setEndDate] = useState('');
  const [intervalStartTime, setIntervalStartTime] = useState(() => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  });
  const [specificTimesInput, setSpecificTimesInput] = useState(() => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  });
  const [scheduleMode, setScheduleMode] = useState<'interval' | 'specific'>('interval');
  const [intervalHours, setIntervalHours] = useState('8');
  const [selectedDays, setSelectedDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [reminders, setReminders] = useState(true);
  const [headsUp, setHeadsUp] = useState('10');

  const toggleDay = (idx: number) => {
    const day = DAY_INDEX[idx];
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const save = () => {
    if (!name.trim()) {
      Alert.alert('Medication name required', 'Enter the name of the medication.');
      return;
    }
    const parsedStartDate = parseLocalDate(startDate);
    const parsedEndDate = endDate ? parseLocalDate(endDate) : null;
    if (!parsedStartDate || (endDate && !parsedEndDate)) {
      Alert.alert('Check the dates', 'Enter dates using YYYY-MM-DD.');
      return;
    }
    if (parsedEndDate && parsedEndDate < parsedStartDate) {
      Alert.alert('Check the date range', 'The end date must be on or after the start date.');
      return;
    }
    const amount = Number(doseAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      Alert.alert('Check the dose amount', 'Enter a dose amount greater than zero.');
      return;
    }
    const remaining = quantity ? Number(quantity) : undefined;
    if (remaining !== undefined && (!Number.isInteger(remaining) || remaining < 0)) {
      Alert.alert('Check the quantity', 'Enter a whole number zero or greater.');
      return;
    }
    if (selectedDays.length === 0) {
      Alert.alert('Choose repeat days', 'Select at least one day for this schedule.');
      return;
    }
    const specificTimes = specificTimesInput
      .split(',')
      .map((time) => time.trim())
      .filter(Boolean);
    if (
      scheduleMode === 'specific' &&
      (specificTimes.length === 0 ||
        specificTimes.some((time) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)))
    ) {
      Alert.alert(
        'Check the dose times',
        'Enter one or more valid 24-hour times, separated by commas (for example, 08:00, 20:00).'
      );
      return;
    }
    if (scheduleMode === 'interval' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(intervalStartTime)) {
      Alert.alert('Check the first dose time', 'Enter a valid 24-hour time such as 08:00.');
      return;
    }
    const patientId = state.activePatientId || createId();
    const now = new Date().toISOString();
    const medId = createId();

    const med = {
      id: medId,
      patientId,
      name: name.trim(),
      strength: strength.trim(),
      form,
      doseAmount: amount,
      doseUnit: doseUnit || form,
      quantityRemaining: remaining,
      instructions: instructions.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };

    const schedule = {
      id: createId(),
      medicationId: medId,
      patientId,
      type: scheduleMode,
      startDate: formatLocalDate(parsedStartDate),
      endDate: parsedEndDate ? formatLocalDate(parsedEndDate) : undefined,
      intervalHours: scheduleMode === 'interval' ? parseInt(intervalHours, 10) || 8 : undefined,
      startTime: scheduleMode === 'interval' ? intervalStartTime : undefined,
      specificTimes: scheduleMode === 'specific' ? [...new Set(specificTimes)] : undefined,
      daysOfWeek: selectedDays,
      remindersEnabled: reminders,
      headsUpMinutes: parseInt(headsUp, 10) || 10,
      createdAt: now,
    };

    const patient = state.activePatientId
      ? []
      : [{
          id: patientId,
          name: 'My Care',
          initials: 'MC',
          relation: 'Me' as const,
          isActive: true,
          createdAt: now,
        }];

    const scheduleDate = parseLocalDate(schedule.startDate);
    const times = scheduleDate && selectedDays.includes(scheduleDate.getDay())
      ? getScheduleTimes(schedule)
      : [];
    const doseRecords = times.map((time) => {
      const planned = dateAtTime(parsedStartDate, time);
      return {
        id: createId(),
        medicationId: medId,
        scheduleId: schedule.id,
        patientId,
        plannedTime: planned.toISOString(),
        status: 'pending' as const,
      };
    });

    dispatch({
      type: 'HYDRATE',
      payload: {
        ...state,
        activePatientId: state.activePatientId || patientId,
        patients: [...state.patients, ...patient],
        medications: [...state.medications, med],
        schedules: [...state.schedules, schedule],
        doseRecords: [...state.doseRecords, ...doseRecords],
      },
    });

    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle={state.settings.theme === 'dark' ? 'light-content' : 'dark-content'} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.cancel}>
            <Ionicons name="chevron-back" size={22} color={colors.primary} />
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.pageLabel}>NEW CARE ITEM</Text>
        <Text style={styles.pageTitle}>Add medication</Text>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* Medication section */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Medication</Text>

            <Text style={styles.label}>Medication name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Metformin"
              placeholderTextColor={colors.textMuted}
              value={name}
              onChangeText={setName}
            />

            <Text style={styles.label}>Strength</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 500 mg"
              placeholderTextColor={colors.textMuted}
              value={strength}
              onChangeText={setStrength}
            />

            <Text style={styles.label}>Form</Text>
            <View style={styles.pickerLike}>
              <Text style={styles.pickerText}>{form}</Text>
              <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.formChips}>
              {FORMS.map((f) => (
                <TouchableOpacity
                  key={f}
                  style={[styles.chip, form === f && styles.chipActive]}
                  onPress={() => {
                    setForm(f);
                    setDoseUnit(f);
                  }}
                >
                  <Text style={[styles.chipText, form === f && styles.chipTextActive]}>{f}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>Dose amount</Text>
            <View style={styles.row2}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={doseAmount}
                onChangeText={setDoseAmount}
                keyboardType="numeric"
              />
              <TextInput
                style={[styles.input, { flex: 1, marginLeft: 10 }]}
                value={doseUnit}
                onChangeText={setDoseUnit}
                placeholder="tablet"
                placeholderTextColor={colors.textMuted}
              />
            </View>

            <Text style={styles.label}>Quantity remaining</Text>
            <TextInput
              style={styles.input}
              placeholder=""
              placeholderTextColor={colors.textMuted}
              value={quantity}
              onChangeText={setQuantity}
              keyboardType="numeric"
            />

            <Text style={styles.label}>Instructions</Text>
            <TextInput
              style={[styles.input, { height: 70, textAlignVertical: 'top' }]}
              placeholder="With food, with water..."
              placeholderTextColor={colors.textMuted}
              value={instructions}
              onChangeText={setInstructions}
              multiline
            />
          </View>

          {/* Schedule section */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Schedule</Text>

            <Text style={styles.label}>Start date</Text>
            <TextInput
              style={styles.input}
              value={startDate}
              onChangeText={setStartDate}
              placeholder="YYYY-MM-DD"
            />

            <Text style={styles.label}>End date (optional)</Text>
            <TextInput
              style={styles.input}
              value={endDate}
              onChangeText={setEndDate}
              placeholder="YYYY-MM-DD"
            />

            <View style={styles.modeTabs}>
              <TouchableOpacity
                style={[styles.modeTab, scheduleMode === 'interval' && styles.modeTabActive]}
                onPress={() => setScheduleMode('interval')}
              >
                <Text
                  style={[
                    styles.modeTabText,
                    scheduleMode === 'interval' && styles.modeTabTextActive,
                  ]}
                >
                  Repeat interval
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeTab, scheduleMode === 'specific' && styles.modeTabActive]}
                onPress={() => setScheduleMode('specific')}
              >
                <Text
                  style={[
                    styles.modeTabText,
                    scheduleMode === 'specific' && styles.modeTabTextActive,
                  ]}
                >
                  Specific times
                </Text>
              </TouchableOpacity>
            </View>

            {scheduleMode === 'interval' && (
              <>
                <Text style={styles.label}>First dose time (24-hour)</Text>
                <TextInput
                  style={styles.input}
                  value={intervalStartTime}
                  onChangeText={setIntervalStartTime}
                  placeholder="08:00"
                  autoCapitalize="none"
                />
                <Text style={styles.label}>Repeat every</Text>
                <TouchableOpacity
                  style={styles.pickerLike}
                  onPress={() => {
                    const options = [4, 6, 8, 12, 24];
                    const next = options[(options.indexOf(parseInt(intervalHours, 10)) + 1) % options.length];
                    setIntervalHours(String(next));
                  }}
                >
                  <Text style={styles.pickerText}>{intervalHours} hours</Text>
                  <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
                </TouchableOpacity>
              </>
            )}

            {scheduleMode === 'specific' && (
              <>
                <Text style={styles.label}>Dose times (24-hour, comma-separated)</Text>
                <TextInput
                  style={styles.input}
                  value={specificTimesInput}
                  onChangeText={setSpecificTimesInput}
                  placeholder="08:00, 20:00"
                  autoCapitalize="none"
                />
              </>
            )}

            <Text style={styles.label}>Repeat days</Text>
            <View style={styles.daysRow}>
              {DAYS.map((d, i) => (
                <TouchableOpacity
                  key={`${d}-${i}`}
                  style={[
                    styles.dayCircle,
                    selectedDays.includes(DAY_INDEX[i]) && styles.dayCircleActive,
                  ]}
                  onPress={() => toggleDay(i)}
                >
                  <Text
                    style={[
                      styles.dayText,
                      selectedDays.includes(DAY_INDEX[i]) && styles.dayTextActive,
                    ]}
                  >
                    {d}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

          </View>

          {/* Reminders */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Dose reminders</Text>
            <Text style={styles.reminderNote}>
              Mark this dose due soon on Today and send a device notification at dose time when notifications are enabled.
            </Text>
            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Enable reminders for this medication</Text>
              <Switch
                value={reminders}
                onValueChange={setReminders}
                trackColor={{ true: colors.primary, false: colors.border }}
                thumbColor={colors.white}
              />
            </View>
            <Text style={styles.label}>Show as due soon</Text>
            <TouchableOpacity
              style={styles.pickerLike}
              onPress={() => {
                const options = [5, 10, 15, 30];
                const next = options[(options.indexOf(parseInt(headsUp, 10)) + 1) % options.length];
                setHeadsUp(String(next));
              }}
            >
              <Text style={styles.pickerText}>{headsUp} minutes</Text>
              <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => navigation.goBack()}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={save}>
              <Text style={styles.saveBtnText}>Save medication</Text>
            </TouchableOpacity>
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (colors: import('../theme/colors').AppColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: 4,
  },
  cancel: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  cancelText: { color: colors.primary, fontSize: 16 },
  pageLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    letterSpacing: 0.8,
    paddingHorizontal: spacing.md,
    marginTop: 12,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.textPrimary,
    paddingHorizontal: spacing.md,
    marginBottom: 16,
  },
  scroll: { paddingHorizontal: spacing.md },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 12,
  },
  label: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.textPrimary,
  },
  pickerLike: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  pickerText: { fontSize: 15, color: colors.textPrimary },
  formChips: { marginTop: 8, marginBottom: 4 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: { fontSize: 13, color: colors.textSecondary },
  chipTextActive: { color: colors.white, fontWeight: '600' },
  row2: { flexDirection: 'row' },
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: 4,
    marginTop: 12,
    marginBottom: 8,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: radius.sm,
  },
  modeTabActive: {
    backgroundColor: colors.backgroundSecondary,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 1,
  },
  modeTabText: { fontSize: 13, color: colors.textSecondary },
  modeTabTextActive: { fontWeight: '600', color: colors.textPrimary },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  dayCircleActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dayText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  dayTextActive: { color: colors.white },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
  },
  switchLabel: { fontSize: 15, color: colors.textPrimary },
  reminderNote: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.textSecondary,
    marginTop: 6,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
    marginBottom: 16,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  cancelBtnText: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  saveBtn: {
    flex: 1.4,
    paddingVertical: 14,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  saveBtnText: { fontSize: 15, fontWeight: '600', color: colors.white },
});
