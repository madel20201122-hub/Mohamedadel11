import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarCheck2,
  Compass,
  Moon,
  Settings,
  Sun,
  Clock,
  WifiOff,
} from 'lucide-react';
import {
  ActiveAdhanAlert,
  AppSettings,
  AppTab,
  CityPreset,
  DayPrayerLog,
  FardPrayerId,
  PrayerId,
  PrayerStatus,
  QadaCounts,
} from './types/prayer';
import {
  computeDaySchedule,
  formatDateKey,
  formatPrayerTime,
} from './lib/prayerEngine';
import {
  EMPTY_DAY_LOG,
  loadAdhkarProgress,
  loadFiredAlerts,
  loadLogs,
  loadQada,
  loadSettings,
  loadTasbihState,
  saveAdhkarProgress,
  saveFiredAlerts,
  saveLogs,
  saveQada,
  saveSettings,
  saveTasbihState,
} from './lib/storage';
import {
  AudioPlaybackState,
  getAudioPlaybackState,
  playAdhanSound,
  stopAdhanAudio,
  subscribeAudioState,
  triggerHaptic,
} from './lib/audioEngine';
import { getAdhanVoiceLabel } from './data/adhanVoices';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { TodayView } from './components/TodayView';
import { TrackerView } from './components/TrackerView';
import { QiblaView } from './components/QiblaView';
import { AdhkarView } from './components/AdhkarView';
import { SettingsView } from './components/SettingsView';
import { AdhanAlertBanner } from './components/AdhanAlertBanner';
import { PWAInstallButton } from './components/PWAInstallButton';

