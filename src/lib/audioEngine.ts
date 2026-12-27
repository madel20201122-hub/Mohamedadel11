import { AdhanSoundId } from '../types/prayer';
import { getAdhanVoice } from '../data/adhanVoices';
import { loadCustomAdhanFile } from './customAudioStore';

export type AudioPlaybackStatus = 'idle' | 'loading' | 'playing' | 'error';

export interface AudioPlaybackState {
  soundId: AdhanSoundId | null;
  status: AudioPlaybackStatus;
  errorMessage?: string;
}

type StateListener = (state: AudioPlaybackState) => void;

let audioCtx: AudioContext | null = null;
let stopTimer: number | null = null;
let activeHtmlAudio: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;
let currentState: AudioPlaybackState = { soundId: null, status: 'idle' };
const listeners = new Set<StateListener>();

function emitState(next: AudioPlaybackState) {
  currentState = next;
  listeners.forEach((fn) => fn(next));
}

export function getAudioPlaybackState(): AudioPlaybackState {
  return currentState;
}

export function subscribeAudioState(listener: StateListener): () => void {
  listeners.add(listener);
  listener(currentState);
  return () => {
    listeners.delete(listener);
  };
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function stopAdhanAudio() {
  if (stopTimer !== null) {
    window.clearTimeout(stopTimer);
    stopTimer = null;
  }
  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.pause();
      activeHtmlAudio.currentTime = 0;
      activeHtmlAudio.src = '';
    } catch {
      // Ignore audio cleanup issues
    }
    activeHtmlAudio = null;
  }
  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  }
  if (audioCtx && audioCtx.state === 'running') {
    audioCtx.close().catch(() => {});
    audioCtx = null;
  }
  if (currentState.status !== 'idle' || currentState.soundId !== null) {
    emitState({ soundId: null, status: 'idle' });
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startTime: number,
  duration: number,
  volume: number,
  wave: OscillatorType = 'sine'
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = wave;
  osc.frequency.setValueAtTime(freq, startTime);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1400, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), startTime + 0.08);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume * 0.65), startTime + duration * 0.6);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.05);
}

function playSynthTone(sound: 'maqam' | 'chime' | 'pulse', volume: number, stateSoundId: AdhanSoundId) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + 0.05;
  const volScale = Math.max(0.15, Math.min(1, volume));
  emitState({ soundId: stateSoundId, status: 'playing' });

  if (sound === 'maqam') {
    const notes: [number, number, number][] = [
      [293.66, 0.0, 0.85],
      [311.13, 0.72, 0.6],
      [369.99, 1.24, 1.15],
      [392.0, 2.32, 0.8],
      [440.0, 3.05, 1.2],
      [369.99, 4.18, 0.75],
      [311.13, 4.86, 0.6],
      [293.66, 5.4, 1.4],
    ];
    notes.forEach(([freq, offset, dur]) => {
      playTone(ctx, freq, now + offset, dur, 0.14 * volScale, 'triangle');
      playTone(ctx, freq * 2, now + offset, dur, 0.035 * volScale, 'sine');
    });
    stopTimer = window.setTimeout(() => {
      stopAdhanAudio();
    }, 7100);
  } else if (sound === 'chime') {
    const notes: [number, number, number][] = [
      [523.25, 0.0, 1.1],
      [659.25, 0.35, 1.2],
      [783.99, 0.75, 1.6],
    ];
    notes.forEach(([freq, offset, dur]) => {
      playTone(ctx, freq, now + offset, dur, 0.13 * volScale, 'sine');
    });
    stopTimer = window.setTimeout(() => {
      stopAdhanAudio();
    }, 2600);
  } else {
    playTone(ctx, 440, now, 0.35, 0.12 * volScale, 'sine');
    playTone(ctx, 554.37, now + 0.45, 0.45, 0.12 * volScale, 'sine');
    stopTimer = window.setTimeout(() => {
      stopAdhanAudio();
    }, 1200);
  }
}

