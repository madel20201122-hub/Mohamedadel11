import React, { useState } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'header' ? (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0E6245] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0A4D36] dark:bg-[#1E825E] dark:hover:bg-[#25966D] whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isIOS ? 'تثبيت على آيفون' : 'تثبيت التطبيق'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0E6245] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0A4D36] dark:bg-[#1E825E] dark:hover:bg-[#25966D]"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>{isIOS ? 'إضافة التطبيق إلى شاشة الآيفون' : 'تثبيت تطبيق صلاتي على جهازك'}</span>
        </button>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setShowIOSGuide(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
        >
          <div
            className="animate-sheet-up w-full max-w-md rounded-t-3xl bg-white p-6 pb-8 text-[#11211B] shadow-xl sm:rounded-3xl dark:bg-[#121C1A] dark:text-[#EDF2F0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="ios-install-title" className="text-lg font-bold">
                  تثبيت «صلاتي» على الآيفون
                </h3>
                <p className="mt-1 text-sm text-[#586B63] dark:text-[#8BA098]">
                  ليعمل التطبيق بملء الشاشة مثل تطبيقات الآيفون الأصلية وبسرعة دون اتصال.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#586B63] hover:bg-slate-100 dark:text-[#8BA098] dark:hover:bg-white/10"
                aria-label="إغلاق"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <ol className="mt-5 space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E6F0EC] text-[#0E6245] dark:bg-[#1E825E]/20 dark:text-[#6EE7B7]">
                  <Share className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-semibold">1. اضغط على زر المشاركة</p>
                  <p className="mt-0.5 text-xs text-[#586B63] dark:text-[#8BA098]">
                    افتح الموقع في متصفح Safari ثم اضغط أيقونة المشاركة أسفل الشاشة.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E6F0EC] text-[#0E6245] dark:bg-[#1E825E]/20 dark:text-[#6EE7B7]">
                  <PlusSquare className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-semibold">2. اختر «إضافة إلى الصفحة الرئيسية»</p>
                  <p className="mt-0.5 text-xs text-[#586B63] dark:text-[#8BA098]">
                    مرر القائمة للأسفل واختر Add to Home Screen ثم اضغط «إضافة».
                  </p>
                </div>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-6 min-h-[46px] w-full rounded-xl bg-[#0E6245] text-sm font-semibold text-white transition-colors hover:bg-[#0A4D36] dark:bg-[#1E825E]"
            >
              حسناً، فهمت
            </button>
          </div>
        </div>
      )}
    </>
  );
};
