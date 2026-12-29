import React, { createContext, useContext, useEffect, useReducer, useCallback, useRef, useState } from 'react';
import { AppState as NativeAppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AppState,
  Patient,
  Medication,
  Schedule,
  DoseRecord,
  AppSettings,
  DoseStatus,
} from '../types';
import {
  INITIAL_PATIENTS,
  INITIAL_MEDICATIONS,
  INITIAL_SCHEDULES,
  INITIAL_DOSE_RECORDS,
  DEFAULT_SETTINGS,
} from '../data/initialData';
import { getNow } from '../utils/time';
import { getThemeColors, AppColors } from '../theme/colors';
import { createId } from '../utils/id';
import {
  dateAtTime,
  formatLocalDate,
  getScheduleTimes,
  parseLocalDate,
  scheduleAppliesOnDate,
} from '../utils/scheduling';
import { refreshDoseNotifications } from '../utils/doseNotifications';
import { supabase } from '../lib/supabase';
import { fetchRemoteState, pushRemoteState } from '../lib/supabaseSync';
import { getCurrentProfile } from '../utils/auth';

const STORAGE_KEY = '@dosecare_state_v2';

export type SyncStatus = 'signed_out' | 'loading' | 'syncing' | 'synced' | 'error';

type Action =
  | { type: 'HYDRATE'; payload: AppState }
  | { type: 'RESET' }
  | { type: 'SET_ACTIVE_PATIENT'; id: string }
  | { type: 'SYNC_ACCOUNT_PROFILE'; name: string }
  | { type: 'ADD_PATIENT'; patient: Omit<Patient, 'id' | 'createdAt'> }
  | { type: 'UPDATE_PATIENT'; id: string; updates: Partial<Patient> }
  | { type: 'DELETE_PATIENT'; id: string }
  | { type: 'ADD_MEDICATION'; med: Omit<Medication, 'id' | 'createdAt' | 'updatedAt'> }
  | { type: 'UPDATE_MEDICATION'; id: string; updates: Partial<Medication> }
  | { type: 'DELETE_MEDICATION'; id: string }
  | { type: 'ADD_SCHEDULE'; schedule: Omit<Schedule, 'id' | 'createdAt'> }
  | { type: 'UPDATE_SCHEDULE'; id: string; updates: Partial<Schedule> }
  | { type: 'DELETE_SCHEDULE'; id: string }
  | { type: 'GIVE_DOSE'; doseId: string; givenBy?: string }
  | { type: 'SKIP_DOSE'; doseId: string }
  | { type: 'ADD_DOSE_RECORD'; record: Omit<DoseRecord, 'id'> }
  | { type: 'UPDATE_SETTINGS'; updates: Partial<AppSettings> };

