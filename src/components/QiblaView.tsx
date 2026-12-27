import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Compass, MapPin, Navigation } from 'lucide-react';
import { AppSettings } from '../types/prayer';
import { computeDaySchedule, getDirectionLabel } from '../lib/prayerEngine';
import { triggerHaptic } from '../lib/audioEngine';

interface QiblaViewProps {
  settings: AppSettings;
  onOpenCitySettings: () => void;
}

export const QiblaView: React.FC<QiblaViewProps> = ({ settings, onOpenCitySettings }) => {
  const [heading, setHeading] = useState<number>(0);
  const [compassActive, setCompassActive] = useState(false);
  const [compassMessage, setCompassMessage] = useState<string>('');
  const wasAlignedRef = useRef(false);

  const schedule = useMemo(() => computeDaySchedule(new Date(), settings), [settings]);
  const qiblaBearing = Math.round(schedule.qiblaBearing);
  const relativeAngle = ((qiblaBearing - heading) % 360 + 360) % 360;
  const shortestDiff = Math.min(relativeAngle, 360 - relativeAngle);
  const isAligned = shortestDiff <= 6;

  useEffect(() => {
    if (isAligned && !wasAlignedRef.current) {
      triggerHaptic(35);
    }
    wasAlignedRef.current = isAligned;
  }, [isAligned]);

  useEffect(() => {
    if (!compassActive) return;

    const handleOrientation = (event: DeviceOrientationEvent) => {
      const webkitEvent = event as DeviceOrientationEvent & { webkitCompassHeading?: number };
      if (typeof webkitEvent.webkitCompassHeading === 'number') {
        setHeading(webkitEvent.webkitCompassHeading);
      } else if (typeof event.alpha === 'number') {
        setHeading((360 - event.alpha) % 360);
      }
    };

    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation, true);
    };
  }, [compassActive]);

  const enableCompass = async () => {
    const DO = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof DO !== 'undefined' && typeof DO.requestPermission === 'function') {
      try {
        const res = await DO.requestPermission();
        if (res === 'granted') {
          setCompassActive(true);
          setCompassMessage('تم تفعيل بوصلة الآيفون بنجاح. وجّه الهاتف أفقياً.');
        } else {
          setCompassMessage('تم رفض إذن البوصلة. يمكنك تحريك المؤشر يدوياً أدناه.');
        }
      } catch {
        setCompassMessage('تعذّر الوصول إلى مستشعر البوصلة. استخدم التوجيه اليدوي.');
      }
    } else if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
      setCompassActive(true);
      setCompassMessage('البوصلة مفعّلة. في حال عدم وجود مستشعر يمكنك استخدام المؤشر اليدوي.');
    } else {
      setCompassMessage('هذا الجهاز لا يدعم مستشعر البوصلة مباشرة.');
    }
  };

  return (
    <div className="animate-fade-soft mx-auto grid max-w-4xl gap-6 lg:grid-cols-12 lg:items-center">
      {/* Compass Dial */}
      <section className="flex flex-col items-center rounded-3xl border border-[#DCE3DF] bg-white p-6 sm:p-8 lg:col-span-7 dark:border-white/10 dark:bg-[#121C1A]">
        <div
          className={`mb-5 text-center text-sm font-semibold transition-colors ${
            isAligned
              ? 'text-[#0E6245] dark:text-[#5FD3A6]'
              : 'text-[#586B63] dark:text-[#8BA098]'
          }`}
        >
          {isAligned
            ? 'أنت متجه نحو القبلة الآن'
            : `أدر جهازك حتى يتطابق سهم الكعبة مع الأعلى (الفرق ${Math.round(shortestDiff)}°)`}
        </div>

        <div className="relative h-72 w-72 sm:h-80 sm:w-80">
          {/* Fixed top pointer */}
          <div
            className="absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-2"
            aria-hidden="true"
          >
            <div
              className={`h-5 w-1.5 rounded-full transition-colors ${
                isAligned ? 'bg-[#0E6245] dark:bg-[#5FD3A6]' : 'bg-[#B48A3E]'
              }`}
            />
          </div>

          {/* Rotating Compass Ring */}
          <svg
            viewBox="0 0 300 300"
            className="h-full w-full transition-transform duration-150 ease-out"
            style={{ transform: `rotate(${-heading}deg)` }}
            aria-label={`بوصلة القبلة، زاوية القبلة ${qiblaBearing} درجة`}
          >
            {/* Outer Ring */}
            <circle
              cx="150"
              cy="150"
              r="138"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.16"
              strokeWidth="2"
            />
            <circle
              cx="150"
              cy="150"
              r="122"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.08"
              strokeWidth="1"
            />

            {/* Tick Marks */}
            {Array.from({ length: 72 }).map((_, i) => {
              const deg = i * 5;
              const isMajor = deg % 90 === 0;
              const isMid = deg % 30 === 0;
              const rad = ((deg - 90) * Math.PI) / 180;
              const r1 = isMajor ? 124 : isMid ? 128 : 132;
              const r2 = 138;
              return (
                <line
                  key={deg}
                  x1={150 + r1 * Math.cos(rad)}
                  y1={150 + r1 * Math.sin(rad)}
                  x2={150 + r2 * Math.cos(rad)}
                  y2={150 + r2 * Math.sin(rad)}
                  stroke="currentColor"
                  strokeOpacity={isMajor ? 0.8 : isMid ? 0.45 : 0.2}
                  strokeWidth={isMajor ? 2.5 : 1}
                />
              );
            })}

            {/* Cardinal Letters */}
            <text x="150" y="34" textAnchor="middle" className="fill-current text-[14px] font-bold">
              ش
            </text>
            <text x="266" y="155" textAnchor="middle" className="fill-current text-[13px] opacity-60">
              شر
            </text>
            <text x="150" y="276" textAnchor="middle" className="fill-current text-[13px] opacity-60">
              ج
            </text>
            <text x="34" y="155" textAnchor="middle" className="fill-current text-[13px] opacity-60">
              غ
            </text>

            {/* Qibla Direction Needle */}
            <g transform={`rotate(${qiblaBearing} 150 150)`}>
              <line
                x1="150"
                y1="150"
                x2="150"
                y2="46"
                stroke={isAligned ? '#0E6245' : '#B48A3E'}
                strokeWidth="4"
                strokeLinecap="round"
              />
              <polygon
                points="150,26 141,48 159,48"
                fill={isAligned ? '#0E6245' : '#B48A3E'}
              />
              {/* Minimalist Kaaba emblem near tip */}
              <rect
                x="140"
                y="62"
                width="20"
                height="20"
                rx="3"
                fill="#11211B"
                stroke="#E7CA82"
                strokeWidth="1.5"
              />
              <line x1="140" y1="68" x2="160" y2="68" stroke="#E7CA82" strokeWidth="2" />
            </g>

            {/* Center Pivot */}
            <circle cx="150" cy="150" r="8" fill={isAligned ? '#0E6245' : '#B48A3E'} />
            <circle cx="150" cy="150" r="3" fill="#ffffff" />
          </svg>
        </div>

        {/* Manual Rotation Control for Desktop / Fine Calibration */}
        <div className="mt-6 w-full max-w-xs">
          <div className="flex items-center justify-between text-xs text-[#586B63] dark:text-[#8BA098]">
            <span>اتجاه الجهاز الحالي</span>
            <span className="font-semibold tabular-nums">{Math.round(heading)}°</span>
          </div>
          <input
            type="range"
            min={0}
            max={359}
            value={Math.round(heading)}
            onChange={(e) => setHeading(Number(e.target.value))}
            className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#E4EAE7] accent-[#0E6245] dark:bg-white/15 dark:accent-[#34A87E]"
            aria-label="تدوير البوصلة يدوياً"
          />
        </div>
      </section>

      {/* Info Panel */}
      <section className="space-y-4 lg:col-span-5">
        <div className="rounded-3xl border border-[#DCE3DF] bg-white p-5 dark:border-white/10 dark:bg-[#121C1A]">
          <h2 className="text-lg font-bold">بيانات اتجاه القبلة</h2>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-[#E4EAE7] pb-3 dark:border-white/10">
              <span className="text-[#586B63] dark:text-[#8BA098]">زاوية القبلة من الشمال</span>
              <span className="text-base font-bold tabular-nums">
                {qiblaBearing}° ({getDirectionLabel(qiblaBearing)})
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-[#E4EAE7] pb-3 dark:border-white/10">
              <span className="text-[#586B63] dark:text-[#8BA098]">المسافة إلى الكعبة المشرفة</span>
              <span className="text-base font-bold tabular-nums">
                {schedule.distanceToKaabaKm.toLocaleString('en-US')} كم
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#586B63] dark:text-[#8BA098]">الموقع الحالي</span>
              <button
                type="button"
                onClick={onOpenCitySettings}
                className="inline-flex items-center gap-1 font-semibold text-[#0E6245] hover:underline dark:text-[#5FD3A6]"
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{settings.locationName}</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={enableCompass}
            className="mt-5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#0E6245] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0A4D36] dark:bg-[#1E825E] dark:hover:bg-[#25966D]"
          >
            {compassActive ? (
              <Navigation className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Compass className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{compassActive ? 'إعادة معايرة البوصلة' : 'تفعيل بوصلة الآيفون الحية'}</span>
          </button>

          {compassMessage && (
            <p className="mt-3 text-xs leading-relaxed text-[#586B63] dark:text-[#8BA098]">
              {compassMessage}
            </p>
          )}
        </div>
      </section>
    </div>
  );
};
