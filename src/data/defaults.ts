import {
  BookmarkItem,
  BrowserTab,
  BuddyId,
  BuddyMeta,
  ColorMode,
  FaviconKey,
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

export const ORCA_VERSION = '0.3.0';
export const ORCA_CODENAME = 'Tidepool';
export const STORAGE_KEY = 'orca_browser_state_v1';

export const BUDDIES: Record<BuddyId, BuddyMeta> = {
  pod: {
    id: 'pod',
    name: 'Pod',
    role: 'Optimistic orca',
    tagline: 'Cheerful mascot who guards every open tab.',
    palette: 'ocean',
    paletteLabel: 'Ocean Navy',
    swatch: '#28C2B8',
    lines: {
      greeting: 'Smooth waters today!',
      pet: ['Splash! Hi friend!', 'All tabs accounted for!', 'Calm seas, cozy browsing.'],
      download: 'Caught a fresh file for you!',
      adBlocked: 'Blocked a sneaky tracker!',
      celebrate: '100 ads blocked! Clean ocean!',
      offline: 'No signal out here... try Echo!',
      flop: 'Oof, tight squeeze! Still kept your tabs.',
      shieldOff: 'Shield paused on this page.',
    },
  },
  nimbus: {
    id: 'nimbus',
    name: 'Nimbus',
    role: 'Sleepy cat',
    tagline: 'Loves warm tones and putting idle tabs to nap.',
    palette: 'warm-grey',
    paletteLabel: 'Warm Grey',
    swatch: '#D9A773',
    lines: {
      greeting: 'Mmm... cozy corner.',
      pet: ['Purr... five more minutes.', 'Nice warm tab bar.', '*soft stretch*'],
      download: 'Saved it right by my cushion.',
      adBlocked: 'Swatted an ad away... yawn.',
      celebrate: '100 blocked! Nap party time!',
      offline: 'Wi-Fi took a nap. Play Echo?',
      flop: 'If I fits... I sits, barely.',
      shieldOff: 'Shield is napping on this site.',
    },
  },
  bolt: {
    id: 'bolt',
    name: 'Bolt',
    role: 'Smart little robot',
    tagline: 'Pure deterministic logic. Zero cloud, zero hype.',
    palette: 'steel-blue',
    paletteLabel: 'Steel Blue',
    swatch: '#67A9FF',
    lines: {
      greeting: 'Systems nominal and tidy.',
      pet: ['Beep! Memory usage: tiny.', 'Layout integrity at 100%.', 'Always happy to help.'],
      download: 'Checksum verified! File saved.',
      adBlocked: 'Filter rule matched. Blocked!',
      celebrate: '100 blocks logged! Hooray!',
      offline: 'Link offline. Sonar ready!',
      flop: 'Compact mode engaged! Beep!',
      shieldOff: 'Filter rules bypassed here.',
    },
  },
  mika: {
    id: 'mika',
    name: 'Mika',
    role: 'Bubbly chibi girl',
    tagline: 'Brings soft pastel calm and happy vibes.',
    palette: 'pastel-pink',
    paletteLabel: 'Pastel Pink',
    swatch: '#F3A2BE',
    lines: {
      greeting: 'Ready for a calm browse!',
      pet: ['Hehe, hi there!', 'Your tabs look so neat!', 'Hope your day is lovely!'],
      download: 'Yay, your download arrived!',
      adBlocked: 'Bye-bye pop-up! Stay neat!',
      celebrate: '100 ads blocked! Confetti!',
      offline: 'Oh, offline! Let us play Echo!',
      flop: 'Whoa, super cozy in here!',
      shieldOff: 'Shield is turned off here.',
    },
  },
};

export const BUDDY_LIST: BuddyMeta[] = [
  BUDDIES.pod,
  BUDDIES.nimbus,
  BUDDIES.bolt,
  BUDDIES.mika,
];

export const PALETTES: Array<{
  id: ThemePaletteId;
  label: string;
  darkBg: string;
  accent: string;
  buddyName: string;
}> = [
  { id: 'ocean', label: 'Ocean Navy', darkBg: '#0B1E33', accent: '#28C2B8', buddyName: 'Pod' },
  { id: 'warm-grey', label: 'Warm Grey', darkBg: '#1C1A19', accent: '#D9A773', buddyName: 'Nimbus' },
  { id: 'steel-blue', label: 'Steel Blue', darkBg: '#111D2D', accent: '#67A9FF', buddyName: 'Bolt' },
  { id: 'pastel-pink', label: 'Pastel Pink', darkBg: '#251822', accent: '#F3A2BE', buddyName: 'Mika' },
];

export const WALLPAPERS: Array<{ id: WallpaperId; label: string }> = [
  { id: 'ocean', label: 'Ocean Drift' },
  { id: 'kelp', label: 'Deep Kelp' },
  { id: 'tide', label: 'Warm Tide' },
  { id: 'minimal', label: 'Flat Calm' },
];

export const SEARCH_ENGINES: Record<
  SearchEngineId,
  { id: SearchEngineId; name: string; short: string; domain: string; placeholder: string; searchPath: string }
> = {
  google: {
    id: 'google',
    name: 'Google',
    short: 'Google',
    domain: 'www.google.com',
    placeholder: 'Search with Google or enter address',
    searchPath: '/search?q=',
  },
  bing: {
    id: 'bing',
    name: 'Bing',
    short: 'Bing',
    domain: 'www.bing.com',
    placeholder: 'Search with Bing or enter address',
    searchPath: '/search?q=',
  },
  duckduckgo: {
    id: 'duckduckgo',
    name: 'DuckDuckGo',
    short: 'DuckDuckGo',
    domain: 'duckduckgo.com',
    placeholder: 'Search privately with DuckDuckGo or enter address',
    searchPath: '/?q=',
  },
};

export const SEARCH_ENGINE_LIST = [
  SEARCH_ENGINES.google,
  SEARCH_ENGINES.bing,
  SEARCH_ENGINES.duckduckgo,
];

export const DEFAULT_SHORTCUTS: ShortcutItem[] = [
  {
    id: 'sc-wiki',
    title: 'Wikipedia',
    url: 'https://en.wikipedia.org/wiki/Orca',
    domain: 'en.wikipedia.org',
    favicon: 'wiki',
    color: '#8EA8C3',
  },
  {
    id: 'sc-mdn',
    title: 'MDN Docs',
    url: 'https://developer.mozilla.org/en-US/docs/Web/CSS',
    domain: 'developer.mozilla.org',
    favicon: 'mdn',
    color: '#67A9FF',
  },
  {
    id: 'sc-github',
    title: 'GitHub',
    url: 'https://github.com/Liliana90-ux/Orca',
    domain: 'github.com',
    favicon: 'github',
    color: '#A5BFD4',
  },
  {
    id: 'sc-osm',
    title: 'OpenMap',
    url: 'https://www.openstreetmap.org',
    domain: 'openstreetmap.org',
    favicon: 'map',
    color: '#28C2B8',
  },
  {
    id: 'sc-archive',
    title: 'Archive',
    url: 'https://archive.org',
    domain: 'archive.org',
    favicon: 'archive',
    color: '#F2C57C',
  },
  {
    id: 'sc-mastodon',
    title: 'Mastodon',
    url: 'https://joinmastodon.org',
    domain: 'joinmastodon.org',
    favicon: 'mastodon',
    color: '#9D96F2',
  },
  {
    id: 'sc-ddg',
    title: 'DuckDuckGo',
    url: 'https://duckduckgo.com',
    domain: 'duckduckgo.com',
    favicon: 'ddg',
    color: '#E88A6B',
  },
];

export const GAME_CATALOG: Array<{
  id: GameId;
  name: string;
  tagline: string;
  description: string;
  accent: string;
  source: 'original' | 'spec' | 'added';
}> = [
  {
    id: 'echo',
    name: 'Echo',
    tagline: 'Sonar cave dive',
    description:
      'Pitch-black cave. Tap or press Space to send a sonar ping that lights the cave for a second. Steer the orca, collect fish, and spend your pings wisely.',
    accent: '#28C2B8',
    source: 'original',
  },
  {
    id: 'reconnect',
    name: 'Reconnect',
    tagline: 'Rotate the pipes',
    description:
      'Route data packets through a current maze by rotating pipes until the stream reaches the router. When the connection returns, you did it.',
    accent: '#67A9FF',
    source: 'spec',
  },
  {
    id: 'aspect',
    name: 'Aspect',
    tagline: 'The reshaping puzzle',
    description:
      'A puzzle-platformer where the level physically reshapes when the viewport changes. Some gaps only close on wide screens; some ladders only appear in narrow ones.',
    accent: '#F2C57C',
    source: 'original',
  },
  {
    id: 'popup-panic',
    name: 'Pop-Up Panic',
    tagline: 'Close the flood',
    description:
      'Fake pop-ups and cookie banners keep spawning. Close them before they fill the screen. Survive the deluge to win.',
    accent: '#F3A2BE',
    source: 'spec',
  },
  {
    id: 'ram-garden',
    name: 'RAM Garden',
    tagline: 'Prune the memory',
    description:
      'Your tabs sprout as plants that eat memory. Sleep them at the right moment without sleeping the one tab you actually need.',
    accent: '#9D96F2',
    source: 'spec',
  },
  {
    id: 'tracker-tag',
    name: 'Tracker Tag',
    tagline: 'Guard the cookie jar',
    description:
      'Raise your shield and catch the tracker creatures sneaking in to steal cookies from your jar. Do not let them take five.',
    accent: '#E88A6B',
    source: 'spec',
  },
  {
    id: 'deep-dive',
    name: 'Deep Dive',
    tagline: 'Plunge the trench',
    description:
      'Guide Pod down a dark trench. Tap or press Space to kick upward, thread the rocks, and catch fish as you descend.',
    accent: '#8EA8C3',
    source: 'added',
  },
  {
    id: 'barrel-roll',
    name: 'Barrel Roll',
    tagline: 'Ride the wave',
    description:
      'Charge the swell and roll the whole sea like a wave. Time each roll to pass through the rings in one smooth motion.',
    accent: '#28C2B8',
    source: 'added',
  },
];

export const FILTER_LIST_CREDITS = [
  {
    name: 'EasyList',
    author: 'EasyList Authors',
    license: 'GPLv3',
    purpose: 'Core rule-based ad frame and script blocking.',
  },
  {
    name: 'EasyPrivacy',
    author: 'EasyList Authors',
    license: 'GPLv3',
    purpose: 'Blocks known web beacons and cross-site trackers.',
  },
  {
    name: "Peter Lowe's Ad & Tracking List",
    author: 'Peter Lowe',
    license: 'CC BY-NC-SA 4.0',
    purpose: 'Curated lightweight hostnames list for ad servers.',
  },
  {
    name: 'uBlock Base Filters',
    author: 'Raymond Hill & Contributors',
    license: 'GPLv3',
    purpose: 'Unbreak fixes and deterministic annoyance filters.',
  },
];

export function createNewTab(id = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`): BrowserTab {
  const entry = {
    url: 'orca://newtab',
    title: 'New Tab',
    domain: 'orca://newtab',
    kind: 'newtab' as const,
    favicon: 'orca' as FaviconKey,
  };
  return {
    id,
    ...entry,
    status: 'awake',
    blockedCount: 0,
    history: [entry],
    historyIndex: 0,
  };
}

export function createGameTab(gameId: GameId, id = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`): BrowserTab {
  const meta = GAME_CATALOG.find((g) => g.id === gameId)!;
  const entry: HistoryEntry = {
    url: `orca://game/${gameId}`,
    title: meta.name,
    domain: `orca://${gameId}`,
    kind: 'game',
    favicon: 'game',
    gameId,
  };
  return {
    id,
    ...entry,
    status: 'awake',
    blockedCount: 0,
    history: [entry],
    historyIndex: 0,
  };
}

export function createInternalTab(pageId: InternalPageId, id = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`): BrowserTab {
  const meta = INTERNAL_PAGES[pageId];
  const entry: HistoryEntry = {
    url: `orca://${pageId}`,
    title: meta.title,
    domain: `orca://${pageId}`,
    kind: 'internal',
    favicon: meta.favicon,
    pageId,
  };
  return {
    id,
    ...entry,
    status: 'awake',
    blockedCount: 0,
    history: [entry],
    historyIndex: 0,
  };
}

