import { AdhanSoundId } from '../types/prayer';

export interface AdhanVoiceOption {
  id: AdhanSoundId;
  name: string;
  subtitle: string;
  duration?: string;
  category: 'muezzin' | 'tone';
  isFajrSpecial?: boolean;
  url?: string;
}

export const ADHAN_VOICES: AdhanVoiceOption[] = [
  {
    id: 'qatami',
    name: 'الشيخ ناصر القطامي',
    subtitle: 'أذان خاشع وصوت ندي',
    duration: '2:25',
    category: 'muezzin',
    url: 'https://archive.org/download/adhan.notifications/Nasser_al_Qatami_Adhan.mp3',
  },
  {
    id: 'rifat',
    name: 'الشيخ محمد رفعت',
    subtitle: 'أذان المغرب · تسجيل إذاعي نادر',
    duration: '3:54',
    category: 'muezzin',
    url: 'https://archive.org/download/moharram1965_gmail_20180227/%D8%A7%D8%B0%D8%A7%D9%86%20%D8%A7%D9%84%D9%85%D8%BA%D8%B1%D8%A8%20%D9%84%D9%81%D8%B6%D9%8A%D9%84%D8%A9%20%D8%A7%D9%84%D8%B4%D9%8A%D8%AE%20%D9%85%D8%AD%D9%85%D8%AF%20%D8%B1%D9%81%D8%B9%D8%AA%20%D8%B1%D8%AD%D9%85%D8%A9%20%D8%A7%D9%84%D9%84%D9%87%20%20%D8%A7%D8%AD%D9%85%D8%AF%20%D8%B9%D8%A8%D8%AF%D9%87%20%D9%88%D9%85%D8%AF%D8%A7%D8%B1%D8%B3%20%D8%A7%D9%84%D8%AA%D9%84%D8%A7%D9%88%D8%A9.mp3',
  },
  {
    id: 'tobar',
    name: 'الشيخ نصر الدين طوبار',
    subtitle: 'أذان الفجر · تسجيل خاشع نادر',
    duration: '4:47',
    category: 'muezzin',
    isFajrSpecial: true,
    url: 'https://archive.org/download/20210125_20210125_1047/%D8%A7%D8%B0%D8%A7%D9%86%20%D8%A7%D9%84%D9%81%D8%AC%D8%B1%20%D9%84%D9%81%D8%B6%D9%8A%D9%84%D8%A9%20%D8%A7%D9%84%D8%B4%D9%8A%D8%AE%20%D9%86%D8%B5%D8%B1%20%D8%A7%D9%84%D8%AF%D9%8A%D9%86%20%D8%B7%D9%88%D8%A8%D8%A7%D8%B1%20%D8%B1%D8%AD%D9%85%D8%A9%20%D8%A7%D9%84%D9%84%D9%87.mp3',
  },
  {
    id: 'minshawi',
    name: 'الشيخ محمد صديق المنشاوي',
    subtitle: 'أذان نادر من فترة الخمسينات',
    duration: '3:10',
    category: 'muezzin',
    url: 'https://archive.org/download/20230209_20230209_1744/%D8%A7%D8%B0%D8%A7%D9%86%20%D9%86%D8%A7%D8%AF%D8%B1%20%D8%AC%D8%AF%D8%A7%20%D8%AA%D8%AE%D8%B4%D8%B9%20%D9%84%D9%87%20%D8%A7%D9%84%D9%82%D9%84%D9%88%D8%A8%20%D8%A8%D8%B5%D9%88%D8%AA%20%D8%A7%D9%84%D8%B4%D9%8A%D8%AE%20%D9%85%D8%AD%D9%85%D8%AF%20%D8%B5%D8%AF%D9%8A%D9%82%20%D8%A7%D9%84%D9%85%D9%86%D8%B4%D8%A7%D9%88%D9%8A%20%D9%85%D9%86%20%D9%81%D8%AA%D8%B1%D8%A9%20%D8%A7%D9%84%D8%AE%D9%85%D8%B3%D9%8A%D9%86%D8%A7%D8%AA.mp3',
  },
  {
    id: 'afasy',
    name: 'الشيخ مشاري راشد العفاسي',
    subtitle: 'أذان الفجر · أداء عذب وواضح',
    duration: '3:08',
    category: 'muezzin',
    isFajrSpecial: true,
    url: 'https://archive.org/download/adhan.notifications/Mishary_Rashid_al_Afasy_Fajr_Adhan.mp3',
  },
  {
    id: 'makkah',
    name: 'أذان المسجد الحرام',
    subtitle: 'الأذان المكي من الحرم الشريف',
    duration: '3:14',
    category: 'muezzin',
    url: 'https://archive.org/download/20221005_20221005_2218/%D8%A7%D8%B0%D8%A7%D9%86%20%D9%85%D9%83%D8%A9.mp3',
  },
  {
    id: 'maqam',
    name: 'نغمة أذان حجازية',
    subtitle: 'نغمة هادئة تعمل بدون إنترنت',
    category: 'tone',
  },
  {
    id: 'chime',
    name: 'رنين روحاني لطيف',
    subtitle: 'نغمة قصيرة تعمل بدون إنترنت',
    category: 'tone',
  },
  {
    id: 'pulse',
    name: 'تنبيه سريع',
    subtitle: 'نغمتان واضحتان بدون إنترنت',
    category: 'tone',
  },
  {
    id: 'silent',
    name: 'صامت (إشعار فقط)',
    subtitle: 'بدون صوت مع عرض إشعار الأذان',
    category: 'tone',
  },
];

export function getAdhanVoice(id: AdhanSoundId): AdhanVoiceOption | undefined {
  return ADHAN_VOICES.find((v) => v.id === id);
}

export function getAdhanVoiceLabel(id: AdhanSoundId, customName?: string): string {
  if (id === 'custom') return customName ? `ملف مخصّص · ${customName}` : 'ملف صوتي مخصّص';
  return getAdhanVoice(id)?.name ?? 'نغمة أذان حجازية';
}