const NAV_ITEMS: { id: AppTab; label: string; icon: typeof Clock }[] = [
  { id: 'today', label: 'اليوم', icon: Clock },
  { id: 'tracker', label: 'المتابعة', icon: CalendarCheck2 },
  { id: 'qibla', label: 'القبلة', icon: Compass },
  { id: 'adhkar', label: 'الأذكار', icon: BookOpen },
  { id: 'settings', label: 'الإعدادات', icon: Settings },
];

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [logs, setLogs] = useState<Record<string, DayPrayerLog>>(() => loadLogs());
  const [qada, setQada] = useState<QadaCounts>(() => loadQada());
  const [tasbihState, setTasbihState] = useState(() => loadTasbihState());
  const [adhkarProgress, setAdhkarProgress] = useState<Record<string, number>>(() =>
    loadAdhkarProgress()
  );

  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [now, setNow] = useState<Date>(() => new Date());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => formatDateKey(new Date()));
  const [activeAlert, setActiveAlert] = useState<ActiveAdhanAlert | null>(null);
  const [audioState, setAudioState] = useState<AudioPlaybackState>(() =>
    getAudioPlaybackState()
  );
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsMessage, setGpsMessage] = useState('');
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const firedAlertsRef = useRef<Set<string>>(new Set(loadFiredAlerts()));
  const isOnline = useOnlineStatus();

  // Subscribe to live audio engine status (loading / playing / error)
  useEffect(() => subscribeAudioState(setAudioState), []);

  // Apply Tailwind v4 dark class cleanly
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
  }, [settings.theme]);

  // Persist changes
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveLogs(logs);
  }, [logs]);

  useEffect(() => {
    saveQada(qada);
  }, [qada]);

  useEffect(() => {
    saveTasbihState(tasbihState.total, tasbihState.dailyCount);
  }, [tasbihState]);

  useEffect(() => {
    saveAdhkarProgress(adhkarProgress);
  }, [adhkarProgress]);

  // Live 1-second clock
  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const todaySchedule = useMemo(
    () => computeDaySchedule(now, settings),
    [now.getFullYear(), now.getMonth(), now.getDate(), settings]
  );

  const resolveVoiceForPrayer = useCallback(
    (prayerId: PrayerId) => {
      if (prayerId === 'fajr' && settings.fajrAdhanSound && settings.fajrAdhanSound !== 'same') {
        return settings.fajrAdhanSound;
      }
      return settings.adhanSound;
    },
    [settings.adhanSound, settings.fajrAdhanSound]
  );

  const triggerNotification = useCallback(
    (alert: ActiveAdhanAlert) => {
      const voiceId = resolveVoiceForPrayer(alert.prayerId);
      const voiceLabel = getAdhanVoiceLabel(voiceId, settings.customAdhanName);
      setActiveAlert({ ...alert, voiceLabel });
      playAdhanSound(voiceId, {
        volume: settings.adhanVolume ?? 0.9,
        fallbackToMaqam: true,
      });
      triggerHaptic(80);

      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        const title =
          alert.kind === 'adhan'
            ? `حان وقت أذان ${alert.prayerName}`
            : alert.kind === 'pre_alert'
              ? `اقترب موعد صلاة ${alert.prayerName}`
              : `تذكير بصلاة ${alert.prayerName}`;
        const body =
          alert.kind === 'adhan'
            ? `الساعة ${alert.timeLabel} · ${voiceLabel}`
            : `متبقي ${alert.minutesDelta ?? 10} دقائق · ${alert.timeLabel}`;
        try {
          new Notification(title, {
            body,
            icon: '/pwa-192x192.png',
            tag: alert.id,
          });
        } catch {
          // Notification constructor may fail on some mobile contexts; in-app banner is active
        }
      }
    },
    [resolveVoiceForPrayer, settings.customAdhanName, settings.adhanVolume]
  );

  // Check exact prayer times & pre-alerts once per second
  useEffect(() => {
    const todayKey = formatDateKey(now);
    const nowMs = now.getTime();

    todaySchedule.prayers.forEach((prayer) => {
      const pref = settings.prayerPrefs[prayer.id];
      if (!pref?.enabled) return;

      const prayerMs = prayer.time.getTime();
      const adhanKey = `${todayKey}_${prayer.id}_adhan`;

      // Exact Adhan window (within 45 seconds of prayer time)
      if (nowMs >= prayerMs && nowMs - prayerMs < 45000 && !firedAlertsRef.current.has(adhanKey)) {
        firedAlertsRef.current.add(adhanKey);
        saveFiredAlerts(Array.from(firedAlertsRef.current));
        triggerNotification({
          id: adhanKey,
          prayerId: prayer.id,
          prayerName: prayer.name,
          kind: 'adhan',
          timeLabel: formatPrayerTime(prayer.time, settings.use24Hour),
        });
      }

      // Pre-alert window
      if (pref.preAlertMinutes > 0) {
        const preMs = prayerMs - pref.preAlertMinutes * 60000;
        const preKey = `${todayKey}_${prayer.id}_pre_${pref.preAlertMinutes}`;
        if (nowMs >= preMs && nowMs - preMs < 45000 && !firedAlertsRef.current.has(preKey)) {
          firedAlertsRef.current.add(preKey);
          saveFiredAlerts(Array.from(firedAlertsRef.current));
          triggerNotification({
            id: preKey,
            prayerId: prayer.id,
            prayerName: prayer.name,
            kind: 'pre_alert',
            minutesDelta: pref.preAlertMinutes,
            timeLabel: formatPrayerTime(prayer.time, settings.use24Hour),
          });
        }
      }

      // Post-adhan reminder window (only for unlogged fard prayers)
      if (prayer.isFard && pref.postReminderMinutes > 0) {
        const status = logs[todayKey]?.[prayer.id as FardPrayerId] ?? 'none';
        const isDone = status === 'on_time' || status === 'jamaah' || status === 'late';
        const postMs = prayerMs + pref.postReminderMinutes * 60000;
        const postKey = `${todayKey}_${prayer.id}_post_${pref.postReminderMinutes}`;
        if (
          !isDone &&
          nowMs >= postMs &&
          nowMs - postMs < 45000 &&
          !firedAlertsRef.current.has(postKey)
        ) {
          firedAlertsRef.current.add(postKey);
          saveFiredAlerts(Array.from(firedAlertsRef.current));
          triggerNotification({
            id: postKey,
            prayerId: prayer.id,
            prayerName: prayer.name,
            kind: 'post_reminder',
            minutesDelta: pref.postReminderMinutes,
            timeLabel: formatPrayerTime(prayer.time, settings.use24Hour),
          });
        }
      }
    });
  }, [now, todaySchedule, settings.prayerPrefs, settings.use24Hour, logs, triggerNotification]);

  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUpdatePrayerPref = useCallback(
    (prayerId: PrayerId, patch: Partial<AppSettings['prayerPrefs'][PrayerId]>) => {
      setSettings((prev) => ({
        ...prev,
        prayerPrefs: {
          ...prev.prayerPrefs,
          [prayerId]: {
            ...prev.prayerPrefs[prayerId],
            ...patch,
          },
        },
      }));
    },
    []
  );

  const handleSetPrayerStatus = useCallback(
    (dateKey: string, prayerId: FardPrayerId, status: PrayerStatus) => {
      triggerHaptic(12);
      setLogs((prev) => ({
        ...prev,
        [dateKey]: {
          ...(prev[dateKey] ?? EMPTY_DAY_LOG),
          [prayerId]: status,
        },
      }));
    },
    []
  );

  const handleTogglePrayerAlert = useCallback((prayerId: PrayerId) => {
    triggerHaptic(10);
    setSettings((prev) => ({
      ...prev,
      prayerPrefs: {
        ...prev.prayerPrefs,
        [prayerId]: {
          ...prev.prayerPrefs[prayerId],
          enabled: !prev.prayerPrefs[prayerId].enabled,
        },
      },
    }));
  }, []);

  const handleAdjustQada = useCallback((prayerId: FardPrayerId, delta: number) => {
    triggerHaptic(10);
    setQada((prev) => ({
      ...prev,
      [prayerId]: Math.max(0, (prev[prayerId] || 0) + delta),
    }));
  }, []);

  const handleSelectCity = useCallback((city: CityPreset) => {
    setSettings((prev) => ({
      ...prev,
      locationName: city.name,
      countryName: city.country,
      lat: city.lat,
      lng: city.lng,
      isGps: false,
      method: city.defaultMethod,
    }));
    setGpsMessage('');
  }, []);

  const handleDetectGps = useCallback(async () => {
    if (!navigator.geolocation) {
      setGpsMessage('المتصفح لا يدعم خدمة تحديد الموقع. اختر مدينتك يدوياً.');
      return;
    }
    setGpsLoading(true);
    setGpsMessage('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSettings((prev) => ({
          ...prev,
          locationName: 'موقعي الحالي',
          countryName: `${pos.coords.latitude.toFixed(2)}° , ${pos.coords.longitude.toFixed(2)}°`,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          isGps: true,
        }));
        setGpsLoading(false);
        setGpsMessage('تم تحديث المواقيت حسب إحداثيات موقعك الحالي بنجاح.');
      },
      () => {
        setGpsLoading(false);
        setGpsMessage('تعذّر تحديد الموقع. تأكد من منح إذن الموقع أو اختر مدينتك من القائمة.');
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  }, []);

  const handleTestAdhan = useCallback(() => {
    const nextSample = todaySchedule.prayers.find((p) => p.isFard) ?? todaySchedule.prayers[0];
    triggerNotification({
      id: `test_${Date.now()}`,
      prayerId: nextSample.id,
      prayerName: nextSample.name,
      kind: 'adhan',
      timeLabel: formatPrayerTime(now, settings.use24Hour),
    });
  }, [todaySchedule.prayers, now, settings.use24Hour, triggerNotification]);

  const handleRequestNotifications = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setNotificationPermission(result);
      if (result === 'granted') {
        handleTestAdhan();
      }
    } catch {
      setNotificationPermission('denied');
    }
  }, [handleTestAdhan]);

  const handleIncrementTasbih = useCallback(() => {
    setTasbihState((prev) => ({
      ...prev,
      total: prev.total + 1,
      dailyCount: prev.dailyCount + 1,
    }));
  }, []);

  const handleTapDhikr = useCallback((id: string, target: number) => {
    setAdhkarProgress((prev) => {
      const cur = prev[id] ?? 0;
      if (cur >= target) return prev;
      return { ...prev, [id]: cur + 1 };
    });
  }, []);

  const handleResetCategory = useCallback((ids: string[]) => {
    setAdhkarProgress((prev) => {
      const copy = { ...prev };
      ids.forEach((id) => delete copy[id]);
      return copy;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  return (
    <div className="min-h-dvh bg-[#F4F6F5] text-[#11211B] transition-colors duration-200 dark:bg-[#0A1110] dark:text-[#EDF2F0]">
      {/* Live Adhan Alert Banner */}
      {activeAlert && (
        <AdhanAlertBanner
          alert={activeAlert}
          audioStatus={audioState.status}
          audioError={audioState.errorMessage}
          onDismiss={() => setActiveAlert(null)}
          onStopSound={stopAdhanAudio}
          onReplaySound={() => {
            const voiceId = resolveVoiceForPrayer(activeAlert.prayerId);
            playAdhanSound(voiceId, {
              volume: settings.adhanVolume ?? 0.9,
              fallbackToMaqam: true,
            });
          }}
          onMarkPrayed={(prayerId) =>
            handleSetPrayerStatus(formatDateKey(now), prayerId, 'on_time')
          }
        />
      )}

      {/* Top Navigation Bar (Compact 52px on mobile, 3-zone contract on desktop) */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8E5] bg-[#F4F6F5]/90 backdrop-blur-md pt-safe dark:border-white/10 dark:bg-[#0A1110]/90">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:h-16">
          {/* Zone 1: Single-line Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className="font-arabic-display text-2xl font-bold tracking-tight text-[#0E6245] whitespace-nowrap shrink-0 dark:text-[#6EE7B7]"
          >
            صلاتي
          </button>

          {/* Zone 2: Desktop Navigation Links (5 clean single-line text links) */}
          <nav
            className="hidden items-center gap-7 lg:flex"
            aria-label="التنقل الرئيسي"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'font-bold text-[#0E6245] dark:text-[#6EE7B7]'
                      : 'text-[#586B63] hover:text-[#11211B] dark:text-[#8BA098] dark:hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[17px] h-0.5 rounded-full bg-[#0E6245] dark:bg-[#5FD3A6]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action Cluster (Install + Theme toggle) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[#586B63] transition-colors hover:bg-black/5 dark:text-[#8BA098] dark:hover:bg-white/10"
              aria-label={settings.theme === 'dark' ? 'التبديل للوضع النهاري' : 'التبديل للوضع الليلي'}
            >
              {settings.theme === 'dark' ? (
                <Sun className="h-4.5 w-4.5" />
              ) : (
                <Moon className="h-4.5 w-4.5" />
              )}
            </button>
            <div className="hidden sm:block">
              <PWAInstallButton variant="header" />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-5 sm:px-6 lg:pb-12 lg:pt-7">
        {activeTab === 'today' && (
          <TodayView
            now={now}
            settings={settings}
            logs={logs}
            selectedDateKey={selectedDateKey}
            onSelectDateKey={setSelectedDateKey}
            onSetPrayerStatus={handleSetPrayerStatus}
            onTogglePrayerAlert={handleTogglePrayerAlert}
            onTestAdhan={handleTestAdhan}
            onRequestNotifications={handleRequestNotifications}
            notificationPermission={notificationPermission}
            onOpenCitySettings={() => setActiveTab('settings')}
          />
        )}

        {activeTab === 'tracker' && (
          <TrackerView
            now={now}
            logs={logs}
            qada={qada}
            onSetPrayerStatus={handleSetPrayerStatus}
            onAdjustQada={handleAdjustQada}
          />
        )}

        {activeTab === 'qibla' && (
          <QiblaView
            settings={settings}
            onOpenCitySettings={() => setActiveTab('settings')}
          />
        )}

        {activeTab === 'adhkar' && (
          <AdhkarView
            tasbihTotal={tasbihState.total}
            tasbihDaily={tasbihState.dailyCount}
            tasbihSound={settings.tasbihSound}
            tasbihTarget={settings.tasbihTarget}
            adhkarProgress={adhkarProgress}
            onIncrementTasbih={handleIncrementTasbih}
            onToggleTasbihSound={() =>
              handleUpdateSettings({ tasbihSound: !settings.tasbihSound })
            }
            onChangeTasbihTarget={(target) =>
              handleUpdateSettings({ tasbihTarget: target })
            }
            onTapDhikr={handleTapDhikr}
            onResetCategory={handleResetCategory}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            audioState={audioState}
            notificationPermission={notificationPermission}
            onUpdateSettings={handleUpdateSettings}
            onUpdatePrayerPref={handleUpdatePrayerPref}
            onSelectCity={handleSelectCity}
            onDetectGps={handleDetectGps}
            gpsLoading={gpsLoading}
            gpsMessage={gpsMessage}
            onRequestNotifications={handleRequestNotifications}
            onTestAdhan={handleTestAdhan}
          />
        )}
      </main>

      {/* Offline Indicator */}
      {!isOnline && (
        <div
          className="fixed bottom-20 left-4 z-40 flex items-center gap-2 rounded-xl bg-[#8D6824] px-3.5 py-2 text-xs font-medium text-white shadow-lg lg:bottom-4"
          role="status"
        >
          <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
          <span>وضع عدم الاتصال — حساب المواقيت يعمل محلياً</span>
        </div>
      )}

      {/* Mobile Fixed Bottom Tab Bar (Thumb-Zone Navigation) */}
      <nav
        className="bottom-tab-safe fixed inset-x-0 bottom-0 z-40 border-t border-[#E2E8E5] bg-white/92 backdrop-blur-lg lg:hidden dark:border-white/10 dark:bg-[#0D1614]/92"
        aria-label="التنقل السفلي"
      >
        <div className="mx-auto grid h-16 max-w-lg grid-cols-5 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  triggerHaptic(8);
                  setActiveTab(item.id);
                }}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors ${
                  active
                    ? 'text-[#0E6245] dark:text-[#5FD3A6]'
                    : 'text-[#6A7D75] dark:text-[#7E948C]'
                }`}
              >
                <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.25 : 1.75} aria-hidden="true" />
                <span className={`text-[10px] leading-none whitespace-nowrap ${active ? 'font-bold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
