import React, { useEffect, useRef, useState } from 'react';
import { BUDDIES, SEARCH_ENGINES, SEARCH_ENGINE_LIST } from '../data/defaults';
import { BrowserTab, FaviconKey, SearchEngineId, ShieldLevel } from '../types/orca';
import type { Orca, ContextMenuItem } from '../state/useOrca';
import { BuddyAvatar } from './BuddyAvatar';
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ChevronDownIcon,
  CloseIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FaviconIcon,
  HomeIcon,
  LayoutHorizontalIcon,
  LayoutVerticalIcon,
  MenuDotsIcon,
  PuzzleIcon,
  ReloadIcon,
  SearchEngineIcon,
  SearchIcon,
  SettingsIcon,
  ShieldIcon,
  StarFilledIcon,
  StarIcon,
  StopIcon,
  TabIcon,
  TrashIcon,
  WifiOffIcon,
  ZzzIcon,
} from './Icons';

// ---------------------------------------------------------------------------
// Tab strip
// ---------------------------------------------------------------------------

const TabFavicon: React.FC<{ tab: BrowserTab; favicon?: string; size?: number }> = ({ tab, favicon, size = 14 }) => {
  if (favicon) {
    return (
      <img
        src={favicon}
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-[3px]"
        onError={(e) => {
          (e.target as HTMLImageElement).style.display = 'none';
        }}
      />
    );
  }
  return <FaviconIcon name={tab.favicon as FaviconKey} size={size} />;
};

interface TabStripProps {
  orca: Orca;
  vertical?: boolean;
  iconOnly?: boolean;
}

