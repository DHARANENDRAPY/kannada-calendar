import { CalendarHeart } from 'lucide-react';
import type { HolidayRecord, LanguageMode } from '../types';
import {
  MONTHS_EN,
  MONTHS_KN,
  findLongWeekends,
  parseDateKey,
} from '../utils/kannada';

interface LongWeekendsViewProps {
  year: number;
  holidays: HolidayRecord[];
  language: LanguageMode;
  onJumpToDate: (dateKey: string) => void;
}

export function LongWeekendsView({
  year,
  holidays,
  language,
  onJumpToDate,
}: LongWeekendsViewProps) {
  const weekends = findLongWeekends(holidays, year);

  const formatShort = (dateKey: string) => {
    const dt = parseDateKey(dateKey);
    const mName =
      language === 'en' ? MONTHS_EN[dt.getMonth()].slice(0, 3) : MONTHS_KN[dt.getMonth()];
    return `${dt.getDate()} ${mName}`;
  };

  if (weekends.length === 0) return null;

  return (
    <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {weekends.map((lw) => (
        <button
          key={lw.startDate}
          onClick={() => onJumpToDate(lw.holidays[0].date)}
          className="flex w-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-[#d9c7ab] bg-[#fffdf7] p-3.5 text-left shadow-sm transition hover:border-[#b91c1c]/50 hover:bg-[#fff5f5]"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#b91c1c] px-2 py-0.5 text-[10px] font-bold text-white">
                <CalendarHeart className="h-3 w-3" />
                {lw.days} {language === 'en' ? 'Days Off' : 'ದಿನ ರಜೆ'}
              </span>
              <span className="font-num text-[11px] font-semibold text-[#6f5444]">
                {formatShort(lw.startDate)} – {formatShort(lw.endDate)}
              </span>
            </div>

            <h3 className="mt-2.5 break-words text-sm font-extrabold text-[#991b1b]">
              {language === 'en' ? lw.titleEn : lw.titleKn}
            </h3>
            {language !== 'en' && (
              <p className="break-words text-[11px] font-semibold text-[#5b3d2e]">{lw.titleEn}</p>
            )}
          </div>
        </button>
      ))}
    </div>
  );
}
