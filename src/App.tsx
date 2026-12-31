import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, BellOff, Search, Share2, Sparkles, Star, Sun, X } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Share } from '@capacitor/share';
import { Header } from './components/Header';
import { CalendarGrid } from './components/CalendarGrid';
import { DayDetailsModal } from './components/DayDetailsModal';
import { NotificationPromptModal } from './components/NotificationPromptModal';
import { FestivalWishBanner } from './components/FestivalWishBanner';
import { RashiCard } from './components/RashiCard';
import {
  getSavedRashi,
  loadTodayRashiData,
  saveUserRashi,
  type DailyRashiReading,
  type RashiDataSource,
  type RashiId,
} from './utils/rashi';
import {
  PLAY_STORE_URL,
  RateAppModal,
  markRatePromptDeferred,
  markRatePromptOptOut,
  openPlayStoreRating,
  shouldShowWeeklyRatePrompt,
} from './components/RateAppModal';
import { FestivalListView } from './components/FestivalListView';
import { LongWeekendsView } from './components/LongWeekendsView';
import type {
  CalendarDatabaseSnapshot,
  HolidayCategory,
  HolidayRecord,
  LanguageMode,
  PersonalNote,
} from './types';
import {
  CATEGORY_META,
  MONTHS_EN,
  MONTHS_KN,
  getHolidaysForYear,
  getTodayKey,
  parseDateKey,
} from './utils/kannada';
import { deleteNote, getAllNotes, loadCalendarSnapshot, saveNote } from './utils/db';
import {
  cancelLegacyDailyAndFestivalLocalAlarms,
  cancelPersonalReminder,
  checkNotificationPermissionStatus,
  ensureNotificationChannels,
  getDailyPanchangaEnabled,
  getFestivalAlertsEnabled,
  openAndroidNotificationSettings,
  requestAndEnableAllAlerts,
  schedulePersonalReminder,
  toggleDailyPanchangaAlerts,
  toggleFestivalEveAlerts,
} from './utils/notifications';
import {
  registerFcmForegroundListener,
  registerFcmNotificationTapListener,
  syncFcmSubscriptions,
} from './utils/fcm';
import { initAndShowBannerAd } from './utils/admob';

const ALL_CATEGORIES: Array<'all' | HolidayCategory> = [
  'all',
  'state_govt',
  'national',
  'regional',
  'restricted',
];