async function playExternalAudio(
  src: string,
  soundId: AdhanSoundId,
  volume: number,
  fallbackToMaqam: boolean
) {
  emitState({ soundId, status: 'loading' });

  const audio = new Audio();
  audio.crossOrigin = 'anonymous';
  audio.preload = 'auto';
  audio.volume = Math.max(0.1, Math.min(1, volume));
  audio.src = src;
  activeHtmlAudio = audio;

  audio.addEventListener('playing', () => {
    if (activeHtmlAudio === audio) {
      emitState({ soundId, status: 'playing' });
    }
  });

  audio.addEventListener('ended', () => {
    if (activeHtmlAudio === audio) {
      stopAdhanAudio();
    }
  });

  audio.addEventListener('error', () => {
    if (activeHtmlAudio !== audio) return;
    activeHtmlAudio = null;
    if (activeObjectUrl) {
      URL.revokeObjectURL(activeObjectUrl);
      activeObjectUrl = null;
    }
    if (fallbackToMaqam) {
      emitState({
        soundId,
        status: 'error',
        errorMessage: 'تعذّر تحميل صوت المؤذن — تم تشغيل النغمة الاحتياطية.',
      });
      playSynthTone('maqam', volume, 'maqam');
    } else {
      emitState({
        soundId,
        status: 'error',
        errorMessage: 'تعذّر تشغيل المقطع الصوتي. تأكد من الاتصال بالإنترنت أو اختر نغمة محلية.',
      });
    }
  });

  try {
    await audio.play();
  } catch {
    if (activeHtmlAudio !== audio) return;
    if (fallbackToMaqam) {
      emitState({
        soundId,
        status: 'error',
        errorMessage: 'اضغط على زر تشغيل الصوت لسماع الأذان (المتصفح يقيّد التشغيل التلقائي).',
      });
    } else {
      stopAdhanAudio();
      emitState({
        soundId,
        status: 'error',
        errorMessage: 'تعذّر تشغيل المقطع حالياً. تحقق من الاتصال بالإنترنت.',
      });
    }
  }
}

/**
 * Plays real muezzin adhan MP3s (Nasser Al-Qatami, Muhammad Rifat, Nasr Al-Din Tobar, etc.),
 * user-uploaded custom audio from IndexedDB, or offline synthesized tones.
 */
export async function playAdhanSound(
  sound: AdhanSoundId,
  options?: { volume?: number; fallbackToMaqam?: boolean }
) {
  const volume = options?.volume ?? 0.9;
  const fallbackToMaqam = options?.fallbackToMaqam ?? false;

  stopAdhanAudio();
  if (sound === 'silent') return;

  if (sound === 'maqam' || sound === 'chime' || sound === 'pulse') {
    playSynthTone(sound, volume, sound);
    return;
  }

  if (sound === 'custom') {
    const stored = await loadCustomAdhanFile();
    if (!stored) {
      emitState({
        soundId: 'custom',
        status: 'error',
        errorMessage: 'لم يتم رفع ملف صوتي مخصّص بعد.',
      });
      if (fallbackToMaqam) playSynthTone('maqam', volume, 'maqam');
      return;
    }
    const objUrl = URL.createObjectURL(stored.blob);
    activeObjectUrl = objUrl;
    await playExternalAudio(objUrl, 'custom', volume, fallbackToMaqam);
    return;
  }

  const voice = getAdhanVoice(sound);
  if (voice?.url) {
    await playExternalAudio(voice.url, sound, volume, fallbackToMaqam);
  } else {
    playSynthTone('maqam', volume, 'maqam');
  }
}

export function playTasbihClick() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(620, now);
  osc.frequency.exponentialRampToValueAtTime(220, now + 0.045);
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.055);
}

export function triggerHaptic(ms = 12) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(ms);
    } catch {
      // Ignore on unsupported browsers
    }
  }
}
