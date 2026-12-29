import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarPlus,
  CheckCircle2,
  Circle,
  Clock,
  MapPin,
  Plus,
  Share2,
  Sparkles,
  Sunrise,
  Sunset,
  Trash2,
  X,
} from 'lucide-react';
import type { HolidayRecord, LanguageMode, PersonalNote } from '../types';
import {
  APPROX_MASA_BY_MONTH,
  CATEGORY_META,
  MONTHS_EN,
  MONTHS_KN,
  NOTE_TAG_META,
  WEEKDAYS_FULL_EN,
  WEEKDAYS_FULL_KN,
  isKarnatakaSecondOrFourthSaturday,
  parseDateKey,
} from '../utils/kannada';
import {
  KARNATAKA_LOCATIONS,
  getDailyPanchanga,
  getSavedLocation,
  saveLocation,
  type KarnatakaLocation,
} from '../utils/panchanga';
import { shareHolidayWish } from '../utils/shareCard';

interface DayDetailsModalProps {
  open: boolean;
  onClose: () => void;
  selectedDate: string;
  holidays: HolidayRecord[];
  notes: PersonalNote[];
  language: LanguageMode;
  onAddNote: (note: Omit<PersonalNote, 'id' | 'createdAt' | 'completed'>) => Promise<void>;
  onToggleNote: (id: string) => Promise<void>;
  onDeleteNote: (id: string) => Promise<void>;
}

