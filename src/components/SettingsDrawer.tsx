import React, { useRef, useState } from 'react';
import {
  BUDDY_LIST,
  FILTER_LIST_CREDITS,
  ORCA_CODENAME,
  ORCA_VERSION,
  PALETTES,
  WALLPAPERS,
} from '../data/defaults';
import {
  BrowserTab,
  BuddyId,
  ColorMode,
  ExtensionItem,
  SettingsSection,
  ShieldLevel,
  TabLayoutMode,
  ThemePaletteId,
  WallpaperId,
} from '../types/orca';
import { BuddyAvatar } from './BuddyAvatar';
import {
  CheckIcon,
  CloseIcon,
  DownloadIcon,
  LayoutAutoIcon,
  LayoutHorizontalIcon,
  LayoutVerticalIcon,
  MoonIcon,
  OrcaLogo,
  PuzzleIcon,
  ShieldIcon,
  SunIcon,
  UndoIcon,
  UploadIcon,
  ZzzIcon,
} from './Icons';
import { ToggleSwitch } from './Popovers';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  section: SettingsSection;
  onChangeSection: (sec: SettingsSection) => void;
  buddy: BuddyId;
  onSelectBuddy: (id: BuddyId) => void;
  syncThemeWithBuddy: boolean;
  onToggleSyncTheme: (next: boolean) => void;
  palette: ThemePaletteId;
  onManualPalette: (id: ThemePaletteId) => void;
  colorMode: ColorMode;
  onChangeColorMode: (mode: ColorMode) => void;
  wallpaper: WallpaperId;
  onChangeWallpaper: (wp: WallpaperId) => void;
  tabLayout: TabLayoutMode;
  resolvedTabLayout: 'vertical' | 'horizontal';
  windowWidth: number;
  onChangeTabLayout: (mode: TabLayoutMode) => void;
  autoSleepTabs: boolean;
  onToggleAutoSleep: (next: boolean) => void;
  onSleepInactiveNow: () => void;
  closedTabs: BrowserTab[];
  onRestoreClosedTab: (id: string) => void;
  optInCrashReports: boolean;
  onToggleCrashReports: (next: boolean) => void;
  httpsOnly: boolean;
  onToggleHttpsOnly: (next: boolean) => void;
  blockThirdPartyCookies: boolean;
  onToggleBlockCookies: (next: boolean) => void;
  shieldLevel: ShieldLevel;
  onChangeShieldLevel: (lvl: ShieldLevel) => void;
  onClearHistory: () => void;
  extensions: ExtensionItem[];
  onToggleExtension: (id: string) => void;
  onExportData: () => void;
  onImportData: (file: File) => void;
  onResetDefaults: () => void;
  aspectUnlocked: boolean;
  onUnlockAspect: () => void;
  onLaunchAspect: () => void;
}

