import type { LanguageMode } from '../types';

interface HeaderProps {
  language: LanguageMode;
  onLanguageChange: (mode: LanguageMode) => void;
}

export function Header({ language, onLanguageChange }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 w-full border-b border-red-900/15 bg-[#991b1b] text-[#fff8e7] shadow-md">
      <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-2 px-3 py-2 sm:px-5">
        {/* Brand with uploaded icon */}
        <div className="flex min-w-0 items-center gap-2">
          <img
            src="./app-icon.png"
            alt="ಕನ್ನಡ ಪಂಚಾಂಗ"
            className="h-8 w-8 shrink-0 rounded-lg border border-amber-300/60 object-cover shadow-sm sm:h-9 sm:w-9"
          />
          <div className="min-w-0 leading-tight">
            <h1 className="truncate text-sm font-extrabold tracking-tight text-[#fef08a] sm:text-lg">
              {language === 'en' ? 'Kannada Panchanga' : 'ಕನ್ನಡ ಪಂಚಾಂಗ'}
            </h1>
            <p className="truncate text-[10px] font-medium text-amber-100/90">
              {language === 'kn' ? 'ಕನ್ನಡ ಕ್ಯಾಲೆಂಡರ್' : 'Kannada Calendar'}
            </p>
          </div>
        </div>

        {/* Simple Language Switcher */}
        <div className="flex shrink-0 items-center rounded-xl border border-amber-200/30 bg-[#7f1d1d]/80 p-0.5">
          {[
            { id: 'kn' as const, label: 'ಕನ್ನಡ' },
            { id: 'both' as const, label: 'Both' },
            { id: 'en' as const, label: 'EN' },
          ].map((opt) => (
            <button
              key={opt.id}
              onClick={() => onLanguageChange(opt.id)}
              className={`rounded-lg px-2 py-1 text-[10px] font-bold transition sm:px-2.5 sm:text-[11px] ${
                language === opt.id
                  ? 'bg-[#f5c451] text-[#2a1b14] shadow-sm'
                  : 'text-amber-100 hover:bg-white/10'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
