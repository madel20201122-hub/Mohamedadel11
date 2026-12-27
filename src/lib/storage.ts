import {
  AppSettings,
  DayPrayerLog,
  FardPrayerId,
  PrayerId,
  PrayerStatus,
  QadaCounts,
} from '../types/prayer';
import { FARD_PRAYERS, formatDateKey } from './prayerEngine';

const KEYS = {
  settings: 'salati_settings_v1',
  logs: 'salati_prayer_logs_v1',
  qada: 'salati_qada_counts_v1',
  tasbihTotal: 'salati_tasbih_total_v1',
  tasbihDaily: 'salati_tasbih_daily_v1',
  adhkarProgress: 'salati_adhkar_progress_v1',
  firedAlerts: 'salati_fired_alerts_v1',
};

export const EMPTY_DAY_LOG: DayPrayerLog = {
  fajr: 'none',
  dhuhr: 'none',
  asr: 'none',
  maghrib: 'none',
  isha: 'none',
};

export const DEFAULT_QADA: QadaCounts = {
  fajr: 0,
  dhuhr: 0,
  asr: 0,
  maghrib: 0,
  isha: 0,
};

function defaultPref(enabled: boolean) {
  return {
    enabled,
    preAlertMinutes: enabled ? 10 : 0,
    postReminderMinutes: 0,
    offsetMinutes: 0,
  };
}

export const DEFAULT_SETTINGS: AppSettings = {
  locationName: 'مكة المكرمة',
  countryName: 'المملكة العربية السعودية',
  lat: 21.4225,
  lng: 39.8262,
  isGps: false,
  method: 'UmmAlQura',
  madhhab: 'shafi',
  hijriOffset: 0,
  use24Hour: false,
  theme: 'light',
  adhanSound: 'qatami',
  fajrAdhanSound: 'tobar',
  adhanVolume: 0.9,
  customAdhanName: '',
  notificationsEnabled: true,
  tasbihSound: true,
  tasbihTarget: 33,
  prayerPrefs: {
    fajr: defaultPref(true),
    sunrise: defaultPref(false),
    dhuhr: defaultPref(true),
    asr: defaultPref(true),
    maghrib: defaultPref(true),
    isha: defaultPref(true),
  },
};

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable
  }
}

export function loadSettings(): AppSettings {
  const saved = safeRead<Partial<AppSettings>>(KEYS.settings, {});
  const mergedPrefs = { ...DEFAULT_SETTINGS.prayerPrefs };
  if (saved.prayerPrefs) {
    (['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as PrayerId[]).forEach((id) => {
      if (saved.prayerPrefs?.[id]) {
        mergedPrefs[id] = { ...DEFAULT_SETTINGS.prayerPrefs[id], ...saved.prayerPrefs[id] };
      }
    });
  }
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    prayerPrefs: mergedPrefs,
  };
}

export function saveSettings(settings: AppSettings) {
  safeWrite(KEYS.settings, settings);
}

export function loadLogs(): Record<string, DayPrayerLog> {
  return safeRead<Record<string, DayPrayerLog>>(KEYS.logs, {});
}

export function saveLogs(logs: Record<string, DayPrayerLog>) {
  safeWrite(KEYS.logs, logs);
}

export function loadQada(): QadaCounts {
  return { ...DEFAULT_QADA, ...safeRead<Partial<QadaCounts>>(KEYS.qada, {}) };
}

export function saveQada(qada: QadaCounts) {
  safeWrite(KEYS.qada, qada);
}

export function loadTasbihState(): { total: number; dailyDate: string; dailyCount: number } {
  const today = formatDateKey(new Date());
  const total = safeRead<number>(KEYS.tasbihTotal, 0);
  const daily = safeRead<{ date: string; count: number }>(KEYS.tasbihDaily, { date: today, count: 0 });
  if (daily.date !== today) {
    return { total, dailyDate: today, dailyCount: 0 };
  }
  return { total, dailyDate: daily.date, dailyCount: daily.count };
}

export function saveTasbihState(total: number, dailyCount: number) {
  const today = formatDateKey(new Date());
  safeWrite(KEYS.tasbihTotal, total);
  safeWrite(KEYS.tasbihDaily, { date: today, count: dailyCount });
}

export function loadAdhkarProgress(): Record<string, number> {
  const today = formatDateKey(new Date());
  const saved = safeRead<{ date: string; counts: Record<string, number> }>(KEYS.adhkarProgress, {
    date: today,
    counts: {},
  });
  if (saved.date !== today) return {};
  return saved.counts || {};
}

export function saveAdhkarProgress(counts: Record<string, number>) {
  const today = formatDateKey(new Date());
  safeWrite(KEYS.adhkarProgress, { date: today, counts });
}

export function loadFiredAlerts(): string[] {
  const today = formatDateKey(new Date());
  const saved = safeRead<{ date: string; ids: string[] }>(KEYS.firedAlerts, { date: today, ids: [] });
  if (saved.date !== today) return [];
  return saved.ids || [];
}

export function saveFiredAlerts(ids: string[]) {
  const today = formatDateKey(new Date());
  safeWrite(KEYS.firedAlerts, { date: today, ids });
}

export function isCompletedStatus(status: PrayerStatus | undefined): boolean {
  return status === 'on_time' || status === 'jamaah' || status === 'late';
}

export function getDayCompletionCount(log: DayPrayerLog | undefined): number {
  if (!log) return 0;
  return FARD_PRAYERS.reduce((acc, p) => acc + (isCompletedStatus(log[p]) ? 1 : 0), 0);
}

export function getStreakDays(logs: Record<string, DayPrayerLog>, referenceDate = new Date()): number {
  let streak = 0;
  const cursor = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate(), 12);

  // If today is already complete, count it; otherwise start checking from yesterday
  const todayKey = formatDateKey(cursor);
  if (getDayCompletionCount(logs[todayKey]) === 5) {
    streak++;
  }
  cursor.setDate(cursor.getDate() - 1);

  for (let i = 0; i < 365; i++) {
    const key = formatDateKey(cursor);
    if (getDayCompletionCount(logs[key]) === 5) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function getStatusLabel(status: PrayerStatus): string {
  switch (status) {
    case 'jamaah':
      return 'جماعة';
    case 'on_time':
      return 'في وقتها';
    case 'late':
      return 'قضاء';
    case 'missed':
      return 'فاتت';
    default:
      return 'لم تُسجّل';
  }
}

export function getNextStatus(status: PrayerStatus): PrayerStatus {
  // Fast one-tap cycle: none -> on_time -> jamaah -> late -> missed -> none
  const order: PrayerStatus[] = ['none', 'on_time', 'jamaah', 'late', 'missed'];
  const idx = order.indexOf(status);
  return order[(idx + 1) % order.length];
}
