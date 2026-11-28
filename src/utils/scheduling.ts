import { Schedule } from '../types';

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;

  const [, yearText, monthText, dayText] = match;
  const date = new Date(Number(yearText), Number(monthText) - 1, Number(dayText));
  if (
    date.getFullYear() !== Number(yearText) ||
    date.getMonth() !== Number(monthText) - 1 ||
    date.getDate() !== Number(dayText)
  ) {
    return null;
  }
  return date;
}

export function scheduleAppliesOnDate(schedule: Schedule, date: Date): boolean {
  const dateKey = formatLocalDate(date);
  const startDate = normalizeDateKey(schedule.startDate);
  const endDate = schedule.endDate ? normalizeDateKey(schedule.endDate) : null;
  if (!startDate || (schedule.endDate && !endDate)) return false;
  return (
    startDate <= dateKey &&
    (!endDate || endDate >= dateKey) &&
    schedule.daysOfWeek.includes(date.getDay())
  );
}

function normalizeDateKey(value: string): string | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return parseLocalDate(value) ? value : null;
  }
  const legacyDate = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!legacyDate) return null;
  const [, day, month, year] = legacyDate;
  const date = parseLocalDate(`${year}-${month}-${day}`);
  return date ? formatLocalDate(date) : null;
}

export function getScheduleTimes(schedule: Schedule): string[] {
  if (schedule.type === 'specific') {
    return [...new Set((schedule.specificTimes ?? []).filter(isValidTime))].sort();
  }

  const intervalMinutes = (schedule.intervalHours ?? 0) * 60;
  if (intervalMinutes <= 0) return [];

  const startTime = schedule.startTime ?? '08:00';
  if (!isValidTime(startTime)) return [];
  const [hours, minutes] = startTime.split(':').map(Number);

  const firstMinute = hours * 60 + minutes;
  const times: string[] = [];
  for (let minute = firstMinute; minute < 24 * 60; minute += intervalMinutes) {
    times.push(
      `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`
    );
  }
  return times;
}

function isValidTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function dateAtTime(date: Date, time: string): Date {
  const [hours, minutes] = time.split(':').map(Number);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hours, minutes);
}