export const TabStrip: React.FC<TabStripProps> = ({ orca, vertical = false, iconOnly = false }) => {
  const { state, activeTab, selectTab, closeTab, addTab, reorderTab, toggleSleep, dragTabId, setDragTabId, favicons, isCompact } = orca;
  const [menuFor, setMenuFor] = useState<string | null>(null);

  const openTabMenu = (tab: BrowserTab, e: React.MouseEvent) => {
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const items: ContextMenuItem[] = [
      { label: 'Activate tab', onClick: () => selectTab(tab.id) },
      {
        label: 'Duplicate',
        onClick: () => {
          const fresh = addTab();
          orca.navigate(tab.url, fresh.id);
        },
      },
      { label: 'Reload', onClick: () => orca.reload(tab.id) },
      {
        label: tab.pinned ? 'Unpin tab' : 'Pin tab',
        onClick: () => orca.togglePin(tab.id),
      },
      {
        label: tab.muted ? 'Unmute tab' : 'Mute tab',
        onClick: () => orca.toggleMute(tab.id),
      },
      {
        label: tab.status === 'asleep' ? 'Wake tab' : 'Put tab to sleep',
        onClick: () => orca.toggleSleep(tab.id),
      },
      { label: 'Close tab', onClick: () => closeTab(tab.id) },
      {
        label: 'Close other tabs',
        danger: true,
        onClick: () => {
          state.tabs.filter((t) => t.id !== tab.id).forEach((t) => closeTab(t.id));
        },
      },
    ];
    orca.openContextMenu({ x: rect.left, y: rect.bottom + 4, items });
  };

  const renderTab = (tab: BrowserTab) => {
    const active = tab.id === activeTab.id;
    const asleep = tab.status === 'asleep';
    const stuck = tab.status === 'stuck';
    const width = vertical ? undefined : iconOnly ? 40 : isCompact ? 132 : 176;
    return (
      <div
        key={tab.id}
        draggable
        onDragStart={() => setDragTabId(tab.id)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={() => {
          if (dragTabId) reorderTab(dragTabId, tab.id);
          setDragTabId(null);
        }}
        onDragEnd={() => setDragTabId(null)}
        onClick={() => selectTab(tab.id)}
        onContextMenu={(e) => {
          e.preventDefault();
          openTabMenu(tab, e);
        }}
        role="tab"
        aria-selected={active}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            selectTab(tab.id);
          }
        }}
        className={`group relative flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] px-2 text-xs transition-all duration-150 select-none ${
          vertical ? 'h-9 w-full' : 'h-8'
        }`}
        style={{
          width,
          background: active ? 'var(--bg-surface)' : 'transparent',
          color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
          border: active ? '1px solid var(--border-strong)' : '1px solid transparent',
          opacity: asleep ? (active ? 0.85 : 0.56) : 1,
        }}
        title={`${tab.title}${tab.private ? ' (Private)' : ''}${asleep ? ' (Asleep)' : ''}${stuck ? ' (Stuck)' : ''}`}
      >
        <span className="relative flex shrink-0 items-center">
          <TabFavicon tab={tab} favicon={favicons[tab.id]} />
          {tab.private && (
            <span
              className="absolute -right-1 -bottom-1 h-2 w-2 rounded-full"
              style={{ background: 'var(--warm)' }}
              title="Private tab"
            />
          )}
        </span>
        {!iconOnly && (
          <span className="min-w-0 flex-1 truncate text-[11.5px] font-medium">{tab.title}</span>
        )}
        {!iconOnly && asleep && (
          <span className="shrink-0" style={{ color: 'var(--warm)' }} title="Asleep">
            <ZzzIcon size={12} />
          </span>
        )}
        {!iconOnly && stuck && (
          <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: 'var(--warm)' }} title="Stuck" />
        )}
        {!iconOnly && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              closeTab(tab.id);
            }}
            className="flex h-4.5 w-4.5 shrink-0 cursor-pointer items-center justify-center rounded-md opacity-60 transition hover:bg-[var(--bg-hover)] hover:opacity-100"
            style={{ color: 'var(--text-secondary)' }}
            aria-label={`Close ${tab.title}`}
          >
            <CloseIcon size={10} />
          </button>
        )}
        {!vertical && (
          <button
            type="button"
            onClick={(e) => openTabMenu(tab, e)}
            className="absolute -top-1 -right-1 hidden h-4 w-4 cursor-pointer items-center justify-center rounded-full group-hover:flex"
            style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)', border: '1px solid var(--border-subtle)' }}
            aria-label={`More actions for ${tab.title}`}
          >
            <ChevronDownIcon size={9} />
          </button>
        )}
      </div>
    );
  };

  if (vertical) {
    return (
      <div className="orca-scroll flex h-full w-full flex-col gap-1 overflow-y-auto p-1.5" role="tablist" aria-label="Browser tabs">
        {state.tabs.map(renderTab)}
      </div>
    );
  }

  return (
    <div className="flex h-10 shrink-0 items-center gap-1 px-2" role="tablist" aria-label="Browser tabs">
      <div className="orca-no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
        {state.tabs.map(renderTab)}
      </div>
      <button
        type="button"
        onClick={addTab}
        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-[10px] transition hover:bg-[var(--bg-hover)]"
        style={{ color: 'var(--text-secondary)' }}
        title="New Tab (Ctrl+T)"
        aria-label="New Tab"
      >
        <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M10 4.5v11M4.5 10h11" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      </button>
      {menuFor && <div className="hidden">{menuFor}</div>}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Omnibox
// ---------------------------------------------------------------------------

interface OmniboxProps {
  orca: Orca;
  openUpward?: boolean;
}

export const Omnibox: React.FC<OmniboxProps> = ({ orca, openUpward = false }) => {
  const {
    state,
    omniboxValue,
    setOmniboxValue,
    omniboxFocused,
    setOmniboxFocused,
    omniboxInputRef,
    navigate,
    openPopover,
    setOpenPopover,
    activeTab,
    isCompact,
    siteShieldEnabled,
    currentDomain,
    toggleSiteShield,
    isBookmarkActive,
    toggleBookmarkActive,
    setShieldLevel,
  } = orca;
  const currentEngine = SEARCH_ENGINES[state.searchEngine];
  const [starPulse, setStarPulse] = useState(false);

  return (
    <div data-popover-root className="relative flex min-w-0 flex-1 items-center" style={{ maxWidth: isCompact ? '100%' : 680 }}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          navigate(omniboxValue);
          (document.activeElement as HTMLElement | null)?.blur();
        }}
        className="orca-surface-transition flex h-9 w-full min-w-0 items-center gap-1 rounded-full px-1.5 focus-within:ring-2"
        style={{
          background: 'var(--bg-input)',
          border: '1px solid var(--border-strong)',
          ['--tw-ring-color' as string]: 'var(--accent)',
        }}
      >
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setOpenPopover((p) => (p === 'engine' ? null : 'engine'))}
            className="flex h-6.5 cursor-pointer items-center gap-0.5 rounded-full px-1.5 transition hover:bg-[var(--bg-hover)]"
            title={`Search engine: ${currentEngine.name}`}
            aria-label="Switch search engine"
          >
            <SearchEngineIcon engine={state.searchEngine} size={14} />
            {!isCompact && <ChevronDownIcon size={10} className="text-[var(--text-muted)]" />}
          </button>
          {openPopover === 'engine' && (
            <div
              className={`anim-pop absolute left-0 z-50 w-44 rounded-2xl p-1.5 ${openUpward ? 'bottom-10' : 'top-9'}`}
              style={{ background: 'var(--bg-elevated)', boxShadow: 'var(--shadow-popover)' }}
            >
              {SEARCH_ENGINE_LIST.map((eng) => {
                const selected = eng.id === state.searchEngine;
                return (
                  <button
                    key={eng.id}
                    type="button"
                    onClick={() => {
                      orca.setState((p) => ({ ...p, searchEngine: eng.id as SearchEngineId }));
                      setOpenPopover(null);
                    }}
                    className="flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-medium transition hover:bg-[var(--bg-hover)]"
                    style={{
                      background: selected ? 'var(--accent-soft)' : undefined,
                      color: selected ? 'var(--accent)' : 'var(--text-primary)',
                    }}
                  >
                    <span className="flex items-center gap-2">
                      <SearchEngineIcon engine={eng.id} size={14} />
                      <span>{eng.name}</span>
                    </span>
                    {selected && <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--accent)' }} />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <input
          ref={omniboxInputRef}
          type="text"
          value={omniboxValue}
          onFocus={() => {
            setOmniboxFocused(true);
            if (activeTab.kind === 'newtab') setOmniboxValue('');
          }}
          onBlur={() => setOmniboxFocused(false)}
          onChange={(e) => {
            const value = e.target.value;
            setOmniboxValue(value);
            if (activeTab.kind === 'newtab' && value.trim().toLowerCase() === 'orca') {
              orca.triggerParade();
            }
          }}
          placeholder={offlinePlaceholder(orca.offline, isCompact, currentEngine.short)}
          className="min-w-0 flex-1 bg-transparent px-1 text-xs font-medium outline-none placeholder:text-[var(--text-muted)]"
          style={{ color: 'var(--text-primary)' }}
          aria-label="Address and search bar"
          autoComplete="off"
          spellCheck={false}
        />

        {activeTab.kind === 'site' || activeTab.kind === 'search' ? (
          <button
            type="button"
            onClick={() => {
              toggleBookmarkActive();
              setStarPulse(true);
              window.setTimeout(() => setStarPulse(false), 400);
            }}
            className="flex h-6.5 w-6.5 shrink-0 cursor-pointer items-center justify-center rounded-full transition hover:bg-[var(--bg-hover)]"
            style={{ color: isBookmarkActive ? 'var(--accent)' : 'var(--text-muted)' }}
            title={isBookmarkActive ? 'Remove bookmark' : 'Bookmark this page'}
            aria-label="Bookmark this page"
          >
            {isBookmarkActive ? <StarFilledIcon size={15} className={starPulse ? 'anim-pop' : ''} /> : <StarIcon size={15} />}
          </button>
        ) : null}

        <button
          type="button"
          onClick={() => setOpenPopover((p) => (p === 'shield' ? null : 'shield'))}
          className="flex h-6.5 w-6.5 shrink-0 cursor-pointer items-center justify-center rounded-full transition hover:bg-[var(--bg-hover)]"
          style={{ color: siteShieldEnabled ? 'var(--accent)' : 'var(--text-muted)' }}
          title={`Orca Shield: ${siteShieldEnabled ? state.shieldLevel : 'Off'}`}
          aria-label="Orca Shield"
        >
          <ShieldIcon size={14} active={siteShieldEnabled} />
        </button>
      </form>

      {openPopover === 'shield' && (
        <div
          className={`anim-pop absolute z-50 w-[290px] max-w-[calc(100vw-24px)] rounded-2xl p-3.5 ${openUpward ? 'right-0 bottom-11' : 'top-10 right-0'}`}
          style={{ background: 'var(--bg-elevated)', boxShadow: 'var(--shadow-popover)' }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                Orca Shield: {siteShieldEnabled ? state.shieldLevel : 'Off'}
              </div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Network-level filter lists (EasyList / EasyPrivacy)
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpenPopover(null)}
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg hover:bg-[var(--bg-hover)]"
              style={{ color: 'var(--text-muted)' }}
              aria-label="Close Shield panel"
            >
              <CloseIcon size={12} />
            </button>
          </div>
          <div
            className="mt-3 flex items-center justify-between gap-3 rounded-xl px-3 py-2.5"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
          >
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                {currentDomain}
              </div>
              <div className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                {siteShieldEnabled ? `${state.totalAdsBlocked} requests blocked in this session` : 'Shield paused for this site'}
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={siteShieldEnabled}
              onClick={() => toggleSiteShield(!siteShieldEnabled)}
              className="relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors"
              style={{ background: siteShieldEnabled ? 'var(--accent)' : 'var(--border-strong)' }}
            >
              <span
                className="inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform"
                style={{ transform: siteShieldEnabled ? 'translateX(19px)' : 'translateX(3px)' }}
              />
            </button>
          </div>
          <div className="mt-2.5">
            <div className="mb-1 text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
              Filter strength
            </div>
            <div className="grid grid-cols-4 gap-1 rounded-xl p-1" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
              {(['off', 'light', 'medium', 'strict'] as ShieldLevel[]).map((level) => {
                const activeLevel = state.shieldLevel === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setShieldLevel(level)}
                    className="cursor-pointer rounded-lg py-1 text-[11px] font-semibold capitalize transition"
                    style={{
                      background: activeLevel ? 'var(--accent)' : 'transparent',
                      color: activeLevel ? 'var(--accent-ink)' : 'var(--text-secondary)',
                    }}
                  >
                    {level}
                  </button>
                );
              })}
            </div>
          </div>
          <p className="mt-2 text-center text-[10px]" style={{ color: 'var(--text-muted)' }}>
            Requests are filtered in the native session on Windows. Android applies tracker blocking where the OS allows it.
          </p>
        </div>
      )}
    </div>
  );
};

function offlinePlaceholder(offline: boolean, compact: boolean, engine: string) {
  if (offline) return 'Offline — open Echo from the menu';
  return compact ? 'Search or address' : `Search ${engine} or enter address`;
}

// ---------------------------------------------------------------------------
// Toolbar
// ---------------------------------------------------------------------------

interface ToolbarProps {
  orca: Orca;
}

export const Toolbar: React.FC<ToolbarProps> = ({ orca }) => {
  const {
    back,
    forward,
    reload,
    stop,
    canGoBack,
    canGoForward,
    loadingActive,
    reloading,
    activeTab,
    navigate,
    openSettings,
    settingsTap,
    openHistory,
    openDownloads,
    openExtensions,
    openBookmarks,
    openPopover,
    setOpenPopover,
    downloads,
    isCompact,
    setColorMode,
    state,
    openMenu,
  } = orca;

  return (
    <div className="relative flex h-12 shrink-0 items-center gap-2 px-2.5">
      <div className="flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          onClick={back}
          disabled={!canGoBack}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] transition hover:bg-[var(--bg-hover)] disabled:cursor-default disabled:opacity-35"
          style={{ color: 'var(--text-secondary)' }}
          title="Back (Alt+Left)"
          aria-label="Back"
        >
          <ArrowLeftIcon size={15} />
        </button>
        <button
          type="button"
          onClick={forward}
          disabled={!canGoForward}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] transition hover:bg-[var(--bg-hover)] disabled:cursor-default disabled:opacity-35"
          style={{ color: 'var(--text-secondary)' }}
          title="Forward (Alt+Right)"
          aria-label="Forward"
        >
          <ArrowRightIcon size={15} />
        </button>
        <button
          type="button"
          onClick={() => (loadingActive ? stop(activeTab.id) : reload(activeTab.id))}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] transition hover:bg-[var(--bg-hover)]"
          style={{ color: 'var(--text-secondary)' }}
          title={loadingActive ? 'Stop loading' : 'Reload (Ctrl+R)'}
          aria-label={loadingActive ? 'Stop loading' : 'Reload'}
        >
          {loadingActive ? <StopIcon size={12} /> : <ReloadIcon size={14} className={reloading ? 'animate-spin' : undefined} />}
        </button>
        <button
          type="button"
          onClick={() => navigate('orca://newtab')}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] transition hover:bg-[var(--bg-hover)]"
          style={{ color: 'var(--text-secondary)' }}
          title="Home (New Tab)"
          aria-label="Home"
        >
          <HomeIcon size={15} />
        </button>
      </div>

      <Omnibox orca={orca} />

      <div data-popover-root className="relative flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          onClick={openDownloads}
          className="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] transition hover:bg-[var(--bg-hover)]"
          style={{ color: downloads.some((d) => d.status === 'downloading') ? 'var(--accent)' : 'var(--text-secondary)' }}
          title="Downloads"
          aria-label="Downloads"
        >
          <DownloadIcon size={15} />
          {downloads.some((d) => d.status === 'downloading') && (
            <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full animate-pulse" style={{ background: 'var(--accent)' }} />
          )}
        </button>
        <button
          type="button"
          onClick={openExtensions}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] transition hover:bg-[var(--bg-hover)]"
          style={{ color: 'var(--text-secondary)' }}
          title="Extensions Beta"
          aria-label="Extensions Beta"
        >
          <PuzzleIcon size={15} />
        </button>
        <button
          type="button"
          onClick={openBookmarks}
          className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] transition hover:bg-[var(--bg-hover)] sm:flex"
          style={{ color: 'var(--text-secondary)' }}
          title="Bookmarks"
          aria-label="Bookmarks"
        >
          <StarIcon size={15} />
        </button>
        <button
          type="button"
          onClick={openHistory}
          className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] transition hover:bg-[var(--bg-hover)] sm:flex"
          style={{ color: 'var(--text-secondary)' }}
          title="History"
          aria-label="History"
        >
          <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <circle cx="10" cy="10" r="7.2" stroke="currentColor" strokeWidth="1.7" />
            <path d="M10 6v4.2l3 1.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => setColorMode(state.colorMode === 'dark' ? 'light' : 'dark')}
          className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] transition hover:bg-[var(--bg-hover)] sm:flex"
          style={{ color: 'var(--text-secondary)' }}
          title={state.colorMode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          aria-label="Toggle theme"
        >
          {state.colorMode === 'dark' ? (
            <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <circle cx="10" cy="10" r="4" stroke="currentColor" strokeWidth="1.7" />
              <path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.6 4.6l1.4 1.4M14 14l1.4 1.4M15.4 4.6L14 6M6 14l-1.4 1.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          ) : (
            <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M15.5 12.5A6 6 0 0 1 7.5 4.5a6 6 0 1 0 8 8z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
            </svg>
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            settingsTap();
            openSettings('appearance');
          }}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] transition hover:bg-[var(--bg-hover)]"
          style={{ color: 'var(--text-secondary)' }}
          title="Settings"
          aria-label="Settings"
        >
          <SettingsIcon size={15} />
        </button>
        <button
          type="button"
          onClick={openMenu}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] transition hover:bg-[var(--bg-hover)]"
          style={{ color: 'var(--text-secondary)', background: openPopover === 'menu' ? 'var(--bg-hover)' : undefined }}
          title="Orca menu"
          aria-label="Orca menu"
        >
          <MenuDotsIcon size={16} />
        </button>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Mobile toolbar (bottom)
