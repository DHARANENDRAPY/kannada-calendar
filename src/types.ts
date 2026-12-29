export type HolidayCategory = 'national' | 'state_govt' | 'regional' | 'restricted';

export type LanguageMode = 'both' | 'kn' | 'en';

export type ViewMode = 'calendar' | 'list' | 'weekends';

export interface HolidayRecord {
  id: string;
  date: string; // YYYY-MM-DD
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  nameEn: string;
  nameKn: string;
  category: HolidayCategory;
  region: string;
  panchanga: string;
  descriptionEn: string;
  descriptionKn: string;
  source: string;
  verificationStatus?: 'verified_dpar' | 'verified_panchanga' | 'estimated_moon_sighting' | 'fixed_annual';
}

export interface SyncMeta {
  syncedAt: string;
  years: number[];
  totalRecords: number;
  apiAddedRecords: number;
  apiProvider: string;
  dbEngine: string;
  sqliteFile: string;
  apiStatusByYear: Array<{
    year: number;
    source: string;
    fetchedCount: number;
  }>;
}

export interface CalendarDatabaseSnapshot {
  meta: SyncMeta;
  holidays: HolidayRecord[];
}

export interface PersonalNote {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  time?: string;
  tag: 'personal' | 'pooja' | 'birthday' | 'work';
  completed: boolean;
  createdAt: string;
}
