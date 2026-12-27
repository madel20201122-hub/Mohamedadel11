import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  Check,
  Clock,
  MapPin,
  MoonStar,
  Sunrise,
  Sun,
  Sunset,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  AppSettings,
  ComputedPrayerItem,
  DayPrayerLog,
  DayPrayerSchedule,
  FardPrayerId,
  PrayerId,
  PrayerStatus,
} from '../types/prayer';
import {
  computeDaySchedule,
  FARD_PRAYERS,
  formatCountdown,
  formatDateKey,
  formatGregorianDate,
  formatHijriDate,
  formatPrayerTime,
  getArabicWeekdayShort,
  getNextPrayerInfo,
} from '../lib/prayerEngine';
import {
  EMPTY_DAY_LOG,
  getDayCompletionCount,
  getStatusLabel,
  getStreakDays,
  isCompletedStatus,
} from '../lib/storage';

const DAWN_HERO_IMG = '/src/assets/images/hero_mosque_dawn_1798400585480.jpg';
const NIGHT_HERO_IMG = '/src/assets/images/hero_mosque_night_1798400586376.jpg';

interface TodayViewProps {
  now: Date;
  settings: AppSettings;
  logs: Record<string, DayPrayerLog>;
  selectedDateKey: string;
  onSelectDateKey: (key: string) => void;
  onSetPrayerStatus: (dateKey: string, prayerId: FardPrayerId, status: PrayerStatus) => void;
  onTogglePrayerAlert: (prayerId: PrayerId) => void;
  onTestAdhan: () => void;
  onRequestNotifications: () => void;
  notificationPermission: NotificationPermission | 'unsupported';
  onOpenCitySettings: () => void;
}

function PrayerGlyph({ id, className }: { id: PrayerId; className?: string }) {
  switch (id) {
    case 'fajr':
      return <Sunrise className={className} aria-hidden="true" />;
    case 'sunrise':
      return <Sun className={className} aria-hidden="true" />;
    case 'dhuhr':
      return <Sun className={className} aria-hidden="true" />;
    case 'asr':
      return <Sun className={className} aria-hidden="true" />;
    case 'maghrib':
      return <Sunset className={className} aria-hidden="true" />;
    case 'isha':
      return <MoonStar className={className} aria-hidden="true" />;
  }
}

