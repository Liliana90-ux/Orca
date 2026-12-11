import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  BUDDIES,
  INTERNAL_PAGES,
  SEARCH_ENGINES,
  STORAGE_KEY,
  createDefaultState,
  createGameTab,
  createInternalTab,
  createNewTab,
  extractDomain,
  inferFaviconFromDomain,
  isProbablyUrl,
  makeBookmark,
  makeHistoryRecord,
  migratePersistedState,
  prettyTitleFromUrl,
  searchUrlFor,
} from '../data/defaults';
import {
  BookmarkItem,
  BrowserTab,
  BuddyId,
  BuddyMood,
  DownloadItem,
  GameId,
  HistoryEntry,
  HistoryRecord,
  InstalledExtension,
  InternalPageId,
  OrcaPersistedState,
  SearchEngineId,
  SettingsSection,
  ShieldLevel,
  ShortcutItem,
  TabLayoutMode,
  ThemePaletteId,
  WallpaperId,
} from '../types/orca';
import { formatBytes, relativeTimeLabel } from '../data/defaults';

function loadInitialState(): OrcaPersistedState {
  const fallback = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return applyStartupBehavior(fallback, fallback.startupBehavior);
    const parsed = JSON.parse(raw) as Partial<OrcaPersistedState>;
    if (!Array.isArray(parsed.tabs) || parsed.tabs.length === 0) return fallback;
    const migrated = migratePersistedState(parsed);
    return applyStartupBehavior(migrated, migrated.startupBehavior);
  } catch {
    return fallback;
  }
}

function applyStartupBehavior(state: OrcaPersistedState, behavior: OrcaPersistedState['startupBehavior']): OrcaPersistedState {
  if (behavior === 'newtab') {
    const fresh = createNewTab('tab-newtab');
    return { ...state, tabs: [fresh], activeTabId: fresh.id, closedTabs: [] };
  }
  if (behavior === 'homepage') {
    const url = state.homepage || 'orca://newtab';
    const entry: HistoryEntry = {
      url,
      title: url === 'orca://newtab' ? 'New Tab' : prettyTitleFromUrl(url),
      domain: extractDomain(url),
      kind: url === 'orca://newtab' ? 'newtab' : 'site',
      favicon: url === 'orca://newtab' ? 'orca' : inferFaviconFromDomain(extractDomain(url)),
    };
    const tab: BrowserTab = {
      id: 'tab-home',
      ...entry,
      status: 'awake',
      blockedCount: 0,
      history: [entry],
      historyIndex: 0,
    };
    return { ...state, tabs: [tab], activeTabId: tab.id, closedTabs: [] };
  }
  return state;
}

export interface ContextMenuItem {
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
  divider?: boolean;
}

export interface ContextMenuState {
  x: number;
  y: number;
  items: ContextMenuItem[];
}

export interface FindState {
  open: boolean;
  text: string;
  matchCount: number;
  activeMatch: number;
}

export interface PermissionPrompt {
  id: number;
  permission: string;
  origin: string;
}

export interface CookieRecord {
  url: string;
  name: string;
  value: string;
  domain?: string;
  path?: string;
  secure?: boolean;
  httpOnly?: boolean;
}

