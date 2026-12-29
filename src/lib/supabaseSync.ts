import {
  AppSettings,
  AppState,
  DoseRecord,
  DoseStatus,
  Medication,
  MedicationForm,
  Patient,
  Schedule,
  ScheduleType,
} from '../types';
import { DEFAULT_SETTINGS } from '../data/initialData';
import { supabase } from './supabase';

interface PatientRow {
  id: string;
  name: string;
  initials: string;
  relation: Patient['relation'];
  is_active: boolean;
  created_at: string;
}

interface MedicationRow {
  id: string;
  patient_id: string;
  name: string;
  strength: string;
  form: string;
  dose_amount: number;
  dose_unit: string;
  quantity_remaining: number | null;
  instructions: string | null;
  created_at: string;
  updated_at: string;
}

interface ScheduleRow {
  id: string;
  medication_id: string;
  patient_id: string;
  type: string;
  start_date: string;
  end_date: string | null;
  interval_hours: number | null;
  start_time: string | null;
  specific_times: string[] | null;
  days_of_week: number[] | null;
  reminders_enabled: boolean;
  heads_up_minutes: number;
  created_at: string;
}

interface DoseRecordRow {
  id: string;
  medication_id: string;
  schedule_id: string;
  patient_id: string;
  planned_time: string;
  actual_time: string | null;
  status: string;
  given_by: string | null;
  notes: string | null;
  time_corrected: boolean;
  original_time: string | null;
}

interface SettingsRow {
  user_id: string;
  theme: string;
  time_format: string;
  notifications_enabled: boolean;
  sound_enabled: boolean;
  active_patient_id: string | null;
  updated_at: string;
}

export interface RemoteStateResult {
  exists: boolean;
  state: AppState;
}

function emptyState(): AppState {
  return {
    patients: [],
    medications: [],
    schedules: [],
    doseRecords: [],
    settings: { ...DEFAULT_SETTINGS },
    activePatientId: null,
  };
}

export async function fetchRemoteState(userId: string): Promise<RemoteStateResult> {
  const [patientsRes, medsRes, schedulesRes, dosesRes, settingsRes] = await Promise.all([
    supabase.from('patients').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    supabase.from('medications').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    supabase.from('schedules').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    supabase.from('dose_records').select('*').eq('user_id', userId).order('planned_time', { ascending: true }),
    supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle(),
  ]);

  for (const result of [patientsRes, medsRes, schedulesRes, dosesRes, settingsRes]) {
    if (result.error) throw new Error(result.error.message);
  }

  const patientRows = (patientsRes.data ?? []) as unknown as PatientRow[];
  const medRows = (medsRes.data ?? []) as unknown as MedicationRow[];
  const scheduleRows = (schedulesRes.data ?? []) as unknown as ScheduleRow[];
  const doseRows = (dosesRes.data ?? []) as unknown as DoseRecordRow[];
  const settingsRow = (settingsRes.data ?? null) as unknown as SettingsRow | null;

  const exists =
    settingsRow !== null ||
    patientRows.length > 0 ||
    medRows.length > 0 ||
    scheduleRows.length > 0 ||
    doseRows.length > 0;

  if (!exists) {
    return { exists: false, state: emptyState() };
  }

  const patients: Patient[] = patientRows.map((row) => ({
    id: row.id,
    name: row.name,
    initials: row.initials,
    relation: row.relation,
    isActive: row.is_active,
    createdAt: row.created_at,
  }));

  const medications: Medication[] = medRows.map((row) => ({
    id: row.id,
    patientId: row.patient_id,
    name: row.name,
    strength: row.strength,
    form: row.form as MedicationForm,
    doseAmount: Number(row.dose_amount),
    doseUnit: row.dose_unit,
    quantityRemaining: row.quantity_remaining === null ? undefined : Number(row.quantity_remaining),
    instructions: row.instructions ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));

  const schedules: Schedule[] = scheduleRows.map((row) => ({
    id: row.id,
    medicationId: row.medication_id,
    patientId: row.patient_id,
    type: row.type as ScheduleType,
    startDate: row.start_date,
    endDate: row.end_date ?? undefined,
    intervalHours: row.interval_hours === null ? undefined : Number(row.interval_hours),
    startTime: row.start_time ?? undefined,
    specificTimes: row.specific_times ?? [],
    daysOfWeek: row.days_of_week ?? [],
    remindersEnabled: row.reminders_enabled,
    headsUpMinutes: Number(row.heads_up_minutes),
    createdAt: row.created_at,
  }));

  const doseRecords: DoseRecord[] = doseRows.map((row) => ({
    id: row.id,
    medicationId: row.medication_id,
    scheduleId: row.schedule_id,
    patientId: row.patient_id,
    plannedTime: row.planned_time,
    actualTime: row.actual_time ?? undefined,
    status: row.status as DoseStatus,
    givenBy: row.given_by ?? undefined,
    notes: row.notes ?? undefined,
    timeCorrected: row.time_corrected,
    originalTime: row.original_time ?? undefined,
  }));

  const settings: AppSettings = settingsRow
    ? {
        theme: settingsRow.theme === 'dark' ? 'dark' : 'light',
        timeFormat: settingsRow.time_format === '24h' ? '24h' : '12h',
        notificationsEnabled: Boolean(settingsRow.notifications_enabled),
        soundEnabled: Boolean(settingsRow.sound_enabled),
      }
    : { ...DEFAULT_SETTINGS };

  const preferredActiveId =
    settingsRow?.active_patient_id ?? patients.find((patient) => patient.isActive)?.id ?? null;
  const activePatientId =
    preferredActiveId && patients.some((patient) => patient.id === preferredActiveId)
      ? preferredActiveId
      : patients[0]?.id ?? null;

  return {
    exists: true,
    state: {
      patients: patients.map((patient) => ({
        ...patient,
        isActive: patient.id === activePatientId,
      })),
      medications,
      schedules,
      doseRecords,
      settings,
      activePatientId,
    },
  };
}

export async function pushRemoteState(state: AppState): Promise<void> {
  const { error } = await supabase.rpc('sync_dosecare_state', { payload: state });
  if (error) throw new Error(error.message);
}
