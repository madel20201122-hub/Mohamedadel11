import React, { useMemo, useState } from 'react';
import { Check, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { ADHKAR_CATEGORIES, TASBIH_PRESETS } from '../data/adhkar';
import { playTasbihClick, triggerHaptic } from '../lib/audioEngine';

interface AdhkarViewProps {
  tasbihTotal: number;
  tasbihDaily: number;
  tasbihSound: boolean;
  tasbihTarget: number;
  adhkarProgress: Record<string, number>;
  onIncrementTasbih: () => void;
  onToggleTasbihSound: () => void;
  onChangeTasbihTarget: (target: number) => void;
  onTapDhikr: (id: string, target: number) => void;
  onResetCategory: (ids: string[]) => void;
}

export const AdhkarView: React.FC<AdhkarViewProps> = ({
  tasbihTotal,
  tasbihDaily,
  tasbihSound,
  tasbihTarget,
  adhkarProgress,
  onIncrementTasbih,
  onToggleTasbihSound,
  onChangeTasbihTarget,
  onTapDhikr,
  onResetCategory,
}) => {
  const [section, setSection] = useState<'adhkar' | 'tasbih'>('adhkar');
  const [activeCategoryId, setActiveCategoryId] = useState<string>('after_prayer');
  const [activePresetId, setActivePresetId] = useState<string>(TASBIH_PRESETS[0].id);
  const [sessionCount, setSessionCount] = useState<number>(0);

  const activeCategory = useMemo(
    () => ADHKAR_CATEGORIES.find((c) => c.id === activeCategoryId) ?? ADHKAR_CATEGORIES[0],
    [activeCategoryId]
  );

  const activePreset = useMemo(
    () => TASBIH_PRESETS.find((p) => p.id === activePresetId) ?? TASBIH_PRESETS[0],
    [activePresetId]
  );

  const categoryCompleted = activeCategory.items.filter(
    (item) => (adhkarProgress[item.id] ?? 0) >= item.target
  ).length;

  const progressRatio = tasbihTarget > 0 ? Math.min(1, (sessionCount % tasbihTarget || (sessionCount > 0 && sessionCount % tasbihTarget === 0 ? tasbihTarget : 0)) / tasbihTarget) : 0;
  const ringR = 92;
  const ringC = 2 * Math.PI * ringR;
  const ringDashOffset = ringC * (1 - progressRatio);

  const handleTasbihTap = () => {
    const next = sessionCount + 1;
    setSessionCount(next);
    onIncrementTasbih();
    if (tasbihSound) playTasbihClick();
    if (tasbihTarget > 0 && next % tasbihTarget === 0) {
      triggerHaptic(50);
    } else {
      triggerHaptic(12);
    }
  };

  return (
    <div className="animate-fade-soft space-y-5">
      {/* Mode Switcher */}
      <div className="mx-auto flex max-w-sm items-center gap-1 rounded-2xl bg-[#E4EAE7] p-1 dark:bg-white/10">
        <button
          type="button"
          onClick={() => setSection('adhkar')}
          className={`min-h-[42px] flex-1 rounded-xl text-sm font-semibold transition-colors ${
            section === 'adhkar'
              ? 'bg-white text-[#11211B] shadow-sm dark:bg-[#121C1A] dark:text-[#EDF2F0]'
              : 'text-[#586B63] dark:text-[#8BA098]'
          }`}
        >
          الأذكار اليومية
        </button>
        <button
          type="button"
          onClick={() => setSection('tasbih')}
          className={`min-h-[42px] flex-1 rounded-xl text-sm font-semibold transition-colors ${
            section === 'tasbih'
              ? 'bg-white text-[#11211B] shadow-sm dark:bg-[#121C1A] dark:text-[#EDF2F0]'
              : 'text-[#586B63] dark:text-[#8BA098]'
          }`}
        >
          المسبحة الرقمية
        </button>
      </div>

      {section === 'adhkar' ? (
        <div className="space-y-4">
          {/* Category Selector */}
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            {ADHKAR_CATEGORIES.map((cat) => {
              const active = cat.id === activeCategoryId;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategoryId(cat.id)}
                  className={`min-h-[42px] shrink-0 rounded-xl border px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#0E6245] bg-[#0E6245] text-white dark:border-[#1E825E] dark:bg-[#1E825E]'
                      : 'border-[#DCE3DF] bg-white text-[#11211B] hover:border-[#0E6245]/40 dark:border-white/10 dark:bg-[#121C1A] dark:text-[#EDF2F0]'
                  }`}
                >
                  {cat.title}
                </button>
              );
            })}
          </div>

          {/* Header Summary */}
          <div className="flex items-center justify-between gap-4 px-1">
            <div>
              <h2 className="text-lg font-bold">{activeCategory.title}</h2>
              <p className="text-xs text-[#586B63] dark:text-[#8BA098]">
                {activeCategory.subtitle} · {categoryCompleted} من {activeCategory.items.length}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onResetCategory(activeCategory.items.map((i) => i.id))}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DCE3DF] bg-white px-3 text-xs font-medium text-[#586B63] hover:text-[#11211B] dark:border-white/10 dark:bg-[#121C1A] dark:text-[#8BA098]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>إعادة</span>
            </button>
          </div>

          {/* Adhkar Cards Grid */}
          <div className="grid gap-3.5 lg:grid-cols-2">
            {activeCategory.items.map((item) => {
              const count = adhkarProgress[item.id] ?? 0;
              const remaining = Math.max(0, item.target - count);
              const done = remaining === 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (!done) {
                      onTapDhikr(item.id, item.target);
                      triggerHaptic(12);
                    }
                  }}
                  className={`flex flex-col justify-between rounded-3xl border p-5 text-right transition-colors ${
                    done
                      ? 'border-[#0E6245]/30 bg-[#E6F0EC]/60 dark:border-[#34A87E]/30 dark:bg-[#1E825E]/15'
                      : 'border-[#DCE3DF] bg-white hover:border-[#0E6245]/45 dark:border-white/10 dark:bg-[#121C1A] dark:hover:border-[#34A87E]/45'
                  }`}
                >
                  <p className="font-arabic-display text-[21px] leading-[1.95] text-[#11211B] dark:text-[#EDF2F0]">
                    {item.text}
                  </p>
                  <div className="mt-5 flex w-full items-center justify-between border-t border-[#E4EAE7]/80 pt-3 dark:border-white/10">
                    <span className="text-xs text-[#586B63] dark:text-[#8BA098]">{item.note}</span>
                    <span
                      className={`inline-flex items-center gap-1 text-sm font-bold tabular-nums ${
                        done
                          ? 'text-[#0E6245] dark:text-[#5FD3A6]'
                          : 'text-[#8D6824] dark:text-[#E7CA82]'
                      }`}
                    >
                      {done ? (
                        <>
                          <Check className="h-4 w-4" aria-hidden="true" />
                          <span>مكتمل</span>
                        </>
                      ) : (
                        <span>المتبقي: {remaining} / {item.target}</span>
                      )}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="mx-auto grid max-w-4xl gap-5 lg:grid-cols-12 lg:items-center">
          {/* Tasbih Ring Area */}
          <section className="flex flex-col items-center rounded-3xl border border-[#DCE3DF] bg-white p-6 sm:p-8 lg:col-span-7 dark:border-white/10 dark:bg-[#121C1A]">
            <p className="font-arabic-display text-center text-2xl font-bold text-[#11211B] dark:text-[#EDF2F0]">
              {activePreset.text}
            </p>
            <p className="mt-1 text-xs text-[#586B63] tabular-nums dark:text-[#8BA098]">
              {tasbihTarget > 0
                ? `الهدف الحالي: ${tasbihTarget} · عدد الدورات: ${Math.floor(sessionCount / tasbihTarget)}`
                : 'تسبيح مفتوح بدون حد'}
            </p>

            {/* Giant Tactile Circle Button */}
            <button
              type="button"
              onClick={handleTasbihTap}
              className="group relative mt-6 flex h-56 w-56 items-center justify-center rounded-full bg-[#F4F6F5] transition-transform active:scale-[0.97] dark:bg-[#0D1614]"
              aria-label="اضغط للتسبيح"
            >
              <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 220 220" aria-hidden="true">
                <circle
                  cx="110"
                  cy="110"
                  r={ringR}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.1"
                  strokeWidth="8"
                />
                {tasbihTarget > 0 && (
                  <circle
                    cx="110"
                    cy="110"
                    r={ringR}
                    fill="none"
                    stroke="#0E6245"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={ringC}
                    strokeDashoffset={ringDashOffset}
                    className="transition-all duration-150 dark:stroke-[#34A87E]"
                  />
                )}
              </svg>
              <div className="relative text-center">
                <span className="block text-5xl font-bold tracking-tight text-[#11211B] tabular-nums dark:text-[#EDF2F0]">
                  {sessionCount}
                </span>
                <span className="mt-1 block text-xs font-medium text-[#586B63] dark:text-[#8BA098]">
                  اضغط للعدّ
                </span>
              </div>
            </button>

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={onToggleTasbihSound}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#DCE3DF] px-4 text-xs font-semibold text-[#11211B] hover:bg-[#F4F6F5] dark:border-white/15 dark:text-[#EDF2F0] dark:hover:bg-white/10"
              >
                {tasbihSound ? (
                  <>
                    <Volume2 className="h-4 w-4 text-[#0E6245] dark:text-[#5FD3A6]" />
                    <span>صوت النقر مفعّل</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="h-4 w-4 text-[#8B9B94]" />
                    <span>صوت النقر متوقف</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setSessionCount(0)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#DCE3DF] px-4 text-xs font-semibold text-[#586B63] hover:bg-[#F4F6F5] dark:border-white/15 dark:text-[#8BA098] dark:hover:bg-white/10"
              >
                <RotateCcw className="h-4 w-4" />
                <span>تصفير العدّاد</span>
              </button>
            </div>
          </section>

          {/* Presets & Totals */}
          <section className="space-y-4 lg:col-span-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-[#DCE3DF] bg-white p-4 dark:border-white/10 dark:bg-[#121C1A]">
                <p className="text-xs text-[#586B63] dark:text-[#8BA098]">تسبيح اليوم</p>
                <p className="mt-1 text-2xl font-bold text-[#0E6245] tabular-nums dark:text-[#5FD3A6]">
                  {tasbihDaily}
                </p>
              </div>
              <div className="rounded-2xl border border-[#DCE3DF] bg-white p-4 dark:border-white/10 dark:bg-[#121C1A]">
                <p className="text-xs text-[#586B63] dark:text-[#8BA098]">الإجمالي المحفوظ</p>
                <p className="mt-1 text-2xl font-bold tabular-nums">{tasbihTotal}</p>
              </div>
            </div>

            <div className="rounded-3xl border border-[#DCE3DF] bg-white p-5 dark:border-white/10 dark:bg-[#121C1A]">
              <h3 className="text-sm font-bold">الهدف</h3>
              <div className="mt-2.5 grid grid-cols-4 gap-2">
                {[
                  { value: 33, label: '33' },
                  { value: 99, label: '99' },
                  { value: 100, label: '100' },
                  { value: 0, label: 'مفتوح' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChangeTasbihTarget(opt.value)}
                    className={`min-h-[40px] rounded-xl text-xs font-semibold tabular-nums transition-colors ${
                      tasbihTarget === opt.value
                        ? 'bg-[#0E6245] text-white dark:bg-[#1E825E]'
                        : 'bg-[#F4F6F5] text-[#11211B] dark:bg-white/5 dark:text-[#EDF2F0]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <h3 className="mt-5 text-sm font-bold">اختر الذكر</h3>
              <div className="mt-2.5 space-y-1.5">
                {TASBIH_PRESETS.map((preset) => {
                  const active = preset.id === activePresetId;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setActivePresetId(preset.id);
                        setSessionCount(0);
                      }}
                      className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-3.5 text-right text-sm font-medium transition-colors ${
                        active
                          ? 'bg-[#E6F0EC] text-[#0E6245] dark:bg-[#1E825E]/20 dark:text-[#6EE7B7]'
                          : 'hover:bg-[#F4F6F5] dark:hover:bg-white/5'
                      }`}
                    >
                      <span className="truncate">{preset.text}</span>
                      <span className="text-[11px] opacity-70 tabular-nums">{preset.defaultTarget}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