export function DayDetailsModal({
  open,
  onClose,
  selectedDate,
  holidays,
  notes,
  language,
  onAddNote,
  onToggleNote,
  onDeleteNote,
}: DayDetailsModalProps) {
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [tag, setTag] = useState<PersonalNote['tag']>('personal');
  const [submitting, setSubmitting] = useState(false);
  const [sharingId, setSharingId] = useState<string | null>(null);
  const [location, setLocation] = useState<KarnatakaLocation>(() => getSavedLocation());

  const dt = parseDateKey(selectedDate);
  const weekdayIdx = dt.getDay();
  const isSunday = weekdayIdx === 0;
  const isAltSat = isKarnatakaSecondOrFourthSaturday(
    dt.getFullYear(),
    dt.getMonth(),
    dt.getDate()
  );
  const masa = APPROX_MASA_BY_MONTH[dt.getMonth()];
  const panchanga = getDailyPanchanga(dt, location);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      await onAddNote({
        date: selectedDate,
        title: title.trim(),
        time: time.trim() || undefined,
        tag,
      });
      setTitle('');
      setTime('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleShare = async (h: HolidayRecord) => {
    setSharingId(h.id);
    try {
      await shareHolidayWish(h);
    } catch {
      // User cancelled share sheet
    } finally {
      setSharingId(null);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#2a1210]/55 backdrop-blur-xs"
          />

          {/* Modal / Bottom Sheet */}
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.97 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="relative z-10 max-h-[88vh] w-full max-w-md overflow-y-auto rounded-t-3xl border-2 border-[#b91c1c]/30 bg-[#fffdf7] shadow-2xl sm:rounded-3xl"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b-2 border-[#f5c451] bg-gradient-to-br from-[#b91c1c] to-[#7f1d1d] px-5 py-4 text-white">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-200">
                  {language === 'en'
                    ? WEEKDAYS_FULL_EN[weekdayIdx]
                    : `${WEEKDAYS_FULL_KN[weekdayIdx]} • ${WEEKDAYS_FULL_EN[weekdayIdx]}`}
                </p>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="font-num text-4xl font-extrabold leading-none">
                    {dt.getDate()}
                  </span>
                  <div>
                    <div className="text-base font-extrabold leading-tight text-[#fef08a]">
                      {language === 'en' ? MONTHS_EN[dt.getMonth()] : MONTHS_KN[dt.getMonth()]}
                    </div>
                    <div className="font-num text-[11px] text-amber-100">
                      {MONTHS_EN[dt.getMonth()]} {dt.getFullYear()}
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={onClose}
                className="rounded-full bg-white/15 p-1.5 text-white transition hover:bg-white/25"
                aria-label="Close popup"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {/* Holiday Details — Clear Name, Type & WhatsApp Share Wish */}
              {holidays.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#dfd0b8] bg-[#faf4e8] px-4 py-3 text-center text-xs font-medium text-[#6f5444]">
                  {language === 'en'
                    ? 'No holiday or major festival on this date.'
                    : 'ಈ ದಿನ ಯಾವುದೇ ಸರ್ಕಾರಿ ರಜೆ ಅಥವಾ ಪ್ರಮುಖ ಹಬ್ಬ ಇಲ್ಲ.'}
                </div>
              ) : (
                <div className="space-y-3">
                  {holidays.map((h) => {
                    const meta = CATEGORY_META[h.category];
                    return (
                      <div
                        key={h.id}
                        className="rounded-2xl border-2 border-[#b91c1c]/25 bg-[#fff5f5] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded-full bg-[#b91c1c] px-2.5 py-0.5 text-[10px] font-bold text-white">
                            {language === 'en'
                              ? meta.labelEn
                              : `${meta.labelKn} • ${meta.labelEn}`}
                          </span>
                          <span className="flex items-center gap-1 text-[11px] font-semibold text-[#7f1d1d]">
                            <MapPin className="h-3 w-3" />
                            {h.region}
                          </span>
                        </div>

                        <h3 className="mt-2.5 text-lg font-extrabold text-[#991b1b]">
                          {language === 'en' ? h.nameEn : h.nameKn}
                        </h3>
                        {language !== 'en' && (
                          <p className="text-xs font-bold text-[#5b3d2e]">{h.nameEn}</p>
                        )}

                        <p className="mt-2 text-xs leading-relaxed text-[#3d281c]">
                          {language === 'en' ? h.descriptionEn : h.descriptionKn}
                        </p>
                        {language === 'both' && h.descriptionEn && (
                          <p className="mt-1 text-[11px] leading-relaxed text-[#6f5444]">
                            {h.descriptionEn}
                          </p>
                        )}

                        <button
                          onClick={() => handleShare(h)}
                          disabled={sharingId === h.id}
                          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#b91c1c] px-3 py-2 text-xs font-bold text-[#fef08a] transition hover:bg-[#991b1b] disabled:opacity-60"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                          {sharingId === h.id
                            ? language === 'en'
                              ? 'Creating card...'
                              : 'ಕಾರ್ಡ್ ತಯಾರಾಗುತ್ತಿದೆ...'
                            : language === 'en'
                              ? 'Share Greeting Card'
                              : 'ಶುಭಾಶಯ ಕಾರ್ಡ್ ಹಂಚಿಕೊಳ್ಳಿ'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Daily Panchanga Card (Rahu Kala, Tithi, Sunrise/Sunset) */}
              <div className="rounded-2xl border border-[#e5d5b8] bg-[#fbf4e6] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5d5b8] pb-2">
                  <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#7f1d1d]">
                    <Sparkles className="h-3.5 w-3.5 text-[#b91c1c]" />
                    {language === 'en' ? 'Daily Panchanga' : 'ದೈನಂದಿನ ಪಂಚಾಂಗ'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {panchanga.lunarLabelKn && (
                      <span className="rounded-full bg-[#b91c1c] px-2 py-0.5 text-[10px] font-bold text-white">
                        {language === 'en' ? panchanga.lunarLabelEn : panchanga.lunarLabelKn}
                      </span>
                    )}
                    {(isSunday || isAltSat) && (
                      <span className="rounded-full bg-[#7f1d1d] px-2 py-0.5 text-[10px] font-bold text-amber-100">
                        {isSunday
                          ? language === 'en'
                            ? 'Sunday'
                            : 'ಭಾನುವಾರ'
                          : language === 'en'
                            ? 'Govt Sat'
                            : 'ಶನಿವಾರ ರಜೆ'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#3d281c]">
                  <span>
                    {language === 'en'
                      ? `${masa.en} Masa • ${panchanga.pakshaEn} • ${panchanga.tithiEn}${panchanga.tithiEndTime ? ` (till ${panchanga.tithiEndTime})` : ''}`
                      : `${masa.kn} ಮಾಸ • ${panchanga.pakshaKn} • ${panchanga.tithiKn}${panchanga.tithiEndTime ? ` (${panchanga.tithiEndTime} ವರೆಗೆ)` : ''}`}
                  </span>
                </div>

                {/* Location selector for accurate solar sunrise/sunset */}
                <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-white/70 px-2.5 py-1.5 text-[11px]">
                  <span className="flex items-center gap-1 font-bold text-[#7f1d1d]">
                    <MapPin className="h-3 w-3" />
                    {language === 'en' ? 'Sunrise City' : 'ಸೂರ್ಯೋದಯ ನಗರ'}
                  </span>
                  <select
                    value={location.id}
                    onChange={(e) => setLocation(saveLocation(e.target.value))}
                    className="rounded-lg border border-[#dfd0b8] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#2a1b14] focus:border-[#b91c1c] focus:outline-none"
                  >
                    {KARNATAKA_LOCATIONS.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {language === 'en' ? loc.nameEn : loc.nameKn}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mt-2 grid grid-cols-3 gap-1.5 text-[10px]">
                  <div className="rounded-lg bg-white/80 px-2 py-1.5 text-center">
                    <div className="font-bold text-[#7f1d1d]">
                      {language === 'en' ? 'Nakshatra' : 'ನಕ್ಷತ್ರ'}
                    </div>
                    <div className="truncate font-semibold text-[#2a1b14]">
                      {language === 'en' ? panchanga.nakshatraEn : panchanga.nakshatraKn}
                    </div>
                  </div>
                  <div className="rounded-lg bg-white/80 px-2 py-1.5 text-center">
                    <div className="font-bold text-[#7f1d1d]">
                      {language === 'en' ? 'Yoga' : 'ಯೋಗ'}
                    </div>
                    <div className="truncate font-semibold text-[#2a1b14]">
                      {language === 'en' ? panchanga.yogaEn : panchanga.yogaKn}
                    </div>
                  </div>
                  <div className="rounded-lg bg-white/80 px-2 py-1.5 text-center">
                    <div className="font-bold text-[#7f1d1d]">
                      {language === 'en' ? 'Karana' : 'ಕರಣ'}
                    </div>
                    <div className="truncate font-semibold text-[#2a1b14]">
                      {language === 'en' ? panchanga.karanaEn : panchanga.karanaKn}
                    </div>
                  </div>
                </div>

                <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-xl bg-white/80 px-2.5 py-2">
                    <div className="flex items-center gap-1 font-bold text-[#991b1b]">
                      <Clock className="h-3 w-3" />
                      {language === 'en' ? 'Rahu Kala' : 'ರಾಹುಕಾಲ'}
                    </div>
                    <div className="font-num mt-0.5 font-semibold text-[#2a1b14]">
                      {panchanga.rahuKala}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/80 px-2.5 py-2">
                    <div className="font-bold text-[#991b1b]">
                      {language === 'en' ? 'Yamaganda' : 'ಯಮಗಂಡಕಾಲ'}
                    </div>
                    <div className="font-num mt-0.5 font-semibold text-[#2a1b14]">
                      {panchanga.yamaganda}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/80 px-2.5 py-2">
                    <div className="font-bold text-[#5b3d2e]">
                      {language === 'en' ? 'Gulika Kala' : 'ಗುಳಿಕಕಾಲ'}
                    </div>
                    <div className="font-num mt-0.5 font-semibold text-[#2a1b14]">
                      {panchanga.gulikaKala}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/80 px-2.5 py-2">
                    <div className="font-bold text-[#5b3d2e]">
                      {language === 'en' ? 'Abhijit' : 'ಅಭಿಜಿತ್ ಮುಹೂರ್ತ'}
                    </div>
                    <div className="font-num mt-0.5 font-semibold text-[#2a1b14]">
                      {panchanga.abhijit}
                    </div>
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between px-1 text-[11px] font-semibold text-[#5b3d2e]">
                  <span className="inline-flex items-center gap-1">
                    <Sunrise className="h-3.5 w-3.5 text-[#b45309]" />
                    <span className="font-num">{panchanga.sunrise}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Sunset className="h-3.5 w-3.5 text-[#b91c1c]" />
                    <span className="font-num">{panchanga.sunset}</span>
                  </span>
                </div>
              </div>

              {/* Personal Reminders Section */}
              <div className="border-t border-[#e5d8c0] pt-4">
                <div className="flex items-center gap-1.5">
                  <CalendarPlus className="h-4 w-4 text-[#b91c1c]" />
                  <h4 className="text-sm font-extrabold text-[#2a1b14]">
                    {language === 'en' ? 'My Reminders' : 'ನನ್ನ ನೆನಪುಗಳು'}
                  </h4>
                </div>

                <form onSubmit={handleSubmit} className="mt-2.5 space-y-2">
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={
                      language === 'en'
                        ? 'Add pooja, birthday, or note...'
                        : 'ಪೂಜೆ, ಹುಟ್ಟುಹಬ್ಬ ಅಥವಾ ನೆನಪು ಸೇರಿಸಿ...'
                    }
                    className="w-full rounded-xl border border-[#d8c7ab] bg-white px-3 py-2 text-xs text-[#2a1b14] placeholder:text-[#9c8270] focus:border-[#b91c1c] focus:outline-none focus:ring-2 focus:ring-[#b91c1c]/15"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="time"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="rounded-xl border border-[#d8c7ab] bg-white px-2.5 py-1.5 text-xs text-[#2a1b14] focus:border-[#b91c1c] focus:outline-none"
                    />
                    <select
                      value={tag}
                      onChange={(e) => setTag(e.target.value as PersonalNote['tag'])}
                      className="rounded-xl border border-[#d8c7ab] bg-white px-2.5 py-1.5 text-xs font-medium text-[#2a1b14] focus:border-[#b91c1c] focus:outline-none"
                    >
                      {Object.entries(NOTE_TAG_META).map(([k, m]) => (
                        <option key={k} value={k}>
                          {language === 'en' ? m.labelEn : m.labelKn}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      disabled={submitting || !title.trim()}
                      className="ml-auto inline-flex items-center gap-1 rounded-xl bg-[#b91c1c] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#991b1b] disabled:opacity-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {language === 'en' ? 'Save' : 'ಸೇರಿಸಿ'}
                    </button>
                  </div>
                </form>

                {notes.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {notes.map((n) => (
                      <div
                        key={n.id}
                        className="flex items-start gap-2 rounded-xl border border-[#e5d8c0] bg-white p-2.5"
                      >
                        <button
                          onClick={() => onToggleNote(n.id)}
                          className="mt-0.5 transition hover:scale-110"
                          aria-label="Toggle completed"
                        >
                          {n.completed ? (
                            <CheckCircle2 className="h-4 w-4 text-[#b91c1c]" />
                          ) : (
                            <Circle className="h-4 w-4 text-[#b59f82]" />
                          )}
                        </button>
                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-xs font-semibold ${
                              n.completed ? 'text-[#9c8270] line-through' : 'text-[#2a1b14]'
                            }`}
                          >
                            {n.title}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-[10px] text-[#7a5d4b]">
                            <span>
                              {language === 'en'
                                ? NOTE_TAG_META[n.tag].labelEn
                                : NOTE_TAG_META[n.tag].labelKn}
                            </span>
                            {n.time && <span className="font-num">• {n.time}</span>}
                          </div>
                        </div>
                        <button
                          onClick={() => onDeleteNote(n.id)}
                          className="rounded-lg p-1 text-[#9c8270] hover:bg-red-50 hover:text-[#b91c1c]"
                          aria-label="Delete reminder"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
