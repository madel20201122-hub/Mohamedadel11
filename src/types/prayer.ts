export type FardPrayerId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type PrayerId = FardPrayerId | 'sunrise';

export type PrayerStatus = 'none' | 'on_time' | 'jamaah' | 'late' | 'missed';

export type DayPrayerLog = Record<FardPrayerId, PrayerStatus>;

export type QadaCounts = Record<FardPrayerId, number>;

export type CalculationMethodId =
  | 'UmmAlQura'
  | 'MuslimWorldLeague'
  | 'Egyptian'
  | 'Dubai'
  | 'Kuwait'
  | 'Qatar'
  | 'Karachi'
  | 'NorthAmerica'
  | 'Turkey';

export type MadhhabId = 'shafi' | 'hanafi';

export type AdhanSoundId =
  | 'qatami'
  | 'rifat'
  | 'tobar'
  | 'minshawi'
  | 'afasy'
  | 'makkah'
  | 'custom'
  | 'maqam'
  | 'chime'
  | 'pulse'
  | 'silent';

export interface CityPreset {
  id: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  defaultMethod: CalculationMethodId;
}

export interface PrayerNotificationPref {
  enabled: boolean;
  preAlertMinutes: number; // 0 = off, 5, 10, 15, 30
  postReminderMinutes: number; // 0 = off, 15, 30
  offsetMinutes: number; // manual mosque adjustment -15 to +15
}

export interface AppSettings {
  locationName: string;
  countryName: string;
  lat: number;
  lng: number;
  isGps: boolean;
  method: CalculationMethodId;
  madhhab: MadhhabId;
  hijriOffset: number; // -2 to +2
  use24Hour: boolean;
  theme: 'light' | 'dark';
  adhanSound: AdhanSoundId;
  fajrAdhanSound: AdhanSoundId | 'same';
  adhanVolume: number; // 0.2 to 1.0
  customAdhanName: string;
  notificationsEnabled: boolean;
  tasbihSound: boolean;
  tasbihTarget: number;
  prayerPrefs: Record<PrayerId, PrayerNotificationPref>;
}

export interface ComputedPrayerItem {
  id: PrayerId;
  name: string;
  shortNote: string;
  isFard: boolean;
  time: Date;
}

export interface DayPrayerSchedule {
  prayers: ComputedPrayerItem[];
  middleOfTheNight: Date;
  lastThirdOfTheNight: Date;
  qiblaBearing: number;
  distanceToKaabaKm: number;
}

export interface ActiveAdhanAlert {
  id: string;
  prayerId: PrayerId;
  prayerName: string;
  kind: 'adhan' | 'pre_alert' | 'post_reminder';
  minutesDelta?: number;
  timeLabel: string;
  voiceLabel?: string;
}

export type AppTab = 'today' | 'tracker' | 'qibla' | 'adhkar' | 'settings';