const SECTIONS: Array<{ id: SettingsSection; label: string; badge?: string }> = [
  { id: 'appearance', label: 'Appearance' },
  { id: 'tabs', label: 'Tabs' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'extensions', label: 'Extensions', badge: 'Beta' },
  { id: 'sync', label: 'Sync' },
  { id: 'about', label: 'About' },
];

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  open,
  onClose,
  section,
  onChangeSection,
  buddy,
  onSelectBuddy,
  syncThemeWithBuddy,
  onToggleSyncTheme,
  palette,
  onManualPalette,
  colorMode,
  onChangeColorMode,
  wallpaper,
  onChangeWallpaper,
  tabLayout,
  resolvedTabLayout,
  windowWidth,
  onChangeTabLayout,
  autoSleepTabs,
  onToggleAutoSleep,
  onSleepInactiveNow,
  closedTabs,
  onRestoreClosedTab,
  optInCrashReports,
  onToggleCrashReports,
  httpsOnly,
  onToggleHttpsOnly,
  blockThirdPartyCookies,
  onToggleBlockCookies,
  shieldLevel,
  onChangeShieldLevel,
  onClearHistory,
  extensions,
  onToggleExtension,
  onExportData,
  onImportData,
  onResetDefaults,
  aspectUnlocked,
  onUnlockAspect,
  onLaunchAspect,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [versionTaps, setVersionTaps] = useState(0);
  const [historyCleared, setHistoryCleared] = useState(false);

  if (!open) return null;

  const handleVersionTap = () => {
    if (aspectUnlocked) {
      onLaunchAspect();
      onClose();
      return;
    }
    const next = versionTaps + 1;
    setVersionTaps(next);
    if (next >= 5) {
      setVersionTaps(0);
      onUnlockAspect();
      onClose();
    }
  };

  return (
    <div
      className="absolute inset-0 z-50 flex justify-end"
      style={{ background: 'rgba(3, 10, 20, 0.48)', backdropFilter: 'blur(3px)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Orca Browser Settings"
    >
      <div
        className="anim-drawer flex h-full w-full max-w-[420px] flex-col overflow-hidden"
        style={{
          background: 'var(--bg-chrome)',
          borderLeft: '1px solid var(--border-strong)',
          boxShadow: 'var(--shadow-popover)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer header */}
        <div
          className="flex items-center justify-between px-4 py-3.5"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2">
            <OrcaLogo size={20} />
            <h2 className="font-display text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
              Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition hover:bg-[var(--bg-hover)]"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Close settings"
          >
            <CloseIcon size={14} />
          </button>
        </div>

        {/* Horizontal section tabs (fits cleanly at all widths including 360px!) */}
        <nav
          className="orca-no-scrollbar flex shrink-0 items-center gap-1 overflow-x-auto px-3 py-2"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}
          aria-label="Settings sections"
        >
          {SECTIONS.map((s) => {
            const active = s.id === section;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onChangeSection(s.id)}
                className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition"
                style={{
                  background: active ? 'var(--accent-soft)' : 'transparent',
                  color: active ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                <span>{s.label}</span>
                {s.badge && (
                  <span
                    className="rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold leading-none"
                    style={{ background: 'var(--warm-soft)', color: 'var(--warm)' }}
                  >
                    {s.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Scrollable body */}
        <div className="orca-scroll flex-1 overflow-y-auto p-4 space-y-4">
          {/* APPEARANCE */}
          {section === 'appearance' && (
            <>
              <div
                className="rounded-2xl p-3.5"
                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="mb-2.5 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Mode
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(['dark', 'light'] as ColorMode[]).map((m) => {
                    const active = colorMode === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => onChangeColorMode(m)}
                        className="flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold capitalize transition"
                        style={{
                          background: active ? 'var(--accent-soft)' : 'var(--bg-chrome)',
                          color: active ? 'var(--accent)' : 'var(--text-secondary)',
                          border: `1px solid ${active ? 'var(--accent)' : 'var(--border-subtle)'}`,
                        }}
                      >
                        {m === 'dark' ? <MoonIcon size={14} /> : <SunIcon size={14} />}
                        <span>{m}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                className="rounded-2xl p-3.5"
                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                      Buddy companion
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Picks your cozy mascot &amp; optional palette
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {BUDDY_LIST.map((b) => {
                    const active = b.id === buddy;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => onSelectBuddy(b.id)}
                        className="flex cursor-pointer items-center gap-2.5 rounded-xl p-2 text-left transition"
                        style={{
                          background: active ? 'var(--accent-soft)' : 'var(--bg-chrome)',
                          border: `1px solid ${active ? 'var(--accent)' : 'var(--border-subtle)'}`,
                        }}
                      >
                        <BuddyAvatar buddy={b.id} mood={active ? 'happy' : 'idle'} size={42} animate={false} />
                        <div className="min-w-0">
                          <div className="font-display truncate text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {b.name}
                          </div>
                          <div className="truncate text-[10px]" style={{ color: 'var(--text-muted)' }}>
                            {b.paletteLabel}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div
                  className="mt-3 flex items-center justify-between gap-2 pt-3"
                  style={{ borderTop: '1px solid var(--border-subtle)' }}
                >
                  <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Match theme to buddy
                  </span>
                  <ToggleSwitch
                    checked={syncThemeWithBuddy}
                    onChange={onToggleSyncTheme}
                    label="Match theme to buddy"
                  />
                </div>
              </div>

              <div
                className="rounded-2xl p-3.5"
                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Theme palette
                  </span>
                  <span className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                    {syncThemeWithBuddy ? 'Linked to buddy' : 'Manual override'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {PALETTES.map((p) => {
                    const active = palette === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onManualPalette(p.id)}
                        className="flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium transition"
                        style={{
                          background: 'var(--bg-chrome)',
                          border: `1px solid ${active ? 'var(--accent)' : 'var(--border-subtle)'}`,
                          color: 'var(--text-primary)',
                        }}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-4 w-4 shrink-0 rounded-full border border-white/20"
                            style={{
                              background: `linear-gradient(135deg, ${p.darkBg} 48%, ${p.accent} 48%)`,
                            }}
                          />
                          <span className="truncate">{p.label}</span>
                        </span>
                        {active && <CheckIcon size={13} className="shrink-0 text-[var(--accent)]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                className="rounded-2xl p-3.5"
                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="mb-2 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  New Tab wallpaper
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {WALLPAPERS.map((wp) => {
                    const active = wallpaper === wp.id;
                    return (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() => onChangeWallpaper(wp.id)}
                        className="cursor-pointer rounded-xl px-3 py-2 text-left text-xs font-medium transition"
                        style={{
                          background: wp.id === 'minimal' ? 'var(--bg-page)' : `var(--wp-${wp.id})`,
                          border: `1.5px solid ${active ? 'var(--accent)' : 'var(--border-subtle)'}`,
                          color: 'var(--text-primary)',
                        }}
                      >
                        {wp.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* TABS */}
          {section === 'tabs' && (
            <>
              <div
                className="rounded-2xl p-3.5"
                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="mb-1 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Responsive tab layout
                </div>
                <p className="mb-3 text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Auto shows a vertical rail when wide (820px+) and switches to a horizontal row in split-screen or narrow windows.
                </p>

                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'auto', label: 'Auto', icon: LayoutAutoIcon },
                      { id: 'horizontal', label: 'Horizontal', icon: LayoutHorizontalIcon },
                      { id: 'vertical', label: 'Vertical', icon: LayoutVerticalIcon },
                    ] as const
                  ).map((opt) => {
                    const Icon = opt.icon;
                    const active = tabLayout === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeTabLayout(opt.id)}
                        className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl py-2.5 px-2 text-xs font-semibold transition"
                        style={{
                          background: active ? 'var(--accent-soft)' : 'var(--bg-chrome)',
                          color: active ? 'var(--accent)' : 'var(--text-secondary)',
                          border: `1px solid ${active ? 'var(--accent)' : 'var(--border-subtle)'}`,
                        }}
                      >
                        <Icon size={18} />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div
                  className="mt-3 flex items-center justify-between rounded-xl px-3 py-2 text-[11px] tabular-nums"
                  style={{ background: 'var(--bg-chrome)', color: 'var(--text-secondary)' }}
                >
                  <span>Current window: {Math.round(windowWidth)}px</span>
                  <span className="font-semibold capitalize" style={{ color: 'var(--accent)' }}>
                    {resolvedTabLayout}
                  </span>
                </div>
              </div>

              <div
                className="rounded-2xl p-3.5 space-y-3"
                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                      Sleep inactive tabs
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Frees RAM gently while keeping tabs in place
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={autoSleepTabs}
                    onChange={onToggleAutoSleep}
                    label="Auto-sleep inactive tabs"
                  />
                </div>
                <button
                  type="button"
                  onClick={onSleepInactiveNow}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-2 text-xs font-medium transition hover:bg-[var(--bg-hover)]"
                  style={{
                    background: 'var(--bg-chrome)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <ZzzIcon size={14} />
                  <span>Put background tabs to sleep now</span>
                </button>
              </div>

              <div
                className="rounded-2xl p-3.5"
                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="mb-2 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Recently closed tabs ({closedTabs.length})
                </div>
                {closedTabs.length === 0 ? (
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Closed tabs appear here so you never lose a page by accident.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {closedTabs.slice(0, 6).map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs"
                        style={{ background: 'var(--bg-chrome)' }}
                      >
                        <span className="truncate" style={{ color: 'var(--text-secondary)' }}>
                          {t.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRestoreClosedTab(t.id)}
                          className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition hover:bg-[var(--bg-hover)]"
                          style={{ color: 'var(--accent)' }}
                        >
                          <UndoIcon size={11} />
                          <span>Restore</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* PRIVACY */}
          {section === 'privacy' && (
            <>
              <div
                className="rounded-2xl p-3.5"
                style={{
                  background: 'var(--accent-soft)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--accent)' }}>
                  <ShieldIcon size={16} active />
                  <span>No telemetry. Opt-in crash reports only.</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Orca collects zero usage analytics, runs no AI models, and keeps all browsing state strictly on your device.
                </p>
              </div>

              <div
                className="rounded-2xl p-3.5 space-y-3.5"
                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                      Opt-in crash reports
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Off by default. Sends stripped stack traces only.
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={optInCrashReports}
                    onChange={onToggleCrashReports}
                    label="Opt-in crash reports"
                  />
                </div>

                <div
                  className="flex items-center justify-between gap-3 pt-3"
                  style={{ borderTop: '1px solid var(--border-subtle)' }}
                >
                  <div>
                    <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                      HTTPS-only mode
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Upgrade plain HTTP connections automatically.
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={httpsOnly}
                    onChange={onToggleHttpsOnly}
                    label="HTTPS-only mode"
                  />
                </div>

                <div
                  className="flex items-center justify-between gap-3 pt-3"
                  style={{ borderTop: '1px solid var(--border-subtle)' }}
                >
                  <div>
                    <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                      Block third-party cookies
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Isolates cookies per site to prevent tracking.
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={blockThirdPartyCookies}
                    onChange={onToggleBlockCookies}
                    label="Block third-party cookies"
                  />
                </div>
              </div>

              <div
                className="rounded-2xl p-3.5"
                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="mb-2 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Default Orca Shield level
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['light', 'medium', 'strict'] as ShieldLevel[]).map((lvl) => {
                    const active = shieldLevel === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => onChangeShieldLevel(lvl)}
                        className="cursor-pointer rounded-xl py-2 text-xs font-semibold capitalize transition"
                        style={{
                          background: active ? 'var(--accent)' : 'var(--bg-chrome)',
                          color: active ? 'var(--accent-ink)' : 'var(--text-secondary)',
                        }}
                      >
                        {lvl}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setHistoryCleared(true);
                  window.setTimeout(() => setHistoryCleared(false), 2000);
                }}
                className="w-full cursor-pointer rounded-2xl py-2.5 text-xs font-medium transition hover:bg-[var(--bg-hover)]"
                style={{
                  background: 'var(--bg-surface)',
                  color: historyCleared ? 'var(--accent)' : 'var(--danger)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {historyCleared ? 'Local tab history cleared' : 'Clear local tab history & closed tabs'}
              </button>
            </>
          )}

          {/* EXTENSIONS (BETA) */}
          {section === 'extensions' && (
            <>
              <div className="flex items-center justify-between px-0.5">
                <div className="flex items-center gap-2">
                  <PuzzleIcon size={16} />
                  <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Installed Extensions
                  </span>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                    style={{ background: 'var(--warm-soft)', color: 'var(--warm)' }}
                  >
                    Beta
                  </span>
                </div>
                <span className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {extensions.filter((e) => e.enabled).length}/{extensions.length} active
                </span>
              </div>

              <div className="space-y-2">
                {extensions.map((ext) => (
                  <div
                    key={ext.id}
                    className="flex items-start justify-between gap-3 rounded-2xl p-3.5"
                    style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {ext.name}
                        </span>
                        <span className="text-[10px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                          v{ext.version}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {ext.description}
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={ext.enabled}
                      onChange={() => onToggleExtension(ext.id)}
                      label={`Toggle ${ext.name}`}
                    />
                  </div>
                ))}
              </div>
              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Extensions run inside a sandboxed WebExtensions layer (Beta). Only lightweight permissions are permitted.
              </p>
            </>
          )}

          {/* SYNC */}
          {section === 'sync' && (
            <>
              <div
                className="rounded-2xl p-4"
                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Account-free local backup
                </div>
                <p className="mt-1 text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Orca does not ask you to sign in or store your tabs on remote servers. Export a portable JSON file anytime to move your tabs, shortcuts, buddy, and settings between devices.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onExportData}
                    className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition hover:brightness-110"
                    style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
                  >
                    <DownloadIcon size={14} />
                    <span>Export</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition hover:bg-[var(--bg-hover)]"
                    style={{
                      background: 'var(--bg-chrome)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-strong)',
                    }}
                  >
                    <UploadIcon size={14} />
                    <span>Import</span>
                  </button>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onImportData(f);
                    e.target.value = '';
                  }}
                />
              </div>

              <div
                className="rounded-2xl p-3.5"
                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Reset workspace
                </div>
                <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Restore sample tabs, default shortcuts, and Ocean Navy theme.
                </p>
                <button
                  type="button"
                  onClick={onResetDefaults}
                  className="mt-2.5 cursor-pointer rounded-xl px-3 py-1.5 text-xs font-medium transition hover:bg-[var(--bg-hover)]"
                  style={{
                    background: 'var(--bg-chrome)',
                    color: 'var(--danger)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  Reset to defaults
                </button>
              </div>
            </>
          )}

          {/* ABOUT */}
          {section === 'about' && (
            <>
              <div
                className="rounded-2xl p-5 text-center"
                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: 'var(--accent-soft)' }}>
                  <OrcaLogo size={28} />
                </div>
                <h3 className="font-display text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Orca Browser
                </h3>
                <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Never breaks its own layout. Never loses your tabs.
                </p>

                {/* Tappable version number (5 taps unlocks hidden game "Aspect") */}
                <button
                  type="button"
                  onClick={handleVersionTap}
                  className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium tabular-nums transition active:scale-95 hover:bg-[var(--bg-hover)]"
                  style={{
                    background: 'var(--bg-chrome)',
                    color: aspectUnlocked ? 'var(--accent)' : 'var(--text-secondary)',
                    border: '1px solid var(--border-strong)',
                  }}
                  title="Version info"
                >
                  <span>
                    Version {ORCA_VERSION} ({ORCA_CODENAME})
                  </span>
                </button>

                {!aspectUnlocked && versionTaps >= 1 && (
                  <div className="anim-pop mt-1.5 text-[11px]" style={{ color: 'var(--warm)' }}>
                    {5 - versionTaps} more {5 - versionTaps === 1 ? 'tap' : 'taps'}...
                  </div>
                )}

                {aspectUnlocked && (
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => {
                        onLaunchAspect();
                        onClose();
                      }}
                      className="cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition hover:brightness-110"
                      style={{ background: 'var(--warm)', color: '#1F160A' }}
                    >
                      Play unlocked game: Aspect
                    </button>
                  </div>
                )}

                <p className="mt-3 text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                  Zero telemetry · Zero accounts · Deliberately AI-free
                </p>
              </div>

              <div
                className="rounded-2xl p-3.5"
                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="mb-2.5 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Open-source filter-list credits
                </div>
                <div className="space-y-2">
                  {FILTER_LIST_CREDITS.map((c) => (
                    <div
                      key={c.name}
                      className="rounded-xl px-3 py-2"
                      style={{ background: 'var(--bg-chrome)', border: '1px solid var(--border-subtle)' }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {c.name}
                        </span>
                        <span
                          className="rounded-full px-1.5 py-0.5 text-[9.5px] font-medium"
                          style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                        >
                          {c.license}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[10.5px]" style={{ color: 'var(--text-secondary)' }}>
                        {c.purpose}
                      </div>
                      <div className="mt-0.5 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        Maintained by {c.author}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