export const INTERNAL_PAGES: Record<InternalPageId, { title: string; favicon: FaviconKey }> = {
  settings: { title: 'Settings', favicon: 'settings' },
  bookmarks: { title: 'Bookmarks', favicon: 'bookmark' },
  history: { title: 'History', favicon: 'history' },
  downloads: { title: 'Downloads', favicon: 'download' },
  extensions: { title: 'Extensions Beta', favicon: 'extension' },
  arcade: { title: 'Hidden Arcade', favicon: 'game' },
  about: { title: 'About Orca', favicon: 'orca' },
  donate: { title: 'Support Orca', favicon: 'orca' },
};

export function createDefaultTabs(): BrowserTab[] {
  return [createNewTab('tab-newtab')];
}

export function createDefaultState(): OrcaPersistedState {
  const tabs = createDefaultTabs();
  return {
    version: ORCA_VERSION,
    buddy: 'pod',
    syncThemeWithBuddy: true,
    palette: 'ocean',
    colorMode: 'dark',
    wallpaper: 'ocean',
    tabLayout: 'auto',
    searchEngine: 'google',
    shieldLevel: 'medium',
    totalAdsBlocked: 0,
    siteShieldDisabled: {},
    tabs,
    activeTabId: tabs[0].id,
    closedTabs: [],
    shortcuts: DEFAULT_SHORTCUTS,
    bookmarks: [],
    history: [],
    autoSleepTabs: true,
    optInCrashReports: false,
    httpsOnly: true,
    blockThirdPartyCookies: true,
    defaultZoom: 1,
    showBookmarksBar: true,
    language: 'en',
    homepage: 'orca://newtab',
    startupBehavior: 'resume',
    permissions: {},
    experimental: {
      smoothScrolling: true,
      compactChrome: false,
      showTabPreview: true,
      agressiveSleep: false,
      askSaveLocation: false,
    },
    gamesUnlocked: false,
    aspectUnlocked: false,
    echoHighScore: 0,
    gameHighScores: {},
    fishCollected: 0,
  };
}