export function useOrca() {
  const [state, setState] = useState<OrcaPersistedState>(() => loadInitialState());

  // ---- Live chrome state -------------------------------------------------
  const [offline, setOffline] = useState(false);
  const [omniboxValue, setOmniboxValue] = useState('');
  const [omniboxFocused, setOmniboxFocused] = useState(false);
  const [openPopover, setOpenPopover] = useState<'engine' | 'shield' | 'buddy' | 'downloads' | 'menu' | null>(null);
  const [settingsSection, setSettingsSection] = useState<SettingsSection>('appearance');
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [reloading, setReloading] = useState(false);
  const [dragTabId, setDragTabId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; undoTabId?: string } | null>(null);
  const [buddyMood, setBuddyMood] = useState<BuddyMood>('idle');
  const [buddyMessage, setBuddyMessage] = useState<string | null>(null);
  const [reactionKey, setReactionKey] = useState(0);
  const [paradeActive, setParadeActive] = useState(false);
  const [confettiMilestone, setConfettiMilestone] = useState<number | null>(null);
  const [isDiving, setIsDiving] = useState(false);
  const [isFlopped, setIsFlopped] = useState(false);
  const [find, setFind] = useState<FindState>({ open: false, text: '', matchCount: 0, activeMatch: 0 });
  const [zoom, setZoom] = useState(state.defaultZoom);
  const [windowSize, setWindowSize] = useState({ width: 1280, height: 800 });
  const [favicons, setFavicons] = useState<Record<string, string>>({});
  const [loadingTabs, setLoadingTabs] = useState<Record<string, { loading: boolean; progress: number }>>({});
  const [nativeNav, setNativeNav] = useState<Record<string, { back: boolean; forward: boolean }>>({});
  const [extensions, setExtensions] = useState<InstalledExtension[]>([]);
  const [cookies, setCookies] = useState<CookieRecord[]>([]);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [permissionPrompt, setPermissionPrompt] = useState<PermissionPrompt | null>(null);
  const [settingsTapCount, setSettingsTapCount] = useState(0);
  const [tabOverviewOpen, setTabOverviewOpen] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const omniboxInputRef = useRef<HTMLInputElement>(null);
  const moodTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const petCounterRef = useRef(0);
  const keyBufferRef = useRef('');
  const squeezeDismissedRef = useRef(false);
  const settingsTapTimerRef = useRef<number | null>(null);
  const totalBlockedRef = useRef(state.totalAdsBlocked);
  const lastActiveTabAtRef = useRef<Record<string, number>>({});
  totalBlockedRef.current = state.totalAdsBlocked;

  // ---- Persistence -------------------------------------------------------
  useEffect(() => {
    const handle = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Ignore storage quota errors.
      }
    }, 120);
    return () => window.clearTimeout(handle);
  }, [state]);

  // ---- Window size -------------------------------------------------------
  useEffect(() => {
    const el = rootRef.current;
    const update = () => {
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0) setWindowSize({ width: rect.width, height: rect.height });
      } else {
        setWindowSize({ width: window.innerWidth, height: window.innerHeight });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    if (el) ro.observe(el);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  // ---- Derived -----------------------------------------------------------
  const activeTab = useMemo(
    () => state.tabs.find((t) => t.id === state.activeTabId) ?? state.tabs[0],
    [state.tabs, state.activeTabId]
  );

  const isCompact = windowSize.width < 720;
  const isWide = windowSize.width >= 900;
  const isUltrawide = windowSize.width >= 1240;
  const resolvedTabLayout: 'vertical' | 'horizontal' =
    state.tabLayout === 'auto' ? (isWide ? 'vertical' : 'horizontal') : state.tabLayout;
  const verticalIconOnly = resolvedTabLayout === 'vertical' && windowSize.width < 560;
  const verticalRailWidth = verticalIconOnly ? 52 : windowSize.width < 900 ? 168 : 216;

  useEffect(() => {
    if (!omniboxFocused) {
      if (activeTab.kind === 'newtab') setOmniboxValue('');
      else if (activeTab.kind === 'search') setOmniboxValue(activeTab.searchQuery ?? '');
      else setOmniboxValue(activeTab.url);
    }
  }, [activeTab, omniboxFocused]);

  useEffect(() => {
    lastActiveTabAtRef.current[activeTab.id] = Date.now();
  }, [activeTab.id]);

  // ---- Helpers -----------------------------------------------------------
  const showToast = useCallback((text: string, undoTabId?: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ text, undoTabId });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3800);
  }, []);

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

  const triggerParade = useCallback(() => {
    if (paradeActive) return;
    setParadeActive(true);
    reactBuddy('happy', 'Everyone, parade across the tab bar!', 3400);
    window.setTimeout(() => setParadeActive(false), 5400);
  }, [paradeActive, reactBuddy]);

  const triggerDive = useCallback(() => {
    if (isDiving) return;
    setIsDiving(true);
    window.setTimeout(() => setIsDiving(false), 2200);
  }, [isDiving]);

  const updateState = useCallback((partial: Partial<OrcaPersistedState>) => {
    setState((prev) => ({ ...prev, ...partial }));
  }, []);

  const updateTab = useCallback((tabId: string, updater: (tab: BrowserTab) => BrowserTab) => {
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((tab) => (tab.id === tabId ? updater(tab) : tab)),
    }));
  }, []);

  const recordHistory = useCallback((url: string, title: string) => {
    if (!/^https?:\/\//i.test(url)) return;
    setState((prev) => {
      const domain = extractDomain(url);
      const existing = prev.history.find((record) => record.url === url);
      let history: HistoryRecord[];
      if (existing) {
        history = prev.history.map((record) =>
          record.url === url
            ? { ...record, title, domain, visitedAt: Date.now(), visitCount: record.visitCount + 1 }
            : record
        );
      } else {
        history = [makeHistoryRecord(url, title), ...prev.history].slice(0, 2000);
      }
      return { ...prev, history };
    });
  }, []);

  // ---- Navigation --------------------------------------------------------
  const navigate = useCallback(
    (rawInput: string, targetTabId?: string) => {
      const input = rawInput.trim();
      if (!input) return;
      setOpenPopover(null);

      let entry: HistoryEntry;
      const lower = input.toLowerCase();
      if (lower === 'orca://newtab') {
        entry = { url: 'orca://newtab', title: 'New Tab', domain: 'orca://newtab', kind: 'newtab', favicon: 'orca' };
      } else if (lower.startsWith('orca://game/')) {
        const gameId = lower.replace('orca://game/', '') as GameId;
        const meta = INTERNAL_PAGES[gameId as InternalPageId];
        void meta;
        entry = {
          url: lower,
          title: gameId
            .split('-')
            .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
            .join(' '),
          domain: lower,
          kind: 'game',
          favicon: 'game',
          gameId,
        };
      } else if (lower === 'orca://offline') {
        entry = { url: 'orca://offline', title: 'Echo — Offline', domain: 'orca://offline', kind: 'game', favicon: 'offline', gameId: 'echo' };
      } else if (lower === 'orca://aspect') {
        entry = { url: 'orca://aspect', title: 'Aspect — Hidden Game', domain: 'orca://aspect', kind: 'game', favicon: 'aspect', gameId: 'aspect' };
      } else if (lower.startsWith('orca://') && INTERNAL_PAGES[lower.replace('orca://', '') as InternalPageId]) {
        const pageId = lower.replace('orca://', '') as InternalPageId;
        const meta = INTERNAL_PAGES[pageId];
        entry = { url: lower, title: meta.title, domain: lower, kind: 'internal', favicon: meta.favicon, pageId };
      } else if (isProbablyUrl(input)) {
        const url =
          input.startsWith('http://') || input.startsWith('https://')
            ? state.httpsOnly
              ? input.replace(/^http:\/\//i, 'https://')
              : input
            : `https://${input}`;
        const domain = extractDomain(url);
        entry = { url, title: prettyTitleFromUrl(url), domain, kind: 'site', favicon: inferFaviconFromDomain(domain) };
      } else {
        const eng = SEARCH_ENGINES[state.searchEngine];
        entry = {
          url: searchUrlFor(eng.id, input),
          title: `${input} — ${eng.short}`,
          domain: eng.domain,
          kind: 'search',
          favicon: 'search',
          searchQuery: input,
          searchEngine: state.searchEngine,
        };
      }

      const targetId = targetTabId ?? state.activeTabId;
      setState((prev) => ({
        ...prev,
        tabs: prev.tabs.map((tab) => {
          if (tab.id !== targetId) return tab;
          const nextHist = [...tab.history.slice(0, tab.historyIndex + 1), entry];
          return {
            ...tab,
            ...entry,
            status: 'awake',
            memorySavedMb: undefined,
            blockedCount: entry.kind === 'newtab' || entry.kind === 'internal' || entry.kind === 'game' ? 0 : Math.max(tab.blockedCount, 2),
            history: nextHist,
            historyIndex: nextHist.length - 1,
          };
        }),
      }));
      if (entry.kind === 'site' || entry.kind === 'search') {
        recordHistory(entry.url, entry.title);
      }
    },
    [recordHistory, state.activeTabId, state.httpsOnly, state.searchEngine]
  );

  const addTab = useCallback(() => {
    const tab = createNewTab();
    setState((prev) => ({ ...prev, tabs: [...prev.tabs, tab], activeTabId: tab.id }));
    setOpenPopover(null);
    setTabOverviewOpen(false);
    return tab;
  }, []);

  const newPrivateTab = useCallback(() => {
    const tab = createNewTab();
    tab.private = true;
    tab.title = 'New Private Tab';
    const entry: HistoryEntry = { url: 'orca://newtab', title: 'New Private Tab', domain: 'orca://newtab', kind: 'newtab', favicon: 'orca' };
    tab.history = [entry];
    tab.historyIndex = 0;
    setState((prev) => ({ ...prev, tabs: [...prev.tabs, tab], activeTabId: tab.id }));
    showToast('New private tab — pages here are not saved to history');
    return tab;
  }, [showToast]);

  const closeTab = useCallback(
    (tabId: string) => {
      const target = state.tabs.find((t) => t.id === tabId);
      window.orcaDesktop?.closeTab(tabId);
      window.OrcaAndroid?.closeTab(tabId);
      setState((prev) => {
        const idx = prev.tabs.findIndex((t) => t.id === tabId);
        if (idx === -1) return prev;
        const removed = prev.tabs[idx];
        const remaining = prev.tabs.filter((tab) => tab.id !== tabId);
        const nextClosed =
          removed.kind === 'newtab'
            ? prev.closedTabs
            : [removed, ...prev.closedTabs].slice(0, 12);
        if (remaining.length === 0) {
          const fresh = createNewTab();
          return { ...prev, tabs: [fresh], activeTabId: fresh.id, closedTabs: nextClosed };
        }
        const nextActive =
          prev.activeTabId === tabId ? remaining[Math.min(idx, remaining.length - 1)].id : prev.activeTabId;
        return { ...prev, tabs: remaining, activeTabId: nextActive, closedTabs: nextClosed };
      });
      if (target && target.kind !== 'newtab') showToast(`Closed "${target.title}"`, target.id);
    },
    [showToast, state.tabs]
  );

  const restoreClosedTab = useCallback((tabId: string) => {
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

  const selectTab = useCallback((tabId: string) => {
    setState((prev) => ({ ...prev, activeTabId: tabId }));
    setTabOverviewOpen(false);
  }, []);

  const reorderTab = useCallback((fromId: string, toId: string) => {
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
  }, []);

  const togglePin = useCallback((tabId: string) => {
    updateTab(tabId, (tab) => ({ ...tab, pinned: !tab.pinned }));
  }, [updateTab]);

  const toggleMute = useCallback((tabId: string) => {
    updateTab(tabId, (tab) => {
      const muted = !tab.muted;
      const bridge = window.orcaDesktop;
      if (bridge) {
        // Electron exposes audio mute through the native view; the main process
        // applies it when the tab is (re)created, so we only track state here.
      }
      return { ...tab, muted };
    });
  }, [updateTab]);

  const toggleSleep = useCallback(
    (tabId: string) => {
      const target = state.tabs.find((tab) => tab.id === tabId);
      if (!target) return;
      if (target.status !== 'asleep') {
        window.orcaDesktop?.closeTab(tabId);
        window.OrcaAndroid?.closeTab(tabId);
      }
      updateTab(tabId, (tab) =>
        tab.status === 'asleep'
          ? { ...tab, status: 'awake', memorySavedMb: undefined }
          : { ...tab, status: 'asleep', memorySavedMb: Math.max(40, Math.round(120 + Math.random() * 160)) }
      );
    },
    [state.tabs, updateTab]
  );

  const wakeTab = useCallback(
    (tabId: string) => {
      updateTab(tabId, (tab) => ({ ...tab, status: 'awake', memorySavedMb: undefined }));
    },
    [updateTab]
  );

  const sleepInactive = useCallback(() => {
    const toSleep = state.tabs.filter(
      (t) => t.id !== state.activeTabId && t.kind !== 'newtab' && t.status !== 'asleep'
    );
    toSleep.forEach((tab) => {
      window.orcaDesktop?.closeTab(tab.id);
      window.OrcaAndroid?.closeTab(tab.id);
    });
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((t) =>
        t.id === prev.activeTabId || t.kind === 'newtab' || t.status === 'asleep'
          ? t
          : { ...t, status: 'asleep', memorySavedMb: Math.max(40, Math.round(120 + Math.random() * 160)) }
      ),
    }));
    showToast(
      toSleep.length > 0
        ? `Put ${toSleep.length} background ${toSleep.length === 1 ? 'tab' : 'tabs'} to sleep`
        : 'Background tabs are already sleeping'
    );
  }, [state.tabs, state.activeTabId, showToast]);

  // Auto-sleep long-inactive background tabs.
  useEffect(() => {
    if (!state.autoSleepTabs) return;
    const interval = window.setInterval(() => {
      const now = Date.now();
      const candidates = state.tabs.filter((tab) => {
        if (tab.id === state.activeTabId || tab.kind === 'newtab' || tab.status === 'asleep') return false;
        const last = lastActiveTabAtRef.current[tab.id] ?? now;
        return now - last > 10 * 60 * 1000;
      });
      if (candidates.length === 0) return;
      candidates.forEach((tab) => {
        window.orcaDesktop?.closeTab(tab.id);
        window.OrcaAndroid?.closeTab(tab.id);
      });
      setState((prev) => ({
        ...prev,
        tabs: prev.tabs.map((tab) =>
          candidates.some((candidate) => candidate.id === tab.id)
            ? { ...tab, status: 'asleep', memorySavedMb: Math.max(40, Math.round(120 + Math.random() * 160)) }
            : tab
        ),
      }));
    }, 60 * 1000);
    return () => window.clearInterval(interval);
  }, [state.autoSleepTabs, state.tabs, state.activeTabId]);

  // ---- History navigation ------------------------------------------------
  const back = useCallback(() => {
    if (activeTab.kind === 'site' || activeTab.kind === 'search') {
      window.orcaDesktop?.back(activeTab.id);
      window.OrcaAndroid?.goBack(activeTab.id);
      return;
    }
    updateTab(activeTab.id, (tab) => {
      if (tab.historyIndex <= 0) return tab;
      const idx = tab.historyIndex - 1;
      return { ...tab, ...tab.history[idx], status: 'awake', historyIndex: idx };
    });
  }, [activeTab, updateTab]);

  const forward = useCallback(() => {
    if (activeTab.kind === 'site' || activeTab.kind === 'search') {
      window.orcaDesktop?.forward(activeTab.id);
      window.OrcaAndroid?.goForward(activeTab.id);
      return;
    }
    updateTab(activeTab.id, (tab) => {
      if (tab.historyIndex >= tab.history.length - 1) return tab;
      const idx = tab.historyIndex + 1;
      return { ...tab, ...tab.history[idx], status: 'awake', historyIndex: idx };
    });
  }, [activeTab, updateTab]);

  const reload = useCallback(
    (tabId: string) => {
      setReloading(true);
      window.orcaDesktop?.reload(tabId);
      window.OrcaAndroid?.reload(tabId);
      window.setTimeout(() => setReloading(false), 500);
      updateTab(tabId, (tab) => ({ ...tab, status: 'awake', memorySavedMb: undefined }));
    },
    [updateTab]
  );

  const stop = useCallback((tabId: string) => {
    window.orcaDesktop?.stop(tabId);
    window.OrcaAndroid?.stop(tabId);
    setLoadingTabs((prev) => ({ ...prev, [tabId]: { loading: false, progress: 0 } }));
  }, []);

  const canGoBack = activeTab.kind === 'site' || activeTab.kind === 'search'
    ? nativeNav[activeTab.id]?.back === true
    : activeTab.historyIndex > 0;
  const canGoForward = activeTab.kind === 'site' || activeTab.kind === 'search'
    ? nativeNav[activeTab.id]?.forward === true
    : activeTab.historyIndex < activeTab.history.length - 1;

  // ---- Native navigation events -----------------------------------------
  const handleBrowserNavigation = useCallback(
    (tabId: string, url: string, title?: string, canGoBackNative?: boolean, canGoForwardNative?: boolean) => {
      const domain = extractDomain(url);
      const nextTitle = title?.trim() || prettyTitleFromUrl(url);
      if (typeof canGoBackNative === 'boolean' || typeof canGoForwardNative === 'boolean') {
        setNativeNav((prev) => ({
          ...prev,
          [tabId]: { back: Boolean(canGoBackNative), forward: Boolean(canGoForwardNative) },
        }));
      }
      setState((prev) => ({
        ...prev,
        tabs: prev.tabs.map((tab) => {
          if (tab.id !== tabId) return tab;
          const history = [...tab.history];
          const current = history[tab.historyIndex];
          if (current && current.url === url) {
            history[tab.historyIndex] = { ...current, url, title: nextTitle, domain };
            return { ...tab, url, title: nextTitle, domain, history };
          }
          const priorIndex = history.findIndex((entry) => entry.url === url);
          if (priorIndex >= 0) {
            const historyNext = [...history];
            historyNext[priorIndex] = { ...historyNext[priorIndex], title: nextTitle, domain };
            return { ...tab, ...historyNext[priorIndex], history: historyNext, historyIndex: priorIndex, status: 'awake' };
          }
          const entry: HistoryEntry = {
            url,
            title: nextTitle,
            domain,
            kind: 'site',
            favicon: inferFaviconFromDomain(domain),
          };
          const nextHistory = [...history.slice(0, tab.historyIndex + 1), entry];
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
      recordHistory(url, nextTitle);
    },
    [recordHistory]
  );

  const handleBrowserTitle = useCallback(
    (tabId: string, title: string) => {
      if (!title.trim()) return;
      updateTab(tabId, (tab) => {
        const history = [...tab.history];
        if (history[tab.historyIndex]) history[tab.historyIndex] = { ...history[tab.historyIndex], title };
        return { ...tab, title, history };
      });
    },
    [updateTab]
  );

  const handleBrowserFavicon = useCallback((tabId: string, favicon: string) => {
    setFavicons((prev) => ({ ...prev, [tabId]: favicon }));
  }, []);

  const handleBrowserError = useCallback(
    (tabId: string, message: string) => {
      if (/crash|stopped responding|gone/i.test(message)) {
        updateTab(tabId, (tab) => (tab.status === 'stuck' ? tab : { ...tab, status: 'stuck' }));
      }
    },
    [updateTab]
  );

  const handleBrowserLoading = useCallback((tabId: string, loading: boolean, progress: number) => {
    setLoadingTabs((prev) => ({ ...prev, [tabId]: { loading, progress } }));
  }, []);

  const updateGameScore = useCallback((gameId: string, score: number) => {
    setState((prev) => {
      const best = Math.max(prev.gameHighScores[gameId] ?? 0, Math.round(score));
      return { ...prev, gameHighScores: { ...prev.gameHighScores, [gameId]: best } };
    });
  }, []);

  const updateEchoHighScore = useCallback((score: number) => {
    setState((prev) => ({
      ...prev,
      echoHighScore: Math.max(prev.echoHighScore, Math.round(score)),
      gameHighScores: {
        ...prev.gameHighScores,
        echo: Math.max(prev.gameHighScores.echo ?? 0, Math.round(score)),
      },
    }));
  }, []);

  const addFishCollected = useCallback((count: number) => {
    setState((prev) => ({ ...prev, fishCollected: prev.fishCollected + count }));
  }, []);

  const saveShortcut = useCallback((item: ShortcutItem, isNew: boolean) => {
    setState((prev) => ({
      ...prev,
      shortcuts: isNew
        ? [...prev.shortcuts, item].slice(0, 8)
        : prev.shortcuts.map((shortcut) => (shortcut.id === item.id ? item : shortcut)),
    }));
  }, []);

  const deleteShortcut = useCallback((id: string) => {
    setState((prev) => ({ ...prev, shortcuts: prev.shortcuts.filter((shortcut) => shortcut.id !== id) }));
  }, []);

  // ---- Find in page ------------------------------------------------------
  const startFind = useCallback(
    (text: string, forward = true) => {
      if (!text.trim()) return;
      setFind({ open: true, text, matchCount: 0, activeMatch: 0 });
      if (window.orcaDesktop) window.orcaDesktop.findInPage(activeTab.id, text, forward);
      else if (window.OrcaAndroid) window.OrcaAndroid.findInPage(activeTab.id, text, forward);
    },
    [activeTab.id]
  );

  const findNext = useCallback(
    (forward = true) => {
      if (!find.text) return;
      if (window.orcaDesktop) window.orcaDesktop.findInPage(activeTab.id, find.text, forward);
      else if (window.OrcaAndroid) window.OrcaAndroid.findInPage(activeTab.id, find.text, forward);
    },
    [activeTab.id, find.text]
  );

  const stopFind = useCallback(
    (clearSelection = true) => {
      if (window.orcaDesktop) window.orcaDesktop.stopFindInPage(activeTab.id, clearSelection);
      else if (window.OrcaAndroid) window.OrcaAndroid.stopFindInPage(activeTab.id, clearSelection);
      setFind((prev) => ({ ...prev, open: false, matchCount: 0, activeMatch: 0 }));
    },
    [activeTab.id]
  );

  // ---- Zoom --------------------------------------------------------------
  const applyZoom = useCallback(
    (next: number) => {
      const clamped = Math.max(0.25, Math.min(5, Math.round(next * 100) / 100));
      setZoom(clamped);
      if (window.orcaDesktop) window.orcaDesktop.setZoom(activeTab.id, clamped);
      else if (window.OrcaAndroid) window.OrcaAndroid.setZoom(activeTab.id, clamped);
    },
    [activeTab.id]
  );

  const zoomIn = useCallback(() => applyZoom(zoom + 0.1), [applyZoom, zoom]);
  const zoomOut = useCallback(() => applyZoom(zoom - 0.1), [applyZoom, zoom]);
  const resetZoom = useCallback(() => applyZoom(state.defaultZoom), [applyZoom, state.defaultZoom]);

  // ---- Bookmarks ---------------------------------------------------------
  const isBookmarkActive = state.bookmarks.some(
    (bookmark) => bookmark.url === activeTab.url && /^https?:\/\//i.test(bookmark.url)
  );

  const toggleBookmarkActive = useCallback(() => {
    if (!/^https?:\/\//i.test(activeTab.url)) return;
    setState((prev) => {
      const existing = prev.bookmarks.find((bookmark) => bookmark.url === activeTab.url);
      if (existing) {
        return { ...prev, bookmarks: prev.bookmarks.filter((bookmark) => bookmark.url !== activeTab.url) };
      }
      return { ...prev, bookmarks: [makeBookmark(activeTab.url, activeTab.title), ...prev.bookmarks] };
    });
    showToast(isBookmarkActive ? 'Bookmark removed' : 'Bookmark added');
  }, [activeTab, isBookmarkActive, showToast]);

  const addBookmark = useCallback((url: string, title: string, folder = 'Bookmarks bar') => {
    setState((prev) => ({ ...prev, bookmarks: [makeBookmark(url, title), ...prev.bookmarks] }));
  }, []);

  const removeBookmark = useCallback((id: string) => {
    setState((prev) => ({ ...prev, bookmarks: prev.bookmarks.filter((bookmark) => bookmark.id !== id) }));
  }, []);

  const clearBookmarks = useCallback(() => {
    setState((prev) => ({ ...prev, bookmarks: [] }));
    showToast('Bookmarks cleared');
  }, [showToast]);

  // ---- History -----------------------------------------------------------
  const clearHistory = useCallback(() => {
    setState((prev) => ({
      ...prev,
      history: [],
      closedTabs: [],
      tabs: prev.tabs.map((tab) => {
        const current = tab.history[tab.historyIndex] ?? tab.history[0];
        return { ...tab, history: [current], historyIndex: 0 };
      }),
    }));
    showToast('Browsing history cleared');
  }, [showToast]);

  const removeHistoryRecord = useCallback((id: string) => {
    setState((prev) => ({ ...prev, history: prev.history.filter((record) => record.id !== id) }));
  }, []);

  // ---- Downloads ---------------------------------------------------------
  const clearDownloads = useCallback(() => setDownloads([]), []);
  const openDownload = useCallback(async (id: string) => {
    const item = downloads.find((download) => download.id === id);
    if (item?.path) {
      await window.orcaDesktop?.openDownload(id).catch(() => undefined);
    } else if (item) {
      await window.orcaDesktop?.openDownload(id).catch(() => undefined);
    }
  }, [downloads]);
  const showDownloadInFolder = useCallback(async (id: string) => {
    await window.orcaDesktop?.showDownloadInFolder(id).catch(() => undefined);
  }, []);

  // ---- Internal pages ----------------------------------------------------
  const openInternal = useCallback(
    (pageId: InternalPageId, options?: { section?: SettingsSection }) => {
      if (options?.section) setSettingsSection(options.section);
      setState((prev) => {
        const existing = prev.tabs.find((tab) => tab.kind === 'internal' && tab.pageId === pageId);
        if (existing) return { ...prev, activeTabId: existing.id };
        const tab = createInternalTab(pageId);
        return { ...prev, tabs: [...prev.tabs, tab], activeTabId: tab.id };
      });
      setOpenPopover(null);
    },
    []
  );

  const openGame = useCallback(
    (gameId: GameId) => {
      setState((prev) => {
        const existing = prev.tabs.find((tab) => tab.kind === 'game' && tab.gameId === gameId);
        if (existing) return { ...prev, activeTabId: existing.id };
        const tab = createGameTab(gameId);
        return { ...prev, tabs: [...prev.tabs, tab], activeTabId: tab.id, gamesUnlocked: true };
      });
      setOpenPopover(null);
    },
    []
  );

  const openArcade = useCallback(() => {
    setState((prev) => ({ ...prev, gamesUnlocked: true }));
    openInternal('arcade');
  }, [openInternal]);

  const openSettings = useCallback(
    (section: SettingsSection = 'appearance') => {
      setSettingsSection(section);
      openInternal('settings', { section });
    },
    [openInternal]
  );

  const openHistory = useCallback(() => openInternal('history'), [openInternal]);
  const openDownloads = useCallback(() => openInternal('downloads'), [openInternal]);
  const openExtensions = useCallback(() => openInternal('extensions'), [openInternal]);
  const openBookmarks = useCallback(() => openInternal('bookmarks'), [openInternal]);
  const openAbout = useCallback(() => openInternal('about'), [openInternal]);
  const openDonate = useCallback(() => openInternal('donate'), [openInternal]);

  // ---- Extensions --------------------------------------------------------
  const refreshExtensions = useCallback(async () => {
    if (!window.orcaDesktop) {
      setExtensions([]);
      return;
    }
    try {
      const list = await window.orcaDesktop.listExtensions();
      setExtensions(
        list.map((item) => ({
          id: item.id,
          name: item.name,
          version: item.version,
          description: item.description ?? '',
          author: item.author ?? '',
          manifestVersion: item.manifestVersion,
          permissions: Array.isArray(item.permissions) ? item.permissions : [],
          path: item.path,
          enabled: item.enabled !== false,
        }))
      );
    } catch {
      setExtensions([]);
    }
  }, []);

  const loadExtension = useCallback(async () => {
    if (!window.orcaDesktop) {
      showToast('Extensions are loaded on the Windows app only');
      return;
    }
    try {
      const loaded = await window.orcaDesktop.loadExtension();
      await refreshExtensions();
      showToast(`Loaded extension: ${loaded.name}`);
      reactBuddy('happy', `${loaded.name} installed!`, 2600);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not load extension';
      showToast(message);
    }
  }, [reactBuddy, refreshExtensions, showToast]);

  const removeExtension = useCallback(
    async (id: string) => {
      if (!window.orcaDesktop) return;
      try {
        await window.orcaDesktop.removeExtension(id);
        await refreshExtensions();
        showToast('Extension removed');
      } catch (error) {
        showToast(error instanceof Error ? error.message : 'Could not remove extension');
      }
    },
    [refreshExtensions, showToast]
  );

  const setExtensionEnabled = useCallback(
    async (id: string, enabled: boolean) => {
      if (!window.orcaDesktop) return;
      try {
        await window.orcaDesktop.setExtensionEnabled(id, enabled);
        await refreshExtensions();
        showToast(enabled ? 'Extension enabled' : 'Extension disabled');
      } catch (error) {
        showToast(error instanceof Error ? error.message : 'Could not change extension');
      }
    },
    [refreshExtensions, showToast]
  );

  // ---- Permissions -------------------------------------------------------
  const setPermission = useCallback(async (permission: string, origin: string, status: 'allow' | 'deny' | 'ask') => {
    setState((prev) => ({
      ...prev,
      permissions: { ...prev.permissions, [`${permission}:${origin}`]: status },
    }));
    if (window.orcaDesktop) {
      try {
        await window.orcaDesktop.setPermission(permission, origin, status);
      } catch {
        // Permission storage is best-effort.
      }
    }
  }, []);

  const respondPermission = useCallback((id: number, status: 'allow' | 'deny') => {
    if (window.orcaDesktop) window.orcaDesktop.respondPermission(id, status);
    else if (window.OrcaAndroid) window.OrcaAndroid.respondPermission(id, status === 'allow');
    setPermissionPrompt(null);
  }, []);

  // ---- Site data / cookies ----------------------------------------------
  const refreshCookies = useCallback(async () => {
    if (!window.orcaDesktop) {
      setCookies([]);
      return;
    }
    try {
      const list = await window.orcaDesktop.getCookies();
      setCookies(list);
    } catch {
      setCookies([]);
    }
  }, []);

  const removeCookie = useCallback(
    async (url: string, name: string) => {
      if (!window.orcaDesktop) return;
      try {
        await window.orcaDesktop.removeCookie(url, name);
        await refreshCookies();
        showToast('Cookie deleted');
      } catch {
        showToast('Could not delete cookie');
      }
    },
    [refreshCookies, showToast]
  );

  const clearCookies = useCallback(async () => {
    if (window.orcaDesktop) {
      try {
        await window.orcaDesktop.clearCookies();
      } catch {
        // ignore
      }
    } else if (window.OrcaAndroid) {
      window.OrcaAndroid.clearCookies();
    }
    await refreshCookies();
    showToast('Cookies cleared');
  }, [refreshCookies, showToast]);

  const clearData = useCallback(
    async (dataTypes: string[], since = 0) => {
      if (window.orcaDesktop) {
        try {
          await window.orcaDesktop.clearData({ dataTypes, since });
        } catch {
          // ignore
        }
      } else if (window.OrcaAndroid) {
        window.OrcaAndroid.clearCache();
        window.OrcaAndroid.clearCookies();
      }
      await refreshCookies();
      showToast('Browsing data cleared');
    },
    [refreshCookies, showToast]
  );

  // ---- Backup / reset ----------------------------------------------------
  const exportData = useCallback(() => {
    const payload = { ...state, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orca-browser-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported Orca backup JSON');
  }, [state, showToast]);

  const importData = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result)) as Partial<OrcaPersistedState>;
          if (!Array.isArray(parsed.tabs) || parsed.tabs.length === 0) {
            showToast('Invalid backup file (no tabs found)');
            return;
          }
          setState(migratePersistedState(parsed));
          showToast(`Restored ${parsed.tabs.length} tabs & preferences`);
        } catch {
          showToast('Could not read JSON backup file');
        }
      };
      reader.readAsText(file);
    },
    [showToast]
  );

  const resetDefaults = useCallback(() => {
    const fresh = createDefaultState();
    setState(fresh);
    setDownloads([]);
    setZoom(fresh.defaultZoom);
    showToast('Orca reset to defaults');
  }, [showToast]);

  // ---- Buddy / theme -----------------------------------------------------
  const selectBuddy = useCallback(
    (id: BuddyId) => {
      const meta = BUDDIES[id];
      setState((prev) => ({
        ...prev,
        buddy: id,
        palette: prev.syncThemeWithBuddy ? meta.palette : prev.palette,
      }));
      setIsFlopped(false);
      reactBuddy('happy', meta.lines.greeting, 2600);
    },
    [reactBuddy]
  );

  const toggleSyncTheme = useCallback((next: boolean) => {
    setState((prev) => ({
      ...prev,
      syncThemeWithBuddy: next,
      palette: next ? BUDDIES[prev.buddy].palette : prev.palette,
    }));
  }, []);

  const manualPalette = useCallback((palette: ThemePaletteId) => {
    setState((prev) => ({
      ...prev,
      palette,
      syncThemeWithBuddy: palette === BUDDIES[prev.buddy].palette,
    }));
  }, []);

  const setColorMode = useCallback((colorMode: 'dark' | 'light') => {
    setState((prev) => ({ ...prev, colorMode }));
  }, []);

  const setWallpaper = useCallback((wallpaper: WallpaperId) => {
    setState((prev) => ({ ...prev, wallpaper }));
  }, []);

  const petBuddy = useCallback(() => {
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
  }, [isFlopped, reactBuddy, state.buddy]);

  // ---- Shield ------------------------------------------------------------
  const currentDomain = activeTab.domain || 'orca://newtab';
  const siteShieldEnabled = state.shieldLevel !== 'off' && !state.siteShieldDisabled[currentDomain];

  const setShieldLevel = useCallback((shieldLevel: ShieldLevel) => {
    setState((prev) => ({ ...prev, shieldLevel }));
  }, []);

  const toggleSiteShield = useCallback(
    (next: boolean) => {
      setState((prev) => ({
        ...prev,
        siteShieldDisabled: { ...prev.siteShieldDisabled, [currentDomain]: !next },
      }));
    },
    [currentDomain]
  );

  // ---- Easter eggs -------------------------------------------------------
  const settingsTapCountRef = useRef(0);
  const settingsTap = useCallback(() => {
    settingsTapCountRef.current += 1;
    const next = settingsTapCountRef.current;
    if (settingsTapTimerRef.current) window.clearTimeout(settingsTapTimerRef.current);
    settingsTapTimerRef.current = window.setTimeout(() => {
      settingsTapCountRef.current = 0;
      setSettingsTapCount(0);
    }, 2600);
    setSettingsTapCount(next);
    if (next >= 8) {
      settingsTapCountRef.current = 0;
      setSettingsTapCount(0);
      reactBuddy('celebrate', 'You found the hidden arcade!', 3600);
      openArcade();
      return;
    }
    if (next === 5) {
      showToast('Keep tapping Settings... something is hiding.');
    }
  }, [openArcade, reactBuddy, showToast]);

  // Squeeze easter egg.
  useEffect(() => {
    if (windowSize.width <= 415) {
      if (squeezeDismissedRef.current || isFlopped) return;
      const timer = window.setTimeout(() => {
        setIsFlopped(true);
        setBuddyMessage(BUDDIES.pod.lines.flop);
      }, 2600);
      return () => window.clearTimeout(timer);
    }
    squeezeDismissedRef.current = false;
    if (isFlopped) {
      setIsFlopped(false);
      setBuddyMessage((message) => (message === BUDDIES.pod.lines.flop ? null : message));
    }
  }, [windowSize.width, isFlopped]);

  // ---- Download events ---------------------------------------------------
  useEffect(() => {
    const upsertDownload = (raw: Record<string, unknown>) => {
      const filename = typeof raw.filename === 'string' ? raw.filename : 'Download';
      const id = typeof raw.id === 'string' ? raw.id : `native-${filename}`;
      const total = typeof raw.total === 'number' ? raw.total : 0;
      const progress = typeof raw.percent === 'number' ? Math.max(0, Math.min(100, raw.percent)) : 0;
      const downloadState = typeof raw.state === 'string' ? raw.state : 'progressing';
      const status: DownloadItem['status'] =
        downloadState === 'completed'
          ? 'done'
          : downloadState === 'failed' || downloadState === 'cancelled' || downloadState === 'interrupted'
          ? 'failed'
          : 'downloading';
      const item: DownloadItem = {
        id,
        filename,
        size: formatBytes(total),
        progress,
        status,
        timeLabel: 'Just now',
        path: typeof raw.path === 'string' ? raw.path : undefined,
      };
      setDownloads((previous) => {
        const index = previous.findIndex((download) => download.id === id);
        if (index < 0) return [item, ...previous].slice(0, 20);
        const next = [...previous];
        next[index] = item;
        return next;
      });
    };

    const removeDesktopListener = window.orcaDesktop?.onDownloadProgress((raw) =>
      upsertDownload(raw as unknown as Record<string, unknown>)
    );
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

  // ---- Extension change events ------------------------------------------
  useEffect(() => {
    const remove = window.orcaDesktop?.onExtensionChanged(() => {
      void refreshExtensions();
    });
    return () => remove?.();
  }, [refreshExtensions]);

  // ---- Find results ------------------------------------------------------
  useEffect(() => {
    const remove = window.orcaDesktop?.onFindResult((event) => {
      if (event.tabId !== activeTab.id) return;
      setFind((prev) => ({
        ...prev,
        matchCount: event.matchCount ?? prev.matchCount,
        activeMatch: event.activeMatch ?? prev.activeMatch,
      }));
    });
    return () => remove?.();
  }, [activeTab.id]);

  // ---- Permission requests (Windows host) --------------------------------
  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<PermissionPrompt>).detail;
      if (!detail) return;
      setPermissionPrompt({ id: detail.id, permission: detail.permission, origin: detail.origin });
    };
    window.addEventListener('orca:permission-request', handler);
    return () => window.removeEventListener('orca:permission-request', handler);
  }, []);

  // ---- Permission requests (Android host) --------------------------------
  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ id?: number; origin?: string; resources?: string[] }>).detail;
      if (!detail?.id) return;
      const resource = detail.resources?.[0] ?? 'media';
      const permission = resource === 'geolocation' ? 'geolocation' : resource === 'NOTIFICATION' ? 'notifications' : 'media';
      setPermissionPrompt({ id: detail.id, permission, origin: detail.origin ?? '' });
    };
    window.addEventListener('orca:android-permission', handler);
    return () => window.removeEventListener('orca:android-permission', handler);
  }, []);

  // ---- Find results from the Android host --------------------------------
  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ tabId?: string; matchCount?: number; activeMatch?: number }>).detail;
      if (detail?.tabId !== activeTab.id) return;
      setFind((prev) => ({
        ...prev,
        matchCount: detail.matchCount ?? prev.matchCount,
        activeMatch: detail.activeMatch ?? prev.activeMatch,
      }));
    };
    window.addEventListener('orca:android-find-result', handler);
    return () => window.removeEventListener('orca:android-find-result', handler);
  }, [activeTab.id]);

  // ---- Keyboard shortcuts ------------------------------------------------
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isEditable = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement | null)?.isContentEditable;
      const ctrl = e.metaKey || e.ctrlKey;

      if (e.key === 'Escape') {
        if (find.open) {
          stopFind(true);
          return;
        }
        setOpenPopover(null);
        setContextMenu(null);
        setTabOverviewOpen(false);
        return;
      }

      if (ctrl && e.shiftKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        setState((prev) => {
          if (prev.closedTabs.length === 0) return prev;
          const [restored, ...rest] = prev.closedTabs;
          return { ...prev, tabs: [...prev.tabs, restored], activeTabId: restored.id, closedTabs: rest };
        });
        return;
      }

      if (ctrl && !e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        omniboxInputRef.current?.focus();
        omniboxInputRef.current?.select();
        return;
      }

      if (ctrl && !e.shiftKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        addTab();
        return;
      }

      if (ctrl && !e.shiftKey && e.key.toLowerCase() === 'w') {
        e.preventDefault();
        closeTab(activeTab.id);
        return;
      }

      if (ctrl && !e.shiftKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        reload(activeTab.id);
        return;
      }

      if (ctrl && e.shiftKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        reload(activeTab.id);
        return;
      }

      if (ctrl && e.key === 'f') {
        e.preventDefault();
        setFind((prev) => ({ ...prev, open: true }));
        return;
      }

      if (ctrl && e.key === 'g') {
        e.preventDefault();
        findNext(true);
        return;
      }

      if (ctrl && e.shiftKey && e.key === 'G') {
        e.preventDefault();
        findNext(false);
        return;
      }

      if (e.key === 'F3') {
        e.preventDefault();
        findNext(true);
        return;
      }

      if (ctrl && e.key === '=') {
        e.preventDefault();
        zoomIn();
        return;
      }
      if (ctrl && e.key === '-') {
        e.preventDefault();
        zoomOut();
        return;
      }
      if (ctrl && e.key === '0') {
        e.preventDefault();
        resetZoom();
        return;
      }

      if (ctrl && e.shiftKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setState((prev) => ({ ...prev, showBookmarksBar: !prev.showBookmarksBar }));
        return;
      }

      if (ctrl && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        toggleBookmarkActive();
        return;
      }

      if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        back();
        return;
      }
      if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        forward();
        return;
      }

      if (e.key === '/' && !isEditable && activeTab.kind === 'newtab') {
        e.preventDefault();
        omniboxInputRef.current?.focus();
        return;
      }

      if (
        activeTab.kind === 'newtab' &&
        !offline &&
        !isEditable &&
        e.key.length === 1 &&
        !ctrl &&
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
  }, [
    activeTab.id,
    activeTab.kind,
    addTab,
    back,
    closeTab,
    find.open,
    findNext,
    offline,
    reload,
    stopFind,
    toggleBookmarkActive,
    triggerParade,
    zoomIn,
    zoomOut,
    resetZoom,
  ]);

  // Android system back button integration.
  useEffect(() => {
    const onAndroidSystemBack = () => {
      if (find.open) {
        stopFind(true);
        return;
      }
      if (contextMenu) {
        setContextMenu(null);
        return;
      }
      if (tabOverviewOpen) {
        setTabOverviewOpen(false);
        return;
      }
      if ((activeTab.kind === 'site' || activeTab.kind === 'search') && nativeNav[activeTab.id]?.back) {
        back();
      } else if (activeTab.historyIndex > 0) {
        back();
      } else if (activeTab.kind !== 'newtab') {
        navigate('orca://newtab');
      } else {
        window.OrcaAndroid?.closeTab(activeTab.id);
      }
    };
    window.addEventListener('orca:android-system-back', onAndroidSystemBack);
    return () => window.removeEventListener('orca:android-system-back', onAndroidSystemBack);
  }, [activeTab, back, contextMenu, find.open, navigate, nativeNav, stopFind, tabOverviewOpen]);

  // Initial extension list.
  useEffect(() => {
    void refreshExtensions();
  }, [refreshExtensions]);

  // Keep the native host's shield / privacy preferences in sync.
  useEffect(() => {
    window.orcaDesktop?.sendPrefs({
      shieldLevel: state.shieldLevel,
      httpsOnly: state.httpsOnly,
      blockThirdPartyCookies: state.blockThirdPartyCookies,
      shieldDisabled: state.siteShieldDisabled,
      permissions: state.permissions,
      languages: [state.language],
    });
  }, [
    state.shieldLevel,
    state.httpsOnly,
    state.blockThirdPartyCookies,
    state.siteShieldDisabled,
    state.permissions,
    state.language,
  ]);

  // Real blocked-request events from the native session.
  useEffect(() => {
    const remove = window.orcaDesktop?.onShieldBlocked(() => {
      setState((prev) => ({ ...prev, totalAdsBlocked: prev.totalAdsBlocked + 1 }));
    });
    return () => remove?.();
  }, []);

  // "Open link in new tab" and window.open requests from a page.
  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ url?: string }>).detail;
      if (!detail?.url || !/^https?:\/\//i.test(detail.url)) return;
      const fresh = addTab();
      navigate(detail.url, fresh.id);
    };
    window.addEventListener('orca:new-tab-request', handler);
    return () => window.removeEventListener('orca:new-tab-request', handler);
  }, [addTab, navigate]);

  const openMenu = useCallback(() => {
    setOpenPopover((prev) => (prev === 'menu' ? null : 'menu'));
  }, []);

  const showCornerBuddy = isCompact || activeTab.kind !== 'newtab' || offline || activeTab.status === 'stuck';
  const cornerBuddyId: BuddyId = isFlopped ? 'pod' : state.buddy;
  const cornerMood: BuddyMood = isFlopped ? 'flop' : offline && buddyMood === 'idle' ? 'offline' : buddyMood;

  const loadingActive = loadingTabs[activeTab.id]?.loading ?? false;

  return {
    // state
    state,
    setState,
    updateState,
    activeTab,
    // live
    offline,
    setOffline,
    omniboxValue,
    setOmniboxValue,
    omniboxFocused,
    setOmniboxFocused,
    omniboxInputRef,
    openPopover,
    setOpenPopover,
    openMenu,
    settingsSection,
    setSettingsSection,
    downloads,
    reloading,
    dragTabId,
    setDragTabId,
    toast,
    showToast,
    buddyMood,
    buddyMessage,
    reactionKey,
    paradeActive,
    confettiMilestone,
    isDiving,
    triggerDive,
    isFlopped,
    find,
    setFind,
    zoom,
    windowSize,
    favicons,
    loadingTabs,
    loadingActive,
    extensions,
    cookies,
    contextMenu,
    setContextMenu,
    permissionPrompt,
    respondPermission,
    settingsTapCount,
    tabOverviewOpen,
    setTabOverviewOpen,
    rootRef,
    // derived
    isCompact,
    isWide,
    isUltrawide,
    resolvedTabLayout,
    verticalIconOnly,
    verticalRailWidth,
    canGoBack,
    canGoForward,
    isBookmarkActive,
    siteShieldEnabled,
    currentDomain,
    showCornerBuddy,
    cornerBuddyId,
    cornerMood,
    // actions
    navigate,
    addTab,
    newPrivateTab,
    closeTab,
    restoreClosedTab,
    selectTab,
    reorderTab,
    togglePin,
    toggleMute,
    toggleSleep,
    wakeTab,
    sleepInactive,
    back,
    forward,
    reload,
    stop,
    handleBrowserNavigation,
    handleBrowserTitle,
    handleBrowserFavicon,
    handleBrowserError,
    handleBrowserLoading,
    updateGameScore,
    updateEchoHighScore,
    addFishCollected,
    saveShortcut,
    deleteShortcut,
    startFind,
    findNext,
    stopFind,
    zoomIn,
    zoomOut,
    resetZoom,
    applyZoom,
    toggleBookmarkActive,
    addBookmark,
    removeBookmark,
    clearBookmarks,
    clearHistory,
    removeHistoryRecord,
    clearDownloads,
    openDownload,
    showDownloadInFolder,
    openInternal,
    openGame,
    openArcade,
    openSettings,
    openHistory,
    openDownloads,
    openExtensions,
    openBookmarks,
    openAbout,
    openDonate,
    loadExtension,
    removeExtension,
    setExtensionEnabled,
    setPermission,
    refreshCookies,
    removeCookie,
    clearCookies,
    clearData,
    exportData,
    importData,
    resetDefaults,
    selectBuddy,
    toggleSyncTheme,
    manualPalette,
    setColorMode,
    setWallpaper,
    petBuddy,
    setShieldLevel,
    toggleSiteShield,
    settingsTap,
    triggerParade,
    reactBuddy,
    updateTab,
    openContextMenu: setContextMenu,
    closeContextMenu: () => setContextMenu(null),
  };
}

export type Orca = ReturnType<typeof useOrca>;
