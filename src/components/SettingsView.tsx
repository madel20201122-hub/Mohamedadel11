import React, { useMemo, useRef, useState } from 'react';
import {
  Bell,
  Check,
  Crosshair,
  Loader2,
  MapPin,
  Moon,
  Play,
  Search,
  Square,
  Sun,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CALCULATION_METHODS, CITIES } from '../data/cities';
import { ADHAN_VOICES, getAdhanVoiceLabel } from '../data/adhanVoices';
import {
  AdhanSoundId,
  AppSettings,
  CityPreset,
  PrayerId,
} from '../types/prayer';
import { PRAYER_META } from '../lib/prayerEngine';
import {
  AudioPlaybackState,
  playAdhanSound,
  stopAdhanAudio,
} from '../lib/audioEngine';
import {
  deleteCustomAdhanFile,
  saveCustomAdhanFile,
} from '../lib/customAudioStore';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: AppSettings;
  audioState: AudioPlaybackState;
  notificationPermission: NotificationPermission | 'unsupported';
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUpdatePrayerPref: (
    prayerId: PrayerId,
    patch: Partial<AppSettings['prayerPrefs'][PrayerId]>
  ) => void;
  onSelectCity: (city: CityPreset) => void;
  onDetectGps: () => Promise<void>;
  gpsLoading: boolean;
  gpsMessage: string;
  onRequestNotifications: () => void;
  onTestAdhan: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  audioState,
  notificationPermission,
  onUpdateSettings,
  onUpdatePrayerPref,
  onSelectCity,
  onDetectGps,
  gpsLoading,
  gpsMessage,
  onRequestNotifications,
  onTestAdhan,
}) => {
  const [citySearch, setCitySearch] = useState('');
  const [uploadStatus, setUploadStatus] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const muezzinVoices = useMemo(
    () => ADHAN_VOICES.filter((v) => v.category === 'muezzin'),
    []
  );
  const toneVoices = useMemo(
    () => ADHAN_VOICES.filter((v) => v.category === 'tone'),
    []
  );

  const filteredCities = useMemo(() => {
    const q = citySearch.trim();
    if (!q) return CITIES.slice(0, 12);
    return CITIES.filter((c) => c.name.includes(q) || c.country.includes(q));
  }, [citySearch]);

  const permissionText =
    notificationPermission === 'granted'
      ? 'الإشعارات مفعّلة على هذا الجهاز'
      : notificationPermission === 'denied'
        ? 'الإشعارات محظورة — يرجى تفعيلها من إعدادات المتصفح أو الآيفون'
        : notificationPermission === 'unsupported'
          ? 'سيتم عرض تنبيهات الأذان داخل التطبيق مع الصوت'
          : 'اضغط لتفعيل إشعارات النظام عند دخول وقت الصلاة';

  const handlePreviewToggle = (id: AdhanSoundId) => {
    const isThisActive =
      audioState.soundId === id &&
      (audioState.status === 'playing' || audioState.status === 'loading');
    if (isThisActive) {
      stopAdhanAudio();
    } else {
      playAdhanSound(id, { volume: settings.adhanVolume, fallbackToMaqam: false });
    }
  };

  const handleUploadCustomAudio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('audio/') && !/\.(mp3|m4a|wav|ogg|aac)$/i.test(file.name)) {
      setUploadStatus('يرجى اختيار ملف صوتي بصيغة MP3 أو M4A أو WAV.');
      return;
    }
    try {
      await saveCustomAdhanFile(file);
      onUpdateSettings({
        adhanSound: 'custom',
        customAdhanName: file.name,
      });
      setUploadStatus(`تم حفظ «${file.name}» محلياً ليعمل دون إنترنت.`);
    } catch {
      setUploadStatus('تعذّر حفظ الملف الصوتي على الجهاز.');
    }
  };

  const handleRemoveCustomAudio = async () => {
    await deleteCustomAdhanFile();
    stopAdhanAudio();
    onUpdateSettings({
      customAdhanName: '',
      adhanSound: settings.adhanSound === 'custom' ? 'qatami' : settings.adhanSound,
      fajrAdhanSound: settings.fajrAdhanSound === 'custom' ? 'same' : settings.fajrAdhanSound,
    });
    setUploadStatus('');
  };

  const renderPlayButton = (id: AdhanSoundId, label: string) => {
    const isLoading = audioState.soundId === id && audioState.status === 'loading';
    const isPlaying = audioState.soundId === id && audioState.status === 'playing';
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handlePreviewToggle(id);
        }}
        className={`flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-xl transition-colors ${
          isPlaying || isLoading
            ? 'bg-[#0E6245] text-white dark:bg-[#1E825E]'
            : 'bg-[#F1F4F2] text-[#0E6245] hover:bg-[#E2ECE7] dark:bg-white/10 dark:text-[#6EE7B7] dark:hover:bg-white/15'
        }`}
        aria-label={isPlaying ? `إيقاف ${label}` : `تشغيل ${label}`}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : isPlaying ? (
          <Square className="h-3.5 w-3.5 fill-current" />
        ) : (
          <Play className="h-4 w-4 fill-current" />
        )}
      </button>
    );
  };

  return (
    <div className="animate-fade-soft space-y-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:space-y-0">
      {/* Right Column: Notifications + Muezzin Voices + Per-Prayer Rules */}
      <div className="space-y-5 lg:col-span-7">
        {/* Adhan Notifications & Voices Card */}
        <section className="rounded-3xl border border-[#DCE3DF] bg-white p-5 dark:border-white/10 dark:bg-[#121C1A]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold">إشعارات الأذان وأصوات المؤذنين</h2>
              <p className="mt-1 text-xs leading-relaxed text-[#586B63] dark:text-[#8BA098]">
                {permissionText}
              </p>
            </div>
            <Bell className="h-5 w-5 shrink-0 text-[#0E6245] dark:text-[#5FD3A6]" aria-hidden="true" />
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            {notificationPermission !== 'granted' && notificationPermission !== 'unsupported' && (
              <button
                type="button"
                onClick={onRequestNotifications}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#0E6245] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0A4D36] dark:bg-[#1E825E]"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                <span>السماح بالإشعارات</span>
              </button>
            )}
            <button
              type="button"
              onClick={onTestAdhan}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#0E6245] px-4 text-sm font-semibold text-[#0E6245] transition-colors hover:bg-[#E6F0EC] dark:border-[#34A87E] dark:text-[#6EE7B7] dark:hover:bg-[#1E825E]/20"
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              <span>تجربة الأذان ({getAdhanVoiceLabel(settings.adhanSound, settings.customAdhanName)})</span>
            </button>
          </div>

          {/* Muezzin Voices Library */}
          <div className="mt-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold">أصوات المؤذنين</h3>
                <p className="text-[11px] text-[#586B63] dark:text-[#8BA098]">
                  اختر المؤذن واضغط زر التشغيل للاستماع الفوري
                </p>
              </div>
              {(audioState.status === 'playing' || audioState.status === 'loading') && (
                <button
                  type="button"
                  onClick={stopAdhanAudio}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-[#F4F6F5] px-3 text-xs font-semibold text-[#11211B] hover:bg-[#E4EAE7] dark:bg-white/10 dark:text-white"
                >
                  <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>إيقاف</span>
                </button>
              )}
            </div>

            {audioState.status === 'error' && audioState.errorMessage && (
              <p className="mt-2.5 rounded-xl bg-[#FDF4E3] px-3 py-2 text-xs text-[#7D5718] dark:bg-[#B48A3E]/15 dark:text-[#F2D184]">
                {audioState.errorMessage}
              </p>
            )}

            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {muezzinVoices.map((voice) => {
                const active = settings.adhanSound === voice.id;
                return (
                  <div
                    key={voice.id}
                    className={`flex items-center justify-between gap-2.5 rounded-2xl border p-3 transition-colors ${
                      active
                        ? 'border-[#0E6245] bg-[#E6F0EC]/75 dark:border-[#34A87E] dark:bg-[#1E825E]/18'
                        : 'border-[#DCE3DF] hover:border-[#0E6245]/40 dark:border-white/10 dark:hover:border-white/25'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ adhanSound: voice.id })}
                      className="min-w-0 flex-1 text-right"
                    >
                      <div className="flex items-center gap-1.5">
                        {active && (
                          <Check
                            className="h-3.5 w-3.5 shrink-0 text-[#0E6245] dark:text-[#5FD3A6]"
                            aria-hidden="true"
                          />
                        )}
                        <p className="truncate text-sm font-bold text-[#11211B] dark:text-[#EDF2F0]">
                          {voice.name}
                        </p>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[#586B63] tabular-nums dark:text-[#8BA098]">
                        {voice.subtitle}
                        {voice.duration ? ` · ${voice.duration}` : ''}
                      </p>
                    </button>
                    {renderPlayButton(voice.id, voice.name)}
                  </div>
                );
              })}
            </div>

            {/* Custom Local MP3 Upload */}
            <div className="mt-3 rounded-2xl border border-dashed border-[#CBD5D0] p-3.5 dark:border-white/15">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold">
                    {settings.customAdhanName
                      ? `ملف أذان محفوظ: ${settings.customAdhanName}`
                      : 'إضافة صوت أذان خاص من جهازك'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#586B63] dark:text-[#8BA098]">
                    يدعم MP3 / M4A ويعمل داخل التطبيق بدون إنترنت
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {settings.customAdhanName && (
                    <>
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ adhanSound: 'custom' })}
                        className={`min-h-[38px] rounded-xl px-3 text-xs font-semibold ${
                          settings.adhanSound === 'custom'
                            ? 'bg-[#0E6245] text-white dark:bg-[#1E825E]'
                            : 'bg-[#F4F6F5] text-[#11211B] dark:bg-white/10 dark:text-white'
                        }`}
                      >
                        {settings.adhanSound === 'custom' ? 'مُختار' : 'اختيار'}
                      </button>
                      {renderPlayButton('custom', 'الملف المخصّص')}
                      <button
                        type="button"
                        onClick={handleRemoveCustomAudio}
                        className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl text-[#9B2C2C] hover:bg-[#FEE2E2] dark:text-[#FCA5A5] dark:hover:bg-white/10"
                        aria-label="حذف الملف المخصّص"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="audio/*,.mp3,.m4a,.wav,.ogg"
                    onChange={handleUploadCustomAudio}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DCE3DF] bg-white px-3 text-xs font-semibold text-[#11211B] hover:bg-[#F4F6F5] dark:border-white/15 dark:bg-white/5 dark:text-[#EDF2F0]"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{settings.customAdhanName ? 'استبدال' : 'رفع ملف'}</span>
                  </button>
                </div>
              </div>
              {uploadStatus && (
                <p className="mt-2 text-[11px] text-[#0E6245] dark:text-[#5FD3A6]">{uploadStatus}</p>
              )}
            </div>

            {/* Dedicated Fajr Adhan Voice + Volume */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="space-y-1.5 text-xs">
                <span className="font-semibold text-[#586B63] dark:text-[#8BA098]">
                  صوت مخصّص لأذان الفجر
                </span>
                <select
                  value={settings.fajrAdhanSound}
                  onChange={(e) =>
                    onUpdateSettings({
                      fajrAdhanSound: e.target.value as AppSettings['fajrAdhanSound'],
                    })
                  }
                  className="min-h-[42px] w-full rounded-xl border border-[#DCE3DF] bg-white px-3 text-xs font-medium dark:border-white/15 dark:bg-[#0D1614]"
                >
                  <option value="same">نفس المؤذن المختار لجميع الصلوات</option>
                  <option value="tobar">الشيخ نصر الدين طوبار (أذان الفجر)</option>
                  <option value="afasy">الشيخ مشاري راشد العفاسي (أذان الفجر)</option>
                  <option value="qatami">الشيخ ناصر القطامي</option>
                  <option value="rifat">الشيخ محمد رفعت</option>
                  <option value="minshawi">الشيخ محمد صديق المنشاوي</option>
                  <option value="makkah">أذان المسجد الحرام</option>
                  {settings.customAdhanName && (
                    <option value="custom">الملف المخصّص ({settings.customAdhanName})</option>
                  )}
                  <option value="maqam">نغمة أذان حجازية (بدون إنترنت)</option>
                </select>
              </label>

              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#586B63] dark:text-[#8BA098]">
                    مستوى الصوت
                  </span>
                  <span className="font-bold tabular-nums">
                    {Math.round((settings.adhanVolume ?? 0.9) * 100)}%
                  </span>
                </div>
                <div className="flex min-h-[42px] items-center rounded-xl border border-[#DCE3DF] bg-white px-3 dark:border-white/15 dark:bg-[#0D1614]">
                  <input
                    type="range"
                    min={0.2}
                    max={1}
                    step={0.05}
                    value={settings.adhanVolume ?? 0.9}
                    onChange={(e) => onUpdateSettings({ adhanVolume: Number(e.target.value) })}
                    className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#E4EAE7] accent-[#0E6245] dark:bg-white/15 dark:accent-[#34A87E]"
                    aria-label="مستوى صوت الأذان"
                  />
                </div>
              </div>
            </div>

            {/* Offline Alert Tones */}
            <div className="mt-5">
              <h3 className="text-xs font-bold text-[#586B63] dark:text-[#8BA098]">
                نغمات تنبيه خفيفة (تعمل بدون إنترنت)
              </h3>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {toneVoices.map((opt) => {
                  const active = settings.adhanSound === opt.id;
                  return (
                    <div
                      key={opt.id}
                      className={`flex items-center justify-between rounded-2xl border p-2.5 transition-colors ${
                        active
                          ? 'border-[#0E6245] bg-[#E6F0EC]/70 dark:border-[#34A87E] dark:bg-[#1E825E]/15'
                          : 'border-[#DCE3DF] dark:border-white/10'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ adhanSound: opt.id })}
                        className="min-w-0 flex-1 text-right"
                      >
                        <p className="text-xs font-bold">{opt.name}</p>
                        <p className="mt-0.5 text-[11px] text-[#586B63] dark:text-[#8BA098]">
                          {opt.subtitle}
                        </p>
                      </button>
                      {opt.id !== 'silent' && renderPlayButton(opt.id, opt.name)}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <p className="mt-4 rounded-xl bg-[#F4F6F5] p-3 text-[11px] leading-relaxed text-[#586B63] dark:bg-white/5 dark:text-[#8BA098]">
            ملاحظة: في حال انقطاع الإنترنت أثناء وقت الصلاة، يعمل التطبيق تلقائياً على تشغيل النغمة الحجازية الاحتياطية لضمان عدم تفويت التنبيه.
          </p>
        </section>

        {/* Per-Prayer Customization */}
        <section className="overflow-hidden rounded-3xl border border-[#DCE3DF] bg-white dark:border-white/10 dark:bg-[#121C1A]">
          <div className="border-b border-[#E4EAE7] px-5 py-4 dark:border-white/10">
            <h2 className="text-base font-bold">تخصيص تنبيهات وضبط كل صلاة</h2>
            <p className="mt-0.5 text-xs text-[#586B63] dark:text-[#8BA098]">
              تنبيه قبل الأذان، وتذكير بعده، وتعديل الدقائق لمطابقة مسجدك المحلي.
            </p>
          </div>
          <div className="divide-y divide-[#E4EAE7] dark:divide-white/10">
            {(['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as PrayerId[]).map((id) => {
              const pref = settings.prayerPrefs[id];
              return (
                <div key={id} className="space-y-3 p-4 sm:px-5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold">{PRAYER_META[id].name}</span>
                    <button
                      type="button"
                      onClick={() => onUpdatePrayerPref(id, { enabled: !pref.enabled })}
                      className={`min-h-[36px] rounded-xl px-3 text-xs font-semibold transition-colors ${
                        pref.enabled
                          ? 'bg-[#0E6245] text-white dark:bg-[#1E825E]'
                          : 'bg-[#F4F6F5] text-[#586B63] dark:bg-white/10 dark:text-[#8BA098]'
                      }`}
                    >
                      {pref.enabled ? 'مفعّل' : 'متوقف'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                    <label className="space-y-1">
                      <span className="text-[#586B63] dark:text-[#8BA098]">تنبيه قبل الأذان</span>
                      <select
                        value={pref.preAlertMinutes}
                        onChange={(e) =>
                          onUpdatePrayerPref(id, { preAlertMinutes: Number(e.target.value) })
                        }
                        className="min-h-[40px] w-full rounded-xl border border-[#DCE3DF] bg-white px-2.5 text-xs font-medium dark:border-white/15 dark:bg-[#0D1614]"
                      >
                        <option value={0}>بدون تنبيه</option>
                        <option value={5}>قبل 5 دقائق</option>
                        <option value={10}>قبل 10 دقائق</option>
                        <option value={15}>قبل 15 دقيقة</option>
                        <option value={30}>قبل 30 دقيقة</option>
                      </select>
                    </label>
                    {id !== 'sunrise' && (
                      <label className="space-y-1">
                        <span className="text-[#586B63] dark:text-[#8BA098]">تذكير بعد الأذان</span>
                        <select
                          value={pref.postReminderMinutes}
                          onChange={(e) =>
                            onUpdatePrayerPref(id, { postReminderMinutes: Number(e.target.value) })
                          }
                          className="min-h-[40px] w-full rounded-xl border border-[#DCE3DF] bg-white px-2.5 text-xs font-medium dark:border-white/15 dark:bg-[#0D1614]"
                        >
                          <option value={0}>بدون تذكير</option>
                          <option value={15}>بعد 15 دقيقة</option>
                          <option value={30}>بعد 30 دقيقة</option>
                        </select>
                      </label>
                    )}
                    <label className="space-y-1">
                      <span className="text-[#586B63] dark:text-[#8BA098]">تعديل الوقت (دقيقة)</span>
                      <select
                        value={pref.offsetMinutes}
                        onChange={(e) =>
                          onUpdatePrayerPref(id, { offsetMinutes: Number(e.target.value) })
                        }
                        className="min-h-[40px] w-full rounded-xl border border-[#DCE3DF] bg-white px-2.5 text-xs font-medium tabular-nums dark:border-white/15 dark:bg-[#0D1614]"
                      >
                        {[-10, -5, -3, -2, -1, 0, 1, 2, 3, 5, 10].map((v) => (
                          <option key={v} value={v}>
                            {v === 0 ? 'تلقائي (0)' : v > 0 ? `+${v} دقيقة` : `${v} دقيقة`}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Left Column: Location, Calculation Method, Appearance, Install */}
      <div className="space-y-5 lg:col-span-5">
        {/* Location Picker */}
        <section className="rounded-3xl border border-[#DCE3DF] bg-white p-5 dark:border-white/10 dark:bg-[#121C1A]">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">الموقع والمدينة</h2>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0E6245] dark:text-[#5FD3A6]">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{settings.locationName}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onDetectGps}
            disabled={gpsLoading}
            className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#E6F0EC] px-4 text-sm font-semibold text-[#0E6245] transition-colors hover:bg-[#D4E6DF] disabled:opacity-60 dark:bg-[#1E825E]/20 dark:text-[#6EE7B7]"
          >
            <Crosshair className="h-4 w-4" aria-hidden="true" />
            <span>{gpsLoading ? 'جارٍ تحديد موقعك...' : 'تحديد الموقع تلقائياً (GPS)'}</span>
          </button>

          {gpsMessage && (
            <p className="mt-2 text-xs text-[#586B63] dark:text-[#8BA098]">{gpsMessage}</p>
          )}

          <div className="relative mt-4">
            <Search
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B9B94]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={citySearch}
              onChange={(e) => setCitySearch(e.target.value)}
              placeholder="ابحث عن مدينة (الرياض، القاهرة، دبي...)"
              className="min-h-[44px] w-full rounded-xl border border-[#DCE3DF] bg-[#F8FAF9] pr-9 pl-3 text-sm outline-none focus:border-[#0E6245] dark:border-white/15 dark:bg-[#0D1614]"
            />
          </div>

          <div className="mt-3 grid max-h-56 grid-cols-2 gap-2 overflow-y-auto pl-0.5">
            {filteredCities.map((city) => {
              const active = settings.locationName === city.name && !settings.isGps;
              return (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => onSelectCity(city)}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-right text-xs transition-colors ${
                    active
                      ? 'border-[#0E6245] bg-[#0E6245] text-white dark:border-[#1E825E] dark:bg-[#1E825E]'
                      : 'border-[#DCE3DF] bg-white hover:border-[#0E6245]/40 dark:border-white/10 dark:bg-white/[0.03]'
                  }`}
                >
                  <p className="truncate font-bold">{city.name}</p>
                  <p
                    className={`truncate text-[10px] ${
                      active ? 'text-white/80' : 'text-[#586B63] dark:text-[#8BA098]'
                    }`}
                  >
                    {city.country}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Calculation Method & Hijri */}
        <section className="space-y-4 rounded-3xl border border-[#DCE3DF] bg-white p-5 dark:border-white/10 dark:bg-[#121C1A]">
          <h2 className="text-base font-bold">طريقة الحساب والتقويم</h2>

          <label className="block space-y-1.5 text-xs">
            <span className="font-medium text-[#586B63] dark:text-[#8BA098]">
              جهة حساب المواقيت
            </span>
            <select
              value={settings.method}
              onChange={(e) =>
                onUpdateSettings({ method: e.target.value as AppSettings['method'] })
              }
              className="min-h-[44px] w-full rounded-xl border border-[#DCE3DF] bg-white px-3 text-sm font-medium dark:border-white/15 dark:bg-[#0D1614]"
            >
              {CALCULATION_METHODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.region})
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-1.5 text-xs">
            <span className="font-medium text-[#586B63] dark:text-[#8BA098]">
              المذهب الفقهي (وقت العصر)
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateSettings({ madhhab: 'shafi' })}
                className={`min-h-[42px] rounded-xl border text-xs font-semibold ${
                  settings.madhhab === 'shafi'
                    ? 'border-[#0E6245] bg-[#E6F0EC] text-[#0E6245] dark:border-[#34A87E] dark:bg-[#1E825E]/20 dark:text-[#6EE7B7]'
                    : 'border-[#DCE3DF] dark:border-white/15'
                }`}
              >
                الجمهور (شافعي/مالكي/حنبلي)
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ madhhab: 'hanafi' })}
                className={`min-h-[42px] rounded-xl border text-xs font-semibold ${
                  settings.madhhab === 'hanafi'
                    ? 'border-[#0E6245] bg-[#E6F0EC] text-[#0E6245] dark:border-[#34A87E] dark:bg-[#1E825E]/20 dark:text-[#6EE7B7]'
                    : 'border-[#DCE3DF] dark:border-white/15'
                }`}
              >
                المذهب الحنفي
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1.5">
              <span className="font-medium text-[#586B63] dark:text-[#8BA098]">
                تعديل التاريخ الهجري
              </span>
              <select
                value={settings.hijriOffset}
                onChange={(e) => onUpdateSettings({ hijriOffset: Number(e.target.value) })}
                className="min-h-[42px] w-full rounded-xl border border-[#DCE3DF] bg-white px-2.5 text-sm font-medium tabular-nums dark:border-white/15 dark:bg-[#0D1614]"
              >
                {[-2, -1, 0, 1, 2].map((d) => (
                  <option key={d} value={d}>
                    {d === 0 ? 'قياسي (0)' : d > 0 ? `+${d} يوم` : `${d} يوم`}
                  </option>
                ))}
              </select>
            </label>
            <div className="space-y-1.5">
              <span className="font-medium text-[#586B63] dark:text-[#8BA098]">نظام الساعة</span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ use24Hour: false })}
                  className={`min-h-[42px] rounded-xl border text-xs font-semibold tabular-nums ${
                    !settings.use24Hour
                      ? 'border-[#0E6245] bg-[#E6F0EC] text-[#0E6245] dark:border-[#34A87E] dark:bg-[#1E825E]/20 dark:text-[#6EE7B7]'
                      : 'border-[#DCE3DF] dark:border-white/15'
                  }`}
                >
                  12 ساعة
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ use24Hour: true })}
                  className={`min-h-[42px] rounded-xl border text-xs font-semibold tabular-nums ${
                    settings.use24Hour
                      ? 'border-[#0E6245] bg-[#E6F0EC] text-[#0E6245] dark:border-[#34A87E] dark:bg-[#1E825E]/20 dark:text-[#6EE7B7]'
                      : 'border-[#DCE3DF] dark:border-white/15'
                  }`}
                >
                  24 ساعة
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Appearance & Install App */}
        <section className="space-y-4 rounded-3xl border border-[#DCE3DF] bg-white p-5 dark:border-white/10 dark:bg-[#121C1A]">
          <h2 className="text-base font-bold">المظهر وتثبيت التطبيق</h2>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'light' })}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border text-sm font-semibold ${
                settings.theme === 'light'
                  ? 'border-[#0E6245] bg-[#E6F0EC] text-[#0E6245]'
                  : 'border-[#DCE3DF] dark:border-white/15'
              }`}
            >
              <Sun className="h-4 w-4" aria-hidden="true" />
              <span>نهاري</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'dark' })}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border text-sm font-semibold ${
                settings.theme === 'dark'
                  ? 'border-[#34A87E] bg-[#1E825E]/25 text-[#6EE7B7]'
                  : 'border-[#DCE3DF] dark:border-white/15'
              }`}
            >
              <Moon className="h-4 w-4" aria-hidden="true" />
              <span>ليلي</span>
            </button>
          </div>

          <PWAInstallButton variant="card" />
        </section>
      </div>
    </div>
  );
};
