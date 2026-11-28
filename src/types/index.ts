export type MedicationForm = 'tablet' | 'capsule' | 'liquid' | 'drops' | 'injection' | 'cream' | 'inhaler' | 'other';

export type DoseStatus = 'pending' | 'taken' | 'skipped' | 'missed' | 'overdue' | 'due_soon';

export type ScheduleType = 'interval' | 'specific';

export interface Patient {
  id: string;
  name: string;
  initials: string;
  relation: 'Me' | 'Family' | 'Other';
  isActive: boolean;
  createdAt: string;
}

export interface Medication {
  id: string;
  patientId: string;
  name: string;
  strength: string;
  form: MedicationForm;
  doseAmount: number;
  doseUnit: string;
  quantityRemaining?: number;
  instructions?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Schedule {
  id: string;
  medicationId: string;
  patientId: string;
  type: ScheduleType;
  startDate: string; // ISO date
  endDate?: string;
  // interval mode
  intervalHours?: number;
  startTime?: string; // "HH:mm" for interval mode
  // specific times mode
  specificTimes?: string[]; // "HH:mm"
  // days of week (0=Sun ... 6=Sat) or letters
  daysOfWeek: number[]; // 0-6
  remindersEnabled: boolean;
  headsUpMinutes: number;
  createdAt: string;
}

export interface DoseRecord {
  id: string;
  medicationId: string;
  scheduleId: string;
  patientId: string;
  plannedTime: string; // ISO
  actualTime?: string;
  status: DoseStatus;
  givenBy?: string;
  notes?: string;
  timeCorrected?: boolean;
  originalTime?: string;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  timeFormat: '12h' | '24h';
  notificationsEnabled: boolean;
  soundEnabled: boolean;
}

export interface AppState {
  patients: Patient[];
  medications: Medication[];
  schedules: Schedule[];
  doseRecords: DoseRecord[];
  settings: AppSettings;
  activePatientId: string | null;
}
