import {
  CalculationMethod,
  Coordinates,
  Madhab,
  PrayerTimes,
  Qibla,
  SunnahTimes,
} from 'adhan';
import {
  AppSettings,
  CalculationMethodId,
  ComputedPrayerItem,
  DayPrayerSchedule,
  FardPrayerId,
  PrayerId,
} from '../types/prayer';

const KAABA_LAT = 21.422487;
const KAABA_LNG = 39.826206;

export const PRAYER_META: Record<
  PrayerId,
  { name: string; shortNote: string; isFard: boolean }
> = {
  fajr: { name: 'الفجر', shortNote: 'ركعتان فرض · سنة قبلية ركعتان', isFard: true },
  sunrise: { name: 'الشروق', shortNote: 'نهاية وقت صلاة الفجر', isFard: false },
  dhuhr: { name: 'الظهر', shortNote: '4 ركعات فرض · 4 قبلية و2 بعدية', isFard: true },
  asr: { name: 'العصر', shortNote: '4 ركعات فرض', isFard: true },
  maghrib: { name: 'المغرب', shortNote: '3 ركعات فرض · ركعتان بعدية', isFard: true },
  isha: { name: 'العشاء', shortNote: '4 ركعات فرض · ركعتان بعدية والوتر', isFard: true },
};

export const FARD_PRAYERS: FardPrayerId[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export function getCalculationParams(method: CalculationMethodId, madhhab: 'shafi' | 'hanafi') {
  let params;
  switch (method) {
    case 'UmmAlQura':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'Egyptian':
      params = CalculationMethod.Egyptian();
      break;
    case 'MuslimWorldLeague':
      params = CalculationMethod.MuslimWorldLeague();
      break;
    case 'Dubai':
      params = CalculationMethod.Dubai();
      break;
    case 'Kuwait':
      params = CalculationMethod.Kuwait();
      break;
    case 'Qatar':
      params = CalculationMethod.Qatar();
      break;
    case 'Turkey':
      params = CalculationMethod.Turkey();
      break;
    case 'Karachi':
      params = CalculationMethod.Karachi();
      break;
    case 'NorthAmerica':
      params = CalculationMethod.NorthAmerica();
      break;
    default:
      params = CalculationMethod.UmmAlQura();
  }
  params.madhab = madhhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  return params;
}

function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60000);
}

export function haversineDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function computeDaySchedule(date: Date, settings: AppSettings): DayPrayerSchedule {
  const coords = new Coordinates(settings.lat, settings.lng);
  const params = getCalculationParams(settings.method, settings.madhhab);
  const pt = new PrayerTimes(coords, date, params);
  const sunnah = new SunnahTimes(pt);

  const ids: PrayerId[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const prayers: ComputedPrayerItem[] = ids.map((id) => {
    const offset = settings.prayerPrefs[id]?.offsetMinutes ?? 0;
    const rawTime = pt[id];
    return {
      id,
      name: PRAYER_META[id].name,
      shortNote: PRAYER_META[id].shortNote,
      isFard: PRAYER_META[id].isFard,
      time: addMinutes(rawTime, offset),
    };
  });

  const qiblaBearing = Qibla(coords);
  const distanceToKaabaKm = haversineDistanceKm(settings.lat, settings.lng, KAABA_LAT, KAABA_LNG);

  return {
    prayers,
    middleOfTheNight: sunnah.middleOfTheNight,
    lastThirdOfTheNight: sunnah.lastThirdOfTheNight,
    qiblaBearing,
    distanceToKaabaKm,
  };
}

export function getNextPrayerInfo(
  now: Date,
  todaySchedule: DayPrayerSchedule,
  tomorrowSchedule: DayPrayerSchedule
): {
  next: ComputedPrayerItem;
  currentId: PrayerId | null;
  remainingMs: number;
  isTomorrow: boolean;
  isNightTheme: boolean;
} {
  const fardOrSunrise = todaySchedule.prayers;
  let currentId: PrayerId | null = 'isha';

  for (let i = 0; i < fardOrSunrise.length; i++) {
    const p = fardOrSunrise[i];
    if (p.time.getTime() > now.getTime()) {
      currentId = i > 0 ? fardOrSunrise[i - 1].id : 'isha';
      const isNightTheme = currentId === 'isha' || currentId === 'maghrib' || p.id === 'fajr';
      return {
        next: p,
        currentId,
        remainingMs: Math.max(0, p.time.getTime() - now.getTime()),
        isTomorrow: false,
        isNightTheme,
      };
    }
  }

  // After Isha — next is tomorrow's Fajr
  const tomorrowFajr = tomorrowSchedule.prayers[0];
  return {
    next: tomorrowFajr,
    currentId: 'isha',
    remainingMs: Math.max(0, tomorrowFajr.time.getTime() - now.getTime()),
    isTomorrow: true,
    isNightTheme: true,
  };
}

export function formatPrayerTime(date: Date, use24Hour: boolean): string {
  const hours24 = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  if (use24Hour) {
    return `${hours24.toString().padStart(2, '0')}:${minutes}`;
  }
  const period = hours24 >= 12 ? 'م' : 'ص';
  const hours12 = hours24 % 12 || 12;
  return `${hours12}:${minutes} ${period}`;
}

export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs
    .toString()
    .padStart(2, '0')}`;
}

export function formatHijriDate(date: Date, offsetDays: number): string {
  const adjusted = new Date(date.getTime() + offsetDays * 86400000);
  try {
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(adjusted);
  } catch {
    return new Intl.DateTimeFormat('ar-u-ca-islamic-nu-latn', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(adjusted);
  }
}

export function formatGregorianDate(date: Date): string {
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = (date.getMonth() + 1).toString().padStart(2, '0');
  const d = date.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

export function getArabicWeekdayShort(date: Date): string {
  const days = ['أحد', 'إثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];
  return days[date.getDay()];
}

export function getDirectionLabel(bearing: number): string {
  const dirs = ['الشمال', 'الشمال الشرقي', 'الشرق', 'الجنوب الشرقي', 'الجنوب', 'الجنوب الغربي', 'الغرب', 'الشمال الغربي'];
  const idx = Math.round(((bearing % 360) + 360) % 360 / 45) % 8;
  return dirs[idx];
}
