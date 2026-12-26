import { useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, StickyNote } from 'lucide-react';
import type { HolidayRecord, LanguageMode, PersonalNote } from '../types';
import {
  APPROX_MASA_BY_MONTH,
  MONTHS_EN,
  MONTHS_KN,
  WEEKDAYS_SHORT_EN,
  WEEKDAYS_SHORT_KN,
  getSamvatsara,
  getTodayKey,
  isKarnatakaSecondOrFourthSaturday,
  toDateKey,
} from '../utils/kannada';
import { getDailyPanchanga } from '../utils/panchanga';

interface CalendarGridProps {
  year: number;
  monthIndex: number;
  direction: number;
  selectedDate: string;
  holidaysByDate: Map<string, HolidayRecord[]>;
  notesByDate: Map<string, PersonalNote[]>;
  language: LanguageMode;
  onSelectDate: (dateKey: string) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onGoToday: () => void;
  onSelectYear: (year: number) => void;
}

export function CalendarGrid({
  year,
  monthIndex,
  direction,
  selectedDate,
  holidaysByDate,
  notesByDate,
  language,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
  onGoToday,
  onSelectYear,
}: CalendarGridProps) {
  const todayKey = getTodayKey();
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;

  const masa = APPROX_MASA_BY_MONTH[monthIndex];
  const samvatsara = getSamvatsara(year, monthIndex);

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const cells = Array.from({ length: totalCells }, (_, idx) => {
    const dayNum = idx - firstDay + 1;
    if (dayNum < 1 || dayNum > daysInMonth) return null;
    return dayNum;
  });

  // Collect holidays in the currently shown month for the classic bottom strip
  const monthHolidays: HolidayRecord[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const key = toDateKey(year, monthIndex, d);
    const list = holidaysByDate.get(key);
    if (list) monthHolidays.push(...list);
  }

  // Realistic hanging paper calendar page-flip animation
  const pageFlipVariants = {
    enter: (dir: number) => ({
      rotateX: dir >= 0 ? -78 : 78,
      y: dir >= 0 ? 18 : -18,
      opacity: 0,
      scale: 0.97,
    }),
    center: {
      rotateX: 0,
      y: 0,
      opacity: 1,
      scale: 1,
    },
    exit: (dir: number) => ({
      rotateX: dir >= 0 ? 82 : -82,
      y: dir >= 0 ? -24 : 24,
      opacity: 0,
      scale: 0.96,
    }),
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;

    // Trigger page flip on deliberate horizontal swipe
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) onNextMonth();
      else onPrevMonth();
    }
  };

  return (
    <section
      className="relative mx-auto w-full max-w-4xl pt-4"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Hanging Brass Spiral Rings (like a real Shabdhimatt wall calendar) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex justify-around px-10 sm:px-20">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-col items-center">
            <div className="brass-ring h-9 w-3.5 rounded-full border border-[#5c3905]/40 sm:h-11 sm:w-4" />
            <div className="-mt-2.5 h-3.5 w-3.5 rounded-full bg-[#3b1512] shadow-inner ring-2 ring-[#f5c451]/60" />
          </div>
        ))}
      </div>

      {/* Main Stacked Paper Sheet */}
      <div className="calendar-perspective relative">
        <div className="paper-sheet paper-stack-shadow overflow-hidden rounded-2xl border-2 border-[#7f1d1d]/30">
          {/* Traditional Crimson Header Band */}
          <div className="relative border-b-2 border-[#f5c451] bg-gradient-to-b from-[#b91c1c] via-[#991b1b] to-[#7f1d1d] px-3 pb-3 pt-7 text-[#fff8e7] sm:px-5 sm:pt-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-baseline gap-2">
                  <h2 className="text-2xl font-extrabold tracking-tight text-[#fef08a] drop-shadow-sm sm:text-3xl">
                    {language === 'en' ? MONTHS_EN[monthIndex] : MONTHS_KN[monthIndex]}
                  </h2>
                  {language === 'both' && (
                    <span className="text-sm font-bold uppercase tracking-wide text-amber-100">
                      {MONTHS_EN[monthIndex]}
                    </span>
                  )}
                  <span className="font-num text-xl font-extrabold text-white sm:text-2xl">
                    {year}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] font-semibold text-amber-100/95 sm:text-xs">
                  {language === 'en'
                    ? `${samvatsara.en} • ${masa.en} Masa`
                    : `${samvatsara.kn} • ${masa.kn} ಮಾಸ`}
                </p>
              </div>

              {/* Compact Paper Controls */}
              <div className="flex items-center gap-1.5">
                <div className="flex rounded-lg border border-amber-200/35 bg-[#5c1111]/60 p-0.5">
                  {[2026, 2027].map((yr) => (
                    <button
                      key={yr}
                      onClick={() => onSelectYear(yr)}
                      className={`font-num rounded-md px-2 py-1 text-[11px] font-bold transition ${
                        year === yr
                          ? 'bg-[#f5c451] text-[#2a1b14]'
                          : 'text-amber-100 hover:bg-white/10'
                      }`}
                    >
                      {yr}
                    </button>
                  ))}
                </div>

                <button
                  onClick={onGoToday}
                  className="rounded-lg border border-amber-200/50 bg-amber-100/15 px-2.5 py-1 text-[11px] font-bold text-[#fef08a] transition hover:bg-amber-100/25"
                >
                  {language === 'en' ? 'Today' : 'ಇಂದು'}
                </button>

                <button
                  onClick={onPrevMonth}
                  aria-label="Previous month"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-amber-200/40 bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={onNextMonth}
                  aria-label="Next month"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-amber-200/40 bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Animated Flipping Page Area */}
          <div className="relative overflow-hidden">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={`${year}-${monthIndex}`}
                custom={direction}
                variants={pageFlipVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                style={{ transformOrigin: 'top center', backfaceVisibility: 'hidden' }}
                className="paper-sheet"
              >
                {/* Classic Printed Weekday Strip */}
                <div className="grid grid-cols-7 border-b-2 border-[#b91c1c]/80 bg-[#f9efe0]">
                  {WEEKDAYS_SHORT_KN.map((knDay, idx) => {
                    const isSun = idx === 0;
                    return (
                      <div
                        key={knDay}
                        className={`border-r border-[#d9c7ab] py-2 text-center last:border-r-0 ${
                          isSun ? 'bg-[#fdecec] text-[#b91c1c]' : 'text-[#2a1b14]'
                        }`}
                      >
                        <div className="text-[11px] font-extrabold sm:text-xs">
                          {language === 'en' ? WEEKDAYS_SHORT_EN[idx] : knDay}
                        </div>
                        {language === 'both' && (
                          <div className="text-[9px] font-semibold opacity-75">
                            {WEEKDAYS_SHORT_EN[idx]}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Ruled Wall-Calendar Date Grid */}
                <div className="grid w-full grid-cols-7">
                  {cells.map((dayNum, idx) => {
                    const isRightEdge = (idx + 1) % 7 === 0;
                    const borderClasses = `border-b border-[#dfd0b8] ${
                      isRightEdge ? '' : 'border-r'
                    }`;

                    if (dayNum === null) {
                      return (
                        <div
                          key={`empty-${idx}`}
                          className={`min-h-[60px] min-w-0 bg-[#f7efe2]/55 sm:min-h-[88px] ${borderClasses}`}
                        />
                      );
                    }

                    const dateKey = toDateKey(year, monthIndex, dayNum);
                    const dayHolidays = holidaysByDate.get(dateKey) || [];
                    const dayNotes = notesByDate.get(dateKey) || [];
                    const dayDate = new Date(year, monthIndex, dayNum);
                    const dayOfWeek = dayDate.getDay();
                    const isSunday = dayOfWeek === 0;
                    const isAltSat = isKarnatakaSecondOrFourthSaturday(year, monthIndex, dayNum);
                    const hasHoliday = dayHolidays.length > 0;
                    const isRedDay = isSunday || hasHoliday;
                    const isToday = dateKey === todayKey;
                    const isSelected = dateKey === selectedDate;
                    const lunar = getDailyPanchanga(dayDate).lunarMarker;

                    return (
                      <button
                        key={dateKey}
                        type="button"
                        onClick={() => onSelectDate(dateKey)}
                        className={`relative flex min-h-[62px] min-w-0 flex-col items-center justify-between overflow-hidden px-0.5 py-1.5 text-center transition-colors sm:min-h-[90px] sm:p-2 ${borderClasses} ${
                          isSelected
                            ? 'bg-[#feecec] ring-2 ring-inset ring-[#b91c1c]/60'
                            : hasHoliday
                              ? 'bg-[#fff5f5] hover:bg-[#feecec]'
                              : isSunday
                                ? 'bg-[#fdf6f6] hover:bg-[#fceeee]'
                                : 'hover:bg-[#f9f0df]'
                        }`}
                      >
                        {/* Top markers: lunar phase icon & personal note */}
                        <div className="flex w-full items-center justify-between px-0.5">
                          <span className="flex h-3 w-3 items-center justify-center">
                            {lunar === 'amavasye' && (
                              <span
                                className="block h-2.5 w-2.5 rounded-full bg-[#1f1612]"
                                title="Amavasye"
                              />
                            )}
                            {lunar === 'hunnime' && (
                              <span
                                className="block h-2.5 w-2.5 rounded-full border-[1.5px] border-[#b91c1c] bg-white"
                                title="Hunnime"
                              />
                            )}
                            {lunar === 'ekadashi' && (
                              <span
                                className="text-[9px] font-bold leading-none text-[#b45309]"
                                title="Ekadashi"
                              >
                                ✦
                              </span>
                            )}
                          </span>
                          {dayNotes.length > 0 && (
                            <StickyNote className="h-2.5 w-2.5 text-[#991b1b] sm:h-3 sm:w-3" />
                          )}
                        </div>

                        {/* Bold Traditional Printed Date Number */}
                        <span
                          className={`font-num flex h-7 w-7 items-center justify-center rounded-full text-lg font-extrabold leading-none sm:h-11 sm:w-11 sm:text-3xl ${
                            isToday
                              ? 'bg-[#b91c1c] text-white shadow-sm'
                              : isRedDay
                                ? 'text-[#b91c1c]'
                                : 'text-[#1f1612]'
                          }`}
                        >
                          {dayNum}
                        </span>

                        {/* Holiday Short Label — ALL Uniform Red, no awkward truncation */}
                        <div className="mt-0.5 min-h-[12px] w-full overflow-hidden px-0.5">
                          {hasHoliday ? (
                            <div className="truncate rounded bg-[#b91c1c]/10 px-0.5 py-0.5 text-[8px] font-bold leading-tight text-[#b91c1c] sm:text-[10px]">
                              {language === 'en' ? dayHolidays[0].nameEn : dayHolidays[0].nameKn}
                            </div>
                          ) : isAltSat ? (
                            <div className="truncate text-[8px] font-bold leading-tight text-[#991b1b] sm:text-[9px]">
                              {language === 'en' ? 'Off' : 'ರಜೆ'}
                            </div>
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Classic Printed Paper Footer Summary of This Month's Red-Letter Holidays */}
                <div className="border-t-2 border-[#b91c1c]/70 bg-[#fbf3e4] px-3.5 py-2.5 sm:px-5">
                  {monthHolidays.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px]">
                      {monthHolidays.map((h) => (
                        <button
                          key={h.id}
                          onClick={() => onSelectDate(h.date)}
                          className="inline-flex items-center gap-1.5 text-left font-bold text-[#991b1b] hover:underline"
                        >
                          <span className="font-num rounded bg-[#b91c1c] px-1.5 py-0.5 text-[10px] font-bold text-white">
                            {h.day}
                          </span>
                          <span>{language === 'en' ? h.nameEn : h.nameKn}</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-[11px] font-semibold text-[#6f5444]">
                      {language === 'en'
                        ? 'Tap any date to view details or add a reminder.'
                        : 'ವಿವರಗಳಿಗಾಗಿ ಅಥವಾ ನೆನಪು ಸೇರಿಸಲು ಯಾವುದೇ ದಿನಾಂಕವನ್ನು ಒತ್ತಿ.'}
                    </p>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Subtle legend + swipe hint for mobile */}
      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] font-semibold text-[#5b3d2e]">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#1f1612]" />
          {language === 'en' ? 'Amavasye' : 'ಅಮಾವಾಸ್ಯೆ'}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full border border-[#b91c1c] bg-white" />
          {language === 'en' ? 'Hunnime' : 'ಹುಣ್ಣಿಮೆ'}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="text-[#b45309]">✦</span>
          {language === 'en' ? 'Ekadashi' : 'ಏಕಾದಶಿ'}
        </span>
      </div>
      <p className="mt-1 text-center text-[11px] font-medium text-[#7a5d4b]">
        {language === 'en'
          ? 'Swipe left/right to flip pages • Tap any date for Panchanga & holidays'
          : 'ಪುಟ ತಿರುಗಿಸಲು ಬಲ/ಎಡಕ್ಕೆ ಸ್ವೈಪ್ ಮಾಡಿ • ಪಂಚಾಂಗ ಮತ್ತು ರಜೆಗಾಗಿ ದಿನಾಂಕ ಒತ್ತಿ'}
      </p>
    </section>
  );
}