export function inferFaviconFromDomain(domain: string): FaviconKey {
  const d = domain.toLowerCase();
  if (d.includes('wikipedia')) return 'wiki';
  if (d.includes('mozilla') || d.includes('mdn')) return 'mdn';
  if (d.includes('github')) return 'github';
  if (d.includes('openstreetmap') || d.includes('map')) return 'map';
  if (d.includes('archive')) return 'archive';
  if (d.includes('duckduckgo')) return 'ddg';
  if (d.includes('mastodon')) return 'mastodon';
  if (d.includes('orca://game') || d.includes('orca://arcade')) return 'game';
  if (d.includes('orca://settings')) return 'settings';
  if (d.includes('orca://bookmarks')) return 'bookmark';
  if (d.includes('orca://history')) return 'history';
  if (d.includes('orca://downloads')) return 'download';
  if (d.includes('orca://extensions')) return 'extension';
  if (d.includes('orca://')) return 'orca';
  if (d.includes('music') || d.includes('bandcamp')) return 'music';
  if (d.includes('book') || d.includes('gutenberg')) return 'book';
  return 'globe';
}

export function extractDomain(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('orca://')) return trimmed.toLowerCase();
  try {
    const u = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    return u.hostname.replace(/^www\./, '');
  } catch {
    return trimmed.replace(/^https?:\/\//, '').split('/')[0] || 'web';
  }
}

