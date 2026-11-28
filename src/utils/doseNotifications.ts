import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AppState as DoseCareState, Schedule } from '../types';
import {
  dateAtTime,
  getScheduleTimes,
  scheduleAppliesOnDate,
} from './scheduling';

const MAX_SCHEDULED_DOSES = 60;
const LOOKAHEAD_DAYS = 366;
const NOTIFICATION_MARKER = 'doseCareNotification';
const VIBRATION_PATTERN = [0, 250, 250, 250];

let refreshQueue: Promise<void> = Promise.resolve();

export async function getDoseNotificationPermissionStatus(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const permissions = await Notifications.getPermissionsAsync();
  return permissions.granted;
}

export async function requestDoseNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  const currentPermissions = await Notifications.getPermissionsAsync();
  if (currentPermissions.granted) return true;

  const requestedPermissions = await Notifications.requestPermissionsAsync();
  return requestedPermissions.granted;
}

export function refreshDoseNotifications(state: DoseCareState): Promise<number> {
  const refresh = refreshQueue.then(() => syncDoseNotifications(state));
  refreshQueue = refresh.then(
    () => undefined,
    () => undefined
  );
  return refresh;
}

async function syncDoseNotifications(state: DoseCareState): Promise<number> {
  if (Platform.OS === 'web') return 0;

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((notification) => notification.content.data?.[NOTIFICATION_MARKER] === true)
      .map((notification) =>
        Notifications.cancelScheduledNotificationAsync(notification.identifier)
      )
  );

  if (!state.settings.notificationsEnabled) return 0;

  const permissions = await Notifications.getPermissionsAsync();
  if (!permissions.granted) return 0;

  const medications = new Map(state.medications.map((medication) => [medication.id, medication]));
  const schedules = state.schedules
    .filter((schedule) => schedule.remindersEnabled && medications.has(schedule.medicationId))
    .map((schedule) => ({ schedule, times: getScheduleTimes(schedule) }))
    .filter(({ times }) => times.length > 0);
  const existingRecords = new Map(
    state.doseRecords.map((record) => [`${record.scheduleId}:${record.plannedTime}`, record.status])
  );
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const upcoming: Array<{ schedule: Schedule; medicationName: string; planned: Date }> = [];

  for (let dayOffset = 0; dayOffset < LOOKAHEAD_DAYS; dayOffset += 1) {
    const date = new Date(today);
    date.setDate(today.getDate() + dayOffset);

    schedules.forEach(({ schedule, times }) => {
      if (!scheduleAppliesOnDate(schedule, date)) return;
      const medication = medications.get(schedule.medicationId);
      if (!medication) return;

      times.forEach((time) => {
        const planned = dateAtTime(date, time);
        if (planned <= now) return;

        const status = existingRecords.get(`${schedule.id}:${planned.toISOString()}`);
        if (status === 'taken' || status === 'skipped' || status === 'missed') return;

        upcoming.push({ schedule, medicationName: medication.name, planned });
      });
    });

    if (upcoming.length >= MAX_SCHEDULED_DOSES) break;
  }

  upcoming.sort((left, right) => left.planned.getTime() - right.planned.getTime());
  const toSchedule = upcoming.slice(0, MAX_SCHEDULED_DOSES);

  for (const dose of toSchedule) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'DoseCare medication reminder',
        body: `It is time for ${dose.medicationName}.`,
        data: {
          [NOTIFICATION_MARKER]: true,
          scheduleId: dose.schedule.id,
          medicationId: dose.schedule.medicationId,
          plannedTime: dose.planned.toISOString(),
        },
        sound: Platform.OS === 'ios'
          ? state.settings.soundEnabled ? 'default' : false
          : 'default',
        vibrate: Platform.OS === 'android' ? VIBRATION_PATTERN : undefined,
        priority: Notifications.AndroidNotificationPriority.HIGH,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: dose.planned,
      },
    });
  }

  return toSchedule.length;
}