// ---------------------------------------------------------------------------

export const MobileToolbar: React.FC<ToolbarProps> = ({ orca }) => {
  const { back, forward, reload, stop, canGoBack, canGoForward, loadingActive, activeTab, setTabOverviewOpen, state, openMenu, navigate } = orca;
  return (
    <div
      className="flex h-14 shrink-0 items-center gap-1 px-2"
      style={{ borderTop: '1px solid var(--border-subtle)', background: 'var(--bg-chrome)' }}
    >
      <button
        type="button"
        onClick={back}
        disabled={!canGoBack}
        className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition hover:bg-[var(--bg-hover)] disabled:opacity-35"
        style={{ color: 'var(--text-secondary)' }}
        aria-label="Back"
      >
        <ArrowLeftIcon size={16} />
      </button>
      <button
        type="button"
        onClick={forward}
        disabled={!canGoForward}
        className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition hover:bg-[var(--bg-hover)] disabled:opacity-35"
        style={{ color: 'var(--text-secondary)' }}
        aria-label="Forward"
      >
        <ArrowRightIcon size={16} />
      </button>
      <button
        type="button"
        onClick={() => (loadingActive ? stop(activeTab.id) : reload(activeTab.id))}
        className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition hover:bg-[var(--bg-hover)]"
        style={{ color: 'var(--text-secondary)' }}
        aria-label={loadingActive ? 'Stop' : 'Reload'}
      >
        {loadingActive ? <StopIcon size={13} /> : <ReloadIcon size={15} />}
      </button>
      <Omnibox orca={orca} openUpward />
      <button
        type="button"
        onClick={() => setTabOverviewOpen(true)}
        className="relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition hover:bg-[var(--bg-hover)]"
        style={{ color: 'var(--text-secondary)' }}
        aria-label="Tab switcher"
        title="Tab switcher"
      >
        <TabIcon size={15} />
        <span
          className="absolute -right-0.5 -bottom-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-0.5 text-[9px] font-bold"
          style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
        >
          {state.tabs.length}
        </span>
      </button>
      <button
        type="button"
        onClick={openMenu}
        className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition hover:bg-[var(--bg-hover)]"
        style={{ color: 'var(--text-secondary)' }}
        aria-label="Orca menu"
      >
        <MenuDotsIcon size={16} />
      </button>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Three-dot menu
// ---------------------------------------------------------------------------

export const OrcaMenu: React.FC<{ orca: Orca; onClose: () => void }> = ({ orca, onClose }) => {
  const {
    addTab,
    newPrivateTab,
    openSettings,
    openHistory,
    openDownloads,
    openBookmarks,
    openExtensions,
    openAbout,
    openDonate,
    zoom,
    zoomIn,
    zoomOut,
    resetZoom,
    startFind,
    openPopover,
    offline,
    setOffline,
    openGame,
    state,
  } = orca;
  const open = openPopover === 'menu';
  if (!open) return null;

  const item = (
    label: string,
    icon: React.ReactNode,
    action: () => void,
    hint?: string
  ) => (
    <button
      type="button"
      onClick={() => {
        action();
        onClose();
      }}
      className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left text-xs font-medium transition hover:bg-[var(--bg-hover)]"
      style={{ color: 'var(--text-primary)' }}
    >
      <span style={{ color: 'var(--text-secondary)' }}>{icon}</span>
      <span className="flex-1">{label}</span>
      {hint && <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{hint}</span>}
    </button>
  );

  return (
    <div
      data-popover-root
      className="anim-pop absolute top-11 right-2 z-50 w-64 rounded-2xl p-1.5"
      style={{ background: 'var(--bg-elevated)', boxShadow: 'var(--shadow-popover)' }}
      onClick={(e) => e.stopPropagation()}
    >
      {item('New tab', <TabIcon size={15} />, addTab, 'Ctrl+T')}
      {item('New private tab', <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M6.5 8.5h7v5h-7z" stroke="currentColor" strokeWidth="1.6" /><path d="M8 8.5V6.8a2 2 0 0 1 4 0v1.7" stroke="currentColor" strokeWidth="1.6" /></svg>, newPrivateTab)}
      <div className="my-1 h-px" style={{ background: 'var(--border-subtle)' }} />
      {item('Zoom out', <span className="text-sm leading-none">−</span>, zoomOut)}
      <button
        type="button"
        onClick={resetZoom}
        className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-1.5 text-left text-[11px] transition hover:bg-[var(--bg-hover)]"
        style={{ color: 'var(--text-secondary)' }}
      >
        <span className="flex-1 text-center tabular-nums">{Math.round(zoom * 100)}%</span>
      </button>
      {item('Zoom in', <span className="text-sm leading-none">+</span>, zoomIn)}
      {item('Find in page', <SearchIcon size={15} />, () => startFind('', true), 'Ctrl+F')}
      {item(
        offline ? 'Back online' : 'Go offline (Echo)',
        <WifiOffIcon size={15} />,
        () => {
          if (offline) {
            setOffline(false);
            orca.navigate('orca://newtab');
          } else {
            setOffline(true);
            openGame('echo');
          }
        }
      )}
      <div className="my-1 h-px" style={{ background: 'var(--border-subtle)' }} />
      {item('History', <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="7.2" stroke="currentColor" strokeWidth="1.7" /><path d="M10 6v4.2l3 1.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>, openHistory, 'Ctrl+H')}
      {item('Downloads', <DownloadIcon size={15} />, openDownloads, 'Ctrl+J')}
      {item('Bookmarks', <StarIcon size={15} />, openBookmarks, 'Ctrl+Shift+B')}
      {item('Extensions Beta', <PuzzleIcon size={15} />, openExtensions)}
      <div className="my-1 h-px" style={{ background: 'var(--border-subtle)' }} />
      {item('Settings', <SettingsIcon size={15} />, () => openSettings('appearance'))}
      {item('About Orca', <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="7.4" stroke="currentColor" strokeWidth="1.7" /><path d="M10 9v5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><circle cx="10" cy="6.4" r="1" fill="currentColor" /></svg>, openAbout)}
      {item('Support Orca', <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 15.6S3.8 12 3.8 8.1A3.1 3.1 0 0 1 10 6.6a3.1 3.1 0 0 1 6.2 1.5c0 3.9-6.2 7.5-6.2 7.5z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /></svg>, openDonate)}
      {state.gamesUnlocked && item('Hidden arcade', <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="2.5" y="5" width="15" height="10" rx="3" stroke="currentColor" strokeWidth="1.6" /><path d="M6.5 8.5v3M5 10h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /><circle cx="13.2" cy="9" r="1.1" fill="currentColor" /><circle cx="15.4" cy="11.2" r="1.1" fill="currentColor" /></svg>, () => orca.openArcade())}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Find bar
// ---------------------------------------------------------------------------

export const FindBar: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { find, setFind, findNext, stopFind, startFind } = orca;
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (find.open) inputRef.current?.focus();
  }, [find.open]);
  if (!find.open) return null;
  return (
    <div
      className="anim-pop absolute top-12 right-3 z-50 flex items-center gap-2 rounded-2xl px-3 py-2"
      style={{ background: 'var(--bg-elevated)', boxShadow: 'var(--shadow-popover)', border: '1px solid var(--border-subtle)' }}
    >
      <SearchIcon size={14} />
      <input
        ref={inputRef}
        type="text"
        value={find.text}
        onChange={(e) => {
          const value = e.target.value;
          setFind((prev) => ({ ...prev, text: value }));
          if (value.trim()) startFind(value, true);
          else stopFind(true);
        }}
        placeholder="Find in page"
        className="w-44 bg-transparent text-xs outline-none"
        style={{ color: 'var(--text-primary)' }}
        aria-label="Find in page"
      />
      <span className="min-w-10 text-center text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
        {find.matchCount > 0 ? `${find.activeMatch}/${find.matchCount}` : find.text ? '0/0' : ''}
      </span>
      <button
        type="button"
        onClick={() => findNext(false)}
        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg hover:bg-[var(--bg-hover)]"
        style={{ color: 'var(--text-secondary)' }}
        aria-label="Previous match"
      >
        <svg width="12" height="12" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M11 5l-5 5 5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <button
        type="button"
        onClick={() => findNext(true)}
        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg hover:bg-[var(--bg-hover)]"
        style={{ color: 'var(--text-secondary)' }}
        aria-label="Next match"
      >
        <svg width="12" height="12" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M9 5l5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <button
        type="button"
        onClick={() => stopFind(true)}
        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg hover:bg-[var(--bg-hover)]"
        style={{ color: 'var(--text-muted)' }}
        aria-label="Close find bar"
      >
        <CloseIcon size={12} />
      </button>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Context menu
// ---------------------------------------------------------------------------

export const ContextMenu: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { contextMenu, closeContextMenu } = orca;
  useEffect(() => {
    if (!contextMenu) return;
    const onDown = () => closeContextMenu();
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [contextMenu, closeContextMenu]);
  if (!contextMenu) return null;
  const x = Math.min(contextMenu.x, window.innerWidth - 240);
  const y = Math.min(contextMenu.y, window.innerHeight - contextMenu.items.length * 36 - 16);
  return (
    <div
      className="anim-pop fixed z-[80] w-56 rounded-2xl p-1.5"
      style={{ left: x, top: y, background: 'var(--bg-elevated)', boxShadow: 'var(--shadow-popover)' }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {contextMenu.items.map((item, index) =>
        item.divider ? (
          <div key={index} className="my-1 h-px" style={{ background: 'var(--border-subtle)' }} />
        ) : (
          <button
            key={index}
            type="button"
            disabled={item.disabled}
            onClick={() => {
              item.onClick();
              closeContextMenu();
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium transition hover:bg-[var(--bg-hover)] disabled:opacity-40"
            style={{ color: item.danger ? '#ef7b88' : 'var(--text-primary)' }}
          >
            {item.icon}
            <span className="flex-1">{item.label}</span>
          </button>
        )
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Bookmarks bar
// ---------------------------------------------------------------------------

export const BookmarksBar: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { state, navigate, removeBookmark, openBookmarks } = orca;
  if (!state.showBookmarksBar) return null;
  if (state.bookmarks.length === 0) return null;
  const onContext = (e: React.MouseEvent, bookmark: typeof state.bookmarks[number]) => {
    e.preventDefault();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    orca.openContextMenu({
      x: rect.left,
      y: rect.bottom + 4,
      items: [
        { label: 'Open', onClick: () => navigate(bookmark.url) },
        { label: 'Open in new tab', onClick: () => { const fresh = orca.addTab(); navigate(bookmark.url, fresh.id); } },
        {
          label: 'Copy link',
          onClick: () => {
            void navigator.clipboard?.writeText(bookmark.url).catch(() => undefined);
          },
        },
        { label: 'Delete', danger: true, icon: <TrashIcon size={13} />, onClick: () => removeBookmark(bookmark.id) },
      ],
    });
  };
  return (
    <div
      className="orca-no-scrollbar flex h-8 shrink-0 items-center gap-1 overflow-x-auto px-2.5"
      style={{ borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-chrome)' }}
    >
      {state.bookmarks.slice(0, 24).map((bookmark) => (
        <button
          key={bookmark.id}
          type="button"
          onClick={() => navigate(bookmark.url)}
          onContextMenu={(e) => onContext(e, bookmark)}
          className="flex max-w-36 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] transition hover:bg-[var(--bg-hover)]"
          style={{ color: 'var(--text-secondary)' }}
          title={bookmark.url}
        >
          <FaviconIcon name={bookmark.favicon} size={12} />
          <span className="truncate">{bookmark.title}</span>
        </button>
      ))}
      <button
        type="button"
        onClick={openBookmarks}
        className="ml-auto flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] transition hover:bg-[var(--bg-hover)]"
        style={{ color: 'var(--text-muted)' }}
      >
        <FolderIconSmall />
        Manage
      </button>
    </div>
  );
};

const FolderIconSmall: React.FC = () => (
  <svg width="12" height="12" viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <path d="M3 6.2A1.7 1.7 0 0 1 4.7 4.5h3.4l1.8 2h5.4A1.7 1.7 0 0 1 17 8.2v6.1a1.7 1.7 0 0 1-1.7 1.7H4.7A1.7 1.7 0 0 1 3 14.3V6.2z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

// ---------------------------------------------------------------------------
// Tab overview (mobile)
// ---------------------------------------------------------------------------

export const TabOverview: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { tabOverviewOpen, setTabOverviewOpen, state, activeTab, selectTab, closeTab, addTab, newPrivateTab, favicons } = orca;
  if (!tabOverviewOpen) return null;
  return (
    <div
      className="absolute inset-0 z-[70] flex flex-col"
      style={{ background: 'var(--bg-page)' }}
      onClick={() => setTabOverviewOpen(false)}
    >
      <div className="flex h-12 shrink-0 items-center justify-between px-3" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
        <span className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
          Tabs ({state.tabs.length})
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); newPrivateTab(); }}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="New private tab"
          >
            <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M6.5 8.5h7v5h-7z" stroke="currentColor" strokeWidth="1.6" /><path d="M8 8.5V6.8a2 2 0 0 1 4 0v1.7" stroke="currentColor" strokeWidth="1.6" /></svg>
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); addTab(); }}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="New tab"
          >
            <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 4.5v11M4.5 10h11" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /></svg>
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setTabOverviewOpen(false); }}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Close tab switcher"
          >
            <CloseIcon size={14} />
          </button>
        </div>
      </div>
      <div className="orca-scroll grid flex-1 grid-cols-2 gap-2 overflow-y-auto p-3 sm:grid-cols-3">
        {state.tabs.map((tab) => {
          const active = tab.id === activeTab.id;
          return (
            <div
              key={tab.id}
              onClick={(e) => { e.stopPropagation(); selectTab(tab.id); }}
              className="group relative flex aspect-[4/3] cursor-pointer flex-col overflow-hidden rounded-xl border"
              style={{
                background: 'var(--bg-surface)',
                borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
              }}
            >
              <div className="flex h-6 items-center gap-1 px-2" style={{ background: 'var(--bg-chrome)' }}>
                {favicons[tab.id] ? (
                  <img src={favicons[tab.id]} alt="" className="h-3.5 w-3.5 rounded-[2px]" />
                ) : (
                  <FaviconIcon name={tab.favicon} size={12} />
                )}
                <span className="min-w-0 flex-1 truncate text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                  {tab.title}
                </span>
                {tab.private && <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--warm)' }} />}
              </div>
              <div className="flex flex-1 items-center justify-center text-[10px]" style={{ color: 'var(--text-muted)' }}>
                {tab.domain}
              </div>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); closeTab(tab.id); }}
                className="absolute top-1 right-1 flex h-5 w-5 cursor-pointer items-center justify-center rounded-md opacity-70 hover:opacity-100"
                style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}
                aria-label={`Close ${tab.title}`}
              >
                <CloseIcon size={9} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Corner buddy + toast
// ---------------------------------------------------------------------------

export const BuddyCorner: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { showCornerBuddy, cornerBuddyId, cornerMood, buddyMessage, isDiving, petBuddy, isCompact, isFlopped, state } = orca;
  if (!showCornerBuddy) return null;
  return (
    <div
      className={`pointer-events-none absolute right-2.5 z-20 flex items-end gap-1.5 transition-opacity duration-200 ${isCompact ? 'bottom-16' : 'bottom-2.5'}`}
      style={{ opacity: isDiving && cornerBuddyId === 'pod' ? 0 : 1 }}
    >
      {buddyMessage && (
        <div
          className="anim-pop font-display mb-3 max-w-[180px] rounded-2xl rounded-br-sm px-2.5 py-1.5 text-[11px] leading-snug"
          style={{
            background: 'var(--bg-elevated)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-strong)',
            boxShadow: 'var(--shadow-popover)',
          }}
        >
          {buddyMessage}
        </div>
      )}
      <button
        type="button"
        onClick={petBuddy}
        className="pointer-events-auto cursor-pointer rounded-full transition hover:scale-105 focus:outline-none"
        title={`${BUDDIES[cornerBuddyId].name} — click to pet`}
        aria-label={`Corner buddy ${BUDDIES[cornerBuddyId].name}`}
      >
        <BuddyAvatar
          buddy={isFlopped ? 'pod' : cornerBuddyId}
          mood={cornerMood}
          size={isCompact ? 54 : 60}
          reactionKey={orca.reactionKey}
        />
      </button>
    </div>
  );
};

export const Toast: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { toast, restoreClosedTab } = orca;
  if (!toast) return null;
  return (
    <div
      className="anim-pop absolute bottom-3 left-3 z-[60] flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs"
      style={{
        background: 'var(--bg-elevated)',
        color: 'var(--text-primary)',
        border: '1px solid var(--border-strong)',
        boxShadow: 'var(--shadow-popover)',
      }}
    >
      <span className="max-w-[220px] truncate">{toast.text}</span>
      {toast.undoTabId && (
        <button
          type="button"
          onClick={() => restoreClosedTab(toast.undoTabId!)}
          className="flex cursor-pointer items-center gap-1 font-semibold hover:underline"
          style={{ color: 'var(--accent)' }}
        >
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M5.6 4.2L2.6 7.2l3 3" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M2.8 7.2h6.8a3.6 3.6 0 0 1 0 7.2H8.4" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" />
          </svg>
          <span>Undo</span>
        </button>
      )}
    </div>
  );
};

export const PermissionBanner: React.FC<{ orca: Orca }> = ({ orca }) => {
  const { permissionPrompt, respondPermission } = orca;
  if (!permissionPrompt) return null;
  const label =
    permissionPrompt.permission === 'media'
      ? 'use your camera and microphone'
      : permissionPrompt.permission === 'geolocation'
      ? 'access your location'
      : permissionPrompt.permission === 'notifications'
      ? 'show notifications'
      : `use ${permissionPrompt.permission}`;
  return (
    <div
      className="anim-pop absolute bottom-4 left-1/2 z-[65] flex -translate-x-1/2 items-center gap-3 rounded-2xl px-4 py-3"
      style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-strong)', boxShadow: 'var(--shadow-popover)' }}
    >
      <div className="min-w-0">
        <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
          {permissionPrompt.origin} wants to {label}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => respondPermission(permissionPrompt.id, 'deny')}
          className="cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-semibold"
          style={{ background: 'var(--bg-hover)', color: 'var(--text-secondary)' }}
        >
          Block
        </button>
        <button
          type="button"
          onClick={() => respondPermission(permissionPrompt.id, 'allow')}
          className="cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-semibold"
          style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
        >
          Allow
        </button>
      </div>
    </div>
  );
};