const initialState: AppState = {
  patients: INITIAL_PATIENTS,
  medications: INITIAL_MEDICATIONS,
  schedules: INITIAL_SCHEDULES,
  doseRecords: INITIAL_DOSE_RECORDS,
  settings: DEFAULT_SETTINGS,
  activePatientId: null,
};

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'HYDRATE':
      return action.payload;

    case 'RESET':
      return {
        patients: [],
        medications: [],
        schedules: [],
        doseRecords: [],
        settings: { ...DEFAULT_SETTINGS },
        activePatientId: null,
      };

    case 'SET_ACTIVE_PATIENT':
      return {
        ...state,
        patients: state.patients.map((p) => ({
          ...p,
          isActive: p.id === action.id,
        })),
        activePatientId: action.id,
      };

    case 'SYNC_ACCOUNT_PROFILE': {
      const name = action.name.trim();
      const initials = name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join('');
      const accountPatient = state.patients.find((patient) => patient.relation === 'Me');

      if (accountPatient) {
        return {
          ...state,
          patients: state.patients.map((patient) => ({
            ...patient,
            ...(patient.id === accountPatient.id ? { name, initials } : {}),
            isActive: patient.id === accountPatient.id,
          })),
          activePatientId: accountPatient.id,
        };
      }

      const patient: Patient = {
        id: createId(),
        name,
        initials,
        relation: 'Me',
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      return {
        ...state,
        patients: [...state.patients.map((item) => ({ ...item, isActive: false })), patient],
        activePatientId: patient.id,
      };
    }

    case 'ADD_PATIENT': {
      const patient: Patient = {
        ...action.patient,
        id: createId(),
        createdAt: new Date().toISOString(),
      };
      return { ...state, patients: [...state.patients, patient] };
    }

    case 'UPDATE_PATIENT':
      return {
        ...state,
        patients: state.patients.map((p) =>
          p.id === action.id ? { ...p, ...action.updates } : p
        ),
      };

    case 'DELETE_PATIENT': {
      const remainingPatients = state.patients.filter((patient) => patient.id !== action.id);
      const activePatientId = state.activePatientId === action.id
          ? remainingPatients[0]?.id ?? null
          : state.activePatientId;
      return {
        ...state,
        patients: remainingPatients.map((patient) => ({
          ...patient,
          isActive: patient.id === activePatientId,
        })),
        medications: state.medications.filter((m) => m.patientId !== action.id),
        schedules: state.schedules.filter((s) => s.patientId !== action.id),
        doseRecords: state.doseRecords.filter((d) => d.patientId !== action.id),
        activePatientId,
      };
    }

    case 'ADD_MEDICATION': {
      const now = new Date().toISOString();
      const med: Medication = {
        ...action.med,
        id: createId(),
        createdAt: now,
        updatedAt: now,
      };
      return { ...state, medications: [...state.medications, med] };
    }

    case 'UPDATE_MEDICATION':
      return {
        ...state,
        medications: state.medications.map((m) =>
          m.id === action.id
            ? { ...m, ...action.updates, updatedAt: new Date().toISOString() }
            : m
        ),
      };

    case 'DELETE_MEDICATION':
      return {
        ...state,
        medications: state.medications.filter((m) => m.id !== action.id),
        schedules: state.schedules.filter((s) => s.medicationId !== action.id),
        doseRecords: state.doseRecords.filter((d) => d.medicationId !== action.id),
      };

    case 'ADD_SCHEDULE': {
      const schedule: Schedule = {
        ...action.schedule,
        id: createId(),
        createdAt: new Date().toISOString(),
      };
      return { ...state, schedules: [...state.schedules, schedule] };
    }

    case 'UPDATE_SCHEDULE':
      return {
        ...state,
        schedules: state.schedules.map((s) =>
          s.id === action.id ? { ...s, ...action.updates } : s
        ),
      };

    case 'DELETE_SCHEDULE':
      return {
        ...state,
        schedules: state.schedules.filter((s) => s.id !== action.id),
      };

    case 'GIVE_DOSE': {
      const now = getNow(state.settings).toISOString();
      return {
        ...state,
        doseRecords: state.doseRecords.map((d) =>
          d.id === action.doseId
            ? {
                ...d,
                status: 'taken' as DoseStatus,
                actualTime: now,
                givenBy: action.givenBy,
              }
            : d
        ),
      };
    }

    case 'SKIP_DOSE':
      return {
        ...state,
        doseRecords: state.doseRecords.map((d) =>
          d.id === action.doseId ? { ...d, status: 'skipped' as DoseStatus } : d
        ),
      };

    case 'ADD_DOSE_RECORD': {
      const record: DoseRecord = { ...action.record, id: createId() };
      return { ...state, doseRecords: [...state.doseRecords, record] };
    }

    case 'UPDATE_SETTINGS':
      return {
        ...state,
        settings: { ...state.settings, ...action.updates },
      };

    default:
      return state;
  }
}

interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  activePatient: Patient | null;
  medicationsForActive: Medication[];
  todayDoses: DoseRecord[];
  giveDose: (doseId: string, givenBy?: string) => void;
  skipDose: (doseId: string) => void;
  addMedication: (med: Omit<Medication, 'id' | 'createdAt' | 'updatedAt'>, schedule?: Omit<Schedule, 'id' | 'createdAt' | 'medicationId' | 'patientId'>) => void;
  setActivePatient: (id: string) => void;
  syncAccountProfile: (name: string) => void;
  updateSettings: (updates: Partial<AppSettings>) => void;
  themeColors: AppColors;
  syncStatus: SyncStatus;
  syncError: string | null;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [hydrated, setHydrated] = useState(false);
  const [scheduleDay, setScheduleDay] = useState(() => formatLocalDate(new Date()));
  const [userId, setUserId] = useState<string | null>(null);
  const [cloudReady, setCloudReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('signed_out');
  const [syncError, setSyncError] = useState<string | null>(null);
  const latestState = useRef(state);
  latestState.current = state;
  const lastSyncedRef = useRef('');

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as AppState;
          dispatch({
            type: 'HYDRATE',
            payload: {
              ...initialState,
              ...parsed,
              settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
            },
          });
        }
      } catch (e) {
        // Keep the clean initial state.
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, hydrated]);

  // Track the Supabase auth session (mirrors the signed-in user id).
  useEffect(() => {
    let active = true;
    getCurrentProfile()
      .then((profile) => {
        if (active) setUserId(profile?.id ?? null);
      })
      .catch(() => {});

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const nextId = session?.user?.id ?? null;
      setUserId((current) => (current === nextId ? current : nextId));
      if (event === 'SIGNED_OUT') {
        dispatch({ type: 'RESET' });
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Pull the signed-in user's data from Supabase. If the account is brand new,
  // seed the cloud with whatever is currently on the device instead.
  useEffect(() => {
    if (!hydrated) return;
    lastSyncedRef.current = '';

    if (!userId) {
      setCloudReady(false);
      setSyncStatus('signed_out');
      setSyncError(null);
      return;
    }

    let cancelled = false;
    setCloudReady(false);
    setSyncStatus('loading');
    setSyncError(null);

    (async () => {
      try {
        const remote = await fetchRemoteState(userId);
        if (cancelled) return;

        if (remote.exists) {
          lastSyncedRef.current = JSON.stringify(remote.state);
          dispatch({ type: 'HYDRATE', payload: remote.state });
        } else {
          const snapshot = latestState.current;
          await pushRemoteState(snapshot);
          if (cancelled) return;
          lastSyncedRef.current = JSON.stringify(snapshot);
        }

        setCloudReady(true);
        setSyncStatus('synced');
      } catch (error) {
        if (cancelled) return;
        console.error('Unable to sync with Supabase.', error);
        setSyncError(error instanceof Error ? error.message : 'Unable to reach Supabase.');
        setSyncStatus('error');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId, hydrated]);

  // Debounced push of local state changes to Supabase.
  useEffect(() => {
    if (!hydrated || !userId || !cloudReady) return;

    const snapshot = state;
    const serialized = JSON.stringify(snapshot);
    if (serialized === lastSyncedRef.current) return;

    setSyncStatus('syncing');
    const timer = setTimeout(async () => {
      try {
        await pushRemoteState(snapshot);
        lastSyncedRef.current = serialized;
        setSyncStatus('synced');
        setSyncError(null);
      } catch (error) {
        console.error('Unable to save data to Supabase.', error);
        setSyncError(error instanceof Error ? error.message : 'Unable to save to Supabase.');
        setSyncStatus('error');
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [state, hydrated, userId, cloudReady]);

  useEffect(() => {
    const timer = setInterval(() => {
      const currentDay = formatLocalDate(new Date());
      setScheduleDay((day) => (day === currentDay ? day : currentDay));
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const date = parseLocalDate(scheduleDay);
    if (!date) return;

    const now = new Date();
    state.schedules
      .filter((schedule) => scheduleAppliesOnDate(schedule, date))
      .forEach((schedule) => {
        getScheduleTimes(schedule).forEach((time) => {
          const planned = dateAtTime(date, time);
          const plannedTime = planned.toISOString();
          const alreadyExists = state.doseRecords.some(
            (record) =>
              record.scheduleId === schedule.id &&
              record.plannedTime === plannedTime
          );
          if (alreadyExists) return;

          const minutesUntilDose = (planned.getTime() - now.getTime()) / 60_000;
          const status: DoseStatus =
            minutesUntilDose < 0
              ? 'overdue'
              : schedule.remindersEnabled && minutesUntilDose <= schedule.headsUpMinutes
                ? 'due_soon'
                : 'pending';
          dispatch({
            type: 'ADD_DOSE_RECORD',
            record: {
              medicationId: schedule.medicationId,
              scheduleId: schedule.id,
              patientId: schedule.patientId,
              plannedTime,
              status,
            },
          });
        });
      });
  }, [hydrated, scheduleDay, state.schedules, state.doseRecords]);

  useEffect(() => {
    if (!hydrated) return;
    refreshDoseNotifications(state).catch((error: unknown) => {
      console.error('Unable to refresh dose notifications.', error);
    });
  }, [hydrated, state]);

  useEffect(() => {
    if (!hydrated) return;
    const subscription = NativeAppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active') return;
      refreshDoseNotifications(latestState.current).catch((error: unknown) => {
        console.error('Unable to refresh dose notifications.', error);
      });
    });
    return () => subscription.remove();
  }, [hydrated]);

  const activePatient =
    state.patients.find((p) => p.id === state.activePatientId) ?? null;

  const medicationsForActive = state.medications.filter(
    (m) => m.patientId === state.activePatientId
  );

  const todayDoses = state.doseRecords.filter(
    (d) => d.patientId === state.activePatientId
  );

  const giveDose = useCallback((doseId: string, givenBy?: string) => {
    dispatch({ type: 'GIVE_DOSE', doseId, givenBy });
  }, []);

  const skipDose = useCallback((doseId: string) => {
    dispatch({ type: 'SKIP_DOSE', doseId });
  }, []);

  const addMedication = useCallback(
    (
      med: Omit<Medication, 'id' | 'createdAt' | 'updatedAt'>,
      schedule?: Omit<Schedule, 'id' | 'createdAt' | 'medicationId' | 'patientId'>
    ) => {
      const medId = createId();
      const now = new Date().toISOString();
      const fullMed: Medication = {
        ...med,
        id: medId,
        createdAt: now,
        updatedAt: now,
      };
      dispatch({
        type: 'HYDRATE',
        payload: {
          ...state,
          medications: [...state.medications, fullMed],
          schedules: schedule
            ? [
                ...state.schedules,
                {
                  ...schedule,
                  id: createId(),
                  medicationId: medId,
                  patientId: med.patientId,
                  createdAt: now,
                },
              ]
            : state.schedules,
        },
      });
    },
    [state]
  );

  const setActivePatient = useCallback((id: string) => {
    dispatch({ type: 'SET_ACTIVE_PATIENT', id });
  }, []);

  const syncAccountProfile = useCallback((name: string) => {
    dispatch({ type: 'SYNC_ACCOUNT_PROFILE', name });
  }, []);

  const updateSettings = useCallback((updates: Partial<AppSettings>) => {
    dispatch({ type: 'UPDATE_SETTINGS', updates });
  }, []);

  if (!hydrated) {
    return null;
  }

  return (
    <AppContext.Provider
      value={{
        state,
        dispatch,
        activePatient,
        medicationsForActive,
        todayDoses,
        giveDose,
        skipDose,
        addMedication,
        setActivePatient,
        syncAccountProfile,
        updateSettings,
        themeColors: getThemeColors(state.settings.theme),
        syncStatus,
        syncError,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

export function useThemeColors(): AppColors {
  return useApp().themeColors;
}
