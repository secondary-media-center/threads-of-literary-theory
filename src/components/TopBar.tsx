import { Monitor, Moon, Palette, Sun } from 'lucide-react';
import type { DisplayMode, ThemeMode } from '../types/theory';
import { getNextThemeMode, getThemePalette } from '../utils/themePalette';

export type MenuPanel = 'none' | 'reality' | 'threads' | 'schools' | 'works';

interface TopBarProps {
  activeMenu: MenuPanel;
  onSelectMenu: (menu: MenuPanel) => void;
  displayMode: DisplayMode;
  onToggleDisplayMode: () => void;
  themeMode: ThemeMode;
  onCycleThemeMode: () => void;
}

const MENU_ITEMS: Array<{ id: MenuPanel; label: string }> = [
  { id: 'none', label: 'Canvas' },
  { id: 'reality', label: 'Nucleus' },
  { id: 'threads', label: 'Strands' },
  { id: 'schools', label: 'Schools' },
  { id: 'works', label: 'Works' },
];

function SeroIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="4" y="1.5" width="8" height="12" rx="1" stroke="currentColor" strokeWidth="1.35" />
      <line x1="6" y1="15" x2="10" y2="15" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
    </svg>
  );
}

function ThemeIcon({ mode }: { mode: ThemeMode }) {
  if (mode === 'light') return <Sun className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  if (mode === 'colourful') return <Palette className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  return <Moon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
}

export function TopBar({
  activeMenu,
  onSelectMenu,
  displayMode,
  onToggleDisplayMode,
  themeMode,
  onCycleThemeMode,
}: TopBarProps) {
  const isSero = displayMode === 'sero';
  const palette = getThemePalette(themeMode);
  const nextTheme = getThemePalette(getNextThemeMode(themeMode));

  return (
    <header
      className="relative z-40 h-14 border-b transition-colors duration-200"
      style={{
        backgroundColor: palette.headerBg,
        borderColor: palette.border,
      }}
    >
      <div className="h-full px-4 sm:px-6 flex items-center justify-between gap-3 sm:gap-6">
        {/* Zone 1: Single text wordmark */}
        <button
          type="button"
          onClick={() => onSelectMenu('none')}
          className="font-serif text-base sm:text-lg lg:text-xl xl:text-2xl font-semibold tracking-tight transition-colors whitespace-nowrap truncate min-w-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4"
          style={{ color: palette.textPrimary }}
        >
          Threads of Literary Theory and Philosophy
        </button>

        {/* Zone 2: 4 concise single-line menu links */}
        <nav
          aria-label="Exhibition menus"
          className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-medium"
        >
          {MENU_ITEMS.map((item) => {
            const active = activeMenu === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectMenu(active && item.id !== 'none' ? 'none' : item.id)}
                aria-current={active ? 'page' : undefined}
                className="py-1 transition-colors whitespace-nowrap shrink-0 border-b cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4"
                style={{
                  color: active ? palette.textPrimary : palette.textMuted,
                  borderBottomColor: active ? palette.textPrimary : 'transparent',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme Switcher (Dark / Light / Colourful) + Display Mode Toggle (Sero 9:16 / Regular) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCycleThemeMode}
            data-testid="theme-mode-toggle"
            aria-label={`Color theme: ${palette.label}. Switch to ${nextTheme.label}`}
            title={`Theme: ${palette.label} — click for ${nextTheme.label}`}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-[38px] text-xs font-medium border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: palette.surfaceElevatedBg,
              borderColor: themeMode === 'colourful' ? palette.accent : palette.borderStrong,
              color: palette.textPrimary,
            }}
          >
            <ThemeIcon mode={themeMode} />
            <span>{palette.shortLabel}</span>
          </button>

          <button
            type="button"
            onClick={onToggleDisplayMode}
            aria-label={isSero ? 'Switch to Regular Screen view' : 'Switch to Sero 9:16 vertical view'}
            aria-pressed={isSero}
            data-testid="display-mode-toggle"
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2 min-h-[38px] text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: palette.primaryButtonBg,
              color: palette.primaryButtonText,
            }}
          >
            {isSero ? (
              <>
                <Monitor className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden xs:inline sm:inline">Regular Screen</span>
              </>
            ) : (
              <>
                <SeroIcon />
                <span>Sero 9:16 View</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Compact single-line mobile/portrait menu strip */}
      <nav
        aria-label="Exhibition menus mobile"
        className="md:hidden absolute top-14 inset-x-0 h-9 px-4 flex items-center justify-between gap-2 border-b"
        style={{
          backgroundColor: palette.headerBg,
          borderColor: palette.border,
        }}
      >
        {MENU_ITEMS.map((item) => {
          const active = activeMenu === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectMenu(active && item.id !== 'none' ? 'none' : item.id)}
              aria-current={active ? 'page' : undefined}
              className="px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer"
              style={{
                color: active ? palette.textPrimary : palette.textMuted,
                borderBottomColor: active ? palette.textPrimary : 'transparent',
              }}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
