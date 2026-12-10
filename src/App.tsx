import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BuddyAvatar } from './components/BuddyAvatar';
import { BuddyParade, ConfettiOverlay } from './components/BuddyParade';
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ChevronDownIcon,
  CloseIcon,
  DownloadIcon,
  FaviconIcon,
  LayoutHorizontalIcon,
  LayoutVerticalIcon,
  MaximizeIcon,
  MinusIcon,
  MoonIcon,
  OrcaLogo,
  PlusIcon,
  ReloadIcon,
  RestoreIcon,
  SearchEngineIcon,
  SettingsIcon,
  ShieldIcon,
  SunIcon,
  UndoIcon,
  WifiOffIcon,
  ZzzIcon,
} from './components/Icons';
import { BuddyPickerPopover, DownloadsPopover, ShieldPopover } from './components/Popovers';
import { SettingsDrawer } from './components/SettingsDrawer';
import { TabContent } from './components/TabContent';
import {
  BUDDIES,
  SAMPLE_DOWNLOAD_FILES,
  SEARCH_ENGINES,
  SEARCH_ENGINE_LIST,
  STORAGE_KEY,
  createDefaultState,
  createNewTab,
  extractDomain,
  inferFaviconFromDomain,
  isProbablyUrl,
  prettyTitleFromUrl,
} from './data/defaults';
import {
  BrowserTab,
  BuddyId,
  BuddyMood,
  DownloadItem,
  HistoryEntry,
  OrcaPersistedState,
  SearchEngineId,
  SettingsSection,
  ShieldLevel,
  ShortcutItem,
  TabLayoutMode,
  ThemePaletteId,
} from './types/orca';

function loadInitialState(): OrcaPersistedState {
  const fallback = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<OrcaPersistedState>;
    if (!Array.isArray(parsed.tabs) || parsed.tabs.length === 0) return fallback;
    return {
      ...fallback,
      ...parsed,
      tabs: parsed.tabs,
      activeTabId: parsed.tabs.some((t) => t.id === parsed.activeTabId)
        ? (parsed.activeTabId as string)
        : parsed.tabs[0].id,
      shortcuts: Array.isArray(parsed.shortcuts) ? parsed.shortcuts.slice(0, 8) : fallback.shortcuts,
      extensions: Array.isArray(parsed.extensions) ? parsed.extensions : fallback.extensions,
      closedTabs: Array.isArray(parsed.closedTabs) ? parsed.closedTabs : [],
      siteShieldDisabled:
        parsed.siteShieldDisabled && typeof parsed.siteShieldDisabled === 'object'
          ? parsed.siteShieldDisabled
          : {},
    };
  } catch {
    return fallback;
  }
}