export const TodayView: React.FC<TodayViewProps> = ({
  now,
  settings,
  logs,
  selectedDateKey,
  onSelectDateKey,
  onSetPrayerStatus,
  onTogglePrayerAlert,
  onTestAdhan,
  onRequestNotifications,
  notificationPermission,
  onOpenCitySettings,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [editingPrayer, setEditingPrayer] = useState<ComputedPrayerItem | null>(null);

  const todayKey = formatDateKey(now);
  const selectedDate = useMemo(() => {
    const [y, m, d] = selectedDateKey.split('-').map(Number);
    return new Date(y, m - 1, d, 12, 0, 0);
  }, [selectedDateKey]);

  const tomorrowDate = useMemo(() => {
    const d = new Date(now);
    d.setDate(d.getDate() + 1);
    return d;
  }, [now]);

  const todaySchedule = useMemo(() => computeDaySchedule(now, settings), [now.getDate(), settings]);
  const tomorrowSchedule = useMemo(
    () => computeDaySchedule(tomorrowDate, settings),
    [tomorrowDate.getDate(), settings]
  );

  const displaySchedule: DayPrayerSchedule = useMemo(() => {
    if (selectedDateKey === todayKey) return todaySchedule;
    return computeDaySchedule(selectedDate, settings);
  }, [selectedDateKey, todayKey, todaySchedule, selectedDate, settings]);

  const nextInfo = useMemo(
    () => getNextPrayerInfo(now, todaySchedule, tomorrowSchedule),
    [now, todaySchedule, tomorrowSchedule]
  );

  // 7-day strip centered ending on today (past 5 days + today + tomorrow)
  const dateStrip = useMemo(() => {
    const days: Date[] = [];
    for (let offset = -5; offset <= 1; offset++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 12);
      days.push(d);
    }
    return days;
  }, [todayKey]);

  const dayLog = logs[selectedDateKey] ?? EMPTY_DAY_LOG;
  const completedCount = getDayCompletionCount(dayLog);
  const progressPct = (completedCount / 5) * 100;
  const ringRadius = 24;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressPct / 100);

  const streakDays = useMemo(() => getStreakDays(logs, now), [logs, todayKey]);

  const weekStats = useMemo(() => {
    let completed = 0;
    let jamaah = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 12);
      const l = logs[formatDateKey(d)];
      if (!l) continue;
      FARD_PRAYERS.forEach((p) => {
        if (isCompletedStatus(l[p])) completed++;
        if (l[p] === 'jamaah') jamaah++;
      });
    }
    return { completed, jamaah };
  }, [logs, todayKey]);

  const heroImageSrc = nextInfo.isNightTheme ? NIGHT_HERO_IMG : DAWN_HERO_IMG;

  return (
    <div className="animate-fade-soft space-y-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:space-y-0">
      {/* Right Column (primary in RTL): Hero Next Prayer + Summary + Notification Quick Bar */}
      <div className="space-y-4 lg:col-span-5">
        {/* Hero Countdown Card */}
        <section className="relative overflow-hidden rounded-3xl bg-[#0B231B] text-white shadow-sm">
          {!heroImgFailed && (
            <img
              src={heroImageSrc}
              alt="فناء مسجد هادئ"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#061812]/92 via-[#09241B]/62 to-[#09241B]/42"
            aria-hidden="true"
          />

          <div className="relative flex min-h-[248px] flex-col justify-between p-5 sm:p-6">
            {/* Top row: Location + Dates */}
            <div className="flex items-start justify-between gap-3">
              <button
                type="button"
                onClick={onOpenCitySettings}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-black/25 px-3 py-1.5 text-xs font-medium text-white/95 backdrop-blur-md transition-colors hover:bg-black/40"
              >
                <MapPin className="h-3.5 w-3.5 text-[#E7CA82]" aria-hidden="true" />
                <span className="truncate max-w-[160px]">{settings.locationName}</span>
              </button>
              <div className="text-left text-xs leading-relaxed text-white/85">
                <p className="font-semibold">{formatHijriDate(now, settings.hijriOffset)}</p>
                <p className="text-[11px] text-white/70">{formatGregorianDate(now)}</p>
              </div>
            </div>

            {/* Bottom row: Countdown + Completion Ring */}
            <div className="mt-8 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#E7CA82]">
                  {nextInfo.isTomorrow
                    ? `الأذان القادم غداً · ${nextInfo.next.name}`
                    : `الوقت المتبقي لصلاة ${nextInfo.next.name}`}
                </p>
                <p className="mt-1 text-4xl font-bold tracking-tight tabular-nums sm:text-[42px]">
                  {formatCountdown(nextInfo.remainingMs)}
                </p>
                <p className="mt-1 text-xs text-white/80 tabular-nums">
                  موعد الأذان {formatPrayerTime(nextInfo.next.time, settings.use24Hour)}
                </p>
              </div>

              {/* Daily Completion Progress Ring */}
              <div className="flex flex-col items-center">
                <div className="relative flex h-16 w-16 items-center justify-center">
                  <svg className="h-16 w-16 -rotate-90" viewBox="0 0 60 60" aria-hidden="true">
                    <circle
                      cx="30"
                      cy="30"
                      r={ringRadius}
                      fill="none"
                      stroke="rgba(255,255,255,0.22)"
                      strokeWidth="4.5"
                    />
                    <circle
                      cx="30"
                      cy="30"
                      r={ringRadius}
                      fill="none"
                      stroke="#E7CA82"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className="transition-all duration-300"
                    />
                  </svg>
                  <span className="absolute text-sm font-bold tabular-nums">
                    {completedCount}/5
                  </span>
                </div>
                <span className="mt-1 text-[11px] text-white/75">صلوات اليوم</span>
              </div>
            </div>
          </div>
        </section>

        {/* Adhan Quick Action Bar */}
        <section className="flex items-center gap-2.5 rounded-2xl border border-[#DCE3DF] bg-white p-3.5 dark:border-white/10 dark:bg-[#121C1A]">
          {notificationPermission === 'granted' ? (
            <button
              type="button"
              onClick={onTestAdhan}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#0E6245] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0A4D36] dark:bg-[#1E825E] dark:hover:bg-[#25966D]"
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              <span>تجربة إشعار الأذان</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onRequestNotifications}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#0E6245] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0A4D36] dark:bg-[#1E825E] dark:hover:bg-[#25966D]"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                <span>تفعيل إشعارات الأذان</span>
              </button>
              <button
                type="button"
                onClick={onTestAdhan}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#DCE3DF] px-3.5 text-xs font-semibold text-[#11211B] transition-colors hover:bg-[#F4F6F5] dark:border-white/15 dark:text-[#EDF2F0] dark:hover:bg-white/5"
                aria-label="تجربة صوت الأذان"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                <span>تجربة</span>
              </button>
            </>
          )}
        </section>

        {/* Quiet 3-Metric Summary Strip */}
        <section className="grid grid-cols-3 divide-x divide-x-reverse divide-[#E4EAE7] rounded-2xl border border-[#DCE3DF] bg-white py-4 dark:divide-white/10 dark:border-white/10 dark:bg-[#121C1A]">
          <div className="px-3 text-center">
            <p className="text-xl font-bold text-[#11211B] tabular-nums dark:text-[#EDF2F0]">
              {streakDays}
            </p>
            <p className="mt-0.5 text-[11px] text-[#586B63] dark:text-[#8BA098]">أيام التزام متتالية</p>
          </div>
          <div className="px-3 text-center">
            <p className="text-xl font-bold text-[#11211B] tabular-nums dark:text-[#EDF2F0]">
              {weekStats.completed}/35
            </p>
            <p className="mt-0.5 text-[11px] text-[#586B63] dark:text-[#8BA098]">خلال 7 أيام</p>
          </div>
          <div className="px-3 text-center">
            <p className="text-xl font-bold text-[#0E6245] tabular-nums dark:text-[#5FD3A6]">
              {weekStats.jamaah}
            </p>
            <p className="mt-0.5 text-[11px] text-[#586B63] dark:text-[#8BA098]">صلوات جماعة</p>
          </div>
        </section>

        {/* Quiet Qiyam / Sunnah Times (Visible nicely on desktop and mobile) */}
        <section className="rounded-2xl border border-[#DCE3DF] bg-white p-4 dark:border-white/10 dark:bg-[#121C1A]">
          <h2 className="text-sm font-semibold text-[#11211B] dark:text-[#EDF2F0]">
            أوقات القيام والليل
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-[#F4F6F5] p-3 dark:bg-white/5">
              <p className="text-xs text-[#586B63] dark:text-[#8BA098]">منتصف الليل الشرعي</p>
              <p className="mt-1 font-bold tabular-nums">
                {formatPrayerTime(displaySchedule.middleOfTheNight, settings.use24Hour)}
              </p>
            </div>
            <div className="rounded-xl bg-[#F4F6F5] p-3 dark:bg-white/5">
              <p className="text-xs text-[#586B63] dark:text-[#8BA098]">الثلث الأخير من الليل</p>
              <p className="mt-1 font-bold tabular-nums">
                {formatPrayerTime(displaySchedule.lastThirdOfTheNight, settings.use24Hour)}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Left Column (in RTL): Date Strip + Daily Prayer Rows */}
      <div className="space-y-4 lg:col-span-7">
        {/* Horizontal 7-Day Date Selector */}
        <section
          className="no-scrollbar flex items-center gap-2 overflow-x-auto py-0.5"
          aria-label="اختيار اليوم"
        >
          {dateStrip.map((dateObj) => {
            const key = formatDateKey(dateObj);
            const isSelected = key === selectedDateKey;
            const isToday = key === todayKey;
            const done = getDayCompletionCount(logs[key]);
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectDateKey(key)}
                className={`flex min-h-[66px] min-w-[56px] flex-1 flex-col items-center justify-center rounded-2xl border px-2 py-2 text-xs transition-colors ${
                  isSelected
                    ? 'border-[#0E6245] bg-[#0E6245] text-white dark:border-[#1E825E] dark:bg-[#1E825E]'
                    : 'border-[#DCE3DF] bg-white text-[#11211B] hover:border-[#0E6245]/40 dark:border-white/10 dark:bg-[#121C1A] dark:text-[#EDF2F0]'
                }`}
              >
                <span
                  className={`text-[11px] ${
                    isSelected ? 'text-white/85' : 'text-[#586B63] dark:text-[#8BA098]'
                  }`}
                >
                  {isToday ? 'اليوم' : getArabicWeekdayShort(dateObj)}
                </span>
                <span className="mt-0.5 text-base font-bold tabular-nums">
                  {dateObj.getDate()}
                </span>
                <span
                  className={`mt-0.5 text-[10px] tabular-nums ${
                    isSelected ? 'text-[#E7CA82]' : 'text-[#0E6245] dark:text-[#5FD3A6]'
                  }`}
                >
                  {done}/5
                </span>
              </button>
            );
          })}
        </section>

        {/* Prayer List Card */}
        <section className="overflow-hidden rounded-3xl border border-[#DCE3DF] bg-white dark:border-white/10 dark:bg-[#121C1A]">
          <div className="flex items-center justify-between border-b border-[#E4EAE7] px-5 py-3.5 dark:border-white/10">
            <div>
              <h2 className="text-base font-bold text-[#11211B] dark:text-[#EDF2F0]">
                {selectedDateKey === todayKey ? 'صلوات اليوم' : 'مواقيت اليوم المحدد'}
              </h2>
              <p className="text-xs text-[#586B63] dark:text-[#8BA098]">
                اضغط على حالة الصلاة لتسجيل الأداء · واضغط الجرس لتخصيص الأذان
              </p>
            </div>
            <span className="text-xs font-medium text-[#586B63] tabular-nums dark:text-[#8BA098]">
              {completedCount} من 5
            </span>
          </div>

          <ul className="divide-y divide-[#E4EAE7] dark:divide-white/10">
            {displaySchedule.prayers.map((prayer) => {
              const isNextRow =
                selectedDateKey === todayKey &&
                !nextInfo.isTomorrow &&
                nextInfo.next.id === prayer.id;
              const isCurrentWindow =
                selectedDateKey === todayKey && nextInfo.currentId === prayer.id;
              const alertEnabled = settings.prayerPrefs[prayer.id]?.enabled ?? false;
              const status: PrayerStatus = prayer.isFard
                ? dayLog[prayer.id as FardPrayerId]
                : 'none';
              const completed = isCompletedStatus(status);

              return (
                <li
                  key={prayer.id}
                  className={`flex min-h-[72px] items-center justify-between gap-3 px-4 py-3 transition-colors sm:px-5 ${
                    isNextRow
                      ? 'bg-[#E6F0EC]/75 dark:bg-[#1E825E]/15'
                      : isCurrentWindow
                        ? 'bg-[#F7F9F8] dark:bg-white/[0.03]'
                        : ''
                  }`}
                >
                  {/* Right side (RTL): Icon + Name + Time */}
                  <button
                    type="button"
                    onClick={() => {
                      if (prayer.isFard) setEditingPrayer(prayer);
                    }}
                    className={`flex min-w-0 flex-1 items-center gap-3.5 text-right ${
                      prayer.isFard ? 'cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-colors ${
                        completed
                          ? 'bg-[#0E6245] text-white dark:bg-[#1E825E]'
                          : isNextRow
                            ? 'bg-[#B48A3E]/18 text-[#8D6824] dark:text-[#E7CA82]'
                            : 'bg-[#F1F4F2] text-[#586B63] dark:bg-white/8 dark:text-[#8BA098]'
                      }`}
                    >
                      {completed ? (
                        <Check className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <PrayerGlyph id={prayer.id} className="h-5 w-5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold text-[#11211B] dark:text-[#EDF2F0]">
                          {prayer.name}
                        </span>
                        {isNextRow && (
                          <span className="text-xs font-semibold text-[#8D6824] dark:text-[#E7CA82]">
                            · القادمة
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[#586B63] dark:text-[#8BA098]">
                        {prayer.isFard
                          ? `${getStatusLabel(status)} · ${prayer.shortNote}`
                          : prayer.shortNote}
                      </p>
                    </div>
                  </button>

                  {/* Left side (RTL): Prayer Time + Alert Bell + Quick Check */}
                  <div className="flex items-center gap-1.5 sm:gap-2.5">
                    <span
                      className={`text-sm font-bold tabular-nums sm:text-base whitespace-nowrap ${
                        isNextRow
                          ? 'text-[#0E6245] dark:text-[#6EE7B7]'
                          : 'text-[#11211B] dark:text-[#EDF2F0]'
                      }`}
                    >
                      {formatPrayerTime(prayer.time, settings.use24Hour)}
                    </span>

                    <button
                      type="button"
                      onClick={() => onTogglePrayerAlert(prayer.id)}
                      className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl transition-colors ${
                        alertEnabled
                          ? 'text-[#0E6245] hover:bg-[#E6F0EC] dark:text-[#5FD3A6] dark:hover:bg-[#1E825E]/20'
                          : 'text-[#8B9B94] hover:bg-[#F1F4F2] dark:text-[#586B63] dark:hover:bg-white/10'
                      }`}
                      aria-label={
                        alertEnabled
                          ? `إيقاف تنبيه أذان ${prayer.name}`
                          : `تفعيل تنبيه أذان ${prayer.name}`
                      }
                      title={alertEnabled ? 'التنبيه مفعّل' : 'التنبيه متوقف'}
                    >
                      {alertEnabled ? (
                        <Bell className="h-4.5 w-4.5" />
                      ) : (
                        <BellOff className="h-4.5 w-4.5" />
                      )}
                    </button>

                    {prayer.isFard && (
                      <button
                        type="button"
                        onClick={() => {
                          const id = prayer.id as FardPrayerId;
                          const next = completed ? 'none' : 'on_time';
                          onSetPrayerStatus(selectedDateKey, id, next);
                        }}
                        className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors ${
                          completed
                            ? 'border-[#0E6245] bg-[#0E6245] text-white dark:border-[#1E825E] dark:bg-[#1E825E]'
                            : status === 'missed'
                              ? 'border-[#B94A48]/40 bg-[#B94A48]/10 text-[#9B2C2C] dark:text-[#FCA5A5]'
                              : 'border-[#CBD5D0] bg-transparent text-[#586B63] hover:border-[#0E6245] dark:border-white/20 dark:text-[#8BA098]'
                        }`}
                        aria-label={`تسجيل صلاة ${prayer.name}`}
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* Bottom Sheet for Detailed Prayer Status Selection */}
      {editingPrayer && editingPrayer.isFard && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setEditingPrayer(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`حالة صلاة ${editingPrayer.name}`}
        >
          <div
            className="animate-sheet-up w-full max-w-md rounded-t-3xl bg-white p-6 pb-8 text-[#11211B] shadow-xl sm:rounded-3xl dark:bg-[#121C1A] dark:text-[#EDF2F0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">صلاة {editingPrayer.name}</h3>
                <p className="text-xs text-[#586B63] tabular-nums dark:text-[#8BA098]">
                  الأذان الساعة {formatPrayerTime(editingPrayer.time, settings.use24Hour)} ·{' '}
                  {editingPrayer.shortNote}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingPrayer(null)}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#586B63] hover:bg-slate-100 dark:hover:bg-white/10"
                aria-label="إغلاق"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: 'jamaah', label: 'أدّيتها جماعة', icon: Users },
                  { id: 'on_time', label: 'في وقتها', icon: Check },
                  { id: 'late', label: 'قضاء بعد الوقت', icon: Clock },
                  { id: 'missed', label: 'فاتتني', icon: X },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const currentStatus = dayLog[editingPrayer.id as FardPrayerId];
                const active = currentStatus === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      onSetPrayerStatus(selectedDateKey, editingPrayer.id as FardPrayerId, id);
                      setEditingPrayer(null);
                    }}
                    className={`flex min-h-[54px] items-center gap-2.5 rounded-2xl border px-4 text-sm font-semibold transition-colors ${
                      active
                        ? 'border-[#0E6245] bg-[#E6F0EC] text-[#0E6245] dark:border-[#34A87E] dark:bg-[#1E825E]/25 dark:text-[#6EE7B7]'
                        : 'border-[#DCE3DF] bg-white text-[#11211B] hover:border-[#0E6245]/40 dark:border-white/12 dark:bg-white/5 dark:text-[#EDF2F0]'
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                onSetPrayerStatus(selectedDateKey, editingPrayer.id as FardPrayerId, 'none');
                setEditingPrayer(null);
              }}
              className="mt-3 min-h-[44px] w-full rounded-xl text-xs font-medium text-[#586B63] hover:bg-[#F4F6F5] dark:text-[#8BA098] dark:hover:bg-white/5"
            >
              إلغاء التسجيل
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
