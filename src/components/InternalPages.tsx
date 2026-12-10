import React, { useEffect, useRef, useState } from 'react';
import { DONATION_REQUIRED_INFO, DONATION_URL, ORCA_ISSUES_URL, ORCA_REPOSITORY_URL } from '../config';
import {
  BUDDIES,
  BUDDY_LIST,
  FILTER_LIST_CREDITS,
  GAME_CATALOG,
  INTERNAL_PAGES,
  ORCA_CODENAME,
  ORCA_VERSION,
  PALETTES,
  SEARCH_ENGINES,
  SEARCH_ENGINE_LIST,
  SETTINGS_SECTIONS,
  WALLPAPERS,
} from '../data/defaults';
import {
  BookmarkItem,
  BuddyId,
  ColorMode,
  GameId,
  InternalPageId,
  SearchEngineId,
  SettingsSection,
  ShieldLevel,
  TabLayoutMode,
  ThemePaletteId,
  WallpaperId,
} from '../types/orca';
import type { Orca } from '../state/useOrca';
import { BuddyAvatar } from './BuddyAvatar';
import {
  ArrowLeftIcon,
  CheckIcon,
  CloseIcon,
  ClockIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FaviconIcon,
  HeartIcon,
  InfoIcon,
  KeyIcon,
  LayoutAutoIcon,
  LayoutHorizontalIcon,
  LayoutVerticalIcon,
  LockIcon,
  OrcaLogo,
  PaletteIcon,
  PlayIcon,
  PuzzleIcon,
  SearchIcon,
  SettingsIcon,
  ShieldIcon,
  StarIcon,
  TrashIcon,
} from './Icons';

// ---------------------------------------------------------------------------
// Shared bits
// ---------------------------------------------------------------------------

