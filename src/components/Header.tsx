import { Moon, Sun } from 'lucide-react';

interface HeaderProps {
  isDark: boolean;
  onToggleDark: () => void;
}

export default function Header({ isDark, onToggleDark }: HeaderProps) {
  return (
    <header className="bg-white/80 dark:bg-slate-900/70 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-linear-to-br from-teal-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-teal-200">
            <svg
              viewBox="0 0 24 24"
              className="w-5 h-5 text-white"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M10.2 4.5c-2.8 0-5.2 2.4-5.2 5.4v3.1c0 3.6 2.4 6.5 5.6 6.5 2.1 0 3.4-1.3 3.4-3.2V7.6c0-1.8-1.4-3.1-3.2-3.1h-.6Z" />
              <path d="M13.8 4.5c2.8 0 5.2 2.4 5.2 5.4v3.1c0 3.6-2.4 6.5-5.6 6.5-2.1 0-3.4-1.3-3.4-3.2V7.6c0-1.8 1.4-3.1 3.2-3.1h.6Z" />
              <path d="M12 9.2v9.3" />
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">
              CKD <span className="text-teal-600">Predict</span>
            </h1>
            <p className="text-[11px] text-slate-400 dark:text-slate-400 font-medium uppercase tracking-widest -mt-0.5">
              Chronic Kidney Disease Screening
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <button
            type="button"
            onClick={onToggleDark}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800 text-slate-600 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'} mode</span>
          </button>
          <span className="hidden sm:inline px-2.5 py-1 rounded-full bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-200 font-medium">
            Clinical Tool
          </span>
        </div>
      </div>
    </header>
  );
}
