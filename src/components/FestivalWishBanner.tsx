import { useState } from 'react';
import { motion } from 'framer-motion';
import { Share2, Sparkles } from 'lucide-react';
import type { HolidayRecord, LanguageMode } from '../types';
import { shareHolidayWish } from '../utils/shareCard';

interface FestivalWishBannerProps {
  holiday: HolidayRecord;
  language: LanguageMode;
  onOpenDetails: () => void;
}

export function FestivalWishBanner({
  holiday,
  language,
  onOpenDetails,
}: FestivalWishBannerProps) {
  const [sharing, setSharing] = useState(false);

  const handleShare = async () => {
    setSharing(true);
    try {
      await shareHolidayWish(holiday);
    } catch {
      // Cancelled
    } finally {
      setSharing(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className="overflow-hidden rounded-2xl border-2 border-[#f5c451] bg-gradient-to-r from-[#991b1b] via-[#b91c1c] to-[#7f1d1d] p-3.5 text-white shadow-md"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button onClick={onOpenDetails} className="min-w-0 flex-1 text-left">
          <div className="inline-flex items-center gap-1 rounded-full bg-[#f5c451] px-2 py-0.5 text-[10px] font-extrabold text-[#2a1b14]">
            <Sparkles className="h-3 w-3" />
            {language === 'en' ? "Today's Special" : 'ಇಂದಿನ ವಿಶೇಷ ಹಬ್ಬ'}
          </div>
          <h3 className="mt-1.5 text-base font-extrabold leading-tight text-[#fef08a]">
            {language === 'en'
              ? `Happy ${holiday.nameEn}!`
              : `${holiday.nameKn} ಶುಭಾಶಯಗಳು!`}
          </h3>
          {language !== 'en' && (
            <p className="text-[11px] font-medium text-amber-100">{holiday.nameEn}</p>
          )}
        </button>

        <button
          onClick={handleShare}
          disabled={sharing}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#f5c451] px-3.5 py-2 text-xs font-extrabold text-[#2a1b14] shadow-sm transition hover:bg-[#fde047] active:scale-95 disabled:opacity-70"
        >
          <Share2 className="h-3.5 w-3.5" />
          {sharing
            ? language === 'en'
              ? 'Creating...'
              : 'ತಯಾರು...'
            : language === 'en'
              ? 'Share Wish'
              : 'ಶುಭಾಶಯ ಕಳುಹಿಸಿ'}
        </button>
      </div>
    </motion.div>
  );
}
