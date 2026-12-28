import { AnimatePresence, motion } from 'framer-motion';
import { Star, X } from 'lucide-react';
import type { LanguageMode } from '../types';

export const PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=in.kannadacalendar.app';

export const RATE_LAST_SHOWN_KEY = 'kannada_cal_rate_last_shown';
export const RATE_OPT_OUT_KEY = 'kannada_cal_rate_opt_out';
const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function shouldShowWeeklyRatePrompt(): boolean {
  try {
    if (localStorage.getItem(RATE_OPT_OUT_KEY) === 'true') return false;
    const raw = localStorage.getItem(RATE_LAST_SHOWN_KEY);
    if (!raw) {
      // Wait 1 day on very first install? Record first seen and ask gently after 7 days
      localStorage.setItem(RATE_LAST_SHOWN_KEY, String(Date.now()));
      return false;
    }
    const elapsed = Date.now() - Number(raw);
    return elapsed >= ONE_WEEK_MS;
  } catch {
    return false;
  }
}

export function markRatePromptDeferred(): void {
  try {
    localStorage.setItem(RATE_LAST_SHOWN_KEY, String(Date.now()));
  } catch {
    // Ignore
  }
}

export function markRatePromptOptOut(): void {
  try {
    localStorage.setItem(RATE_OPT_OUT_KEY, 'true');
  } catch {
    // Ignore
  }
}

export function openPlayStoreRating(): void {
  markRatePromptOptOut();
  try {
    window.open(PLAY_STORE_URL, '_blank', 'noopener,noreferrer');
  } catch {
    // Ignore
  }
}

interface RateAppModalProps {
  open: boolean;
  language: LanguageMode;
  onRate: () => void;
  onLater: () => void;
  onNever: () => void;
}

export function RateAppModal({
  open,
  language,
  onRate,
  onLater,
  onNever,
}: RateAppModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onLater}
            className="absolute inset-0 bg-[#2a1210]/55 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            className="relative z-10 w-full max-w-sm overflow-hidden rounded-3xl border-2 border-[#f5c451] bg-[#fffdf7] shadow-2xl"
          >
            <div className="relative bg-gradient-to-br from-[#b91c1c] to-[#7f1d1d] px-5 pb-5 pt-6 text-center text-white">
              <button
                onClick={onLater}
                className="absolute right-3 top-3 rounded-full bg-white/15 p-1 text-white hover:bg-white/25"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="mx-auto flex items-center justify-center gap-1 text-[#f5c451]">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} className="h-6 w-6 fill-[#f5c451]" />
                ))}
              </div>

              <h2 className="mt-3 text-lg font-extrabold text-[#fef08a]">
                {language === 'en'
                  ? 'Enjoying Kannada Panchanga?'
                  : 'ಕನ್ನಡ ಪಂಚಾಂಗ ನಿಮಗೆ ಇಷ್ಟವಾಯಿತೇ?'}
              </h2>
              <p className="mt-1 text-xs text-amber-100/95">
                {language === 'en'
                  ? 'Your 5-star rating helps more Kannadigas discover this free app!'
                  : 'ನಿಮ್ಮ 5-ಸ್ಟಾರ್ ರೇಟಿಂಗ್ ಇನ್ನಷ್ಟು ಕನ್ನಡಿಗರಿಗೆ ಈ ಆಪ್ ತಲುಪಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ!'}
              </p>
            </div>

            <div className="space-y-2 p-5">
              <button
                onClick={onRate}
                className="w-full rounded-xl bg-[#b91c1c] px-4 py-2.5 text-sm font-extrabold text-[#fef08a] shadow-sm transition hover:bg-[#991b1b] active:scale-[0.98]"
              >
                {language === 'en' ? 'Rate 5 Stars ⭐' : '5 ಸ್ಟಾರ್ ರೇಟಿಂಗ್ ನೀಡಿ ⭐'}
              </button>
              <button
                onClick={onLater}
                className="w-full rounded-xl border border-[#dfd0b8] bg-[#fbf3e4] py-2 text-xs font-bold text-[#5b3d2e] hover:bg-[#f4e8d2]"
              >
                {language === 'en' ? 'Remind me next week' : 'ಮುಂದಿನ ವಾರ ನೆನಪಿಸಿ'}
              </button>
              <button
                onClick={onNever}
                className="w-full rounded-xl py-1.5 text-[11px] font-medium text-[#8c705d] hover:bg-[#f4ece0]"
              >
                {language === 'en' ? "Don't ask again" : 'ಮತ್ತೆ ಕೇಳಬೇಡಿ'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
