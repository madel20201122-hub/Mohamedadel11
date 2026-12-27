import React from 'react';
import { Bell, CheckCircle2, Loader2, Play, VolumeX, X } from 'lucide-react';
import { ActiveAdhanAlert, FardPrayerId } from '../types/prayer';
import { AudioPlaybackStatus } from '../lib/audioEngine';

interface AdhanAlertBannerProps {
  alert: ActiveAdhanAlert;
  audioStatus: AudioPlaybackStatus;
  audioError?: string;
  onDismiss: () => void;
  onStopSound: () => void;
  onReplaySound: () => void;
  onMarkPrayed?: (prayerId: FardPrayerId) => void;
}

export const AdhanAlertBanner: React.FC<AdhanAlertBannerProps> = ({
  alert,
  audioStatus,
  audioError,
  onDismiss,
  onStopSound,
  onReplaySound,
  onMarkPrayed,
}) => {
  const isFard = alert.prayerId !== 'sunrise';

  const heading =
    alert.kind === 'adhan'
      ? `حان الآن وقت أذان ${alert.prayerName}`
      : alert.kind === 'pre_alert'
        ? `اقترب موعد صلاة ${alert.prayerName}`
        : `تذكير بأداء صلاة ${alert.prayerName}`;

  const subtitleParts = [
    alert.kind === 'adhan'
      ? `الساعة ${alert.timeLabel}`
      : alert.kind === 'pre_alert'
        ? `تبقى ${alert.minutesDelta ?? 10} دقائق · ${alert.timeLabel}`
        : `مضى ${alert.minutesDelta ?? 15} دقيقة على الأذان`,
  ];
  if (alert.voiceLabel) {
    subtitleParts.push(alert.voiceLabel);
  }
  const subtitle = subtitleParts.join(' · ');

  return (
    <div
      className="fixed inset-x-0 top-0 z-50 flex justify-center p-3 pt-safe"
      role="alertdialog"
      aria-live="assertive"
      aria-label={heading}
    >
      <div className="animate-banner-drop w-full max-w-lg rounded-2xl border border-[#B48A3E]/35 bg-[#0B231B]/95 p-4 text-white shadow-2xl backdrop-blur-xl">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#B48A3E]/20 text-[#E7CA82]">
            {audioStatus === 'loading' ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            ) : (
              <Bell className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold leading-snug">{heading}</h3>
            <p className="mt-0.5 text-xs text-white/80 tabular-nums">{subtitle}</p>
            {audioError && (
              <p className="mt-1 text-[11px] text-[#F5D082]">{audioError}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              onStopSound();
              onDismiss();
            }}
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white"
            aria-label="إغلاق التنبيه"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {isFard && onMarkPrayed && (
            <button
              type="button"
              onClick={() => {
                onMarkPrayed(alert.prayerId as FardPrayerId);
                onStopSound();
                onDismiss();
              }}
              className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1E825E] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#25966D]"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>سُجّلت صلاتي</span>
            </button>
          )}
          {audioStatus === 'playing' || audioStatus === 'loading' ? (
            <button
              type="button"
              onClick={onStopSound}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-white/12 px-4 text-xs font-semibold text-white transition-colors hover:bg-white/20"
            >
              <VolumeX className="h-4 w-4" aria-hidden="true" />
              <span>إيقاف الأذان</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onReplaySound}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-white/12 px-4 text-xs font-semibold text-white transition-colors hover:bg-white/20"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>تشغيل الأذان</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
