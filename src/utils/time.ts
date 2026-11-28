import { format, parseISO, differenceInMinutes, isToday, isSameDay } from 'date-fns';
import { AppSettings } from '../types';

export function getNow(settings: AppSettings): Date {
  return new Date();
}

export function formatTime(iso: string | Date, settings: AppSettings): string {
  const d = typeof iso === 'string' ? parseISO(iso) : iso;
  if (settings.timeFormat === '24h') {
    return format(d, 'HH:mm');
  }
  return format(d, 'h:mm a');
}

export function formatDate(iso: string | Date): string {
  const d = typeof iso === 'string' ? parseISO(iso) : iso;
  return format(d, 'MMM d, yyyy');
}

export function formatDateLong(iso: string | Date): string {
  const d = typeof iso === 'string' ? parseISO(iso) : iso;
  return format(d, 'EEEE, MMMM d');
}


export function overdueMinutes(plannedIso: string, settings: AppSettings): number {
  const planned = parseISO(plannedIso);
  const now = getNow(settings);
  return Math.max(0, differenceInMinutes(now, planned));
}

export function greeting(settings: AppSettings): string {
  const hour = getNow(settings).getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function isSameDayAs(iso: string, settings: AppSettings): boolean {
  return isSameDay(parseISO(iso), getNow(settings));
}

export function dayLabel(settings: AppSettings): string {
  return format(getNow(settings), 'EEEE, MMMM').toUpperCase().slice(0, 15);
}