export function App() {
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => getTodayKey(), []);

  const initialYear = today.getFullYear();
  const initialMonth = today.getMonth();

  const [snapshot, setSnapshot] = useState<CalendarDatabaseSnapshot | null>(null);
  const [loading, setLoading] = useState(true);

  const [year, setYear] = useState(initialYear);
  const [monthIndex, setMonthIndex] = useState(initialMonth);
  const [direction, setDirection] = useState(1);
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [modalOpen, setModalOpen] = useState(false);

  const [language, setLanguage] = useState<LanguageMode>('both');
  const [categoryFilter, setCategoryFilter] = useState<'all' | HolidayCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [notes, setNotes] = useState<PersonalNote[]>([]);
  const [eveAlerts, setEveAlerts] = useState<boolean>(() => getFestivalAlertsEnabled());
  const [dailyAlerts, setDailyAlerts] = useState<boolean>(() => getDailyPanchangaEnabled());
  const [notifPromptOpen, setNotifPromptOpen] = useState<boolean>(() => !getSavedRashi());
  const [rateModalOpen, setRateModalOpen] = useState<boolean>(false);
  const [userRashi, setUserRashi] = useState<RashiId>(() => getSavedRashi() || 'mesha');
  const [rashiMap, setRashiMap] = useState<Partial<Record<RashiId, DailyRashiReading>>>({});
  const [rashiSource, setRashiSource] = useState<RashiDataSource | undefined>(undefined);
  const [rashiIsStale, setRashiIsStale] = useState<boolean>(false);
  const [notifDenied, setNotifDenied] = useState<boolean>(false);
  const [pushToast, setPushToast] = useState<{ title: string; body: string } | null>(null);
  const modalOpenRef = useRef(modalOpen);
  modalOpenRef.current = modalOpen;
  const rateModalRef = useRef(rateModalOpen);
  rateModalRef.current = rateModalOpen;
  const notifModalRef = useRef(notifPromptOpen);
  notifModalRef.current = notifPromptOpen;

  // Handle Android hardware back button: close popup first before exiting app
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let handle: { remove: () => Promise<void> } | null = null;
    CapApp.addListener('backButton', ({ canGoBack }) => {
      if (modalOpenRef.current) {
        setModalOpen(false);
      } else if (rateModalRef.current) {
        setRateModalOpen(false);
      } else if (notifModalRef.current) {
        // Mandatory onboarding gate: exit app instead of dismissing without selecting Rashi
        CapApp.exitApp();
      } else if (canGoBack) {
        window.history.back();
      } else {
        CapApp.exitApp();
      }
    }).then((h) => {
      handle = h;
    });
    return () => {
      handle?.remove().catch(() => {});
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [{ snapshot: snap }, storedNotes, rashiResult] = await Promise.all([
          loadCalendarSnapshot(),
          getAllNotes(),
          loadTodayRashiData(todayKey),
        ]);
        if (!active) return;
        setSnapshot(snap);
        setNotes(storedNotes);
        setRashiMap(rashiResult.readings);
        setRashiSource(rashiResult.source);
        setRashiIsStale(rashiResult.isStale);

        // Check actual OS permission state on startup
        if (Capacitor.isNativePlatform()) {
          const perm = await checkNotificationPermissionStatus();
          if (active) setNotifDenied(perm === 'denied');
        }

        // Require Rashi + notification onboarding on every launch until user picks their Rashi
        if (!getSavedRashi()) {
          setNotifPromptOpen(true);
        } else {
          // Ensure FCM channels exist, clean up legacy local daily/festival alarms, and sync FCM topics
          if (Capacitor.isNativePlatform()) {
            await ensureNotificationChannels();
            await cancelLegacyDailyAndFestivalLocalAlarms();
            await syncFcmSubscriptions({
              dailyEnabled: getDailyPanchangaEnabled(),
              eveEnabled: getFestivalAlertsEnabled(),
              rashiId: getSavedRashi(),
            });
          }
          if (shouldShowWeeklyRatePrompt()) {
            setTimeout(() => {
              if (active) setRateModalOpen(true);
            }, 1500);
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  // Initialize Google AdMob safe bottom banner on Android
  useEffect(() => {
    initAndShowBannerAd();
  }, []);

  // Open festival date modal or jump to today when user taps an FCM push notification
  useEffect(() => {
    let cleanup: (() => void) | null = null;
    registerFcmNotificationTapListener((data) => {
      if (data.kind === 'festival_eve' && data.date && /^\d{4}-\d{2}-\d{2}$/.test(data.date)) {
        const dt = parseDateKey(data.date);
        setYear(dt.getFullYear());
        setMonthIndex(dt.getMonth());
        setSelectedDate(data.date);
        setModalOpen(true);
      } else if (data.kind === 'daily_rashi') {
        const now = new Date();
        setYear(now.getFullYear());
        setMonthIndex(now.getMonth());
        setSelectedDate(todayKey);
        setModalOpen(false);
      }
    }).then((fn) => {
      cleanup = fn;
    });
    return () => {
      cleanup?.();
    };
  }, [todayKey]);

  // Show an in-app toast when an FCM push arrives while the app is open
  useEffect(() => {
    let cleanup: (() => void) | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    registerFcmForegroundListener((msg) => {
      if (!msg.title && !msg.body) return;
      setPushToast({ title: msg.title || 'ಕನ್ನಡ ಪಂಚಾಂಗ', body: msg.body || '' });
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setPushToast(null), 6000);
    }).then((fn) => {
      cleanup = fn;
    });
    return () => {
      cleanup?.();
      if (timer) clearTimeout(timer);
    };
  }, []);

  // Re-sync FCM topic subscriptions whenever app returns to foreground (retries transient failures)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let handle: { remove: () => Promise<void> } | null = null;
    CapApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive || !getSavedRashi()) return;
      syncFcmSubscriptions({
        dailyEnabled: getDailyPanchangaEnabled(),
        eveEnabled: getFestivalAlertsEnabled(),
        rashiId: getSavedRashi(),
      });
    }).then((h) => {
      handle = h;
    });
    return () => {
      handle?.remove().catch(() => {});
    };
  }, []);

  // Keyboard navigation on desktop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (modalOpen) {
        if (e.key === 'Escape') setModalOpen(false);
        return;
      }

      if (e.key === 'ArrowLeft') handlePrevMonth();
      else if (e.key === 'ArrowRight') handleNextMonth();
      else if (e.key.toLowerCase() === 't') handleGoToday();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handlePrevMonth = () => {
    setDirection(-1);
    if (monthIndex === 0) {
      if (year > 2020) {
        setYear(year - 1);
        setMonthIndex(11);
      }
    } else {
      setMonthIndex(monthIndex - 1);
    }
  };

  const handleNextMonth = () => {
    setDirection(1);
    if (monthIndex === 11) {
      if (year < 2035) {
        setYear(year + 1);
        setMonthIndex(0);
      }
    } else {
      setMonthIndex(monthIndex + 1);
    }
  };

  const handleGoToday = () => {
    const y = today.getFullYear();
    const m = today.getMonth();
    setDirection(y * 12 + m >= year * 12 + monthIndex ? 1 : -1);
    setYear(y);
    setMonthIndex(m);
    setSelectedDate(todayKey);
  };

  const handleSelectDate = (dateKey: string) => {
    setSelectedDate(dateKey);
    setModalOpen(true);
  };

  const handleJumpAndOpen = (dateKey: string) => {
    const dt = parseDateKey(dateKey);
    setDirection(dt.getFullYear() * 12 + dt.getMonth() >= year * 12 + monthIndex ? 1 : -1);
    setYear(dt.getFullYear());
    setMonthIndex(dt.getMonth());
    setSelectedDate(dateKey);
    setModalOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddNote = async (input: Omit<PersonalNote, 'id' | 'createdAt' | 'completed'>) => {
    const newNote: PersonalNote = {
      ...input,
      id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    await saveNote(newNote);
    await schedulePersonalReminder(newNote);
    setNotes((prev) => [...prev, newNote]);
  };

  const handleToggleNote = async (id: string) => {
    const existing = notes.find((n) => n.id === id);
    if (!existing) return;
    const updated = { ...existing, completed: !existing.completed };
    await saveNote(updated);
    setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)));
  };

  const handleDeleteNote = async (id: string) => {
    await deleteNote(id);
    await cancelPersonalReminder(id);
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const handleToggleEveAlerts = async () => {
    const next = await toggleFestivalEveAlerts(!eveAlerts, allHolidays);
    setEveAlerts(next);
    if (!next && Capacitor.isNativePlatform()) {
      const perm = await checkNotificationPermissionStatus();
      setNotifDenied(perm === 'denied');
    } else if (next) {
      setNotifDenied(false);
    }
  };

  const handleToggleDailyAlerts = async () => {
    const next = await toggleDailyPanchangaAlerts(!dailyAlerts, allHolidays);
    setDailyAlerts(next);
    if (!next && Capacitor.isNativePlatform()) {
      const perm = await checkNotificationPermissionStatus();
      setNotifDenied(perm === 'denied');
    } else if (next) {
      setNotifDenied(false);
    }
  };

  const handleAllowNotificationsFromPrompt = async (rashiId: RashiId) => {
    saveUserRashi(rashiId);
    setUserRashi(rashiId);
    const res = await requestAndEnableAllAlerts(allHolidays);
    setDailyAlerts(res.dailyEnabled);
    setEveAlerts(res.eveEnabled);
    setNotifDenied(!res.granted);
    setNotifPromptOpen(false);
  };

  const handleChangeUserRashi = async (rashiId: RashiId) => {
    saveUserRashi(rashiId);
    setUserRashi(rashiId);
    if (dailyAlerts) {
      await syncFcmSubscriptions({
        dailyEnabled: true,
        eveEnabled: eveAlerts,
        rashiId,
      });
    }
  };

  const allHolidays = snapshot?.holidays || [];

  // Holidays for the active year (includes curated lunar dates + perpetual fixed holidays for 2020–2035)
  const activeYearHolidays = useMemo(
    () => getHolidaysForYear(allHolidays, year),
    [allHolidays, year]
  );

  // Calendar always shows ALL holidays cleanly in red
  const allHolidaysByDate = useMemo(() => {
    const map = new Map<string, HolidayRecord[]>();
    for (const h of activeYearHolidays) {
      const list = map.get(h.date) || [];
      list.push(h);
      map.set(h.date, list);
    }
    return map;
  }, [activeYearHolidays]);

  const filteredHolidays = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeYearHolidays.filter((h) => {
      if (categoryFilter !== 'all' && h.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        h.nameEn.toLowerCase().includes(q) ||
        h.nameKn.toLowerCase().includes(q) ||
        h.region.toLowerCase().includes(q)
      );
    });
  }, [activeYearHolidays, categoryFilter, searchQuery]);

  const notesByDate = useMemo(() => {
    const map = new Map<string, PersonalNote[]>();
    for (const n of notes) {
      const list = map.get(n.date) || [];
      list.push(n);
      map.set(n.date, list);
    }
    return map;
  }, [notes]);

  const selectedDayHolidays = useMemo(
    () => allHolidaysByDate.get(selectedDate) || [],
    [allHolidaysByDate, selectedDate]
  );

  const selectedDayNotes = useMemo(
    () => notesByDate.get(selectedDate) || [],
    [notesByDate, selectedDate]
  );

  // Always include current year + next year so upcoming never runs empty in December
  const upcomingHolidays = useMemo(() => {
    const cur = getHolidaysForYear(allHolidays, today.getFullYear());
    const next = getHolidaysForYear(allHolidays, today.getFullYear() + 1);
    return [...cur, ...next].filter((h) => h.date >= todayKey).slice(0, 6);
  }, [allHolidays, today, todayKey]);

  const todayFestival = useMemo(() => {
    const cur = getHolidaysForYear(allHolidays, today.getFullYear());
    return cur.find((h) => h.date === todayKey) || null;
  }, [allHolidays, today, todayKey]);

  const handleShareApp = async () => {
    const text = `ಕನ್ನಡ ಪಂಚಾಂಗ (Kannada Calendar) — Karnataka govt holidays, festivals, daily Rahu Kala, Tithi & reminders offline! 🙏\n${PLAY_STORE_URL}`;
    try {
      if (Capacitor.isNativePlatform()) {
        await Share.share({
          title: 'ಕನ್ನಡ ಪಂಚಾಂಗ',
          text,
          url: PLAY_STORE_URL,
          dialogTitle: 'Share ಕನ್ನಡ ಪಂಚಾಂಗ',
        });
      } else if (navigator.share) {
        await navigator.share({ title: 'ಕನ್ನಡ ಪಂಚಾಂಗ', text, url: PLAY_STORE_URL });
      } else {
        await navigator.clipboard.writeText(text);
      }
    } catch {
      // Cancelled
    }
  };

  return (
    <div className={`min-h-screen w-full overflow-x-clip ${Capacitor.isNativePlatform() ? 'pb-24' : 'pb-12'}`}>
      <Header language={language} onLanguageChange={setLanguage} />

      {pushToast && (
        <div className="fixed inset-x-3 top-14 z-50 mx-auto max-w-md rounded-2xl border border-[#b91c1c]/30 bg-[#fffdf7] p-3.5 shadow-xl">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-[#991b1b]">{pushToast.title}</div>
              {pushToast.body && (
                <div className="mt-0.5 text-[11px] leading-snug text-[#3d281c]">
                  {pushToast.body}
                </div>
              )}
            </div>
            <button
              onClick={() => setPushToast(null)}
              aria-label="Dismiss notification"
              className="shrink-0 rounded-full p-1 text-[#6f5444] hover:bg-[#f4ece0]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-4xl px-2.5 pt-2.5 sm:px-5 sm:pt-5">
        {loading ? (
          <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-[#d9c7ab] bg-[#fffdf7] p-10 text-center shadow-sm">
            <div className="h-9 w-9 animate-spin rounded-full border-4 border-amber-200 border-t-[#b91c1c]" />
            <p className="mt-3 text-sm font-bold text-[#5b3d2e]">
              {language === 'en' ? 'Loading calendar...' : 'ಕ್ಯಾಲೆಂಡರ್ ತೆರೆಯುತ್ತಿದೆ...'}
            </p>
          </div>
        ) : (
          <div className="space-y-10">
            {/* Special Festive Wishing Card (auto-shown on festival/holiday days!) */}
            {todayFestival && (
              <FestivalWishBanner
                holiday={todayFestival}
                language={language}
                onOpenDetails={() => handleSelectDate(todayFestival.date)}
              />
            )}

            {/* 1. FIRST THING USER SEES: Classic Shabdhimatt-Inspired Paper Wall Calendar */}
            <CalendarGrid
              year={year}
              monthIndex={monthIndex}
              direction={direction}
              selectedDate={selectedDate}
              holidaysByDate={allHolidaysByDate}
              notesByDate={notesByDate}
              language={language}
              onSelectDate={handleSelectDate}
              onPrevMonth={handlePrevMonth}
              onNextMonth={handleNextMonth}
              onGoToday={handleGoToday}
              onSelectYear={(yr) => {
                setDirection(yr >= year ? 1 : -1);
                setYear(yr);
              }}
            />

            {/* Daily Panchanga & Festival Eve Notification Controls */}
            <div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#d9c7ab] bg-[#fffdf7] px-3.5 py-3 shadow-sm">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      dailyAlerts ? 'bg-[#b91c1c] text-white' : 'bg-[#f4ece0] text-[#7a5d4b]'
                    }`}
                  >
                    <Sun className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-extrabold text-[#2a1b14]">
                      {language === 'en' ? 'Daily Rashi (7:30 AM)' : 'ದೈನಂದಿನ ರಾಶಿ (7:30 AM)'}
                    </div>
                    <div className="text-[10px] font-medium text-[#6f5444]">
                      {language === 'en'
                        ? 'Morning wishes, Rahu Kala & Tithi'
                        : 'ಶುಭೋದಯ, ರಾಹುಕಾಲ ಮತ್ತು ತಿಥಿ'}
                    </div>
                  </div>
                </div>
                <button
                  onClick={handleToggleDailyAlerts}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                    dailyAlerts
                      ? 'bg-[#b91c1c] text-white'
                      : 'border border-[#d9c7ab] bg-[#fbf3e4] text-[#5b3d2e]'
                  }`}
                >
                  {dailyAlerts
                    ? language === 'en'
                      ? 'ON'
                      : 'ಆನ್'
                    : language === 'en'
                      ? 'OFF'
                      : 'ಆಫ್'}
                </button>
              </div>

              <div className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#d9c7ab] bg-[#fffdf7] px-3.5 py-3 shadow-sm">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      eveAlerts ? 'bg-[#b91c1c] text-white' : 'bg-[#f4ece0] text-[#7a5d4b]'
                    }`}
                  >
                    {eveAlerts ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-extrabold text-[#2a1b14]">
                      {language === 'en'
                        ? 'Festival Eve Alerts (7:00 PM)'
                        : 'ಹಬ್ಬದ ಮುನ್ನಾದಿನ (7:00 PM)'}
                    </div>
                    <div className="text-[10px] font-medium text-[#6f5444]">
                      {language === 'en'
                        ? 'Evening reminder before holidays'
                        : 'ಪ್ರತಿ ಹಬ್ಬದ ಮುನ್ನಾದಿನ ಸಂಜೆ ನೆನಪು'}
                    </div>
                  </div>
                </div>
                <button
                  onClick={handleToggleEveAlerts}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                    eveAlerts
                      ? 'bg-[#b91c1c] text-white'
                      : 'border border-[#d9c7ab] bg-[#fbf3e4] text-[#5b3d2e]'
                  }`}
                >
                  {eveAlerts
                    ? language === 'en'
                      ? 'ON'
                      : 'ಆನ್'
                    : language === 'en'
                      ? 'OFF'
                      : 'ಆಫ್'}
                </button>
              </div>
            </div>

            {/* Daily Rashi Bhavishya Card (auto-updated daily from GitHub Pages + offline fallback) */}
            <RashiCard
              userRashi={userRashi}
              todayKey={todayKey}
              rashiMap={rashiMap}
              dataSource={rashiSource}
              isStale={rashiIsStale}
              language={language}
              onChangeUserRashi={handleChangeUserRashi}
            />

            {/* Permission-denied helper: lets user jump directly to Android notification settings */}
            {notifDenied && Capacitor.isNativePlatform() && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#b91c1c]/30 bg-[#fff5f5] px-4 py-2.5 text-xs text-[#7f1d1d]">
                <span className="font-semibold">
                  {language === 'en'
                    ? 'Notifications are blocked in Android settings.'
                    : 'Android ಸೆಟ್ಟಿಂಗ್ಸ್‌ನಲ್ಲಿ ಅಧಿಸೂಚನೆಗಳನ್ನು ಆಫ್ ಮಾಡಲಾಗಿದೆ.'}
                </span>
                <button
                  type="button"
                  onClick={() => openAndroidNotificationSettings()}
                  className="shrink-0 rounded-lg bg-[#b91c1c] px-3 py-1 text-[11px] font-bold text-white"
                >
                  {language === 'en' ? 'Open Settings' : 'ಸೆಟ್ಟಿಂಗ್ಸ್ ತೆರೆಯಿರಿ'}
                </button>
              </div>
            )}

            {/* 2. BELOW THE FOLD: Upcoming Festivals */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 border-b border-[#d9c7ab] pb-2">
                <Sparkles className="h-4 w-4 text-[#b91c1c]" />
                <h2 className="text-base font-extrabold text-[#2a1b14]">
                  {language === 'en' ? 'Upcoming Festivals & Holidays' : 'ಮುಂದಿನ ಹಬ್ಬಗಳು ಮತ್ತು ರಜೆಗಳು'}
                </h2>
              </div>

              <div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {upcomingHolidays.map((h) => {
                  const dt = parseDateKey(h.date);
                  return (
                    <button
                      key={h.id}
                      onClick={() => handleJumpAndOpen(h.date)}
                      className="flex w-full min-w-0 items-center gap-3 overflow-hidden rounded-2xl border border-[#d9c7ab] bg-[#fffdf7] p-3 text-left shadow-sm transition hover:border-[#b91c1c]/50 hover:bg-[#fff5f5]"
                    >
                      <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-[#b91c1c] text-white">
                        <span className="font-num text-lg font-extrabold leading-none">
                          {dt.getDate()}
                        </span>
                        <span className="text-[9px] font-bold">
                          {language === 'en'
                            ? MONTHS_EN[dt.getMonth()].slice(0, 3)
                            : MONTHS_KN[dt.getMonth()]}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="break-words text-sm font-extrabold leading-snug text-[#991b1b]">
                          {language === 'en' ? h.nameEn : h.nameKn}
                        </div>
                        <div className="break-words text-[11px] font-medium text-[#6f5444]">
                          {language === 'en' ? h.region : h.nameEn}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 3. Long Weekends Planner */}
            <section className="space-y-3">
              <div className="border-b border-[#d9c7ab] pb-2">
                <h2 className="text-base font-extrabold text-[#2a1b14]">
                  {language === 'en'
                    ? `Long Weekends (${year})`
                    : `ದೀರ್ಘ ರಜೆಗಳು (${year})`}
                </h2>
              </div>
              <LongWeekendsView
                year={year}
                holidays={activeYearHolidays}
                language={language}
                onJumpToDate={handleJumpAndOpen}
              />
            </section>

            {/* 4. Full Festival & Holiday Explorer */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d9c7ab] pb-2">
                <h2 className="text-base font-extrabold text-[#2a1b14]">
                  {language === 'en'
                    ? `All Holidays & Festivals (${year})`
                    : `${year} ರ ಎಲ್ಲಾ ಹಬ್ಬಗಳು ಮತ್ತು ರಜೆಗಳು`}
                </h2>
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8c705d]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      language === 'en'
                        ? 'Search Ugadi, Dasara...'
                        : 'ಹುಡುಕಿ: ಯುಗಾದಿ, ದಸರಾ...'
                    }
                    className="w-full rounded-xl border border-[#d9c7ab] bg-[#fffdf7] py-1.5 pl-8 pr-7 text-xs text-[#2a1b14] placeholder:text-[#9c8270] focus:border-[#b91c1c] focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8c705d]"
                      aria-label="Clear search"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {ALL_CATEGORIES.map((cat) => {
                  const active = categoryFilter === cat;
                  const label =
                    cat === 'all'
                      ? language === 'en'
                        ? 'All'
                        : 'ಎಲ್ಲಾ'
                      : language === 'en'
                        ? CATEGORY_META[cat].labelEn
                        : CATEGORY_META[cat].labelKn;
                  return (
                    <button
                      key={cat}
                      onClick={() => setCategoryFilter(cat)}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                        active
                          ? 'bg-[#b91c1c] text-white'
                          : 'border border-[#d9c7ab] bg-[#fffdf7] text-[#5b3d2e] hover:bg-[#fff5f5]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <FestivalListView
                year={year}
                holidays={filteredHolidays}
                language={language}
                onJumpToDate={handleJumpAndOpen}
              />
            </section>

            {/* Clean Consumer Footer with Share App, Rate Us & Export */}
            <footer className="flex flex-col gap-3 border-t border-[#d9c7ab] pt-5 text-xs text-[#6f5444]">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleShareApp}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#b91c1c] px-3 py-1.5 text-xs font-bold text-[#fef08a] transition hover:bg-[#991b1b]"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  {language === 'en' ? 'Share App' : 'ಆಪ್ ಹಂಚಿಕೊಳ್ಳಿ'}
                </button>
                <button
                  onClick={() => openPlayStoreRating()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#d9c7ab] bg-[#fbf3e4] px-3 py-1.5 text-xs font-bold text-[#5b3d2e] transition hover:bg-[#f4e8d2]"
                >
                  <Star className="h-3.5 w-3.5 fill-[#d97706] text-[#d97706]" />
                  {language === 'en' ? 'Rate 5★' : 'ರೇಟಿಂಗ್ ನೀಡಿ'}
                </button>
              </div>
              <div className="rounded-xl border border-[#d9c7ab] bg-[#fbf3e4]/70 p-3 text-[11px] leading-relaxed text-[#4f382b]">
                <p className="font-extrabold text-[#2a1b14]">
                  {language === 'en'
                    ? 'Disclaimer: Not a Government App'
                    : 'ಹಕ್ಕುತ್ಯಾಗ: ಇದು ಸರ್ಕಾರಿ ಆಪ್ ಅಲ್ಲ'}
                </p>
                <p className="mt-1">
                  {language === 'en'
                    ? 'Kannada Panchanga is an independent app and does NOT represent, nor is it affiliated with, the Government of Karnataka or any government entity.'
                    : 'ಕನ್ನಡ ಪಂಚಾಂಗವು ಸ್ವತಂತ್ರ ಆಪ್ ಆಗಿದೆ. ಇದು ಕರ್ನಾಟಕ ಸರ್ಕಾರ ಅಥವಾ ಯಾವುದೇ ಸರ್ಕಾರಿ ಸಂಸ್ಥೆಯನ್ನು ಪ್ರತಿನಿಧಿಸುವುದಿಲ್ಲ.'}
                </p>
                <p className="mt-1.5">
                  <span className="font-bold">
                    {language === 'en' ? 'Official Holiday Sources: ' : 'ಅಧಿಕೃತ ರಜೆಗಳ ಮೂಲ: '}
                  </span>
                  <a
                    href="https://dpar.karnataka.gov.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#991b1b] underline"
                  >
                    dpar.karnataka.gov.in
                  </a>
                  {' • '}
                  <a
                    href="https://erajyapatra.karnataka.gov.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#991b1b] underline"
                  >
                    erajyapatra.karnataka.gov.in
                  </a>
                </p>
              </div>
              <span className="font-semibold">
                © {year} ಕನ್ನಡ ಪಂಚಾಂಗ • Kannada Calendar
              </span>
            </footer>
          </div>
        )}
      </main>

      {/* Pop-up Holiday & Date Details Modal */}
      <DayDetailsModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        selectedDate={selectedDate}
        holidays={selectedDayHolidays}
        notes={selectedDayNotes}
        language={language}
        onAddNote={handleAddNote}
        onToggleNote={handleToggleNote}
        onDeleteNote={handleDeleteNote}
      />

      {/* Mandatory First-Open Rashi & Notification Setup */}
      <NotificationPromptModal
        open={notifPromptOpen}
        language={language}
        onComplete={handleAllowNotificationsFromPrompt}
      />

      {/* Gentle Weekly Rating Prompt */}
      <RateAppModal
        open={rateModalOpen}
        language={language}
        onRate={() => {
          setRateModalOpen(false);
          openPlayStoreRating();
        }}
        onLater={() => {
          markRatePromptDeferred();
          setRateModalOpen(false);
        }}
        onNever={() => {
          markRatePromptOptOut();
          setRateModalOpen(false);
        }}
      />
    </div>
  );
}

export default App;
