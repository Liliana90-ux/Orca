import React, { useEffect } from 'react';
import { useOrca } from './state/useOrca';
import { TabContent } from './components/TabContent';
import {
  BookmarksBar,
  BuddyCorner,
  ContextMenu,
  FindBar,
  MobileToolbar,
  OrcaMenu,
  PermissionBanner,
  TabOverview,
  TabStrip,
  Toast,
  Toolbar,
} from './components/Chrome';
import { BuddyParade, ConfettiOverlay } from './components/BuddyParade';
import { OrcaLogo } from './components/Icons';

export function App() {
  const orca = useOrca();
  const {
    state,
    rootRef,
    isCompact,
    resolvedTabLayout,
    verticalRailWidth,
    verticalIconOnly,
    openPopover,
    setOpenPopover,
    contextMenu,
    closeContextMenu,
    tabOverviewOpen,
    setTabOverviewOpen,
    offline,
    setOffline,
    openGame,
    openDonate,
    openSettings,
  } = orca;

  // Interface language.
  useEffect(() => {
    document.documentElement.lang = state.language;
    try {
      window.orcaDesktop?.setLanguages([state.language]);
    } catch {
      // Optional host capability.
    }
  }, [state.language]);

  // Smooth scrolling experimental flag.
  useEffect(() => {
    document.documentElement.style.scrollBehavior = state.experimental.smoothScrolling ? 'smooth' : 'auto';
  }, [state.experimental.smoothScrolling]);

  // Close transient UI on outside interaction.
  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-popover-root]')) return;
      if (openPopover) setOpenPopover(null);
      if (contextMenu) closeContextMenu();
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [openPopover, contextMenu, setOpenPopover, closeContextMenu]);

  const content = <TabContent orca={orca} />;

  return (
    <div
      ref={rootRef}
      className="orca-root flex h-full w-full flex-col overflow-hidden"
      data-palette={state.palette}
      data-mode={state.colorMode}
      data-compact={isCompact ? 'true' : 'false'}
      data-density={state.experimental.compactChrome ? 'compact' : 'cozy'}
    >
      <BuddyParade active={orca.paradeActive} />
      <ConfettiOverlay active={orca.confettiMilestone !== null} milestone={orca.confettiMilestone ?? 100} />

      {isCompact ? (
        <>
          <div className="flex h-10 shrink-0 items-center gap-2 px-2" style={{ background: 'var(--bg-chrome)', borderBottom: '1px solid var(--border-subtle)' }}>
            <button
              type="button"
              onClick={() => orca.navigate('orca://newtab')}
              className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-1.5 py-1 transition hover:bg-[var(--bg-hover)]"
              title="Orca Browser"
            >
              <OrcaLogo size={18} />
              <span className="font-display text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                Orca
              </span>
            </button>
            <div className="min-w-0 flex-1 truncate text-center text-[11px]" style={{ color: 'var(--text-secondary)' }}>
              {orca.activeTab.title}
            </div>
            <button
              type="button"
              onClick={() => setTabOverviewOpen(true)}
              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg"
              style={{ color: 'var(--text-secondary)' }}
              aria-label="Tabs"
            >
              <span
                className="flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold"
                style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
              >
                {state.tabs.length}
              </span>
            </button>
          </div>
          <main className="relative min-h-0 flex-1" style={{ background: 'var(--bg-page)' }}>
            {content}
          </main>
          <MobileToolbar orca={orca} />
        </>
      ) : resolvedTabLayout === 'vertical' ? (
        <div className="flex min-h-0 flex-1">
          <aside
            className="flex h-full shrink-0 flex-col"
            style={{ width: verticalRailWidth, borderRight: '1px solid var(--border-subtle)', background: 'var(--bg-chrome)' }}
            aria-label="Vertical tab rail"
          >
            <div className="flex h-9 shrink-0 items-center justify-center">
              <button
                type="button"
                onClick={orca.addTab}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[10px] transition hover:bg-[var(--bg-hover)]"
                style={{ color: 'var(--text-secondary)' }}
                title="New Tab"
                aria-label="New Tab"
              >
                <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="M10 4.5v11M4.5 10h11" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            <TabStrip orca={orca} vertical iconOnly={verticalIconOnly} />
            <div
              className="mx-2 mt-1 shrink-0 rounded-[10px] py-1.5 text-center text-[9.5px] tabular-nums"
              style={{ background: 'var(--bg-surface)', color: 'var(--text-muted)', border: '1px solid var(--border-subtle)' }}
            >
              {state.tabs.length} tabs
            </div>
          </aside>
          <div className="flex min-w-0 flex-1 flex-col">
            <Toolbar orca={orca} />
            <BookmarksBar orca={orca} />
            <main className="relative min-h-0 flex-1" style={{ background: 'var(--bg-page)' }}>
              {content}
            </main>
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="shrink-0" style={{ background: 'var(--bg-chrome)' }}>
            <TabStrip orca={orca} />
          </div>
          <Toolbar orca={orca} />
          <BookmarksBar orca={orca} />
          <main className="relative min-h-0 flex-1" style={{ background: 'var(--bg-page)' }}>
            {content}
          </main>
        </div>
      )}

      {/* Overlays */}
      <OrcaMenu orca={orca} onClose={() => setOpenPopover(null)} />
      <FindBar orca={orca} />
      <ContextMenu orca={orca} />
      <TabOverview orca={orca} />
      <PermissionBanner orca={orca} />
      <BuddyCorner orca={orca} />
      <Toast orca={orca} />

      {/* Offline quick action lives in the menu; keep a small floating toggle on the new tab page. */}
      {offline && (
        <button
          type="button"
          onClick={() => {
            setOffline(false);
            orca.navigate('orca://newtab');
          }}
          className="anim-pop absolute top-12 left-3 z-30 flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold"
          style={{ background: 'var(--warm-soft)', color: 'var(--warm)', border: '1px solid var(--border-strong)' }}
        >
          Offline — back online
        </button>
      )}

      {/* Hidden entry points kept for discoverability without a decorative test dock. */}
      <div className="hidden">
        <button type="button" onClick={() => openGame('echo')}>Echo</button>
        <button type="button" onClick={() => openDonate()}>Donate</button>
        <button type="button" onClick={() => openSettings('about')}>About</button>
      </div>
    </div>
  );
}

export default App;