const PageShell: React.FC<{
  orca: Orca;
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
  wide?: boolean;
}> = ({ orca, title, subtitle, children, wide = false }) => (
  <div className="orca-scroll h-full w-full overflow-y-auto" style={{ background: 'var(--bg-page)' }}>
    <div className={`mx-auto w-full ${wide ? 'max-w-4xl' : 'max-w-2xl'} px-4 py-5`}>
      <div className="mb-4 flex items-start gap-3">
        <button
          type="button"
          onClick={() => orca.back()}
          className="mt-0.5 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[10px] transition hover:bg-[var(--bg-hover)]"
          style={{ color: 'var(--text-secondary)' }}
          aria-label="Back"
        >
          <ArrowLeftIcon size={15} />
        </button>
        <div className="min-w-0">
          <h1 className="font-display text-xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {title}
          </h1>
          {subtitle && (
            <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {children}
    </div>
  </div>
);

const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div
    className={`rounded-2xl p-4 ${className}`}
    style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
  >
    {children}
  </div>
);

const SectionTitle: React.FC<{ children: React.ReactNode; hint?: string }> = ({ children, hint }) => (
  <div className="mb-2 mt-5 first:mt-0">
    <h2 className="text-[13px] font-bold" style={{ color: 'var(--text-primary)' }}>
      {children}
    </h2>
    {hint && (
      <p className="mt-0.5 text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        {hint}
      </p>
    )}
  </div>
);

const ToggleRow: React.FC<{
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}> = ({ label, description, checked, onChange }) => (
  <div className="flex items-center justify-between gap-3 py-2.5">
    <div className="min-w-0">
      <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
        {label}
      </div>
      {description && (
        <div className="mt-0.5 text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          {description}
        </div>
      )}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors"
      style={{ background: checked ? 'var(--accent)' : 'var(--border-strong)' }}
    >
      <span
        className="inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform"
        style={{ transform: checked ? 'translateX(19px)' : 'translateX(3px)' }}
      />
    </button>
  </div>
);

const SelectRow: React.FC<{
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
  description?: string;
}> = ({ label, value, options, onChange, description }) => (
  <div className="flex items-center justify-between gap-3 py-2.5">
    <div className="min-w-0">
      <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
        {label}
      </div>
      {description && (
        <div className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
          {description}
        </div>
      )}
    </div>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="cursor-pointer rounded-lg px-2 py-1.5 text-xs outline-none"
      style={{ background: 'var(--bg-input)', color: 'var(--text-primary)', border: '1px solid var(--border-strong)' }}
      aria-label={label}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </div>
);

const ActionButton: React.FC<{
  children: React.ReactNode;
  onClick: () => void;
  variant?: 'primary' | 'ghost' | 'danger';
  disabled?: boolean;
}> = ({ children, onClick, variant = 'ghost', disabled = false }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="flex cursor-pointer items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition hover:brightness-110 active:scale-[0.99] disabled:cursor-default disabled:opacity-40"
    style={{
      background: variant === 'primary' ? 'var(--accent)' : variant === 'danger' ? '#ef7b8822' : 'var(--bg-hover)',
      color: variant === 'primary' ? 'var(--accent-ink)' : variant === 'danger' ? '#ef7b88' : 'var(--text-primary)',
      border: variant === 'danger' ? '1px solid #ef7b8855' : '1px solid var(--border-subtle)',
    }}
  >
    {children}
  </button>
);

const EmptyState: React.FC<{ icon: React.ReactNode; title: string; hint?: string }> = ({ icon, title, hint }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl px-4 py-10 text-center" style={{ border: '1px dashed var(--border-strong)' }}>
    <div style={{ color: 'var(--text-muted)' }}>{icon}</div>
    <div className="mt-2 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
      {title}
    </div>
    {hint && (
      <div className="mt-1 max-w-xs text-[11px]" style={{ color: 'var(--text-muted)' }}>
        {hint}
      </div>
    )}
  </div>
);

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

export const SettingsPage: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { state, settingsSection, setSettingsSection, isCompact } = orca;
  const section = settingsSection;
  return (
    <div className="flex h-full w-full flex-col md:flex-row" style={{ background: 'var(--bg-page)' }}>
      {isCompact ? (
        <div
          className="orca-no-scrollbar flex shrink-0 gap-1 overflow-x-auto px-3 py-2"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}
        >
          {SETTINGS_SECTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSettingsSection(item.id)}
              className="shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-semibold"
              style={{
                background: section === item.id ? 'var(--accent-soft)' : 'transparent',
                color: section === item.id ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : (
        <aside
          className="orca-scroll w-full shrink-0 overflow-y-auto p-3 md:w-56"
          style={{ borderRight: '1px solid var(--border-subtle)' }}
        >
          <div className="mb-2 flex items-center gap-2 px-2">
            <SettingsIcon size={16} />
            <span className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Settings
            </span>
          </div>
          {SETTINGS_SECTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSettingsSection(item.id)}
              className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition hover:bg-[var(--bg-hover)]"
              style={{
                background: section === item.id ? 'var(--accent-soft)' : 'transparent',
                color: section === item.id ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              <span>{item.label}</span>
              {item.badge && (
                <span
                  className="rounded-full px-1.5 py-0.5 text-[9px] font-bold"
                  style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
                >
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </aside>
      )}
      <div className="orca-scroll min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-2xl px-4 py-5">
          {section === 'appearance' && <AppearanceSection orca={orca} />}
          {section === 'home' && <HomeSection orca={orca} />}
          {section === 'search' && <SearchSection orca={orca} />}
          {section === 'tabs' && <TabsSection orca={orca} />}
          {section === 'privacy' && <PrivacySection orca={orca} />}
          {section === 'downloads' && <DownloadsSection orca={orca} />}
          {section === 'languages' && <LanguagesSection orca={orca} />}
          {section === 'bookmarks' && <BookmarksSettingsSection orca={orca} />}
          {section === 'extensions' && <ExtensionsSection orca={orca} />}
          {section === 'experimental' && <ExperimentalSection orca={orca} />}
          {section === 'advanced' && <AdvancedSection orca={orca} />}
          {section === 'about' && <AboutSection orca={orca} />}
        </div>
      </div>
    </div>
  );
};

const AppearanceSection: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { state, manualPalette, setColorMode, setWallpaper, selectBuddy, toggleSyncTheme } = orca;
  return (
    <>
      <SectionTitle hint="Orca's personality comes from its palette and buddy. All of it is optional.">
        Appearance
      </SectionTitle>
      <Card>
        <SectionTitle>Color mode</SectionTitle>
        <div className="grid grid-cols-2 gap-1 rounded-xl p-1" style={{ background: 'var(--bg-input)' }}>
          {(['dark', 'light'] as ColorMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setColorMode(mode)}
              className="cursor-pointer rounded-lg py-1.5 text-xs font-semibold capitalize"
              style={{
                background: state.colorMode === mode ? 'var(--accent)' : 'transparent',
                color: state.colorMode === mode ? 'var(--accent-ink)' : 'var(--text-secondary)',
              }}
            >
              {mode}
            </button>
          ))}
        </div>
        <SectionTitle>Theme palette</SectionTitle>
        <div className="grid grid-cols-2 gap-2">
          {PALETTES.map((palette) => {
            const active = state.palette === palette.id;
            return (
              <button
                key={palette.id}
                type="button"
                onClick={() => manualPalette(palette.id)}
                className="flex cursor-pointer items-center gap-2 rounded-xl p-2.5 text-left transition hover:bg-[var(--bg-hover)]"
                style={{
                  background: active ? 'var(--accent-soft)' : 'var(--bg-input)',
                  border: `1px solid ${active ? 'var(--accent)' : 'var(--border-subtle)'}`,
                }}
              >
                <span className="h-6 w-6 rounded-full" style={{ background: palette.accent }} />
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {palette.label}
                  </span>
                  <span className="block text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    {palette.buddyName}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <SectionTitle>Wallpaper</SectionTitle>
        <div className="grid grid-cols-2 gap-2">
          {WALLPAPERS.map((wallpaper) => (
            <button
              key={wallpaper.id}
              type="button"
              onClick={() => setWallpaper(wallpaper.id)}
              className="cursor-pointer rounded-xl p-2.5 text-left text-[11px] font-semibold transition hover:bg-[var(--bg-hover)]"
              style={{
                background: state.wallpaper === wallpaper.id ? 'var(--accent-soft)' : 'var(--bg-input)',
                color: state.wallpaper === wallpaper.id ? 'var(--accent)' : 'var(--text-primary)',
                border: `1px solid ${state.wallpaper === wallpaper.id ? 'var(--accent)' : 'var(--border-subtle)'}`,
              }}
            >
              {wallpaper.label}
            </button>
          ))}
        </div>
      </Card>

      <SectionTitle hint="Buddies react to downloads, blocked trackers, offline pages and stuck tabs.">
        Buddy
      </SectionTitle>
      <Card>
        <div className="grid grid-cols-2 gap-2">
          {BUDDY_LIST.map((buddy) => {
            const active = state.buddy === buddy.id;
            return (
              <button
                key={buddy.id}
                type="button"
                onClick={() => selectBuddy(buddy.id)}
                className="flex cursor-pointer flex-col items-center rounded-xl p-3 text-center transition hover:bg-[var(--bg-hover)]"
                style={{
                  background: active ? 'var(--accent-soft)' : 'var(--bg-input)',
                  border: `1px solid ${active ? 'var(--accent)' : 'var(--border-subtle)'}`,
                }}
              >
                <BuddyAvatar buddy={buddy.id} mood={active ? 'happy' : 'idle'} size={52} animate={active} />
                <div className="mt-1 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {buddy.name}
                </div>
                <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  {buddy.role}
                </div>
              </button>
            );
          })}
        </div>
        <ToggleRow
          label="Match theme to buddy"
          description="Changing buddy also changes the palette"
          checked={state.syncThemeWithBuddy}
          onChange={toggleSyncTheme}
        />
      </Card>
    </>
  );
};

const HomeSection: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { state, updateState } = orca;
  return (
    <>
      <SectionTitle hint="Choose what Orca shows when you open it and what a new tab contains.">
        Homepage & startup
      </SectionTitle>
      <Card>
        <SectionTitle>Homepage</SectionTitle>
        <input
          type="text"
          value={state.homepage}
          onChange={(e) => updateState({ homepage: e.target.value })}
          className="w-full rounded-xl px-3 py-2 text-xs outline-none"
          style={{ background: 'var(--bg-input)', color: 'var(--text-primary)', border: '1px solid var(--border-strong)' }}
          aria-label="Homepage URL"
        />
        <p className="mt-1.5 text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
          Use orca://newtab for the calm Orca new-tab page, or any https:// address.
        </p>
        <SectionTitle>When Orca starts</SectionTitle>
        <div className="grid grid-cols-3 gap-1 rounded-xl p-1" style={{ background: 'var(--bg-input)' }}>
          {([
            { value: 'resume', label: 'Resume tabs' },
            { value: 'newtab', label: 'New tab' },
            { value: 'homepage', label: 'Homepage' },
          ] as const).map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => updateState({ startupBehavior: option.value })}
              className="cursor-pointer rounded-lg py-1.5 text-[11px] font-semibold"
              style={{
                background: state.startupBehavior === option.value ? 'var(--accent)' : 'transparent',
                color: state.startupBehavior === option.value ? 'var(--accent-ink)' : 'var(--text-secondary)',
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
        <ToggleRow
          label="Show bookmarks bar"
          description="A slim bar under the toolbar with your bookmarks"
          checked={state.showBookmarksBar}
          onChange={(next) => updateState({ showBookmarksBar: next })}
        />
      </Card>
    </>
  );
};

const SearchSection: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { state, updateState } = orca;
  return (
    <>
      <SectionTitle hint="Orca never adds AI answers or autocomplete. Your query goes straight to the engine you pick.">
        Search
      </SectionTitle>
      <Card>
        <SectionTitle>Default search engine</SectionTitle>
        {SEARCH_ENGINE_LIST.map((engine) => (
          <button
            key={engine.id}
            type="button"
            onClick={() => updateState({ searchEngine: engine.id as SearchEngineId })}
            className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-left transition hover:bg-[var(--bg-hover)]"
            style={{
              background: state.searchEngine === engine.id ? 'var(--accent-soft)' : 'transparent',
              border: `1px solid ${state.searchEngine === engine.id ? 'var(--accent)' : 'transparent'}`,
            }}
          >
            <span className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
              {engine.name}
            </span>
            {state.searchEngine === engine.id && <CheckIcon size={14} />}
          </button>
        ))}
      </Card>
    </>
  );
};

const TabsSection: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { state, updateState, sleepInactive, resolvedTabLayout, windowSize } = orca;
  return (
    <>
      <SectionTitle hint="Orca never loses your tabs. Sleeping a tab unloads the page but keeps its place and history.">
        Tabs
      </SectionTitle>
      <Card>
        <SectionTitle>Tab layout</SectionTitle>
        <div className="grid grid-cols-3 gap-1 rounded-xl p-1" style={{ background: 'var(--bg-input)' }}>
          {([
            { value: 'auto', label: 'Auto', icon: <LayoutAutoIcon size={13} /> },
            { value: 'horizontal', label: 'Horizontal', icon: <LayoutHorizontalIcon size={13} /> },
            { value: 'vertical', label: 'Vertical', icon: <LayoutVerticalIcon size={13} /> },
          ] as const).map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => updateState({ tabLayout: option.value as TabLayoutMode })}
              className="flex cursor-pointer items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold"
              style={{
                background: state.tabLayout === option.value ? 'var(--accent)' : 'transparent',
                color: state.tabLayout === option.value ? 'var(--accent-ink)' : 'var(--text-secondary)',
              }}
            >
              {option.icon}
              {option.label}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
          Current window {Math.round(windowSize.width)}px · resolved layout: {resolvedTabLayout}
        </p>
        <ToggleRow
          label="Automatically sleep idle background tabs"
          description="After 10 minutes in the background"
          checked={state.autoSleepTabs}
          onChange={(next) => updateState({ autoSleepTabs: next })}
        />
        <div className="mt-1 flex flex-wrap gap-2">
          <ActionButton onClick={sleepInactive}>
            <LayoutHorizontalIcon size={13} />
            Sleep background tabs now
          </ActionButton>
        </div>
      </Card>

      <SectionTitle hint="Recently closed tabs are kept for Ctrl+Shift+T and the undo toast.">
        Recently closed
      </SectionTitle>
      <Card>
        {state.closedTabs.length === 0 ? (
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            No closed tabs yet.
          </div>
        ) : (
          state.closedTabs.slice(0, 8).map((tab) => (
            <div key={tab.id} className="flex items-center justify-between gap-2 py-1.5">
              <div className="min-w-0">
                <div className="truncate text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                  {tab.title}
                </div>
                <div className="truncate text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  {tab.url}
                </div>
              </div>
              <ActionButton onClick={() => orca.restoreClosedTab(tab.id)}>Restore</ActionButton>
            </div>
          ))
        )}
      </Card>
    </>
  );
};

const PrivacySection: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { state, updateState, clearData, clearHistory, cookies, refreshCookies, removeCookie, clearCookies } = orca;
  const [selected, setSelected] = useState({ history: true, cookies: true, cache: true, siteData: false });
  const [range, setRange] = useState('all');
  useEffect(() => {
    void refreshCookies();
  }, [refreshCookies]);
  const sinceFor = (value: string) => {
    const now = Date.now();
    if (value === 'hour') return now - 3_600_000;
    if (value === 'day') return now - 86_400_000;
    if (value === 'week') return now - 7 * 86_400_000;
    if (value === 'month') return now - 30 * 86_400_000;
    return 0;
  };
  return (
    <>
      <SectionTitle hint="No telemetry by default. Orca never sends your browsing anywhere.">
        Privacy & security
      </SectionTitle>
      <Card>
        <ToggleRow
          label="HTTPS-only mode"
          description="Upgrade http:// requests to https://"
          checked={state.httpsOnly}
          onChange={(next) => updateState({ httpsOnly: next })}
        />
        <ToggleRow
          label="Block third-party cookies"
          description="Cookies are limited to the site you are viewing"
          checked={state.blockThirdPartyCookies}
          onChange={(next) => updateState({ blockThirdPartyCookies: next })}
        />
        <SectionTitle>Orca Shield</SectionTitle>
        <div className="grid grid-cols-4 gap-1 rounded-xl p-1" style={{ background: 'var(--bg-input)' }}>
          {(['off', 'light', 'medium', 'strict'] as ShieldLevel[]).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => updateState({ shieldLevel: level })}
              className="cursor-pointer rounded-lg py-1.5 text-[11px] font-semibold capitalize"
              style={{
                background: state.shieldLevel === level ? 'var(--accent)' : 'transparent',
                color: state.shieldLevel === level ? 'var(--accent-ink)' : 'var(--text-secondary)',
              }}
            >
              {level}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
          {state.totalAdsBlocked} requests blocked this install. Filter lists: EasyList, EasyPrivacy, Peter Lowe's list, uBlock base.
        </p>
      </Card>

      <SectionTitle hint="Permissions are asked once per site. You can change any answer here later.">
        Site permissions
      </SectionTitle>
      <Card>
        {[
          { key: 'media', label: 'Camera & microphone' },
          { key: 'geolocation', label: 'Location' },
          { key: 'notifications', label: 'Notifications' },
          { key: 'clipboard', label: 'Clipboard' },
        ].map((permission) => {
          const value = state.permissions[`${permission.key}:default`] ?? 'ask';
          return (
            <div key={permission.key} className="flex items-center justify-between gap-3 py-2">
              <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                {permission.label}
              </span>
              <div className="flex gap-1">
                {(['ask', 'allow', 'deny'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => orca.setPermission(permission.key, 'default', option)}
                    className="cursor-pointer rounded-full px-2 py-1 text-[10px] font-semibold capitalize"
                    style={{
                      background: value === option ? 'var(--accent-soft)' : 'transparent',
                      color: value === option ? 'var(--accent)' : 'var(--text-muted)',
                    }}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </Card>

      <SectionTitle hint="Clear cookies, cache, history and site data from the native browser session.">
        Clear browsing data
      </SectionTitle>
      <Card>
        {([
          { key: 'history', label: 'Browsing history' },
          { key: 'cookies', label: 'Cookies' },
          { key: 'cache', label: 'Cached images and files' },
          { key: 'siteData', label: 'Site data (local storage, indexed DB)' },
        ] as const).map((item) => (
          <ToggleRow
            key={item.key}
            label={item.label}
            checked={selected[item.key]}
            onChange={(next) => setSelected((prev) => ({ ...prev, [item.key]: next }))}
          />
        ))}
        <SelectRow
          label="Time range"
          value={range}
          onChange={setRange}
          options={[
            { value: 'hour', label: 'Last hour' },
            { value: 'day', label: 'Last 24 hours' },
            { value: 'week', label: 'Last 7 days' },
            { value: 'month', label: 'Last 30 days' },
            { value: 'all', label: 'All time' },
          ]}
        />
        <div className="mt-2 flex gap-2">
          <ActionButton
            variant="primary"
            onClick={() => {
              const dataTypes: string[] = [];
              if (selected.cache) dataTypes.push('cache');
              if (selected.cookies) dataTypes.push('cookies');
              if (selected.siteData) dataTypes.push('indexedDB', 'localStorage', 'serviceWorkers');
              void clearData(dataTypes, sinceFor(range));
              if (selected.history || selected.cookies) clearHistory();
            }}
          >
            Clear data
          </ActionButton>
          <ActionButton onClick={() => void clearCookies()}>Clear cookies only</ActionButton>
        </div>
      </Card>

      <SectionTitle hint="Cookies stored by websites in this Orca profile.">Cookies</SectionTitle>
      <Card>
        {cookies.length === 0 ? (
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            No cookies stored.
          </div>
        ) : (
          cookies.slice(0, 30).map((cookie, index) => (
            <div key={`${cookie.name}-${index}`} className="flex items-center justify-between gap-2 py-1.5">
              <div className="min-w-0">
                <div className="truncate text-[11px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {cookie.name}
                </div>
                <div className="truncate text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  {cookie.domain || cookie.url}
                </div>
              </div>
              <button
                type="button"
                onClick={() => removeCookie(cookie.url, cookie.name)}
                className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg hover:bg-[var(--bg-hover)]"
                style={{ color: 'var(--text-muted)' }}
                aria-label={`Delete cookie ${cookie.name}`}
              >
                <TrashIcon size={12} />
              </button>
            </div>
          ))
        )}
      </Card>
    </>
  );
};

const DownloadsSection: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { state, updateState, downloads, clearDownloads, openDownload, showDownloadInFolder } = orca;
  return (
    <>
      <SectionTitle hint="Downloads are saved to your system Downloads folder and can be opened from here.">
        Downloads
      </SectionTitle>
      <Card>
        <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
          Default location: <span style={{ color: 'var(--text-primary)' }}>Downloads folder</span>
        </div>
        <ToggleRow
          label="Ask where to save each file"
          description="Not yet supported by the native hosts; keeps the default folder"
          checked={Boolean(state.experimental.askSaveLocation)}
          onChange={(next) =>
            updateState({ experimental: { ...state.experimental, askSaveLocation: next } as typeof state.experimental })
          }
        />
        <div className="mt-2 flex gap-2">
          <ActionButton onClick={clearDownloads}>Clear download list</ActionButton>
        </div>
      </Card>
      <SectionTitle>Recent downloads</SectionTitle>
      <Card>
        {downloads.length === 0 ? (
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            No downloads yet.
          </div>
        ) : (
          downloads.map((download) => (
            <div key={download.id} className="flex items-center justify-between gap-2 py-1.5">
              <div className="min-w-0">
                <div className="truncate text-[11px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {download.filename}
                </div>
                <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  {download.status === 'done' ? `Saved · ${download.size}` : download.status === 'failed' ? 'Failed' : `${download.progress}%`}
                </div>
              </div>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => void openDownload(download.id)}
                  className="rounded-lg px-2 py-1 text-[10px] font-semibold hover:bg-[var(--bg-hover)]"
                  style={{ color: 'var(--accent)' }}
                >
                  Open
                </button>
                <button
                  type="button"
                  onClick={() => void showDownloadInFolder(download.id)}
                  className="rounded-lg px-2 py-1 text-[10px] font-semibold hover:bg-[var(--bg-hover)]"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Folder
                </button>
              </div>
            </div>
          ))
        )}
      </Card>
    </>
  );
};

const LanguagesSection: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { state, updateState } = orca;
  return (
    <>
      <SectionTitle hint="Sets the interface language and the spell-check / accepted-language list passed to the browser engine.">
        Languages
      </SectionTitle>
      <Card>
        <SelectRow
          label="Orca interface language"
          value={state.language}
          onChange={(value) => updateState({ language: value })}
          options={[
            { value: 'en', label: 'English' },
            { value: 'bn', label: 'বাংলা (Bengali)' },
            { value: 'es', label: 'Español' },
            { value: 'fr', label: 'Français' },
            { value: 'de', label: 'Deutsch' },
            { value: 'hi', label: 'हिन्दी' },
            { value: 'ja', label: '日本語' },
            { value: 'zh', label: '中文' },
          ]}
        />
        <p className="mt-1 text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
          The current build ships English UI strings; the selected language is applied to the document and to Chromium spell checking.
        </p>
      </Card>
    </>
  );
};

const BookmarksSettingsSection: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { state, removeBookmark, clearBookmarks, clearHistory, navigate } = orca;
  return (
    <>
      <SectionTitle hint="Bookmarks sync by export/import file. History stays on this device.">
        Bookmarks & history
      </SectionTitle>
      <Card>
        <div className="mb-2 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
          Bookmarks ({state.bookmarks.length})
        </div>
        {state.bookmarks.length === 0 ? (
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            No bookmarks yet. Star a page to add one.
          </div>
        ) : (
          state.bookmarks.slice(0, 20).map((bookmark) => (
            <div key={bookmark.id} className="flex items-center justify-between gap-2 py-1.5">
              <button
                type="button"
                onClick={() => navigate(bookmark.url)}
                className="min-w-0 cursor-pointer text-left"
                title={bookmark.url}
              >
                <div className="truncate text-[11px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {bookmark.title}
                </div>
                <div className="truncate text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  {bookmark.domain}
                </div>
              </button>
              <button
                type="button"
                onClick={() => removeBookmark(bookmark.id)}
                className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg hover:bg-[var(--bg-hover)]"
                style={{ color: 'var(--text-muted)' }}
                aria-label={`Delete ${bookmark.title}`}
              >
                <TrashIcon size={12} />
              </button>
            </div>
          ))
        )}
        <div className="mt-2 flex gap-2">
          <ActionButton onClick={clearBookmarks}>Clear bookmarks</ActionButton>
          <ActionButton onClick={clearHistory}>Clear history</ActionButton>
        </div>
      </Card>
    </>
  );
};

const ExtensionsSection: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { extensions, loadExtension, removeExtension, setExtensionEnabled } = orca;
  return (
    <>
      <SectionTitle hint="Orca loads unpacked Chrome Manifest V2/V3 extensions on Windows. Android WebView cannot run Chrome extensions; see the compatibility note below.">
        Extensions Beta
      </SectionTitle>
      <Card>
        {!window.orcaDesktop ? (
          <div className="flex items-start gap-2.5">
            <InfoIcon size={16} />
            <div>
              <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                Extensions are not supported on this platform
              </div>
              <p className="mt-1 text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                The Android host uses the system WebView, which has no extension runtime. Orca does not fake extension
                support here. Run the Windows build to load unpacked extensions, or use a GeckoView-based build for
                Firefox add-ons (documented limitation).
              </p>
            </div>
          </div>
        ) : (
          <>
            <ActionButton variant="primary" onClick={() => void loadExtension()}>
              <PuzzleIcon size={14} />
              Load unpacked extension…
            </ActionButton>
            <p className="mt-2 text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
              Select a folder containing an unpacked extension (manifest.json). Extensions are loaded per Orca session and
              are not persisted by Chromium across restarts; Orca reloads the ones you installed last time.
            </p>
          </>
        )}
      </Card>

      {extensions.length > 0 && (
        <>
          <SectionTitle>Installed extensions</SectionTitle>
          <div className="space-y-2">
            {extensions.map((extension) => (
              <Card key={extension.id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                        {extension.name}
                      </span>
                      <span className="rounded-full px-1.5 py-0.5 text-[9px] font-bold" style={{ background: 'var(--bg-hover)', color: 'var(--text-muted)' }}>
                        v{extension.version}
                      </span>
                      {!extension.enabled && (
                        <span className="rounded-full px-1.5 py-0.5 text-[9px] font-bold" style={{ background: 'var(--warm-soft)', color: 'var(--warm)' }}>
                          Disabled
                        </span>
                      )}
                    </div>
                    {extension.description && (
                      <p className="mt-1 text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {extension.description}
                      </p>
                    )}
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {extension.permissions.slice(0, 8).map((permission) => (
                        <span
                          key={permission}
                          className="rounded-full px-1.5 py-0.5 text-[9px]"
                          style={{ background: 'var(--bg-hover)', color: 'var(--text-muted)' }}
                        >
                          {permission}
                        </span>
                      ))}
                    </div>
                    <div className="mt-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      {extension.path}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={extension.enabled}
                      onClick={() => void setExtensionEnabled(extension.id, !extension.enabled)}
                      className="relative inline-flex h-5 w-9 cursor-pointer items-center rounded-full transition-colors"
                      style={{ background: extension.enabled ? 'var(--accent)' : 'var(--border-strong)' }}
                    >
                      <span
                        className="inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform"
                        style={{ transform: extension.enabled ? 'translateX(19px)' : 'translateX(3px)' }}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeExtension(extension.id)}
                      className="cursor-pointer rounded-lg px-2 py-1 text-[10px] font-semibold hover:bg-[var(--bg-hover)]"
                      style={{ color: '#ef7b88' }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      <SectionTitle>Compatibility</SectionTitle>
      <Card>
        <div className="space-y-1.5 text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          <div>• Windows: unpacked Chrome extensions (MV2/MV3) via Electron's session extension API.</div>
          <div>• Supported APIs include chrome.scripting, chrome.storage, chrome.runtime, chrome.tabs (partial), chrome.management, chrome.devtools.*.</div>
          <div>• Extensions are per-session and must be reloaded at startup; Orca does this automatically.</div>
          <div>• Enable/disable is implemented by unloading and reloading the extension because Electron has no enable API.</div>
          <div>• Android: no Chrome-extension runtime exists in WebView. No extensions are loaded and none are advertised as working.</div>
        </div>
      </Card>
    </>
  );
};

const ExperimentalSection: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { state, updateState } = orca;
  const flags = state.experimental;
  return (
    <>
      <SectionTitle hint="These change real behavior. Nothing here is decorative.">
        Experimental
      </SectionTitle>
      <Card>
        <ToggleRow
          label="Smooth scrolling"
          description="CSS scroll-behavior on Orca pages"
          checked={flags.smoothScrolling}
          onChange={(next) => updateState({ experimental: { ...flags, smoothScrolling: next } })}
        />
        <ToggleRow
          label="Compact chrome"
          description="Tighter toolbar and tab spacing"
          checked={flags.compactChrome}
          onChange={(next) => updateState({ experimental: { ...flags, compactChrome: next } })}
        />
        <ToggleRow
          label="Tab preview cards"
          description="Show a preview card in the mobile tab switcher"
          checked={flags.showTabPreview}
          onChange={(next) => updateState({ experimental: { ...flags, showTabPreview: next } })}
        />
        <ToggleRow
          label="Aggressive tab sleep"
          description="Sleep background tabs after 2 minutes instead of 10"
          checked={flags.agressiveSleep}
          onChange={(next) => updateState({ experimental: { ...flags, agressiveSleep: next } })}
        />
      </Card>
    </>
  );
};

const AdvancedSection: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { state, updateState, exportData, importData, resetDefaults } = orca;
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <SectionTitle hint="Backup, restore and reset. Backups contain your tabs, bookmarks, history and preferences.">
        Advanced
      </SectionTitle>
      <Card>
        <ToggleRow
          label="Opt-in anonymous crash reports"
          description="Off by default. No browsing data is ever attached."
          checked={state.optInCrashReports}
          onChange={(next) => updateState({ optInCrashReports: next })}
        />
        <SectionTitle>Default page zoom</SectionTitle>
        <div className="flex items-center gap-2">
          <input
            type="range"
            min={0.5}
            max={2}
            step={0.05}
            value={state.defaultZoom}
            onChange={(e) => updateState({ defaultZoom: Number(e.target.value) })}
            className="flex-1"
            aria-label="Default zoom"
          />
          <span className="w-10 text-right text-xs tabular-nums" style={{ color: 'var(--text-primary)' }}>
            {Math.round(state.defaultZoom * 100)}%
          </span>
        </div>
        <SectionTitle>Backup & restore</SectionTitle>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={exportData}>
            <DownloadIcon size={13} />
            Export backup
          </ActionButton>
          <ActionButton onClick={() => fileRef.current?.click()}>Import backup</ActionButton>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) importData(file);
              e.target.value = '';
            }}
          />
        </div>
        <SectionTitle>Danger zone</SectionTitle>
        <ActionButton
          variant="danger"
          onClick={() => {
            if (window.confirm('Reset Orca to defaults? Your tabs, bookmarks and history will be replaced.')) {
              resetDefaults();
            }
          }}
        >
          Reset Orca to defaults
        </ActionButton>
      </Card>
    </>
  );
};

const AboutSection: React.FC<{ orca: Orca }> = ({ orca }) => {
  const [taps, setTaps] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const timerRef = useRef<number | null>(null);
  return (
    <>
      <SectionTitle hint={`Version ${ORCA_VERSION} "${ORCA_CODENAME}". Orca is AI-free by design.`}>
        About Orca
      </SectionTitle>
      <Card>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const next = taps + 1;
              setTaps(next);
              if (timerRef.current) window.clearTimeout(timerRef.current);
              timerRef.current = window.setTimeout(() => setTaps(0), 2200);
              if (next >= 7) {
                setRevealed(true);
                setTaps(0);
                orca.reactBuddy('celebrate', 'Quiet thanks for you!', 3200);
              }
            }}
            className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-2xl transition hover:scale-105"
            style={{ background: 'var(--bg-input)', border: '1px solid var(--border-strong)' }}
            aria-label="Orca logo"
            title="Orca logo"
          >
            <OrcaLogo size={34} />
          </button>
          <div>
            <div className="font-display text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
              Orca Browser
            </div>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              v{ORCA_VERSION} · {ORCA_CODENAME}
            </div>
            <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
              Calm, AI-free browsing. Windows & Android.
            </div>
          </div>
        </div>
        <p className="mt-3 text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          Orca never runs AI on your device, never sells your data, and never loses your tabs. It is built on a real
          browser engine with a cozy shell, collectible buddies, and eight hidden mini-games.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <ActionButton onClick={() => orca.openDonate()}>
            <HeartIcon size={13} />
            Support development
          </ActionButton>
          <ActionButton onClick={() => window.orcaDesktop?.openExternal(ORCA_REPOSITORY_URL)}>
            <ExternalLinkIcon size={13} />
            Source code
          </ActionButton>
          <ActionButton onClick={() => window.orcaDesktop?.openExternal(ORCA_ISSUES_URL)}>
            <ExternalLinkIcon size={13} />
            Report an issue
          </ActionButton>
        </div>
      </Card>

      {revealed && (
        <Card>
          <SectionTitle>Quiet thanks</SectionTitle>
          <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Thank you to the early supporters and to the authors of the open-source filter lists that keep Orca Shield
            honest: EasyList, EasyPrivacy, Peter Lowe's Ad &amp; Tracking List, and the uBlock base filters. And a quiet
            thank-you to everyone who beta-tested the first tidepool build.
          </p>
        </Card>
      )}

      <SectionTitle>Filter list licenses</SectionTitle>
      <Card>
        {FILTER_LIST_CREDITS.map((credit) => (
          <div key={credit.name} className="py-1.5">
            <div className="text-[11px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              {credit.name}
            </div>
            <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
              {credit.author} · {credit.license}
            </div>
            <div className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>
              {credit.purpose}
            </div>
          </div>
        ))}
      </Card>
    </>
  );
};

// ---------------------------------------------------------------------------
// Bookmarks page
// ---------------------------------------------------------------------------

export const BookmarksPage: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { state, navigate, removeBookmark, clearBookmarks, addTab } = orca;
  const [filter, setFilter] = useState('');
  const filtered = state.bookmarks.filter(
    (bookmark) =>
      bookmark.title.toLowerCase().includes(filter.toLowerCase()) ||
      bookmark.domain.toLowerCase().includes(filter.toLowerCase())
  );
  return (
    <PageShell orca={orca} title="Bookmarks" subtitle={`${state.bookmarks.length} saved pages`} wide>
      <div className="mb-3 flex items-center gap-2">
        <div
          className="flex flex-1 items-center gap-2 rounded-full px-3 py-2"
          style={{ background: 'var(--bg-input)', border: '1px solid var(--border-strong)' }}
        >
          <SearchIcon size={13} />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Search bookmarks"
            className="min-w-0 flex-1 bg-transparent text-xs outline-none"
            style={{ color: 'var(--text-primary)' }}
          />
        </div>
        {state.bookmarks.length > 0 && (
          <ActionButton variant="danger" onClick={clearBookmarks}>
            <TrashIcon size={13} />
            Clear all
          </ActionButton>
        )}
      </div>
      {filtered.length === 0 ? (
        <EmptyState
          icon={<StarIcon size={26} />}
          title={state.bookmarks.length === 0 ? 'No bookmarks yet' : 'No matches'}
          hint={state.bookmarks.length === 0 ? 'Star any page with the star in the address bar.' : 'Try a different search.'}
        />
      ) : (
        <div className="grid gap-2">
          {filtered.map((bookmark) => (
            <div
              key={bookmark.id}
              className="flex items-center gap-3 rounded-2xl p-3"
              style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
            >
              <button
                type="button"
                onClick={() => navigate(bookmark.url)}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
              >
                <FaviconIcon name={bookmark.favicon} size={22} />
                <span className="min-w-0">
                  <span className="block truncate text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {bookmark.title}
                  </span>
                  <span className="block truncate text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                    {bookmark.url}
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const fresh = addTab();
                  navigate(bookmark.url, fresh.id);
                }}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg hover:bg-[var(--bg-hover)]"
                style={{ color: 'var(--text-secondary)' }}
                aria-label={`Open ${bookmark.title} in new tab`}
              >
                <ExternalLinkIcon size={13} />
              </button>
              <button
                type="button"
                onClick={() => removeBookmark(bookmark.id)}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg hover:bg-[var(--bg-hover)]"
                style={{ color: 'var(--text-muted)' }}
                aria-label={`Delete ${bookmark.title}`}
              >
                <TrashIcon size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
    </PageShell>
  );
};

// ---------------------------------------------------------------------------
// History page
// ---------------------------------------------------------------------------

export const HistoryPage: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { state, navigate, clearHistory, removeHistoryRecord } = orca;
  const [filter, setFilter] = useState('');
  const filtered = state.history.filter(
    (record) =>
      record.title.toLowerCase().includes(filter.toLowerCase()) ||
      record.domain.toLowerCase().includes(filter.toLowerCase())
  );
  const grouped = filtered.reduce<Record<string, typeof filtered>>((acc, record) => {
    const day = new Date(record.visitedAt).toDateString();
    (acc[day] ||= []).push(record);
    return acc;
  }, {});
  return (
    <PageShell orca={orca} title="History" subtitle={`${state.history.length} pages visited`} wide>
      <div className="mb-3 flex items-center gap-2">
        <div
          className="flex flex-1 items-center gap-2 rounded-full px-3 py-2"
          style={{ background: 'var(--bg-input)', border: '1px solid var(--border-strong)' }}
        >
          <SearchIcon size={13} />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Search history"
            className="min-w-0 flex-1 bg-transparent text-xs outline-none"
            style={{ color: 'var(--text-primary)' }}
          />
        </div>
        {state.history.length > 0 && (
          <ActionButton variant="danger" onClick={clearHistory}>
            <TrashIcon size={13} />
            Clear history
          </ActionButton>
        )}
      </div>
      {filtered.length === 0 ? (
        <EmptyState icon={<ClockIcon size={26} />} title="No history" hint="Pages you visit will appear here." />
      ) : (
        Object.entries(grouped).map(([day, records]) => (
          <div key={day} className="mb-4">
            <div className="mb-1.5 text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
              {day}
            </div>
            <div className="space-y-1">
              {records.map((record) => (
                <div
                  key={record.id}
                  className="flex items-center gap-3 rounded-xl px-2.5 py-2"
                  style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
                >
                  <button
                    type="button"
                    onClick={() => navigate(record.url)}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                  >
                    <FaviconIcon name={record.favicon} size={18} />
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                        {record.title}
                      </span>
                      <span className="block truncate text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {record.domain} · {record.visitCount} visits
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeHistoryRecord(record.id)}
                    className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg hover:bg-[var(--bg-hover)]"
                    style={{ color: 'var(--text-muted)' }}
                    aria-label={`Remove ${record.title}`}
                  >
                    <CloseIcon size={11} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </PageShell>
  );
};

// ---------------------------------------------------------------------------
// Downloads page
// ---------------------------------------------------------------------------

export const DownloadsPage: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { downloads, clearDownloads, openDownload, showDownloadInFolder } = orca;
  return (
    <PageShell orca={orca} title="Downloads" subtitle="Files saved by Orca on this device" wide>
      <div className="mb-3 flex justify-end">
        {downloads.length > 0 && (
          <ActionButton onClick={clearDownloads}>
            <TrashIcon size={13} />
            Clear list
          </ActionButton>
        )}
      </div>
      {downloads.length === 0 ? (
        <EmptyState
          icon={<DownloadIcon size={26} />}
          title="No downloads yet"
          hint="Files you download from websites will appear here with real progress."
        />
      ) : (
        <div className="space-y-2">
          {downloads.map((download) => (
            <div
              key={download.id}
              className="rounded-2xl p-3"
              style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {download.filename}
                  </div>
                  <div className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                    {download.status === 'done'
                      ? `Saved · ${download.size}`
                      : download.status === 'failed'
                      ? 'Failed'
                      : `Downloading · ${download.progress}% · ${download.size}`}
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => void openDownload(download.id)}
                    className="rounded-lg px-2.5 py-1.5 text-[11px] font-semibold hover:bg-[var(--bg-hover)]"
                    style={{ color: 'var(--accent)' }}
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() => void showDownloadInFolder(download.id)}
                    className="rounded-lg px-2.5 py-1.5 text-[11px] font-semibold hover:bg-[var(--bg-hover)]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Show in folder
                  </button>
                </div>
              </div>
              {download.status === 'downloading' && (
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full" style={{ background: 'var(--border-subtle)' }}>
                  <div
                    className="h-full rounded-full transition-all duration-200"
                    style={{ width: `${download.progress}%`, background: 'var(--accent)' }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </PageShell>
  );
};

// ---------------------------------------------------------------------------
// Arcade page
// ---------------------------------------------------------------------------

export const ArcadePage: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { state, openGame } = orca;
  return (
    <PageShell
      orca={orca}
      title="Hidden Arcade"
      subtitle="Eight original mini-games. Found by tapping Settings eight times."
      wide
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {GAME_CATALOG.map((game) => (
          <div
            key={game.id}
            className="flex flex-col rounded-2xl p-4"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
          >
            <div className="flex items-center gap-3">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                style={{ background: `${game.accent}22`, color: game.accent }}
              >
                <PlayIcon size={18} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                    {game.name}
                  </span>
                  <span
                    className="rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase"
                    style={{ background: 'var(--bg-hover)', color: 'var(--text-muted)' }}
                  >
                    {game.source}
                  </span>
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {game.tagline}
                </div>
              </div>
            </div>
            <p className="mt-2.5 flex-1 text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {game.description}
            </p>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-[10.5px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                Best: {state.gameHighScores[game.id] ?? 0}
              </span>
              <ActionButton variant="primary" onClick={() => openGame(game.id as GameId)}>
                <PlayIcon size={13} />
                Play
              </ActionButton>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-4 text-center text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
        Echo and Aspect are the original two games. Reconnect, Pop-Up Panic, RAM Garden and Tracker Tag come from the
        product spec. Deep Dive and Barrel Roll were added to complete the eight-game arcade.
      </p>
    </PageShell>
  );
};

// ---------------------------------------------------------------------------
// About / Donate
// ---------------------------------------------------------------------------

export const AboutPage: React.FC<{ orca: Orca }> = ({ orca }) => (
  <PageShell orca={orca} title="About Orca" subtitle={`v${ORCA_VERSION} "${ORCA_CODENAME}"`}>
    <Card>
      <div className="flex items-center gap-3">
        <div
          className="flex h-14 w-14 items-center justify-center rounded-2xl"
          style={{ background: 'var(--bg-input)', border: '1px solid var(--border-strong)' }}
        >
          <OrcaLogo size={34} />
        </div>
        <div>
          <div className="font-display text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            Orca Browser
          </div>
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            v{ORCA_VERSION} · {ORCA_CODENAME}
          </div>
        </div>
      </div>
      <p className="mt-3 text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        The browser that respects your attention. No AI. No bloat. Just smooth. Orca is a real browser built on a real
        engine, with a calm shell, collectible buddies, and hidden games.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <ActionButton onClick={() => orca.openDonate()}>
          <HeartIcon size={13} />
          Support development
        </ActionButton>
        <ActionButton onClick={() => window.orcaDesktop?.openExternal(ORCA_REPOSITORY_URL)}>
          <ExternalLinkIcon size={13} />
          Source
        </ActionButton>
      </div>
    </Card>
    <SectionTitle>Credits</SectionTitle>
    <Card>
      {FILTER_LIST_CREDITS.map((credit) => (
        <div key={credit.name} className="py-1">
          <div className="text-[11px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            {credit.name}
          </div>
          <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
            {credit.author} · {credit.license}
          </div>
        </div>
      ))}
    </Card>
  </PageShell>
);

export const DonatePage: React.FC<{ orca: Orca }> = ({ orca }) => (
  <PageShell orca={orca} title="Support Orca" subtitle="Donations keep development afloat">
    <Card>
      <div className="flex items-start gap-3">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
          style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
        >
          <HeartIcon size={20} />
        </div>
        <div>
          <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
            Donate to Orca Browser
          </div>
          <p className="mt-1 text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Orca is free, AI-free, and has no ads. Donations and the optional supporter tier fund continued development.
          </p>
        </div>
      </div>

      {DONATION_URL ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <ActionButton variant="primary" onClick={() => window.orcaDesktop?.openExternal(DONATION_URL)}>
            <ExternalLinkIcon size={13} />
            Open donation page
          </ActionButton>
        </div>
      ) : (
        <div
          className="mt-4 rounded-2xl p-3.5"
          style={{ background: 'var(--bg-input)', border: '1px dashed var(--border-strong)' }}
        >
          <div className="flex items-start gap-2">
            <InfoIcon size={15} />
            <div>
              <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                Donation destination not configured yet
              </div>
              <p className="mt-1 text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                The original Orca materials do not include a donation URL, payment platform, or handle, so Orca does not
                invent one. To enable this button, the owner needs to provide:
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                {DONATION_REQUIRED_INFO.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p className="mt-2 text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                Set DONATION_URL in src/config.ts (or via a build-time environment variable) and rebuild. Until then the
                button stays hidden rather than opening a fake page.
              </p>
            </div>
          </div>
        </div>
      )}
    </Card>
    <SectionTitle>Other ways to help</SectionTitle>
    <Card>
      <div className="space-y-2 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
        <div>• Star the repository and share Orca with people who miss calm software.</div>
        <div>• Report bugs with steps to reproduce on the issue tracker.</div>
        <div>• Beta test new builds and tell us what broke.</div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <ActionButton onClick={() => window.orcaDesktop?.openExternal(ORCA_REPOSITORY_URL)}>
          <ExternalLinkIcon size={13} />
          Repository
        </ActionButton>
        <ActionButton onClick={() => window.orcaDesktop?.openExternal(ORCA_ISSUES_URL)}>
          <ExternalLinkIcon size={13} />
          Issue tracker
        </ActionButton>
      </div>
    </Card>
  </PageShell>
);

export const InternalPage: React.FC<{ orca: Orca; pageId: InternalPageId }> = ({ orca, pageId }) => {
  switch (pageId) {
    case 'settings':
      return <SettingsPage orca={orca} />;
    case 'bookmarks':
      return <BookmarksPage orca={orca} />;
    case 'history':
      return <HistoryPage orca={orca} />;
    case 'downloads':
      return <DownloadsPage orca={orca} />;
    case 'extensions':
      return <ExtensionsSection orca={orca} />;
    case 'arcade':
      return <ArcadePage orca={orca} />;
    case 'about':
      return <AboutPage orca={orca} />;
    case 'donate':
      return <DonatePage orca={orca} />;
    default:
      return <PageShell orca={orca} title="Not found" />;
  }
};

