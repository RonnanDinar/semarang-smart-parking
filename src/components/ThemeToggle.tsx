import { useTheme } from '../ThemeContext';

export function ThemeToggle() {
  const { theme, setTheme, isDark } = useTheme();

  return (
    <div className="flex items-center gap-2 p-1 bg-surface-container/50 rounded-xl border border-outline-variant/30">
      <button
        onClick={() => setTheme('light')}
        className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-semibold transition-all ${
          !isDark && theme !== 'system'
            ? 'bg-surface text-on-surface shadow-sm'
            : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
        }`}
      >
        <span className="material-symbols-outlined text-[18px]">light_mode</span>
        <span className="hidden sm:inline">Light</span>
      </button>
      <button
        onClick={() => setTheme('dark')}
        className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-semibold transition-all ${
          isDark && theme !== 'system'
            ? 'bg-surface text-on-surface shadow-sm'
            : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
        }`}
      >
        <span className="material-symbols-outlined text-[18px]">dark_mode</span>
        <span className="hidden sm:inline">Dark</span>
      </button>
      <button
        onClick={() => setTheme('system')}
        className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-semibold transition-all ${
          theme === 'system'
            ? 'bg-surface text-on-surface shadow-sm'
            : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
        }`}
      >
        <span className="material-symbols-outlined text-[18px]">settings_brightness</span>
        <span className="hidden sm:inline">System</span>
      </button>
    </div>
  );
}
