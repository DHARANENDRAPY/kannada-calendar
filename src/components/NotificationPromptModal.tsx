import { AnimatePresence, motion } from 'framer-motion';
import { BellRing, Sparkles, Sun, X } from 'lucide-react';
import type { LanguageMode } from '../types';

interface NotificationPromptModalProps {
  open: boolean;
  language: LanguageMode;
  onAllow: () => void;
  onLater: () => void;
}

export function NotificationPromptModal({
  open,
  language,
  onAllow,
  onLater,
}: NotificationPromptModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onLater}
            className="absolute inset-0 bg-[#2a1210]/60 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 14 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            className="relative z-10 w-full max-w-sm overflow-hidden rounded-3xl border-2 border-[#f5c451] bg-[#fffdf7] shadow-2xl"
          >
            {/* Header */}
            <div className="relative bg-gradient-to-br from-[#b91c1c] to-[#7f1d1d] px-5 pb-5 pt-6 text-center text-white">
              <button
                onClick={onLater}
                className="absolute right-3 top-3 rounded-full bg-white/15 p-1 text-white hover:bg-white/25"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f5c451] text-[#7f1d1d] shadow-md">
                <BellRing className="h-7 w-7" />
              </div>

              <h2 className="mt-3 text-lg font-extrabold text-[#fef08a]">
                {language === 'en'
                  ? 'Daily Panchanga & Festival Alerts'
                  : 'ದೈನಂದಿನ ಪಂಚಾಂಗ ಮತ್ತು ಹಬ್ಬದ ಎಚ್ಚರಿಕೆ'}
              </h2>
              <p className="mt-1 text-xs text-amber-100/95">
                {language === 'en'
                  ? 'Start every morning with auspicious Kannada updates.'
                  : 'ಪ್ರತಿ ಬೆಳಗ್ಗೆ ಶುಭ ಕನ್ನಡ ಪಂಚಾಂಗದೊಂದಿಗೆ ದಿನ ಆರಂಭಿಸಿ.'}
              </p>
            </div>

            {/* Benefits */}
            <div className="space-y-2.5 p-5 text-xs text-[#3d281c]">
              <div className="flex items-start gap-2.5 rounded-xl bg-[#fbf3e4] p-2.5">
                <Sun className="mt-0.5 h-4 w-4 shrink-0 text-[#b91c1c]" />
                <div>
                  <div className="font-bold text-[#7f1d1d]">
                    {language === 'en' ? '7:30 AM Daily Panchanga' : 'ಬೆಳಗ್ಗೆ 7:30 • ದೈನಂದಿನ ಪಂಚಾಂಗ'}
                  </div>
                  <div className="text-[11px] text-[#6f5444]">
                    {language === 'en'
                      ? 'Weekday blessings, Rahu Kala, Hunnime, Amavasye & Ekadashi.'
                      : 'ಶುಭೋದಯ, ರಾಹುಕಾಲ, ಹುಣ್ಣಿಮೆ, ಅಮಾವಾಸ್ಯೆ ಮತ್ತು ಏಕಾದಶಿ.'}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl bg-[#fff5f5] p-2.5">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#b91c1c]" />
                <div>
                  <div className="font-bold text-[#7f1d1d]">
                    {language === 'en' ? '7:00 PM Festival Eve Alerts' : 'ಸಂಜೆ 7:00 • ಹಬ್ಬದ ಮುನ್ನಾದಿನ'}
                  </div>
                  <div className="text-[11px] text-[#6f5444]">
                    {language === 'en'
                      ? 'Never miss a Kannada festival or Karnataka Govt holiday.'
                      : 'ಯಾವುದೇ ಹಬ್ಬ ಅಥವಾ ಸರ್ಕಾರಿ ರಜೆಯನ್ನು ಮರೆಯಬೇಡಿ.'}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <button
                  onClick={onAllow}
                  className="w-full rounded-xl bg-[#b91c1c] px-4 py-2.5 text-sm font-extrabold text-[#fef08a] shadow-sm transition hover:bg-[#991b1b] active:scale-[0.98]"
                >
                  {language === 'en' ? 'Allow Notifications' : 'ಅನುಮತಿ ನೀಡಿ (Allow)'}
                </button>
                <button
                  onClick={onLater}
                  className="w-full rounded-xl py-2 text-xs font-semibold text-[#7a5d4b] hover:bg-[#f4ece0]"
                >
                  {language === 'en' ? 'Maybe later' : 'ನಂತರ'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
