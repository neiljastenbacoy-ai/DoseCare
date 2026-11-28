import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StatusBar,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { spacing, radius } from '../theme/colors';
import { formatTime, getNow } from '../utils/time';
import { format } from 'date-fns';
import { formatLocalDate } from '../utils/scheduling';

export function HistoryScreen() {
  const { state, activePatient, medicationsForActive, themeColors: colors } = useApp();
  const styles = createStyles(colors);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'taken' | 'skipped'>('all');
  const [dayOffset, setDayOffset] = useState(0);
  const now = getNow(state.settings);
  const selectedDate = new Date(now);
  selectedDate.setDate(selectedDate.getDate() + dayOffset);
  const selectedDateKey = formatLocalDate(selectedDate);
  const dayLabel = format(selectedDate, 'EEEE, MMMM d, yyyy');

  const records = useMemo(() => {
    let list = state.doseRecords
      .filter((d) => d.patientId === state.activePatientId)
      .filter((d) => formatLocalDate(new Date(d.actualTime || d.plannedTime)) === selectedDateKey)
      .filter((d) => statusFilter === 'all' || d.status === statusFilter)
      .sort((a, b) => (b.actualTime || b.plannedTime).localeCompare(a.actualTime || a.plannedTime));

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((d) => {
        const med = medicationsForActive.find((m) => m.id === d.medicationId);
        return med?.name.toLowerCase().includes(q);
      });
    }
    return list;
  }, [state.doseRecords, state.activePatientId, search, medicationsForActive, statusFilter, selectedDateKey]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle={state.settings.theme === 'dark' ? 'light-content' : 'dark-content'} />
      <View style={styles.header}>
        <View>
          <Text style={styles.label}>DOSE RECORDS</Text>
          <Text style={styles.title}>{activePatient?.name || 'Patient'}'s doses</Text>
        </View>
        <TouchableOpacity
          style={styles.exportBtn}
          accessibilityRole="button"
          accessibilityLabel="Share dose history"
          onPress={async () => {
            const lines = records.map((record) => {
              const med = medicationsForActive.find((item) => item.id === record.medicationId);
              return `${formatTime(record.actualTime || record.plannedTime, state.settings)} — ${med?.name || 'Medication'} — ${record.status}`;
            });
            await Share.share({
              title: 'DoseCare medication history',
              message: `DoseCare history\n${dayLabel}\n\n${lines.join('\n') || 'No records'}`,
            });
          }}
        >
          <Ionicons name="share-outline" size={22} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={colors.textMuted} style={styles.searchIcon} />
        <TextInput
          style={styles.search}
          placeholder="Search medicines"
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <View style={styles.filters}>
        <TouchableOpacity
          style={[styles.chip, statusFilter === 'all' && styles.chipActive]}
          onPress={() => setStatusFilter('all')}
        >
          <Text style={statusFilter === 'all' ? styles.chipTextActive : styles.chipText}>All</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.chip, statusFilter === 'taken' && styles.chipActive]}
          onPress={() => setStatusFilter('taken')}
        >
          <Text style={statusFilter === 'taken' ? styles.chipTextActive : styles.chipText}>Taken</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.chip, statusFilter === 'skipped' && styles.chipActive]}
          onPress={() => setStatusFilter('skipped')}
        >
          <Text style={statusFilter === 'skipped' ? styles.chipTextActive : styles.chipText}>Skipped</Text>
        </TouchableOpacity>
        <View style={styles.dateNav}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Previous day"
            onPress={() => setDayOffset((value) => value - 1)}
            style={styles.dateNavButton}
          >
            <Ionicons name="chevron-back" size={17} color={colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Return to today"
            onPress={() => setDayOffset(0)}
            style={styles.dateChip}
          >
            <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} />
            <Text style={styles.dateChipText}>
              {dayOffset === 0 ? 'Today' : format(selectedDate, 'dd/MM/yyyy')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Next day"
            onPress={() => setDayOffset((value) => value + 1)}
            style={styles.dateNavButton}
          >
            <Ionicons name="chevron-forward" size={17} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.dayHeader}>
          <Text style={styles.dayTitle}>{dayLabel}</Text>
          <Text style={styles.dayCount}>
            {records.length} {records.length === 1 ? 'record' : 'records'}
          </Text>
        </View>

        {records.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={36} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>
              {search.trim() || statusFilter !== 'all'
                ? 'No matching records'
                : 'No dose records for this day'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {search.trim() || statusFilter !== 'all'
                ? 'Try changing your search or status filter.'
                : 'Dose activity will appear here.'}
            </Text>
          </View>
        ) : records.map((rec) => {
          const med = medicationsForActive.find((m) => m.id === rec.medicationId);
          if (!med) return null;
          const recordColor = {
            taken: colors.taken,
            skipped: colors.skipped,
            missed: colors.missed,
            overdue: colors.overdue,
            due_soon: colors.dueSoon,
            pending: colors.textMuted,
          }[rec.status];
          const recordIcon: keyof typeof Ionicons.glyphMap =
            rec.status === 'taken'
              ? 'checkmark'
              : rec.status === 'skipped'
                ? 'close'
                : 'time-outline';
          return (
            <View key={rec.id} style={styles.row}>
              <Text style={styles.rowTime}>
                {formatTime(rec.actualTime || rec.plannedTime, state.settings)}
              </Text>
              <View style={[styles.check, { backgroundColor: recordColor }]}>
                <Ionicons name={recordIcon} size={14} color={colors.white} />
              </View>
              <View style={styles.rowBody}>
                <Text style={styles.rowName}>{med.name}</Text>
                <Text style={styles.rowMeta}>
                  {med.strength ? `${med.strength} · ` : ''}
                  {rec.status.toUpperCase()}
                  {rec.givenBy ? ` · by ${rec.givenBy}` : ''}
                </Text>
                {rec.timeCorrected && (
                  <Text style={styles.corrected}>
                    Time corrected from {rec.originalTime ? formatTime(rec.originalTime, state.settings) : '—'}
                  </Text>
                )}
              </View>
            </View>
          );
        })}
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
    alignItems: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingTop: 8,
    marginBottom: 12,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    letterSpacing: 0.8,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 2,
  },
  exportBtn: { padding: 8 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    marginHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  searchIcon: { marginLeft: 12 },
  search: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    fontSize: 15,
    color: colors.textPrimary,
  },
  filters: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    gap: 8,
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.card,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.backgroundSecondary,
    borderColor: colors.primary,
  },
  chipText: { fontSize: 13, color: colors.textSecondary },
  chipTextActive: { fontSize: 13, fontWeight: '600', color: colors.textPrimary },
  dateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.card,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dateChipText: { fontSize: 13, color: colors.textSecondary },
  dateNav: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dateNavButton: {
    width: 32,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { paddingHorizontal: spacing.md },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  dayTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  dayCount: {
    fontSize: 13,
    color: colors.textMuted,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  rowTime: {
    width: 64,
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    marginTop: 2,
  },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    marginTop: 1,
  },
  rowBody: { flex: 1 },
  rowName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  rowMeta: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  corrected: {
    fontSize: 11,
    color: colors.overdue,
    marginTop: 4,
  },
  empty: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: 40,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  emptySubtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
});
