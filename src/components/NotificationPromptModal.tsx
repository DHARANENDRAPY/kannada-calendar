import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BellRing } from 'lucide-react';
import type { LanguageMode } from '../types';
import { RASHIS, type RashiId } from '../utils/rashi';

interface NotificationPromptModalProps {
  open: boolean;
  language: LanguageMode;
  onComplete: (rashiId: RashiId) => void;
}

export function NotificationPromptModal({
  open,
  language,
  onComplete,
}: NotificationPromptModalProps) {
  const [selected, setSelected] = useState<RashiId | null>(null);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
          {/* Non-dismissible backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-[#2a1210]/80 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 14 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            className="relative z-10 max-h-[92vh] w-full max-w-sm overflow-y-auto rounded-3xl border-2 border-[#f5c451] bg-[#fffdf7] shadow-2xl"
          >
            {/* Header — no close button */}
            <div className="bg-gradient-to-br from-[#b91c1c] to-[#7f1d1d] px-4 pb-4 pt-5 text-center text-white">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f5c451] text-[#7f1d1d] shadow-md">
                <BellRing className="h-6 w-6" />
              </div>

              <h2 className="mt-2.5 text-base font-extrabold text-[#fef08a]">
                {language === 'en'
                  ? 'Select Your Rashi to Continue'
                  : 'ಮುಂದುವರಿಯಲು ನಿಮ್ಮ ರಾಶಿ ಆಯ್ಕೆ ಮಾಡಿ'}
              </h2>
              <p className="mt-0.5 text-[11px] text-amber-100/95">
                {language === 'en'
                  ? 'Turn on daily 7:30 AM Rashi, Rahu Kala & festival alerts!'
                  : 'ಪ್ರತಿ ಬೆಳಗ್ಗೆ 7:30ಕ್ಕೆ ನಿಮ್ಮ ರಾಶಿ ಭವಿಷ್ಯ ಮತ್ತು ಹಬ್ಬದ ಎಚ್ಚರಿಕೆ ಪಡೆಯಿರಿ!'}
              </p>
            </div>

            {/* 12-Rashi Grid */}
            <div className="p-4">
              <div className="grid grid-cols-3 gap-1.5">
                {RASHIS.map((r) => {
                  const active = selected === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setSelected(r.id)}
                      className={`flex flex-col items-center justify-center rounded-xl border px-1.5 py-2 text-center transition ${
                        active
                          ? 'border-[#b91c1c] bg-[#b91c1c] text-white shadow-sm ring-2 ring-[#f5c451]/60'
                          : 'border-[#e5d5b8] bg-[#fbf3e4] text-[#3d281c] hover:border-[#b91c1c]/50'
                      }`}
                    >
                      <span className="text-base leading-none">{r.symbol}</span>
                      <span className="mt-1 text-[11px] font-extrabold leading-tight">
                        {language === 'en' ? r.nameEn : r.nameKn}
                      </span>
                      {language === 'both' && (
                        <span
                          className={`text-[9px] font-medium ${
                            active ? 'text-amber-200' : 'text-[#7a5d4b]'
                          }`}
                        >
                          {r.nameEn}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={!selected}
                onClick={() => selected && onComplete(selected)}
                className="mt-4 w-full rounded-xl bg-[#b91c1c] px-4 py-3 text-sm font-extrabold text-[#fef08a] shadow-sm transition hover:bg-[#991b1b] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {selected
                  ? language === 'en'
                    ? 'Allow Notifications & Continue'
                    : 'ಅನುಮತಿ ನೀಡಿ ಮತ್ತು ಮುಂದುವರಿಸಿ'
                  : language === 'en'
                    ? 'Please pick your Rashi above'
                    : 'ಮೇಲೆ ನಿಮ್ಮ ರಾಶಿಯನ್ನು ಆಯ್ಕೆ ಮಾಡಿ'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
