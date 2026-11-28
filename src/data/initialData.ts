import { AppSettings, Patient, Medication, Schedule, DoseRecord } from '../types';

export const INITIAL_PATIENTS: Patient[] = [];
export const INITIAL_MEDICATIONS: Medication[] = [];
export const INITIAL_SCHEDULES: Schedule[] = [];
export const INITIAL_DOSE_RECORDS: DoseRecord[] = [];

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  timeFormat: '12h',
  notificationsEnabled: false,
  soundEnabled: true,
};
