import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react';
import { DayPrayerLog, FardPrayerId, PrayerStatus, QadaCounts } from '../types/prayer';
import { FARD_PRAYERS, formatDateKey, getArabicWeekdayShort, PRAYER_META } from '../lib/prayerEngine';
import {
  EMPTY_DAY_LOG,
  getDayCompletionCount,
  getStatusLabel,
  getStreakDays,
  isCompletedStatus,
} from '../lib/storage';

interface TrackerViewProps {
  now: Date;
  logs: Record<string, DayPrayerLog>;
  qada: QadaCounts;
  onSetPrayerStatus: (dateKey: string, prayerId: FardPrayerId, status: PrayerStatus) => void;
  onAdjustQada: (prayerId: FardPrayerId, delta: number) => void;
}

export const TrackerView: React.FC<TrackerViewProps> = ({
  now,
  logs,
  qada,
  onSetPrayerStatus,
  onAdjustQada,
}) => {
  const [monthCursor, setMonthCursor] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1));
  const [selectedKey, setSelectedKey] = useState(() => formatDateKey(now));

  const monthLabel = useMemo(() => {
    return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
      month: 'long',
      year: 'numeric',
    }).format(monthCursor);
  }, [monthCursor]);

  const calendarCells = useMemo(() => {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const firstDay = new Date(year, month, 1).getDay(); // 0 = Sunday
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: ({ key: string; day: number; count: number } | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(year, month, d, 12);
      const key = formatDateKey(dateObj);
      cells.push({ key, day: d, count: getDayCompletionCount(logs[key]) });
    }
    return cells;
  }, [monthCursor, logs]);

  const weeklySeries = useMemo(() => {
    const arr: { key: string; label: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 12);
      const key = formatDateKey(d);
      arr.push({
        key,
        label: i === 0 ? 'اليوم' : getArabicWeekdayShort(d),
        count: getDayCompletionCount(logs[key]),
      });
    }
    return arr;
  }, [now, logs]);

  const monthlyTotals = useMemo(() => {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const counts = { jamaah: 0, on_time: 0, late: 0, missed: 0, totalCompleted: 0 };
    for (let d = 1; d <= daysInMonth; d++) {
      const key = formatDateKey(new Date(year, month, d, 12));
      const log = logs[key];
      if (!log) continue;
      FARD_PRAYERS.forEach((p) => {
        const s = log[p];
        if (s === 'jamaah') counts.jamaah++;
        else if (s === 'on_time') counts.on_time++;
        else if (s === 'late') counts.late++;
        else if (s === 'missed') counts.missed++;
        if (isCompletedStatus(s)) counts.totalCompleted++;
      });
    }
    return counts;
  }, [monthCursor, logs]);

  const streakDays = useMemo(() => getStreakDays(logs, now), [logs, now]);
  const selectedDayLog = logs[selectedKey] ?? EMPTY_DAY_LOG;
  const totalQadaRemaining = FARD_PRAYERS.reduce((sum, p) => sum + (qada[p] || 0), 0);

  return (
    <div className="animate-fade-soft space-y-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:space-y-0">
      {/* Right column: Summary KPIs + Monthly Heatmap Calendar */}
      <div className="space-y-5 lg:col-span-7">
        {/* Top Metrics */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-[#DCE3DF] bg-white p-4 dark:border-white/10 dark:bg-[#121C1A]">
            <p className="text-xs text-[#586B63] dark:text-[#8BA098]">أيام الالتزام</p>
            <p className="mt-1 text-2xl font-bold text-[#0E6245] tabular-nums dark:text-[#5FD3A6]">
              {streakDays}
            </p>
          </div>
          <div className="rounded-2xl border border-[#DCE3DF] bg-white p-4 dark:border-white/10 dark:bg-[#121C1A]">
            <p className="text-xs text-[#586B63] dark:text-[#8BA098]">مكتملة هذا الشهر</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{monthlyTotals.totalCompleted}</p>
          </div>
          <div className="rounded-2xl border border-[#DCE3DF] bg-white p-4 dark:border-white/10 dark:bg-[#121C1A]">
            <p className="text-xs text-[#586B63] dark:text-[#8BA098]">في جماعة</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{monthlyTotals.jamaah}</p>
          </div>
          <div className="rounded-2xl border border-[#DCE3DF] bg-white p-4 dark:border-white/10 dark:bg-[#121C1A]">
            <p className="text-xs text-[#586B63] dark:text-[#8BA098]">صلوات القضاء</p>
            <p className="mt-1 text-2xl font-bold text-[#8D6824] tabular-nums dark:text-[#E7CA82]">
              {totalQadaRemaining}
            </p>
          </div>
        </section>

        {/* Monthly Heatmap */}
        <section className="rounded-3xl border border-[#DCE3DF] bg-white p-5 dark:border-white/10 dark:bg-[#121C1A]">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">{monthLabel}</h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setMonthCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))
                }
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[#586B63] hover:bg-[#F4F6F5] dark:hover:bg-white/10"
                aria-label="الشهر السابق"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setMonthCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))
                }
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[#586B63] hover:bg-[#F4F6F5] dark:hover:bg-white/10"
                aria-label="الشهر التالي"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-[11px] text-[#586B63] dark:text-[#8BA098]">
            {['أحد', 'إثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'].map((d) => (
              <span key={d} className="py-1 font-medium">
                {d}
              </span>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} />;
              const isSelected = cell.key === selectedKey;
              let bg = 'bg-[#F4F6F5] text-[#11211B] dark:bg-white/5 dark:text-[#EDF2F0]';
              if (cell.count === 5) {
                bg = 'bg-[#0E6245] text-white dark:bg-[#1E825E]';
              } else if (cell.count >= 3) {
                bg = 'bg-[#0E6245]/35 text-[#093223] dark:bg-[#1E825E]/45 dark:text-white';
              } else if (cell.count >= 1) {
                bg = 'bg-[#0E6245]/15 text-[#093223] dark:bg-[#1E825E]/25 dark:text-[#D1FAE5]';
              }
              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => setSelectedKey(cell.key)}
                  className={`flex min-h-[46px] flex-col items-center justify-center rounded-xl text-xs font-semibold transition-colors ${bg} ${
                    isSelected ? 'ring-2 ring-[#B48A3E] ring-offset-1 dark:ring-offset-[#121C1A]' : ''
                  }`}
                >
                  <span className="tabular-nums">{cell.day}</span>
                  <span className="text-[9px] opacity-80 tabular-nums">{cell.count}/5</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Weekly Bar Chart */}
        <section className="rounded-3xl border border-[#DCE3DF] bg-white p-5 dark:border-white/10 dark:bg-[#121C1A]">
          <h2 className="text-base font-bold">إنجاز آخر 7 أيام</h2>
          <div className="mt-5 grid h-40 grid-cols-7 items-end gap-2.5">
            {weeklySeries.map((day) => {
              const heightPct = Math.max(8, (day.count / 5) * 100);
              return (
                <div key={day.key} className="flex h-full flex-col items-center justify-end gap-2">
                  <span className="text-[11px] font-semibold text-[#586B63] tabular-nums dark:text-[#8BA098]">
                    {day.count}/5
                  </span>
                  <div className="flex w-full flex-1 items-end rounded-lg bg-[#F4F6F5] p-1 dark:bg-white/5">
                    <div
                      className={`w-full rounded-md transition-all duration-300 ${
                        day.count === 5
                          ? 'bg-[#0E6245] dark:bg-[#34A87E]'
                          : day.count > 0
                            ? 'bg-[#B48A3E]/80 dark:bg-[#D4AC5E]'
                            : 'bg-transparent'
                      }`}
                      style={{ height: `${day.count === 0 ? 0 : heightPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-[#586B63] dark:text-[#8BA098]">{day.label}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Left column: Selected Day Editor + Qada Debt Counter */}
      <div className="space-y-5 lg:col-span-5">
        <section className="rounded-3xl border border-[#DCE3DF] bg-white p-5 dark:border-white/10 dark:bg-[#121C1A]">
          <h2 className="text-base font-bold">سجل يوم {selectedKey}</h2>
          <p className="mt-0.5 text-xs text-[#586B63] dark:text-[#8BA098]">
            اضغط لتبديل حالة كل فريضة في اليوم المحدد
          </p>
          <ul className="mt-4 divide-y divide-[#E4EAE7] dark:divide-white/10">
            {FARD_PRAYERS.map((id) => {
              const status = selectedDayLog[id];
              return (
                <li key={id} className="flex items-center justify-between gap-2 py-3">
                  <span className="text-sm font-semibold">{PRAYER_META[id].name}</span>
                  <div className="flex items-center gap-1 rounded-xl bg-[#F4F6F5] p-1 dark:bg-white/5">
                    {(['jamaah', 'on_time', 'late', 'missed'] as PrayerStatus[]).map((s) => {
                      const active = status === s;
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => onSetPrayerStatus(selectedKey, id, active ? 'none' : s)}
                          className={`min-h-[34px] rounded-lg px-2 text-[11px] font-medium transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-[#0E6245] text-white dark:bg-[#1E825E]'
                              : 'text-[#586B63] hover:text-[#11211B] dark:text-[#8BA098] dark:hover:text-white'
                          }`}
                        >
                          {getStatusLabel(s)}
                        </button>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Qada (Missed Prayers) Counter */}
        <section className="rounded-3xl border border-[#DCE3DF] bg-white p-5 dark:border-white/10 dark:bg-[#121C1A]">
          <div className="flex items-baseline justify-between">
            <h2 className="text-base font-bold">متابعة قضاء الصلوات الفائتة</h2>
            <span className="text-xs font-semibold text-[#8D6824] tabular-nums dark:text-[#E7CA82]">
              الإجمالي: {totalQadaRemaining}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#586B63] dark:text-[#8BA098]">
            سجّل الصلوات التي عليك قضاؤها وأنقصها كلما أتممت قضاءها.
          </p>

          <ul className="mt-4 divide-y divide-[#E4EAE7] dark:divide-white/10">
            {FARD_PRAYERS.map((id) => (
              <li key={id} className="flex items-center justify-between py-2.5">
                <span className="text-sm font-semibold">{PRAYER_META[id].name}</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onAdjustQada(id, -1)}
                    disabled={qada[id] <= 0}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[#DCE3DF] text-[#11211B] transition-colors hover:bg-[#F4F6F5] disabled:opacity-35 dark:border-white/15 dark:text-[#EDF2F0] dark:hover:bg-white/10"
                    aria-label={`إنقاص قضاء ${PRAYER_META[id].name}`}
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-8 text-center text-base font-bold tabular-nums">
                    {qada[id] || 0}
                  </span>
                  <button
                    type="button"
                    onClick={() => onAdjustQada(id, 1)}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-[#0E6245] text-white transition-colors hover:bg-[#0A4D36] dark:bg-[#1E825E]"
                    aria-label={`زيادة قضاء ${PRAYER_META[id].name}`}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
};