export function prettyTitleFromUrl(rawUrl: string): string {
  const domain = extractDomain(rawUrl);
  if (domain.includes('wikipedia')) return 'Orca — Wikipedia';
  if (domain.includes('mozilla')) return 'CSS Container Queries — MDN';
  if (domain.includes('github')) return 'Liliana90-ux/Orca — GitHub';
  if (domain.includes('openstreetmap')) return 'OpenStreetMap — Puget Sound';
  if (domain.includes('archive.org')) return 'Ocean Atlas — Internet Archive';
  if (domain.includes('mastodon')) return 'Mastodon — Open Social Web';
  if (domain.includes('duckduckgo')) return 'DuckDuckGo — Private Search';
  const label = domain.split('.')[0] || 'Page';
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function isProbablyUrl(input: string): boolean {
  const s = input.trim();
  if (!s) return false;
  if (s.startsWith('orca://') || s.startsWith('http://') || s.startsWith('https://')) return true;
  if (/\s/.test(s)) return false;
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(s);
}

export function searchUrlFor(engine: SearchEngineId, query: string): string {
  const eng = SEARCH_ENGINES[engine];
  return `https://${eng.domain}${eng.searchPath}${encodeURIComponent(query)}`;
}

export function formatBytes(bytes: number): string {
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
}

export function relativeTimeLabel(timestamp: number): string {
  const delta = Date.now() - timestamp;
  if (delta < 60_000) return 'Just now';
  if (delta < 3_600_000) return `${Math.floor(delta / 60_000)} min ago`;
  if (delta < 86_400_000) return `${Math.floor(delta / 3_600_000)} hr ago`;
  return new Date(timestamp).toLocaleDateString();
}

export function makeBookmark(url: string, title: string): BookmarkItem {
  return {
    id: `bm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: title || prettyTitleFromUrl(url),
    url,
    domain: extractDomain(url),
    favicon: inferFaviconFromDomain(extractDomain(url)),
    folder: 'Bookmarks bar',
    createdAt: Date.now(),
  };
}

export function makeHistoryRecord(url: string, title: string): HistoryRecord {
  return {
    id: `hr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    url,
    title: title || prettyTitleFromUrl(url),
    domain: extractDomain(url),
    favicon: inferFaviconFromDomain(extractDomain(url)),
    visitedAt: Date.now(),
    visitCount: 1,
  };
}

export const SETTINGS_SECTIONS: Array<{ id: SettingsSection; label: string; badge?: string }> = [
  { id: 'appearance', label: 'Appearance' },
  { id: 'home', label: 'Homepage & startup' },
  { id: 'search', label: 'Search' },
  { id: 'tabs', label: 'Tabs' },
  { id: 'privacy', label: 'Privacy & security' },
  { id: 'downloads', label: 'Downloads' },
  { id: 'languages', label: 'Languages' },
  { id: 'bookmarks', label: 'Bookmarks & history' },
  { id: 'extensions', label: 'Extensions', badge: 'Beta' },
  { id: 'experimental', label: 'Experimental' },
  { id: 'advanced', label: 'Advanced' },
  { id: 'about', label: 'About Orca' },
];

export const EMPTY_EXTENSION: InstalledExtension = {
  id: '',
  name: '',
  description: '',
  version: '',
  path: '',
  enabled: false,
  permissions: [],
};

export function migratePersistedState(raw: Partial<OrcaPersistedState>): OrcaPersistedState {
  const defaults = createDefaultState();
  const merged: OrcaPersistedState = {
    ...defaults,
    ...raw,
    tabs: Array.isArray(raw.tabs) ? raw.tabs : defaults.tabs,
    shortcuts: Array.isArray(raw.shortcuts) ? raw.shortcuts.slice(0, 8) : defaults.shortcuts,
    bookmarks: Array.isArray(raw.bookmarks) ? raw.bookmarks : [],
    history: Array.isArray(raw.history) ? raw.history : [],
    closedTabs: Array.isArray(raw.closedTabs) ? raw.closedTabs : [],
    siteShieldDisabled:
      raw.siteShieldDisabled && typeof raw.siteShieldDisabled === 'object' ? raw.siteShieldDisabled : {},
    permissions: raw.permissions && typeof raw.permissions === 'object' ? raw.permissions : {},
    experimental: { ...defaults.experimental, ...(raw.experimental ?? {}) },
    gameHighScores: raw.gameHighScores && typeof raw.gameHighScores === 'object' ? raw.gameHighScores : {},
  };
  if (merged.tabs.length === 0) merged.tabs = defaults.tabs;
  if (!merged.tabs.some((t) => t.id === merged.activeTabId)) {
    merged.activeTabId = merged.tabs[0].id;
  }
  // Normalise legacy tab shapes.
  merged.tabs = merged.tabs.map((tab) => ({
    ...tab,
    pinned: Boolean(tab.pinned),
    muted: Boolean(tab.muted),
    private: Boolean(tab.private),
    blockedCount: typeof tab.blockedCount === 'number' ? tab.blockedCount : 0,
    history: Array.isArray(tab.history) && tab.history.length > 0 ? tab.history : [
      {
        url: tab.url,
        title: tab.title,
        domain: tab.domain,
        kind: tab.kind,
        favicon: tab.favicon,
        gameId: tab.gameId,
        pageId: tab.pageId,
      },
    ],
    historyIndex: typeof tab.historyIndex === 'number' ? tab.historyIndex : 0,
  }));
  return merged;
}