export function App() {
  const [state, setState] = useState<OrcaPersistedState>(() => loadInitialState());

  // Window frame & resize state
  const stageRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const pageAreaRef = useRef<HTMLDivElement>(null);

  const [stageSize, setStageSize] = useState({ width: 1280, height: 800 });
  const [customWidth, setCustomWidth] = useState<number | null>(null);
  const [customHeight, setCustomHeight] = useState<number | null>(null);
  const [isDraggingResize, setIsDraggingResize] = useState(false);
  const [windowMode, setWindowMode] = useState<'normal' | 'maximized' | 'minimized' | 'closed'>('normal');
  const [orcaSize, setOrcaSize] = useState({ width: 1180, height: 700 });
  const [pageWidth, setPageWidth] = useState(920);
  const [railCollapsed, setRailCollapsed] = useState(false);

  // Live chrome UI state
  const [offline, setOffline] = useState(false);
  const [omniboxValue, setOmniboxValue] = useState('');
  const [omniboxFocused, setOmniboxFocused] = useState(false);
  const [openPopover, setOpenPopover] = useState<'engine' | 'shield' | 'buddy' | 'downloads' | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsSection, setSettingsSection] = useState<SettingsSection>('appearance');
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [shieldPulseKey, setShieldPulseKey] = useState(0);
  const [reloading, setReloading] = useState(false);
  const [dragTabId, setDragTabId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; undoTabId?: string } | null>(null);

  // Buddy & easter egg state
  const [buddyMood, setBuddyMood] = useState<BuddyMood>('idle');
  const [buddyMessage, setBuddyMessage] = useState<string | null>(null);
  const [reactionKey, setReactionKey] = useState(0);
  const [paradeActive, setParadeActive] = useState(false);
  const [confettiMilestone, setConfettiMilestone] = useState<number | null>(null);
  const [isDiving, setIsDiving] = useState(false);
  const [isFlopped, setIsFlopped] = useState(false);

  const moodTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const downloadCounterRef = useRef(0);
  const petCounterRef = useRef(0);
  const keyBufferRef = useRef('');
  const squeezeDismissedRef = useRef(false);
  const popoverAreaRef = useRef<HTMLDivElement>(null);
  const omniboxInputRef = useRef<HTMLInputElement>(null);
  const totalBlockedRef = useRef(state.totalAdsBlocked);
  totalBlockedRef.current = state.totalAdsBlocked;

  // Persist to localStorage (never loses your tabs!)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  // Native download events are reflected in Orca's downloads panel.
  useEffect(() => {
    const formatSize = (bytes: number) => {
      if (!Number.isFinite(bytes) || bytes <= 0) return 'Unknown size';
      if (bytes < 1024) return `${bytes} B`;
      const units = ['KB', 'MB', 'GB', 'TB'];
      let value = bytes / 1024;
      let unit = 0;
      while (value >= 1024 && unit < units.length - 1) {
        value /= 1024;
        unit += 1;
      }
      return `${value.toFixed(value >= 100 ? 0 : 1)} ${units[unit]}`;
    };

    const upsertDownload = (raw: Record<string, unknown>) => {
      const filename = typeof raw.filename === 'string' ? raw.filename : 'Download';
      const id = typeof raw.id === 'string' ? raw.id : `native-${filename}`;
      const total = typeof raw.total === 'number' ? raw.total : 0;
      const progress = typeof raw.percent === 'number' ? Math.max(0, Math.min(100, raw.percent)) : 0;
      const state = typeof raw.state === 'string' ? raw.state : 'progressing';
      const status: DownloadItem['status'] = state === 'completed'
        ? 'done'
        : state === 'failed' || state === 'cancelled' || state === 'interrupted'
          ? 'failed'
          : 'downloading';
      const item: DownloadItem = {
        id,
        filename,
        size: formatSize(total),
        progress,
        status,
        timeLabel: 'Just now',
      };
      setDownloads((previous) => {
        const index = previous.findIndex((download) => download.id === id);
        if (index < 0) return [item, ...previous].slice(0, 8);
        const next = [...previous];
        next[index] = item;
        return next;
      });
    };

    const removeDesktopListener = window.orcaDesktop?.onDownloadProgress(upsertDownload);
    const onAndroidDownload = (event: Event) => {
      const detail = (event as CustomEvent<Record<string, unknown>>).detail;
      if (detail && typeof detail === 'object') upsertDownload(detail);
    };
    window.addEventListener('orca:android-download', onAndroidDownload);
    return () => {
      removeDesktopListener?.();
      window.removeEventListener('orca:android-download', onAndroidDownload);
    };
  }, []);

  // Active tab
  const activeTab = useMemo(
    () => state.tabs.find((t) => t.id === state.activeTabId) ?? state.tabs[0],
    [state.tabs, state.activeTabId]
  );

  // Keep omnibox synced when not focused
  useEffect(() => {
    if (!omniboxFocused) {
      if (activeTab.kind === 'newtab') {
        setOmniboxValue('');
      } else if (activeTab.kind === 'search') {
        setOmniboxValue(activeTab.searchQuery ?? '');
      } else {
        setOmniboxValue(activeTab.url);
      }
    }
  }, [activeTab, omniboxFocused]);

  // Observe stage size
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      setStageSize({ width: r.width, height: r.height });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Observe Orca window size & inner page area size
  useEffect(() => {
    const winEl = windowRef.current;
    const pageEl = pageAreaRef.current;
    if (!winEl) return;
    const update = () => {
      const wr = winEl.getBoundingClientRect();
      if (wr.width > 0 && wr.height > 0) {
        setOrcaSize({ width: wr.width, height: wr.height });
      }
      if (pageEl) {
        const pr = pageEl.getBoundingClientRect();
        if (pr.width > 0) setPageWidth(pr.width);
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(winEl);
    if (pageEl) ro.observe(pageEl);
    return () => ro.disconnect();
  }, [windowMode, state.tabLayout, railCollapsed]);

  // Responsive breakpoints driven by actual Orca window width
  const isUltrawide = orcaSize.width >= 1240;
  const isWide = orcaSize.width >= 820;
  const isCompact = orcaSize.width < 540;
  const resolvedTabLayout: 'vertical' | 'horizontal' =
    state.tabLayout === 'auto' ? (isWide ? 'vertical' : 'horizontal') : state.tabLayout;
  const verticalIconOnly =
    resolvedTabLayout === 'vertical' && (orcaSize.width < 560 || (isWide && railCollapsed));
  const verticalRailWidth = verticalIconOnly
    ? 52
    : orcaSize.width < 820
    ? 162
    : orcaSize.width < 960
    ? 194
    : 220;

  const isMobileStage = stageSize.width < 500;
  const canResizeWindow = stageSize.width >= 440;
  const stagePadX = windowMode === 'maximized' || isMobileStage ? 0 : 28;
  const stagePadY = windowMode === 'maximized' || isMobileStage ? 0 : 12;
  const maxWinW = Math.max(320, stageSize.width - stagePadX);
  const maxWinH = Math.max(360, stageSize.height - stagePadY);

  const effectiveWinW =
    windowMode === 'maximized' || isMobileStage || customWidth === null
      ? maxWinW
      : Math.max(Math.min(360, maxWinW), Math.min(customWidth, maxWinW));
  const effectiveWinH =
    windowMode === 'maximized' || isMobileStage || customHeight === null
      ? maxWinH
      : Math.max(Math.min(420, maxWinH), Math.min(customHeight, maxWinH));

  // Helper: Show transient toast
  const showToast = useCallback((text: string, undoTabId?: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ text, undoTabId });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3800);
  }, []);

  // Helper: Trigger buddy reaction
  const reactBuddy = useCallback((mood: BuddyMood, message: string, duration = 2900) => {
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    setBuddyMood(mood);
    setBuddyMessage(message);
    setReactionKey((k) => k + 1);
    if (duration > 0) {
      moodTimerRef.current = window.setTimeout(() => {
        setBuddyMood((prev) => (prev === mood ? 'idle' : prev));
        setBuddyMessage((prev) => (prev === message ? null : prev));
      }, duration);
    }
  }, []);

  // Easter egg #1: typing "orca" anywhere on New Tab page parades all buddies across tab bar
  const triggerParade = useCallback(() => {
    if (paradeActive) return;
    setParadeActive(true);
    reactBuddy('happy', 'Everyone, parade across the tab bar!', 3400);
    window.setTimeout(() => setParadeActive(false), 5400);
  }, [paradeActive, reactBuddy]);

  // Easter egg #2: scrolling to the very bottom makes Pod dive off-screen with a splash
  const triggerDive = useCallback(() => {
    if (isDiving) return;
    setIsDiving(true);
    window.setTimeout(() => {
      setIsDiving(false);
    }, 2200);
  }, [isDiving]);

  // Easter egg #3: squeezing the window very narrow for a few seconds makes Pod flop with a tiny message
  useEffect(() => {
    if (windowMode === 'minimized' || windowMode === 'closed') return;
    if (orcaSize.width <= 415) {
      if (squeezeDismissedRef.current || isFlopped) return;
      const timer = window.setTimeout(() => {
        setIsFlopped(true);
        setBuddyMessage(BUDDIES.pod.lines.flop);
      }, 2600);
      return () => window.clearTimeout(timer);
    } else {
      squeezeDismissedRef.current = false;
      if (isFlopped) {
        setIsFlopped(false);
        setBuddyMessage((m) => (m === BUDDIES.pod.lines.flop ? null : m));
      }
    }
  }, [orcaSize.width, windowMode, isFlopped]);

  // Global keyboard listener (Escape closes menus; typing "orca" on New Tab triggers parade; Cmd/Ctrl+Shift+T restores tab)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenPopover(null);
        setSettingsOpen(false);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        setState((prev) => {
          if (prev.closedTabs.length === 0) return prev;
          const [restored, ...rest] = prev.closedTabs;
          return {
            ...prev,
            tabs: [...prev.tabs, restored],
            activeTabId: restored.id,
            closedTabs: rest,
          };
        });
        return;
      }

      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        omniboxInputRef.current?.focus();
        omniboxInputRef.current?.select();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        const fresh = createNewTab();
        setState((prev) => ({ ...prev, tabs: [...prev.tabs, fresh], activeTabId: fresh.id }));
        return;
      }

      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'w') {
        e.preventDefault();
        window.orcaDesktop?.closeTab(activeTab.id);
        window.OrcaAndroid?.closeTab(activeTab.id);
        setState((prev) => {
          const currentIndex = prev.tabs.findIndex((tab) => tab.id === prev.activeTabId);
          if (currentIndex < 0) return prev;
          const removed = prev.tabs[currentIndex];
          const remaining = prev.tabs.filter((tab) => tab.id !== removed.id);
          const nextTabs = remaining.length ? remaining : [createNewTab()];
          const nextActive = remaining.length
            ? nextTabs[Math.min(currentIndex, nextTabs.length - 1)].id
            : nextTabs[0].id;
          return {
            ...prev,
            tabs: nextTabs,
            activeTabId: nextActive,
            closedTabs: removed.kind === 'newtab' ? prev.closedTabs : [removed, ...prev.closedTabs].slice(0, 12),
          };
        });
        return;
      }

      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('orca:reload-tab', { detail: { tabId: activeTab.id } }));
        return;
      }

      const tag = (e.target as HTMLElement | null)?.tagName;
      if (
        activeTab.kind === 'newtab' &&
        !offline &&
        !settingsOpen &&
        tag !== 'INPUT' &&
        tag !== 'TEXTAREA' &&
        e.key.length === 1 &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey
      ) {
        keyBufferRef.current = (keyBufferRef.current + e.key.toLowerCase()).slice(-8);
        if (keyBufferRef.current.endsWith('orca')) {
          keyBufferRef.current = '';
          triggerParade();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab.id, activeTab.kind, offline, settingsOpen, triggerParade]);

  // Close popovers on outside click
  useEffect(() => {
    if (!openPopover) return;
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-popover-root]')) return;
      setOpenPopover(null);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [openPopover]);

  // Drag-resize handlers (left, right, bottom, corner)
  const startResize = (edge: 'left' | 'right' | 'bottom' | 'corner', e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (windowMode === 'maximized') setWindowMode('normal');
    setIsDraggingResize(true);
    const startX = e.clientX;
    const startY = e.clientY;
    const startW = effectiveWinW;
    const startH = effectiveWinH;

    const onMove = (mv: PointerEvent) => {
      const dx = mv.clientX - startX;
      const dy = mv.clientY - startY;
      if (edge === 'right' || edge === 'corner') {
        const nextW = Math.max(360, Math.min(maxWinW, startW + dx * 2));
        setCustomWidth(Math.round(nextW));
      } else if (edge === 'left') {
        const nextW = Math.max(360, Math.min(maxWinW, startW - dx * 2));
        setCustomWidth(Math.round(nextW));
      }
      if (edge === 'bottom' || edge === 'corner') {
        const nextH = Math.max(420, Math.min(maxWinH, startH + dy));
        setCustomHeight(Math.round(nextH));
      }
    };

    const onUp = () => {
      setIsDraggingResize(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const applyWidthPreset = useCallback((preset: 'wide' | 'split' | 'phone' | 'narrow') => {
    setWindowMode('normal');
    if (preset === 'wide') {
      setCustomWidth(null);
      setCustomHeight(null);
    } else if (preset === 'split') {
      setCustomWidth(Math.min(720, Math.max(580, Math.round(stageSize.width * 0.56))));
    } else if (preset === 'narrow') {
      setCustomWidth(440);
    } else {
      setCustomWidth(360);
    }
  }, [stageSize.width]);

  // Tab & Navigation actions
  const handleAddTab = useCallback(() => {
    const t = createNewTab();
    setState((prev) => ({
      ...prev,
      tabs: [...prev.tabs, t],
      activeTabId: t.id,
    }));
    setOpenPopover(null);
  }, []);

  const handleCloseTab = useCallback(
    (tabId: string, e?: React.MouseEvent) => {
      e?.stopPropagation();
      const target = state.tabs.find((t) => t.id === tabId);
      window.orcaDesktop?.closeTab(tabId);
      window.OrcaAndroid?.closeTab(tabId);
      setState((prev) => {
        const idx = prev.tabs.findIndex((t) => t.id === tabId);
        if (idx === -1) return prev;
        const removed = prev.tabs[idx];
        const remaining = prev.tabs.filter((t) => t.id !== tabId);
        const nextClosed =
          removed.kind === 'newtab'
            ? prev.closedTabs
            : [removed, ...prev.closedTabs].slice(0, 12);
        if (remaining.length === 0) {
          const fresh = createNewTab();
          return {
            ...prev,
            tabs: [fresh],
            activeTabId: fresh.id,
            closedTabs: nextClosed,
          };
        }
        const nextActive =
          prev.activeTabId === tabId
            ? remaining[Math.min(idx, remaining.length - 1)].id
            : prev.activeTabId;
        return {
          ...prev,
          tabs: remaining,
          activeTabId: nextActive,
          closedTabs: nextClosed,
        };
      });
      if (target && target.kind !== 'newtab') {
        showToast(`Closed "${target.title}"`, target.id);
      }
    },
    [showToast, state.tabs]
  );

  const handleRestoreClosedTab = useCallback((tabId: string) => {
    setState((prev) => {
      const target = prev.closedTabs.find((t) => t.id === tabId);
      if (!target) return prev;
      return {
        ...prev,
        tabs: [...prev.tabs, target],
        activeTabId: target.id,
        closedTabs: prev.closedTabs.filter((t) => t.id !== tabId),
      };
    });
    setToast(null);
  }, []);

  const handleNavigate = useCallback(
    (rawInput: string) => {
      const input = rawInput.trim();
      if (!input) return;
      setOpenPopover(null);

      let entry: HistoryEntry;
      if (input.toLowerCase() === 'orca://newtab') {
        entry = {
          url: 'orca://newtab',
          title: 'New Tab',
          domain: 'orca://newtab',
          kind: 'newtab',
          favicon: 'orca',
        };
      } else if (input.toLowerCase() === 'orca://offline') {
        entry = {
          url: 'orca://offline',
          title: 'Echo — Offline',
          domain: 'orca://offline',
          kind: 'offline',
          favicon: 'offline',
        };
      } else if (input.toLowerCase() === 'orca://aspect') {
        entry = {
          url: 'orca://aspect',
          title: 'Aspect — Puzzle',
          domain: 'orca://aspect',
          kind: 'aspect',
          favicon: 'aspect',
        };
      } else if (isProbablyUrl(input)) {
        const url =
          input.startsWith('http://') || input.startsWith('https://')
            ? state.httpsOnly
              ? input.replace(/^http:\/\//i, 'https://')
              : input
            : `https://${input}`;
        const domain = extractDomain(url);
        entry = {
          url,
          title: prettyTitleFromUrl(url),
          domain,
          kind: 'site',
          favicon: inferFaviconFromDomain(domain),
        };
      } else {
        const eng = SEARCH_ENGINES[state.searchEngine];
        entry = {
          url: `https://${eng.domain}/search?q=${encodeURIComponent(input)}`,
          title: `${input} — ${eng.short}`,
          domain: eng.domain,
          kind: 'search',
          favicon: 'search',
          searchQuery: input,
          searchEngine: state.searchEngine,
        };
      }

      setState((prev) => ({
        ...prev,
        tabs: prev.tabs.map((t) => {
          if (t.id !== prev.activeTabId) return t;
          const nextHist = [...t.history.slice(0, t.historyIndex + 1), entry];
          return {
            ...t,
            ...entry,
            status: 'awake',
            memorySavedMb: undefined,
            blockedCount: entry.kind === 'newtab' ? 0 : Math.max(t.blockedCount, 2),
            history: nextHist,
            historyIndex: nextHist.length - 1,
          };
        }),
      }));
    },
    [state.httpsOnly, state.searchEngine]
  );

  const handleBrowserNavigation = useCallback((tabId: string, url: string, title?: string, canGoBack?: boolean) => {
    const domain = extractDomain(url);
    const nextTitle = title?.trim() || prettyTitleFromUrl(url);
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        if (tab.url === url) {
          const current = tab.history[tab.historyIndex];
          const nextHistory = [...tab.history];
          if (current) nextHistory[tab.historyIndex] = { ...current, url, title: nextTitle, domain };
          return { ...tab, url, title: nextTitle, domain, history: nextHistory };
        }
        const priorIndex = tab.history
          .slice(0, tab.historyIndex)
          .map((entry) => entry.url)
          .lastIndexOf(url);
        const forwardOffset = tab.history
          .slice(tab.historyIndex + 1)
          .findIndex((entry) => entry.url === url);
        if (priorIndex >= 0) {
          const index = priorIndex;
          const history = [...tab.history];
          history[index] = { ...history[index], title: nextTitle, domain };
          return { ...tab, ...history[index], history, historyIndex: index, status: 'awake' };
        }
        if (forwardOffset >= 0) {
          const index = tab.historyIndex + 1 + forwardOffset;
          const history = [...tab.history];
          history[index] = { ...history[index], title: nextTitle, domain };
          return { ...tab, ...history[index], history, historyIndex: index, status: 'awake' };
        }
        const entry: HistoryEntry = {
          url,
          title: nextTitle,
          domain,
          kind: 'site',
          favicon: inferFaviconFromDomain(domain),
        };
        // A URL change with no native back entry is usually a redirect or
        // location.replace() of the current document, so replace rather than
        // inventing an extra step in Orca's history.
        if (canGoBack === false && tab.history[tab.historyIndex]) {
          const history = [...tab.history];
          history[tab.historyIndex] = entry;
          return {
            ...tab,
            ...entry,
            status: 'awake',
            memorySavedMb: undefined,
            history,
          };
        }
        const nextHistory = [...tab.history.slice(0, tab.historyIndex + 1), entry];
        return {
          ...tab,
          ...entry,
          status: 'awake',
          memorySavedMb: undefined,
          history: nextHistory,
          historyIndex: nextHistory.length - 1,
        };
      }),
    }));
  }, []);

  const handleBrowserTitle = useCallback((tabId: string, title: string) => {
    if (!title.trim()) return;
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((tab) => {
        if (tab.id !== tabId) return tab;
        const history = [...tab.history];
        if (history[tab.historyIndex]) history[tab.historyIndex] = { ...history[tab.historyIndex], title };
        return { ...tab, title, history };
      }),
    }));
  }, []);

  useEffect(() => {
    const onAndroidSystemBack = () => {
      if ((activeTab.kind === 'site' || activeTab.kind === 'search') && activeTab.historyIndex > 0) {
        window.dispatchEvent(new CustomEvent('orca:history', {
          detail: { tabId: activeTab.id, direction: 'back' },
        }));
      } else if (activeTab.kind !== 'newtab') {
        handleNavigate('orca://newtab');
      }
    };
    window.addEventListener('orca:android-system-back', onAndroidSystemBack);
    return () => window.removeEventListener('orca:android-system-back', onAndroidSystemBack);
  }, [activeTab.id, activeTab.kind, activeTab.historyIndex, handleNavigate]);

  useEffect(() => {
    const onHistoryFallback = (event: Event) => {
      const detail = (event as CustomEvent<{ tabId?: string; direction?: 'back' | 'forward' }>).detail;
      if (!detail?.tabId || !detail.direction) return;
      setState((prev) => ({
        ...prev,
        tabs: prev.tabs.map((tab) => {
          if (tab.id !== detail.tabId) return tab;
          const nextIndex = detail.direction === 'back'
            ? Math.max(0, tab.historyIndex - 1)
            : Math.min(tab.history.length - 1, tab.historyIndex + 1);
          if (nextIndex === tab.historyIndex) return tab;
          return { ...tab, ...tab.history[nextIndex], historyIndex: nextIndex, status: 'awake' };
        }),
      }));
    };
    window.addEventListener('orca:history-fallback', onHistoryFallback);
    return () => window.removeEventListener('orca:history-fallback', onHistoryFallback);
  }, []);

  const handleBack = () => {
    if (activeTab.kind === 'site' || activeTab.kind === 'search') {
      window.dispatchEvent(new CustomEvent('orca:history', { detail: { tabId: activeTab.id, direction: 'back' } }));
      return;
    }
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((t) => {
        if (t.id !== prev.activeTabId || t.historyIndex <= 0) return t;
        const idx = t.historyIndex - 1;
        const e = t.history[idx];
        return { ...t, ...e, status: 'awake', historyIndex: idx };
      }),
    }));
  };

  const handleForward = () => {
    if (activeTab.kind === 'site' || activeTab.kind === 'search') {
      window.dispatchEvent(new CustomEvent('orca:history', { detail: { tabId: activeTab.id, direction: 'forward' } }));
      return;
    }
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((t) => {
        if (t.id !== prev.activeTabId || t.historyIndex >= t.history.length - 1) return t;
        const idx = t.historyIndex + 1;
        const e = t.history[idx];
        return { ...t, ...e, status: 'awake', historyIndex: idx };
      }),
    }));
  };

  const handleReloadTab = useCallback(
    (tabId: string) => {
      setReloading(true);
      window.dispatchEvent(new CustomEvent('orca:reload-tab', { detail: { tabId } }));
      window.setTimeout(() => setReloading(false), 450);
      setState((prev) => ({
        ...prev,
        tabs: prev.tabs.map((t) =>
          t.id === tabId ? { ...t, status: 'awake', memorySavedMb: undefined } : t
        ),
      }));
      reactBuddy('happy', 'Fresh and reloaded!', 2100);
    },
    [reactBuddy]
  );

  const handleToggleTabSleep = (tabId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const target = state.tabs.find((tab) => tab.id === tabId);
    if (target && target.status !== 'asleep') {
      // Destroy the native page surface; the URL and React history remain saved.
      window.orcaDesktop?.closeTab(tabId);
      window.OrcaAndroid?.closeTab(tabId);
    }
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((t) => {
        if (t.id !== tabId) return t;
        if (t.status === 'asleep') {
          return { ...t, status: 'awake', memorySavedMb: undefined };
        }
        return { ...t, status: 'asleep', memorySavedMb: undefined };
      }),
    }));
  };

  const handleSleepInactiveNow = () => {
    const toSleep = state.tabs.filter(
      (t) => t.id !== state.activeTabId && t.kind !== 'newtab' && t.status !== 'asleep'
    );
    const count = toSleep.length;
    toSleep.forEach((tab) => {
      window.orcaDesktop?.closeTab(tab.id);
      window.OrcaAndroid?.closeTab(tab.id);
    });
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((t) => {
        if (t.id === prev.activeTabId || t.kind === 'newtab' || t.status === 'asleep') return t;
        return { ...t, status: 'asleep', memorySavedMb: undefined };
      }),
    }));
    showToast(
      count > 0
        ? `Put ${count} background ${count === 1 ? 'tab' : 'tabs'} to sleep`
        : 'Background tabs are already sleeping'
    );
  };

  const handleReorderTab = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    setState((prev) => {
      const fromIdx = prev.tabs.findIndex((t) => t.id === fromId);
      const toIdx = prev.tabs.findIndex((t) => t.id === toId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const copy = [...prev.tabs];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return { ...prev, tabs: copy };
    });
  };

  // Buddy & Theme actions
  const handleSelectBuddy = (id: BuddyId) => {
    const meta = BUDDIES[id];
    setState((prev) => ({
      ...prev,
      buddy: id,
      palette: prev.syncThemeWithBuddy ? meta.palette : prev.palette,
    }));
    setIsFlopped(false);
    reactBuddy('happy', meta.lines.greeting, 2600);
  };

  const handleToggleSyncTheme = (next: boolean) => {
    setState((prev) => ({
      ...prev,
      syncThemeWithBuddy: next,
      palette: next ? BUDDIES[prev.buddy].palette : prev.palette,
    }));
  };

  const handleManualPalette = (palette: ThemePaletteId) => {
    setState((prev) => ({
      ...prev,
      palette,
      syncThemeWithBuddy: palette === BUDDIES[prev.buddy].palette,
    }));
  };

  const handlePetBuddy = () => {
    if (isFlopped) {
      setIsFlopped(false);
      squeezeDismissedRef.current = true;
      reactBuddy('happy', 'Phew, back upright!', 2200);
      return;
    }
    const meta = BUDDIES[state.buddy];
    const line = meta.lines.pet[petCounterRef.current % meta.lines.pet.length];
    petCounterRef.current += 1;
    reactBuddy('happy', line, 2400);
  };

  // Prototype Simulation Events
  const handleSimulateDownload = useCallback(() => {
    const sample = SAMPLE_DOWNLOAD_FILES[downloadCounterRef.current % SAMPLE_DOWNLOAD_FILES.length];
    downloadCounterRef.current += 1;
    const id = `dl-${Date.now()}`;
    const item: DownloadItem = {
      id,
      filename: sample.filename,
      size: sample.size,
      progress: 12,
      status: 'downloading',
      timeLabel: 'Just now',
    };
    setDownloads((prev) => [item, ...prev].slice(0, 8));
    reactBuddy('download', BUDDIES[state.buddy].lines.download, 3200);

    const steps = [38, 68, 92, 100];
    steps.forEach((pct, i) => {
      window.setTimeout(() => {
        setDownloads((prev) =>
          prev.map((d) =>
            d.id === id
              ? { ...d, progress: pct, status: pct >= 100 ? 'done' : 'downloading' }
              : d
          )
        );
      }, (i + 1) * 280);
    });
  }, [reactBuddy, state.buddy]);

  const currentDomain = activeTab.domain || 'orca://newtab';
  const siteShieldEnabled = !state.siteShieldDisabled[currentDomain];

  const handleSimulateAdBlocked = useCallback(() => {
    if (!siteShieldEnabled) {
      reactBuddy('idle', BUDDIES[state.buddy].lines.shieldOff, 2400);
      showToast(`Orca Shield is paused on ${currentDomain}`);
      return;
    }
    const nextTotal = totalBlockedRef.current + 1;
    totalBlockedRef.current = nextTotal;
    setState((prev) => ({
      ...prev,
      totalAdsBlocked: prev.totalAdsBlocked + 1,
      tabs: prev.tabs.map((t) =>
        t.id === prev.activeTabId ? { ...t, blockedCount: t.blockedCount + 1 } : t
      ),
    }));
    setShieldPulseKey((k) => k + 1);

    if (nextTotal % 100 === 0) {
      setConfettiMilestone(nextTotal);
      reactBuddy('celebrate', `${nextTotal} demo events recorded. Filtering is still pending.`, 4000);
      window.setTimeout(() => setConfettiMilestone(null), 2600);
    } else {
      reactBuddy('happy', 'Demo event recorded. The filtering engine is not active yet.', 2200);
    }
  }, [currentDomain, reactBuddy, showToast, siteShieldEnabled, state.buddy]);

  const handleToggleOffline = useCallback(() => {
    const next = !offline;
    setOffline(next);
    if (next) {
      reactBuddy('offline', BUDDIES[state.buddy].lines.offline, 3800);
    } else {
      reactBuddy('happy', 'Back online! Calm seas.', 2400);
    }
  }, [offline, reactBuddy, state.buddy]);

  const handleUpdateEchoHighScore = useCallback((score: number) => {
    setState((p) => (score > p.echoHighScore ? { ...p, echoHighScore: score } : p));
  }, []);

  const handleOpenStuckTab = () => {
    setOffline(false);
    const existingStuck = state.tabs.find((t) => t.status === 'stuck');
    if (existingStuck) {
      setState((prev) => ({ ...prev, activeTabId: existingStuck.id }));
      return;
    }
    // Mark current non-newtab or create/focus Archive stuck tab
    const archiveTab = state.tabs.find((t) => t.id === 'tab-stuck');
    if (archiveTab) {
      setState((prev) => ({
        ...prev,
        activeTabId: archiveTab.id,
        tabs: prev.tabs.map((t) => (t.id === archiveTab.id ? { ...t, status: 'stuck' } : t)),
      }));
    } else {
      const stuckTab: BrowserTab = {
        id: `tab-stuck-${Date.now()}`,
        title: 'Wayback Snapshot — Archive',
        url: 'https://archive.org/details/ocean-atlas',
        domain: 'archive.org',
        favicon: 'archive',
        kind: 'site',
        status: 'stuck',
        blockedCount: 5,
        history: [
          {
            url: 'https://archive.org/details/ocean-atlas',
            title: 'Wayback Snapshot — Archive',
            domain: 'archive.org',
            kind: 'site',
            favicon: 'archive',
          },
        ],
        historyIndex: 0,
      };
      setState((prev) => ({
        ...prev,
        tabs: [...prev.tabs, stuckTab],
        activeTabId: stuckTab.id,
      }));
    }
  };

  const handleLaunchAspect = useCallback(() => {
    setOffline(false);
    setState((prev) => {
      const existing = prev.tabs.find((t) => t.kind === 'aspect');
      if (existing) {
        return { ...prev, aspectUnlocked: true, activeTabId: existing.id };
      }
      const entry: HistoryEntry = {
        url: 'orca://aspect',
        title: 'Aspect — Hidden Game',
        domain: 'orca://aspect',
        kind: 'aspect',
        favicon: 'aspect',
      };
      const newTab: BrowserTab = {
        id: `tab-aspect-${Date.now()}`,
        ...entry,
        status: 'awake',
        blockedCount: 0,
        history: [entry],
        historyIndex: 0,
      };
      return {
        ...prev,
        aspectUnlocked: true,
        tabs: [...prev.tabs, newTab],
        activeTabId: newTab.id,
      };
    });
    reactBuddy('celebrate', 'Secret game unlocked: Aspect!', 3500);
  }, [reactBuddy]);

  // Shortcuts
  const handleSaveShortcut = (item: ShortcutItem, isNew: boolean) => {
    setState((prev) => ({
      ...prev,
      shortcuts: isNew
        ? [...prev.shortcuts, item].slice(0, 8)
        : prev.shortcuts.map((s) => (s.id === item.id ? item : s)),
    }));
  };

  const handleDeleteShortcut = (id: string) => {
    setState((prev) => ({
      ...prev,
      shortcuts: prev.shortcuts.filter((s) => s.id !== id),
    }));
  };

  // Sync Export / Import (no account)
  const handleExportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orca-browser-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported orca-browser-backup.json');
  };

  const handleImportData = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<OrcaPersistedState>;
        if (!Array.isArray(parsed.tabs) || parsed.tabs.length === 0) {
          showToast('Invalid backup file (no tabs found)');
          return;
        }
        const defaults = createDefaultState();
        setState({
          ...defaults,
          ...parsed,
          tabs: parsed.tabs,
          activeTabId: parsed.tabs.some((t) => t.id === parsed.activeTabId)
            ? (parsed.activeTabId as string)
            : parsed.tabs[0].id,
        });
        showToast(`Restored ${parsed.tabs.length} tabs & preferences`);
      } catch {
        showToast('Could not read JSON backup file');
      }
    };
    reader.readAsText(file);
  };

  const handleResetDefaults = () => {
    const fresh = createDefaultState();
    setState(fresh);
    setOffline(false);
    setDownloads([]);
    setCustomWidth(null);
    setCustomHeight(null);
    showToast('Workspace reset to defaults');
  };

  const activeDownloadsCount = downloads.filter((d) => d.status === 'downloading').length;
  const canGoBack = activeTab.historyIndex > 0;
  const canGoForward = activeTab.historyIndex < activeTab.history.length - 1;
  const sleepingTabCount = state.tabs.filter((tab) => tab.status === 'asleep').length;

  // Should corner buddy appear? Yes on narrow phone view (always in bottom corner), or on desktop when viewing non-NewTab pages
  const showCornerBuddy =
    isCompact ||
    activeTab.kind !== 'newtab' ||
    offline ||
    activeTab.status === 'stuck';
  const cornerBuddyId: BuddyId = isFlopped ? 'pod' : state.buddy;
  const cornerMood: BuddyMood = isFlopped ? 'flop' : offline && buddyMood === 'idle' ? 'offline' : buddyMood;

  // Render Omnibox pill (shared smoothly between top toolbar & compact bottom bar)
  const renderOmnibox = (openUpward: boolean) => {
    const currentEngine = SEARCH_ENGINES[state.searchEngine];
    return (
      <div
        ref={popoverAreaRef}
        data-popover-root
        className="relative flex min-w-0 flex-1 items-center"
        style={{ maxWidth: isCompact ? '100%' : 660 }}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleNavigate(omniboxValue);
            (document.activeElement as HTMLElement | null)?.blur();
          }}
          className="orca-surface-transition flex h-9 w-full min-w-0 items-center gap-1 rounded-full px-1.5 focus-within:ring-2"
          style={{
            background: 'var(--bg-input)',
            border: '1px solid var(--border-strong)',
            ['--tw-ring-color' as string]: 'var(--accent)',
          }}
        >
          {/* Search engine switcher */}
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
                className={`anim-pop absolute left-0 z-50 w-42 rounded-2xl p-1.5 ${
                  openUpward ? 'bottom-10' : 'top-9'
                }`}
                style={{
                  background: 'var(--bg-elevated)',
                  boxShadow: 'var(--shadow-popover)',
                }}
              >
                {SEARCH_ENGINE_LIST.map((eng) => {
                  const selected = eng.id === state.searchEngine;
                  return (
                    <button
                      key={eng.id}
                      type="button"
                      onClick={() => {
                        setState((p) => ({ ...p, searchEngine: eng.id as SearchEngineId }));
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
                      {selected && (
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ background: 'var(--accent)' }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Address / search input */}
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
              const v = e.target.value;
              setOmniboxValue(v);
              if (activeTab.kind === 'newtab' && v.trim().toLowerCase() === 'orca') {
                triggerParade();
              }
            }}
            placeholder={
              offline
                ? 'Offline — playing Echo'
                : isCompact
                ? `Search or address`
                : `Search ${currentEngine.short} or enter address`
            }
            className="min-w-0 flex-1 bg-transparent px-1 text-xs font-medium outline-none placeholder:text-[var(--text-muted)]"
            style={{ color: 'var(--text-primary)' }}
            aria-label="Address and search bar"
          />

          {/* Shield icon + live blocked count */}
          <button
            key={shieldPulseKey}
            type="button"
            onClick={() => setOpenPopover((p) => (p === 'shield' ? null : 'shield'))}
            className={`flex h-6.5 shrink-0 cursor-pointer items-center gap-1 rounded-full px-2 text-[11px] font-semibold tabular-nums transition hover:bg-[var(--bg-hover)] ${
              shieldPulseKey > 0 ? 'anim-badge-pulse' : ''
            }`}
            style={{
              background:
                openPopover === 'shield'
                  ? 'var(--accent-soft)'
                  : siteShieldEnabled
                  ? 'var(--accent-soft)'
                  : 'transparent',
              color: siteShieldEnabled ? 'var(--accent)' : 'var(--text-muted)',
            }}
            title={`Orca Shield prototype: ${siteShieldEnabled ? state.shieldLevel : 'Paused'} (${state.totalAdsBlocked} demo events)`}
            aria-label={`Orca Shield prototype, ${state.totalAdsBlocked} demo events`}
          >
            <ShieldIcon size={13} active={siteShieldEnabled} />
            <span>{siteShieldEnabled ? state.totalAdsBlocked : 'Off'}</span>
          </button>

          {/* Buddy picker icon */}
          <button
            type="button"
            onClick={() => setOpenPopover((p) => (p === 'buddy' ? null : 'buddy'))}
            className="flex h-6.5 w-6.5 shrink-0 cursor-pointer items-center justify-center rounded-full transition hover:bg-[var(--bg-hover)]"
            style={{
              background: openPopover === 'buddy' ? 'var(--accent-soft)' : 'transparent',
            }}
            title={`Buddy: ${BUDDIES[state.buddy].name} — click to switch`}
            aria-label={`Switch buddy (current: ${BUDDIES[state.buddy].name})`}
          >
            <BuddyAvatar buddy={state.buddy} mood="idle" size={23} animate={false} />
          </button>
        </form>

        {/* Anchored Popovers */}
        {openPopover === 'shield' && (
          <ShieldPopover
            domain={currentDomain}
            isInternalPage={activeTab.url.startsWith('orca://')}
            enabled={siteShieldEnabled}
            onToggleSite={(next) => {
              setState((prev) => ({
                ...prev,
                siteShieldDisabled: {
                  ...prev.siteShieldDisabled,
                  [currentDomain]: !next,
                },
              }));
              reactBuddy(
                next ? 'happy' : 'idle',
                next ? 'Shield active on this site!' : BUDDIES[state.buddy].lines.shieldOff,
                2200
              );
            }}
            level={state.shieldLevel}
            onChangeLevel={(lvl: ShieldLevel) => setState((p) => ({ ...p, shieldLevel: lvl }))}
            totalBlocked={state.totalAdsBlocked}
            pageBlocked={activeTab.blockedCount}
            onSimulateBlock={handleSimulateAdBlocked}
            onClose={() => setOpenPopover(null)}
            openUpward={openUpward}
          />
        )}

        {openPopover === 'buddy' && (
          <BuddyPickerPopover
            activeBuddy={state.buddy}
            onSelectBuddy={handleSelectBuddy}
            syncTheme={state.syncThemeWithBuddy}
            onToggleSyncTheme={handleToggleSyncTheme}
            onClose={() => setOpenPopover(null)}
            openUpward={openUpward}
          />
        )}
      </div>
    );
  };

  // Render single horizontal tab
  const renderHorizontalTab = (tab: BrowserTab) => {
    const active = tab.id === activeTab.id;
    const asleep = tab.status === 'asleep';
    const stuck = tab.status === 'stuck';
    return (
      <div
        key={tab.id}
        draggable
        onDragStart={() => setDragTabId(tab.id)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={() => {
          if (dragTabId) handleReorderTab(dragTabId, tab.id);
          setDragTabId(null);
        }}
        onDragEnd={() => setDragTabId(null)}
        onClick={() => setState((p) => ({ ...p, activeTabId: tab.id }))}
        role="tab"
        aria-selected={active}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setState((p) => ({ ...p, activeTabId: tab.id }));
          }
        }}
        className="group relative flex h-8 shrink-0 snap-start cursor-pointer items-center gap-1.5 rounded-[10px] px-2.5 text-xs transition-all duration-150 select-none"
        style={{
          width: isCompact ? 132 : 168,
          background: active ? 'var(--bg-surface)' : 'transparent',
          color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
          border: active ? '1px solid var(--border-strong)' : '1px solid transparent',
          opacity: asleep ? (active ? 0.85 : 0.56) : 1,
        }}
        title={`${tab.title}${asleep ? ' (Asleep · page unloaded)' : stuck ? ' (Stuck)' : ''}`}
      >
        <span className="shrink-0 flex items-center">
          <FaviconIcon name={tab.favicon} size={14} />
        </span>
        <span className="min-w-0 flex-1 truncate font-medium text-[11.5px]">
          {tab.title}
        </span>
        {asleep && (
          <span className="shrink-0" style={{ color: 'var(--warm)' }} title="Tab asleep">
            <ZzzIcon size={13} />
          </span>
        )}
        {stuck && (
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ background: 'var(--warm)' }}
            title="Tab stuck"
          />
        )}
        <button
          type="button"
          onClick={(e) => handleCloseTab(tab.id, e)}
          className="flex h-4.5 w-4.5 shrink-0 cursor-pointer items-center justify-center rounded-md opacity-65 transition hover:bg-[var(--bg-hover)] hover:opacity-100"
          style={{ color: 'var(--text-secondary)' }}
          aria-label={`Close ${tab.title}`}
        >
          <CloseIcon size={10} />
        </button>
      </div>
    );
  };

  return (
    <div
      className="orca-root flex h-full w-full flex-col overflow-hidden"
      data-palette={state.palette}
      data-mode={state.colorMode}
    >
      {/* Main Desktop Stage */}
      <div
        ref={stageRef}
        className="relative flex flex-1 min-h-0 w-full items-center justify-center overflow-hidden"
        style={{
          padding: windowMode === 'maximized' || isMobileStage ? 0 : '10px 14px 6px',
        }}
      >
        {/* Minimized State */}
        {windowMode === 'minimized' && (
          <button
            type="button"
            onClick={() => setWindowMode('normal')}
            className="anim-pop flex cursor-pointer items-center gap-3 rounded-2xl px-5 py-3.5 transition hover:scale-[1.02]"
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-strong)',
              boxShadow: 'var(--shadow-window)',
            }}
          >
            <BuddyAvatar buddy={state.buddy} mood="idle" size={42} />
            <div className="text-left">
              <div className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                Orca Browser (minimized)
              </div>
              <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {state.tabs.length} tabs safely waiting · Click to restore
              </div>
            </div>
          </button>
        )}

        {/* Closed State ("Never loses your tabs") */}
        {windowMode === 'closed' && (
          <div
            className="anim-pop flex max-w-xs flex-col items-center rounded-2xl p-6 text-center"
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-strong)',
              boxShadow: 'var(--shadow-window)',
            }}
          >
            <BuddyAvatar buddy={state.buddy} mood="happy" size={72} />
            <h2 className="font-display mt-2 text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
              All {state.tabs.length} tabs saved locally
            </h2>
            <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Orca never loses your tabs. Reopen anytime to pick up right where you left off.
            </p>
            <button
              type="button"
              onClick={() => setWindowMode('normal')}
              className="mt-4 cursor-pointer rounded-full px-5 py-2 text-xs font-semibold transition hover:brightness-110"
              style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
            >
              Reopen Orca Browser
            </button>
          </div>
        )}

        {/* Active Orca Browser Window */}
        {(windowMode === 'normal' || windowMode === 'maximized') && (
          <div
            ref={windowRef}
            className="relative flex flex-col overflow-visible"
            style={{
              width: effectiveWinW,
              height: effectiveWinH,
              maxWidth: '100%',
              maxHeight: '100%',
              borderRadius: windowMode === 'maximized' || isMobileStage ? 0 : 16,
              background: 'var(--bg-chrome)',
              boxShadow: windowMode === 'maximized' || isMobileStage ? 'none' : 'var(--shadow-window)',
              transition: isDraggingResize
                ? 'background-color 200ms ease'
                : 'width 240ms cubic-bezier(0.22, 1, 0.36, 1), height 240ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 200ms ease, background-color 220ms ease',
            }}
          >
            {/* Inner clipped chrome shell */}
            <div
              className="relative flex h-full w-full flex-col overflow-hidden"
              style={{
                borderRadius: windowMode === 'maximized' || isMobileStage ? 0 : 16,
              }}
            >
              {/* Easter egg: Buddy Parade across the tab bar */}
              <BuddyParade active={paradeActive} />

              {/* 100 Ads Blocked mini celebration confetti */}
              <ConfettiOverlay active={confettiMilestone !== null} milestone={confettiMilestone ?? 100} />

              {/* 1. SLIM TOP WINDOW BAR */}
              <header
                className="relative flex h-9 shrink-0 items-center justify-between gap-2 px-3 select-none"
                style={{ borderBottom: '1px solid var(--border-subtle)' }}
              >
                {/* Brand wordmark + small orca logo */}
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      const nt = state.tabs.find((t) => t.kind === 'newtab');
                      if (nt) setState((p) => ({ ...p, activeTabId: nt.id }));
                      else handleAddTab();
                    }}
                    className="flex cursor-pointer items-center gap-1.5 rounded-lg px-1 py-0.5 transition hover:bg-[var(--bg-hover)]"
                    title="Orca Browser — Calm & AI-free"
                  >
                    <OrcaLogo size={19} className="shrink-0 text-[var(--text-primary)]" />
                    <span
                      className="font-display text-[13.5px] font-semibold tracking-tight"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Orca
                    </span>
                  </button>

                  {!isCompact && (
                    <button
                      type="button"
                      onClick={() => {
                        setSettingsSection('tabs');
                        setSettingsOpen(true);
                      }}
                      className="flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium transition hover:bg-[var(--bg-hover)]"
                      style={{ color: 'var(--text-muted)' }}
                      title="Change tab layout mode (Auto / Horizontal / Vertical)"
                    >
                      {resolvedTabLayout === 'vertical' ? (
                        <LayoutVerticalIcon size={11} />
                      ) : (
                        <LayoutHorizontalIcon size={11} />
                      )}
                      <span className="capitalize">
                        {state.tabLayout === 'auto'
                          ? `Auto · ${resolvedTabLayout}`
                          : state.tabLayout}
                      </span>
                    </button>
                  )}

                  {offline && (
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                      style={{ background: 'var(--warm-soft)', color: 'var(--warm)' }}
                      title="Offline mode active"
                    >
                      <WifiOffIcon size={10} />
                      {!isCompact && <span>Offline</span>}
                    </span>
                  )}
                </div>

                {/* Right side: compact utility icons (when < 540px) + window controls */}
                <div className="flex shrink-0 items-center gap-0.5">
                  {isCompact && (
                    <div data-popover-root className="mr-1 flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          setState((p) => ({
                            ...p,
                            colorMode: p.colorMode === 'dark' ? 'light' : 'dark',
                          }))
                        }
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition hover:bg-[var(--bg-hover)]"
                        style={{ color: 'var(--text-secondary)' }}
                        title="Toggle light/dark theme"
                        aria-label="Toggle theme"
                      >
                        {state.colorMode === 'dark' ? <SunIcon size={14} /> : <MoonIcon size={14} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => setOpenPopover((p) => (p === 'downloads' ? null : 'downloads'))}
                        className="relative flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition hover:bg-[var(--bg-hover)]"
                        style={{ color: 'var(--text-secondary)' }}
                        title="Downloads"
                        aria-label="Downloads"
                      >
                        <DownloadIcon size={14} />
                        {activeDownloadsCount > 0 && (
                          <span
                            className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full"
                            style={{ background: 'var(--accent)' }}
                          />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSettingsOpen(true)}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition hover:bg-[var(--bg-hover)]"
                        style={{ color: 'var(--text-secondary)' }}
                        title="Settings"
                        aria-label="Open settings"
                      >
                        <SettingsIcon size={14} />
                      </button>

                      {openPopover === 'downloads' && (
                        <div className="absolute top-0 right-2.5 z-50">
                          <DownloadsPopover
                            downloads={downloads}
                            onSimulateDownload={handleSimulateDownload}
                            onClearDownloads={() => setDownloads([])}
                            onClose={() => setOpenPopover(null)}
                          />
                        </div>
                      )}
                      <div
                        className="mx-1 h-3.5 w-px"
                        style={{ background: 'var(--border-subtle)' }}
                      />
                    </div>
                  )}

                  {/* Window controls: Minimize, Maximize/Restore, Close */}
                  <button
                    type="button"
                    onClick={() => setWindowMode('minimized')}
                    className="flex h-6.5 w-7 cursor-pointer items-center justify-center rounded-md transition hover:bg-[var(--bg-hover)]"
                    style={{ color: 'var(--text-secondary)' }}
                    title="Minimize window"
                    aria-label="Minimize window"
                  >
                    <MinusIcon size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (windowMode === 'maximized') {
                        setWindowMode('normal');
                      } else {
                        setCustomWidth(null);
                        setCustomHeight(null);
                        setWindowMode('maximized');
                      }
                    }}
                    className="flex h-6.5 w-7 cursor-pointer items-center justify-center rounded-md transition hover:bg-[var(--bg-hover)]"
                    style={{ color: 'var(--text-secondary)' }}
                    title={windowMode === 'maximized' ? 'Restore window' : 'Maximize window'}
                    aria-label={windowMode === 'maximized' ? 'Restore window' : 'Maximize window'}
                  >
                    {windowMode === 'maximized' ? <RestoreIcon size={11} /> : <MaximizeIcon size={11} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setWindowMode('closed')}
                    className="flex h-6.5 w-7 cursor-pointer items-center justify-center rounded-md transition hover:bg-[#ef7b88]/20 hover:text-[#ef7b88]"
                    style={{ color: 'var(--text-secondary)' }}
                    title="Close window (tabs stay saved)"
                    aria-label="Close window"
                  >
                    <CloseIcon size={12} />
                  </button>
                </div>
              </header>

              {/* 2. HORIZONTAL TAB ROW (Shown when narrow/split in Auto mode, or when forced Horizontal) */}
              {resolvedTabLayout === 'horizontal' && (
                <div
                  className="flex h-10 shrink-0 items-center gap-1 px-2"
                  style={{ borderBottom: '1px solid var(--border-subtle)' }}
                  role="tablist"
                  aria-label="Browser tabs"
                >
                  <div className="orca-no-scrollbar tab-strip-mask flex min-w-0 flex-1 snap-x snap-proximity items-center gap-1 overflow-x-auto pr-2">
                    {state.tabs.map((tab) => renderHorizontalTab(tab))}
                  </div>
                  <button
                    type="button"
                    onClick={handleAddTab}
                    className="flex h-7.5 w-7.5 shrink-0 cursor-pointer items-center justify-center rounded-[10px] transition hover:bg-[var(--bg-hover)]"
                    style={{ color: 'var(--text-secondary)' }}
                    title="New Tab"
                    aria-label="New Tab"
                  >
                    <PlusIcon size={15} />
                  </button>
                </div>
              )}

              {/* 3. TOP NAVIGATION TOOLBAR (Desktop & Split-screen; moves to bottom on narrow < 540px) */}
              {!isCompact && (
                <div className="relative flex h-12 shrink-0 items-center justify-between gap-2.5 px-2.5">
                  {/* Left nav controls */}
                  <div className="flex shrink-0 items-center gap-0.5">
                    {resolvedTabLayout === 'vertical' && isWide && (
                      <button
                        type="button"
                        onClick={() => setRailCollapsed((c) => !c)}
                        className="mr-0.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] transition hover:bg-[var(--bg-hover)]"
                        style={{
                          color: railCollapsed ? 'var(--accent)' : 'var(--text-secondary)',
                        }}
                        title={railCollapsed ? 'Expand vertical tab rail' : 'Collapse vertical tab rail'}
                        aria-label={railCollapsed ? 'Expand tab rail' : 'Collapse tab rail'}
                      >
                        <LayoutVerticalIcon size={15} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleBack}
                      disabled={!canGoBack}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] transition hover:bg-[var(--bg-hover)] disabled:cursor-default disabled:opacity-35"
                      style={{ color: 'var(--text-secondary)' }}
                      title="Back"
                      aria-label="Back"
                    >
                      <ArrowLeftIcon size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={handleForward}
                      disabled={!canGoForward}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] transition hover:bg-[var(--bg-hover)] disabled:cursor-default disabled:opacity-35"
                      style={{ color: 'var(--text-secondary)' }}
                      title="Forward"
                      aria-label="Forward"
                    >
                      <ArrowRightIcon size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReloadTab(activeTab.id)}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] transition hover:bg-[var(--bg-hover)]"
                      style={{ color: 'var(--text-secondary)' }}
                      title="Reload page"
                      aria-label="Reload page"
                    >
                      <ReloadIcon
                        size={14}
                        className={reloading ? 'animate-spin' : undefined}
                      />
                    </button>
                  </div>

                  {/* Centered pill omnibox */}
                  {renderOmnibox(false)}

                  {/* Right toolbar actions */}
                  <div data-popover-root className="relative flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => setOpenPopover((p) => (p === 'downloads' ? null : 'downloads'))}
                      className="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] transition hover:bg-[var(--bg-hover)]"
                      style={{
                        color: activeDownloadsCount > 0 ? 'var(--accent)' : 'var(--text-secondary)',
                        background: openPopover === 'downloads' ? 'var(--bg-hover)' : undefined,
                      }}
                      title="Downloads"
                      aria-label="Downloads"
                    >
                      <DownloadIcon size={15} />
                      {activeDownloadsCount > 0 && (
                        <span
                          className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full animate-pulse"
                          style={{ background: 'var(--accent)' }}
                        />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setState((p) => ({
                          ...p,
                          colorMode: p.colorMode === 'dark' ? 'light' : 'dark',
                        }))
                      }
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] transition hover:bg-[var(--bg-hover)]"
                      style={{ color: 'var(--text-secondary)' }}
                      title={state.colorMode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                      aria-label="Toggle light or dark theme"
                    >
                      {state.colorMode === 'dark' ? <SunIcon size={15} /> : <MoonIcon size={15} />}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setOpenPopover(null);
                        setSettingsOpen(true);
                      }}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] transition hover:bg-[var(--bg-hover)]"
                      style={{ color: 'var(--text-secondary)' }}
                      title="Settings"
                      aria-label="Open settings"
                    >
                      <SettingsIcon size={15} />
                    </button>

                    {openPopover === 'downloads' && (
                      <div
                        onMouseDown={(e) => e.stopPropagation()}
                        className="absolute top-0 right-0"
                      >
                        <DownloadsPopover
                          downloads={downloads}
                          onSimulateDownload={handleSimulateDownload}
                          onClearDownloads={() => setDownloads([])}
                          onClose={() => setOpenPopover(null)}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 4. BODY: OPTIONAL VERTICAL TAB RAIL + ROUNDED PAGE VIEWPORT */}
              <div className="flex flex-1 min-h-0 w-full gap-0 overflow-hidden px-1.5 pb-1.5 pt-0.5">
                {resolvedTabLayout === 'vertical' && (
                  <aside
                    className="orca-surface-transition flex h-full shrink-0 flex-col pr-1.5 select-none"
                    style={{ width: verticalRailWidth }}
                    aria-label="Vertical tab rail"
                  >
                    {/* New Tab button */}
                    <button
                      type="button"
                      onClick={handleAddTab}
                      className={`mb-1.5 flex h-8.5 cursor-pointer items-center gap-2 rounded-[11px] text-xs font-medium transition hover:bg-[var(--bg-hover)] ${
                        verticalIconOnly ? 'justify-center px-0' : 'px-2.5'
                      }`}
                      style={{
                        background: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-subtle)',
                      }}
                      title="New Tab"
                      aria-label="New Tab"
                    >
                      <PlusIcon size={14} className="shrink-0 text-[var(--accent)]" />
                      {!verticalIconOnly && <span className="truncate">New Tab</span>}
                    </button>

                    {/* Vertical tab list */}
                    <div
                      className="orca-scroll flex-1 space-y-1 overflow-y-auto pr-0.5"
                      role="tablist"
                    >
                      {state.tabs.map((tab) => {
                        const active = tab.id === activeTab.id;
                        const asleep = tab.status === 'asleep';
                        const stuck = tab.status === 'stuck';
                        return (
                          <div
                            key={tab.id}
                            draggable
                            onDragStart={() => setDragTabId(tab.id)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => {
                              if (dragTabId) handleReorderTab(dragTabId, tab.id);
                              setDragTabId(null);
                            }}
                            onDragEnd={() => setDragTabId(null)}
                            onClick={() => setState((p) => ({ ...p, activeTabId: tab.id }))}
                            role="tab"
                            aria-selected={active}
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setState((p) => ({ ...p, activeTabId: tab.id }));
                              }
                            }}
                            className={`group relative flex h-9 cursor-pointer items-center rounded-[11px] text-xs transition-all duration-150 ${
                              verticalIconOnly ? 'justify-center px-0' : 'gap-2 px-2.5'
                            } ${!active ? 'hover:bg-[var(--bg-hover)]' : ''}`}
                            style={{
                              background: active ? 'var(--bg-active)' : undefined,
                              color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                              border: active
                                ? '1px solid var(--border-strong)'
                                : '1px solid transparent',
                              opacity: asleep ? (active ? 0.85 : 0.56) : 1,
                            }}
                            title={`${tab.title}${
                              asleep
                                ? ' (Asleep · page unloaded)'
                                : stuck
                                ? ' (Stuck — click to reload)'
                                : ''
                            }`}
                          >
                            <span className="relative shrink-0 flex items-center">
                              <FaviconIcon name={tab.favicon} size={15} />
                              {verticalIconOnly && asleep && (
                                <span
                                  className="absolute -top-1 -right-1 h-2 w-2 rounded-full"
                                  style={{ background: 'var(--warm)' }}
                                />
                              )}
                            </span>

                            {!verticalIconOnly && (
                              <>
                                <span className="min-w-0 flex-1 truncate text-[12px] font-medium">
                                  {tab.title}
                                </span>

                                {asleep && (
                                  <span
                                    className="shrink-0 group-hover:hidden"
                                    style={{ color: 'var(--warm)' }}
                                    title="Asleep tab"
                                  >
                                    <ZzzIcon size={13} />
                                  </span>
                                )}

                                {stuck && !asleep && (
                                  <span
                                    className="shrink-0 group-hover:hidden"
                                    style={{ color: 'var(--warm)' }}
                                    title="Tab got stuck"
                                  >
                                    <AlertCircleIcon size={12} />
                                  </span>
                                )}

                                <div className="flex shrink-0 items-center gap-0.5">
                                  {tab.kind !== 'newtab' && !active && (
                                    <button
                                      type="button"
                                      onClick={(e) => handleToggleTabSleep(tab.id, e)}
                                      className="hidden h-5 w-5 cursor-pointer items-center justify-center rounded-md hover:bg-[var(--bg-hover)] group-hover:flex"
                                      style={{ color: 'var(--text-muted)' }}
                                      title={asleep ? 'Wake tab' : 'Put tab to sleep'}
                                      aria-label={asleep ? `Wake ${tab.title}` : `Sleep ${tab.title}`}
                                    >
                                      <ZzzIcon size={11} />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={(e) => handleCloseTab(tab.id, e)}
                                    className={`flex h-5 w-5 cursor-pointer items-center justify-center rounded-md transition hover:bg-[var(--bg-hover)] hover:opacity-100 ${
                                      active ? 'opacity-70' : 'opacity-40 group-hover:opacity-90'
                                    }`}
                                    style={{ color: 'var(--text-secondary)' }}
                                    title="Close tab"
                                    aria-label={`Close ${tab.title}`}
                                  >
                                    <CloseIcon size={10} />
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Subtle bottom tab rail footer */}
                    {!verticalIconOnly && (
                      <div
                        className="mt-1.5 flex items-center justify-between rounded-[11px] px-2.5 py-2 text-[10.5px] tabular-nums"
                        style={{
                          background: 'rgba(0,0,0,0.1)',
                          color: 'var(--text-muted)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <span>{state.tabs.length} tabs saved</span>
                        {sleepingTabCount > 0 && (
                          <span style={{ color: 'var(--accent)' }}>{sleepingTabCount} sleeping</span>
                        )}
                      </div>
                    )}
                  </aside>
                )}

                {/* Framed Inner Page Viewport (Arc-style rounded sheet) */}
                <main
                  ref={pageAreaRef}
                  className="relative flex-1 min-w-0 h-full overflow-hidden rounded-[13px]"
                  style={{
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-page)',
                  }}
                >
                  <TabContent
                    tab={activeTab}
                    offline={offline}
                    onReconnect={() => {
                      setOffline(false);
                      if (activeTab.kind === 'offline') handleNavigate('orca://newtab');
                      reactBuddy('happy', 'Back online! Calm seas.', 2400);
                    }}
                    onReloadTab={handleReloadTab}
                    onWakeTab={(id) =>
                      setState((p) => ({
                        ...p,
                        tabs: p.tabs.map((t) =>
                          t.id === id ? { ...t, status: 'awake', memorySavedMb: undefined } : t
                        ),
                      }))
                    }
                    onNavigate={handleNavigate}
                    buddy={state.buddy}
                    buddyMood={offline && buddyMood === 'idle' ? 'offline' : buddyMood}
                    buddyMessage={buddyMessage}
                    reactionKey={reactionKey}
                    onPetBuddy={handlePetBuddy}
                    onOpenBuddyPicker={() =>
                      setOpenPopover((p) => (p === 'buddy' ? null : 'buddy'))
                    }
                    searchEngine={state.searchEngine}
                    onChangeSearchEngine={(engine) =>
                      setState((p) => ({ ...p, searchEngine: engine }))
                    }
                    shortcuts={state.shortcuts}
                    onSaveShortcut={handleSaveShortcut}
                    onDeleteShortcut={handleDeleteShortcut}
                    wallpaper={state.wallpaper}
                    isCompact={isCompact}
                    isUltrawide={isUltrawide}
                    pageWidth={pageWidth}
                    windowWidth={orcaSize.width}
                    canResizeWindow={canResizeWindow}
                    onRequestResize={(preset) => applyWidthPreset(preset)}
                    onTriggerParade={triggerParade}
                    onTriggerDive={triggerDive}
                    isDiving={isDiving}
                    isFlopped={isFlopped}
                    echoHighScore={state.echoHighScore}
                    onUpdateEchoHighScore={handleUpdateEchoHighScore}
                    onBrowserNavigation={handleBrowserNavigation}
                    onBrowserTitle={handleBrowserTitle}
                  />

                  {/* Corner Buddy Companion (always in bottom corner on narrow phone width, or when browsing other tabs) */}
                  {showCornerBuddy && (
                    <div
                      className={`pointer-events-none absolute right-2.5 z-20 flex items-end gap-1.5 transition-opacity duration-200 ${
                        activeTab.kind === 'aspect' ? 'bottom-12' : 'bottom-2.5'
                      }`}
                      style={{
                        opacity: isDiving && cornerBuddyId === 'pod' ? 0 : 1,
                      }}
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
                        onClick={handlePetBuddy}
                        className="pointer-events-auto cursor-pointer rounded-full transition hover:scale-105 focus:outline-none"
                        title={`${BUDDIES[cornerBuddyId].name} — click to pet`}
                        aria-label={`Corner buddy ${BUDDIES[cornerBuddyId].name}`}
                      >
                        <BuddyAvatar
                          buddy={cornerBuddyId}
                          mood={cornerMood}
                          size={isCompact ? 56 : 62}
                          reactionKey={reactionKey}
                        />
                      </button>
                    </div>
                  )}

                  {/* Subtle inline Undo / status toast */}
                  {toast && (
                    <div className="anim-pop absolute bottom-3 left-3 z-30 flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs"
                      style={{
                        background: 'var(--bg-elevated)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-strong)',
                        boxShadow: 'var(--shadow-popover)',
                      }}
                    >
                      <span className="max-w-[200px] truncate">{toast.text}</span>
                      {toast.undoTabId && (
                        <button
                          type="button"
                          onClick={() => handleRestoreClosedTab(toast.undoTabId!)}
                          className="flex cursor-pointer items-center gap-1 font-semibold hover:underline"
                          style={{ color: 'var(--accent)' }}
                        >
                          <UndoIcon size={12} />
                          <span>Undo</span>
                        </button>
                      )}
                    </div>
                  )}
                </main>
              </div>

              {/* 5. BOTTOM SEARCH BAR (Phone-style narrow layout < 540px) */}
              {isCompact && (
                <div
                  className="relative flex h-13 shrink-0 items-center gap-1.5 px-2.5"
                  style={{ borderTop: '1px solid var(--border-subtle)' }}
                >
                  <button
                    type="button"
                    onClick={canGoBack ? handleBack : () => handleReloadTab(activeTab.id)}
                    className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition hover:bg-[var(--bg-hover)]"
                    style={{ color: 'var(--text-secondary)' }}
                    title={canGoBack ? 'Back' : 'Reload'}
                    aria-label={canGoBack ? 'Back' : 'Reload'}
                  >
                    {canGoBack ? <ArrowLeftIcon size={15} /> : <ReloadIcon size={14} />}
                  </button>
                  {renderOmnibox(true)}
                </div>
              )}

              {/* 6. SLIDE-OVER SETTINGS DRAWER */}
              <SettingsDrawer
                open={settingsOpen}
                onClose={() => setSettingsOpen(false)}
                section={settingsSection}
                onChangeSection={setSettingsSection}
                buddy={state.buddy}
                onSelectBuddy={handleSelectBuddy}
                syncThemeWithBuddy={state.syncThemeWithBuddy}
                onToggleSyncTheme={handleToggleSyncTheme}
                palette={state.palette}
                onManualPalette={handleManualPalette}
                colorMode={state.colorMode}
                onChangeColorMode={(m) => setState((p) => ({ ...p, colorMode: m }))}
                wallpaper={state.wallpaper}
                onChangeWallpaper={(wp) => setState((p) => ({ ...p, wallpaper: wp }))}
                tabLayout={state.tabLayout}
                resolvedTabLayout={resolvedTabLayout}
                windowWidth={orcaSize.width}
                onChangeTabLayout={(mode: TabLayoutMode) =>
                  setState((p) => ({ ...p, tabLayout: mode }))
                }
                autoSleepTabs={state.autoSleepTabs}
                onToggleAutoSleep={(next) => setState((p) => ({ ...p, autoSleepTabs: next }))}
                onSleepInactiveNow={handleSleepInactiveNow}
                closedTabs={state.closedTabs}
                onRestoreClosedTab={handleRestoreClosedTab}
                optInCrashReports={state.optInCrashReports}
                onToggleCrashReports={(next) => setState((p) => ({ ...p, optInCrashReports: next }))}
                httpsOnly={state.httpsOnly}
                onToggleHttpsOnly={(next) => setState((p) => ({ ...p, httpsOnly: next }))}
                blockThirdPartyCookies={state.blockThirdPartyCookies}
                onToggleBlockCookies={(next) =>
                  setState((p) => ({ ...p, blockThirdPartyCookies: next }))
                }
                shieldLevel={state.shieldLevel}
                onChangeShieldLevel={(lvl) => setState((p) => ({ ...p, shieldLevel: lvl }))}
                onClearHistory={() =>
                  setState((p) => ({
                    ...p,
                    closedTabs: [],
                    tabs: p.tabs.map((t) => {
                      const curr = t.history[t.historyIndex] ?? t.history[0];
                      return { ...t, history: [curr], historyIndex: 0 };
                    }),
                  }))
                }
                extensions={state.extensions}
                onToggleExtension={(id) =>
                  setState((p) => ({
                    ...p,
                    extensions: p.extensions.map((ext) =>
                      ext.id === id ? { ...ext, enabled: !ext.enabled } : ext
                    ),
                  }))
                }
                onExportData={handleExportData}
                onImportData={handleImportData}
                onResetDefaults={handleResetDefaults}
                aspectUnlocked={state.aspectUnlocked}
                onUnlockAspect={handleLaunchAspect}
                onLaunchAspect={handleLaunchAspect}
              />
            </div>

            {/* Smooth Drag-Resize Handles (desktop preview) */}
            {canResizeWindow && windowMode === 'normal' && (
              <>
                {/* Right resize handle with subtle visual grip */}
                <div
                  onPointerDown={(e) => startResize('right', e)}
                  className="group absolute top-4 -right-2.5 bottom-4 z-40 flex w-4 cursor-ew-resize items-center justify-center touch-none"
                  title="Drag edge to resize Orca window"
                  aria-label="Resize window width from right edge"
                >
                  <span
                    className="h-9 w-1 rounded-full opacity-35 transition-all group-hover:h-12 group-hover:opacity-95"
                    style={{ background: 'var(--accent)' }}
                  />
                </div>
                {/* Left resize handle */}
                <div
                  onPointerDown={(e) => startResize('left', e)}
                  className="group absolute top-4 bottom-4 -left-2.5 z-40 flex w-4 cursor-ew-resize items-center justify-center touch-none"
                  title="Drag edge to resize Orca window"
                  aria-label="Resize window width from left edge"
                >
                  <span
                    className="h-9 w-1 rounded-full opacity-25 transition-all group-hover:h-12 group-hover:opacity-90"
                    style={{ background: 'var(--accent)' }}
                  />
                </div>
                {/* Bottom resize handle */}
                <div
                  onPointerDown={(e) => startResize('bottom', e)}
                  className="absolute right-6 -bottom-2 left-6 z-40 h-3 cursor-ns-resize touch-none"
                  title="Drag to resize window height"
                  aria-label="Resize window height"
                />
                {/* Corner resize handle */}
                <div
                  onPointerDown={(e) => startResize('corner', e)}
                  className="absolute -right-2 -bottom-2 z-40 h-5 w-5 cursor-nwse-resize touch-none"
                  title="Drag corner to resize window"
                  aria-label="Resize window diagonally"
                />
              </>
            )}
          </div>
        )}
      </div>

      {/* Whisper-quiet slim Prototype Test Dock (outside the browser chrome so Orca stays 100% pure) */}
      <footer className="flex shrink-0 items-center justify-center px-2 pb-2 pt-1">
        <div
          className="orca-no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-full px-2 py-1 text-[11px]"
          style={{
            background: 'var(--bg-chrome)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-soft)',
          }}
        >
          {canResizeWindow && (
            <>
              <span
                className="hidden shrink-0 px-1.5 font-medium tabular-nums sm:inline"
                style={{ color: 'var(--text-muted)' }}
              >
                {Math.round(orcaSize.width)}×{Math.round(orcaSize.height)}
              </span>
              <button
                type="button"
                onClick={() => applyWidthPreset('wide')}
                className="shrink-0 cursor-pointer rounded-full px-2.5 py-0.5 font-medium transition hover:bg-[var(--bg-hover)]"
                style={{
                  background: isWide && customWidth === null ? 'var(--accent-soft)' : undefined,
                  color: isWide && customWidth === null ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                Wide
              </button>
              <button
                type="button"
                onClick={() => applyWidthPreset('split')}
                className="shrink-0 cursor-pointer rounded-full px-2.5 py-0.5 font-medium transition hover:bg-[var(--bg-hover)]"
                style={{
                  background: !isWide && !isCompact ? 'var(--accent-soft)' : undefined,
                  color: !isWide && !isCompact ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                Split
              </button>
              <button
                type="button"
                onClick={() => applyWidthPreset('phone')}
                className="shrink-0 cursor-pointer rounded-full px-2.5 py-0.5 font-medium transition hover:bg-[var(--bg-hover)]"
                style={{
                  background: isCompact ? 'var(--accent-soft)' : undefined,
                  color: isCompact ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                360px
              </button>
              <span
                className="mx-0.5 h-3.5 w-px shrink-0"
                style={{ background: 'var(--border-subtle)' }}
              />
            </>
          )}

          <button
            type="button"
            onClick={handleSimulateDownload}
            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 font-medium transition hover:bg-[var(--bg-hover)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <DownloadIcon size={11} />
            <span>Simulate download</span>
          </button>

          <button
            type="button"
            onClick={handleSimulateAdBlocked}
            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 font-medium transition hover:bg-[var(--bg-hover)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <ShieldIcon size={11} active />
            <span>Simulate ad blocked</span>
          </button>

          <button
            type="button"
            onClick={handleToggleOffline}
            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 font-medium transition hover:bg-[var(--bg-hover)]"
            style={{
              background: offline ? 'var(--warm-soft)' : undefined,
              color: offline ? 'var(--warm)' : 'var(--text-secondary)',
            }}
          >
            <WifiOffIcon size={11} />
            <span>{offline ? 'Offline (Echo)' : 'Offline'}</span>
          </button>

          <button
            type="button"
            onClick={handleOpenStuckTab}
            className="shrink-0 cursor-pointer rounded-full px-2.5 py-0.5 font-medium transition hover:bg-[var(--bg-hover)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            Stuck tab
          </button>
        </div>
      </footer>
    </div>
  );
}

export default App;
