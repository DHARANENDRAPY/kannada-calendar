import { MapPin } from 'lucide-react';
import type { HolidayRecord, LanguageMode } from '../types';
import {
  CATEGORY_META,
  MONTHS_EN,
  MONTHS_KN,
  WEEKDAYS_FULL_EN,
  WEEKDAYS_FULL_KN,
  parseDateKey,
} from '../utils/kannada';

interface FestivalListViewProps {
  year: number;
  holidays: HolidayRecord[];
  language: LanguageMode;
  onJumpToDate: (dateKey: string) => void;
}

export function FestivalListView({
  year,
  holidays,
  language,
  onJumpToDate,
}: FestivalListViewProps) {
  const grouped = new Map<number, HolidayRecord[]>();
  for (const h of holidays) {
    if (h.year !== year) continue;
    const list = grouped.get(h.month) || [];
    list.push(h);
    grouped.set(h.month, list);
  }

  const months = Array.from(grouped.keys()).sort((a, b) => a - b);

  if (months.length === 0) {
    return (
      <div className="rounded-2xl border border-[#dfd0b8] bg-[#fffdf7] p-8 text-center text-xs font-semibold text-[#6f5444]">
        {language === 'en'
          ? 'No holidays match your search.'
          : 'ನಿಮ್ಮ ಹುಡುಕಾಟಕ್ಕೆ ಯಾವುದೇ ಹಬ್ಬಗಳು ಕಂಡುಬಂದಿಲ್ಲ.'}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {months.map((m) => {
        const items = grouped.get(m) || [];
        return (
          <div
            key={m}
            className="overflow-hidden rounded-2xl border border-[#d9c7ab] bg-[#fffdf7] shadow-sm"
          >
            <div className="flex items-center justify-between border-b border-[#b91c1c]/20 bg-[#f9efe0] px-4 py-2.5">
              <h3 className="text-sm font-extrabold text-[#2a1b14]">
                {language === 'en' ? MONTHS_EN[m - 1] : MONTHS_KN[m - 1]}{' '}
                <span className="font-num text-xs font-semibold text-[#7a5d4b]">
                  {language === 'both' ? `(${MONTHS_EN[m - 1]})` : ''} {year}
                </span>
              </h3>
              <span className="rounded-full bg-[#b91c1c] px-2 py-0.5 text-[10px] font-bold text-white">
                {items.length}
              </span>
            </div>

            <div className="divide-y divide-[#ebe0cb]">
              {items.map((h) => {
                const dt = parseDateKey(h.date);
                const meta = CATEGORY_META[h.category];
                return (
                  <button
                    key={h.id}
                    onClick={() => onJumpToDate(h.date)}
                    className="flex w-full items-center gap-3.5 px-4 py-3 text-left transition hover:bg-[#fff5f5]"
                  >
                    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border border-[#b91c1c]/25 bg-[#fff5f5]">
                      <span className="font-num text-lg font-extrabold leading-none text-[#b91c1c]">
                        {dt.getDate()}
                      </span>
                      <span className="mt-0.5 text-[9px] font-bold text-[#7f1d1d]">
                        {language === 'en'
                          ? WEEKDAYS_FULL_EN[dt.getDay()].slice(0, 3)
                          : WEEKDAYS_FULL_KN[dt.getDay()].slice(0, 4)}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-extrabold text-[#991b1b]">
                        {language === 'en' ? h.nameEn : h.nameKn}
                      </div>
                      {language !== 'en' && (
                        <div className="text-xs font-semibold text-[#5b3d2e]">{h.nameEn}</div>
                      )}
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10px] font-medium text-[#7a5d4b]">
                        <span>{language === 'en' ? meta.labelEn : meta.labelKn}</span>
                        <span className="inline-flex items-center gap-0.5">
                          • <MapPin className="h-2.5 w-2.5" />
                          {h.region}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
