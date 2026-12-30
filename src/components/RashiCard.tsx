import { useEffect, useState } from 'react';
import { Sparkles, Star } from 'lucide-react';
import type { LanguageMode } from '../types';
import {
  RASHIS,
  getOfflineRashiReading,
  getRashiMeta,
  type DailyRashiReading,
  type RashiDataSource,
  type RashiId,
} from '../utils/rashi';

interface RashiCardProps {
  userRashi: RashiId;
  todayKey: string;
  rashiMap: Partial<Record<RashiId, DailyRashiReading>>;
  dataSource?: RashiDataSource;
  isStale?: boolean;
  language: LanguageMode;
  onChangeUserRashi: (id: RashiId) => void;
}

export function RashiCard({
  userRashi,
  todayKey,
  rashiMap,
  dataSource,
  isStale,
  language,
  onChangeUserRashi,
}: RashiCardProps) {
  const [viewing, setViewing] = useState<RashiId>(userRashi);
  const [showPicker, setShowPicker] = useState(false);

  // Sync displayed Rashi when user selects/changes their Rashi in onboarding
  useEffect(() => {
    setViewing(userRashi);
  }, [userRashi]);

  const meta = getRashiMeta(viewing);
  const reading = rashiMap[viewing] || getOfflineRashiReading(viewing, todayKey);
  const isSaved = viewing === userRashi;

  return (
    <section className="overflow-hidden rounded-2xl border border-[#d9c7ab] bg-[#fffdf7] shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#b91c1c]/20 bg-gradient-to-r from-[#fff5f5] via-[#fbf3e4] to-[#fffdf7] px-4 py-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#b91c1c]" />
          <h2 className="text-sm font-extrabold text-[#2a1b14]">
            {language === 'en' ? "Today's Rashi Bhavishya" : 'ಇಂದಿನ ರಾಶಿ ಭವಿಷ್ಯ'}
          </h2>
          {dataSource === 'offline_fallback' && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold text-amber-800">
              {language === 'en' ? 'Offline' : 'ಆಫ್‌ಲೈನ್'}
            </span>
          )}
          {dataSource === 'cache' && (
            <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[9px] font-bold text-stone-700">
              {language === 'en' ? 'Cached' : 'ಸಂಗ್ರಹಿತ'}
            </span>
          )}
          {dataSource === 'remote' && isStale && (
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[9px] font-bold text-red-800">
              {language === 'en' ? 'Previous Day' : 'ಹಿಂದಿನ ದಿನ'}
            </span>
          )}
        </div>

        <button
          onClick={() => setShowPicker((v) => !v)}
          className="rounded-full border border-[#b91c1c]/30 bg-white px-2.5 py-1 text-[10px] font-bold text-[#991b1b] hover:bg-[#fff5f5]"
        >
          {showPicker
            ? language === 'en'
              ? 'Hide Rashis'
              : 'ಮುಚ್ಚಿ'
            : language === 'en'
              ? 'Change Rashi'
              : 'ರಾಶಿ ಬದಲಿಸಿ'}
        </button>
      </div>

      {showPicker && (
        <div className="grid grid-cols-3 gap-1.5 border-b border-[#e5d5b8] bg-[#fbf3e4]/60 p-3 sm:grid-cols-6">
          {RASHIS.map((r) => {
            const active = viewing === r.id;
            return (
              <button
                key={r.id}
                onClick={() => {
                  setViewing(r.id);
                  onChangeUserRashi(r.id);
                  setShowPicker(false);
                }}
                className={`flex flex-col items-center rounded-xl border px-1.5 py-2 text-center transition ${
                  active
                    ? 'border-[#b91c1c] bg-[#b91c1c] text-white'
                    : 'border-[#dfd0b8] bg-white text-[#3d281c] hover:bg-[#fff5f5]'
                }`}
              >
                <span className="text-sm leading-none">{r.symbol}</span>
                <span className="mt-0.5 text-[11px] font-bold leading-tight">
                  {language === 'en' ? r.nameEn : r.nameKn}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#b91c1c] text-2xl text-[#fef08a] shadow-sm">
              {meta.symbol}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-base font-extrabold text-[#991b1b]">
                  {language === 'en' ? meta.nameEn : `${meta.nameKn} ರಾಶಿ`}
                </h3>
                {isSaved && (
                  <span className="rounded-full bg-[#f5c451] px-2 py-0.5 text-[9px] font-extrabold text-[#2a1b14]">
                    {language === 'en' ? 'My Rashi' : 'ನನ್ನ ರಾಶಿ'}
                  </span>
                )}
              </div>
              <p className="text-[11px] font-semibold text-[#6f5444]">
                {meta.nameEn} • {language === 'en' ? 'Daily Alert Active' : `ಅಧಿಪತಿ: ${meta.lordKn}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-0.5 text-[#d97706]">
            {Array.from({ length: 5 }, (_, i) => (
              <Star
                key={i}
                className={`h-3.5 w-3.5 ${
                  i < reading.score ? 'fill-[#f5c451] text-[#d97706]' : 'text-[#dfd0b8]'
                }`}
              />
            ))}
          </div>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-[#2a1b14]">
          {language === 'en' ? reading.messageEn : reading.messageKn}
        </p>
        {language === 'both' && (
          <p className="mt-1 text-[11px] leading-relaxed text-[#6f5444]">{reading.messageEn}</p>
        )}

        <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-bold">
          <span className="rounded-lg bg-[#fbf3e4] px-2.5 py-1 text-[#7f1d1d]">
            {language === 'en'
              ? `Lucky No: ${reading.luckyNumber}`
              : `ಅದೃಷ್ಟ ಸಂಖ್ಯೆ: ${reading.luckyNumber}`}
          </span>
          <span className="rounded-lg bg-[#fff5f5] px-2.5 py-1 text-[#7f1d1d]">
            {language === 'en'
              ? `Lucky Color: ${reading.luckyColorEn}`
              : `ಶುಭ ಬಣ್ಣ: ${reading.luckyColorKn}`}
          </span>
        </div>
      </div>
    </section>
  );
}
