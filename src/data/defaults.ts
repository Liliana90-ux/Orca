import {
  BrowserTab,
  BuddyId,
  BuddyMeta,
  ExtensionItem,
  FaviconKey,
  OrcaPersistedState,
  SearchEngineId,
  ShortcutItem,
  ThemePaletteId,
  WallpaperId,
} from '../types/orca';

export const ORCA_VERSION = '1.4.2';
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
  { id: SearchEngineId; name: string; short: string; domain: string; placeholder: string }
> = {
  google: {
    id: 'google',
    name: 'Google',
    short: 'Google',
    domain: 'google.com',
    placeholder: 'Search with Google or enter address',
  },
  bing: {
    id: 'bing',
    name: 'Bing',
    short: 'Bing',
    domain: 'bing.com',
    placeholder: 'Search with Bing or enter address',
  },
  duckduckgo: {
    id: 'duckduckgo',
    name: 'DuckDuckGo',
    short: 'DuckDuckGo',
    domain: 'duckduckgo.com',
    placeholder: 'Search privately with DuckDuckGo or enter address',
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
    url: 'https://github.com/orca-browser/orca',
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

export const DEFAULT_EXTENSIONS: ExtensionItem[] = [
  {
    id: 'ext-clearurls',
    name: 'ClearURLs',
    description: 'Removes tracking query parameters from links using static rules.',
    version: '1.26.1',
    enabled: true,
  },
  {
    id: 'ext-darkreader',
    name: 'Gentle Contrast',
    description: 'Softens harsh white pages to match your active browser theme.',
    version: '0.9.4',
    enabled: true,
  },
  {
    id: 'ext-sponsorskip',
    name: 'SponsorSkip',
    description: 'Skips community-marked sponsor segments in videos.',
    version: '5.5.0',
    enabled: false,
  },
  {
    id: 'ext-vimlite',
    name: 'KeyScroll Lite',
    description: 'Lightweight j/k keyboard scrolling and tab-switching hints.',
    version: '0.4.2',
    enabled: false,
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

export const SAMPLE_DOWNLOAD_FILES = [
  { filename: 'salish-sea-field-guide.pdf', size: '4.2 MB' },
  { filename: 'easylist-rules-2026.txt', size: '1.8 MB' },
  { filename: 'orca-wallpaper-pack.zip', size: '12.6 MB' },
  { filename: 'css-grid-reference.pdf', size: '860 KB' },
  { filename: 'pod-sticker-sheet.svg', size: '142 KB' },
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

export function createDefaultTabs(): BrowserTab[] {
  const t1 = createNewTab('tab-newtab');
  const t2: BrowserTab = {
    id: 'tab-wiki',
    title: 'Orca — Wikipedia',
    url: 'https://en.wikipedia.org/wiki/Orca',
    domain: 'en.wikipedia.org',
    favicon: 'wiki',
    kind: 'site',
    status: 'awake',
    blockedCount: 4,
    history: [
      {
        url: 'https://en.wikipedia.org/wiki/Orca',
        title: 'Orca — Wikipedia',
        domain: 'en.wikipedia.org',
        kind: 'site',
        favicon: 'wiki',
      },
    ],
    historyIndex: 0,
  };
  const t3: BrowserTab = {
    id: 'tab-mdn',
    title: 'CSS Container Queries — MDN',
    url: 'https://developer.mozilla.org/en-US/docs/Web/CSS',
    domain: 'developer.mozilla.org',
    favicon: 'mdn',
    kind: 'site',
    status: 'awake',
    blockedCount: 2,
    history: [
      {
        url: 'https://developer.mozilla.org/en-US/docs/Web/CSS',
        title: 'CSS Container Queries — MDN',
        domain: 'developer.mozilla.org',
        kind: 'site',
        favicon: 'mdn',
      },
    ],
    historyIndex: 0,
  };
  const t4: BrowserTab = {
    id: 'tab-asleep',
    title: 'OpenStreetMap — Puget Sound',
    url: 'https://www.openstreetmap.org',
    domain: 'openstreetmap.org',
    favicon: 'map',
    kind: 'site',
    status: 'asleep',
    memorySavedMb: 148,
    blockedCount: 3,
    history: [
      {
        url: 'https://www.openstreetmap.org',
        title: 'OpenStreetMap — Puget Sound',
        domain: 'openstreetmap.org',
        kind: 'site',
        favicon: 'map',
      },
    ],
    historyIndex: 0,
  };
  const t5: BrowserTab = {
    id: 'tab-stuck',
    title: 'Wayback Snapshot — Archive',
    url: 'https://archive.org/details/ocean-atlas',
    domain: 'archive.org',
    favicon: 'archive',
    kind: 'site',
    status: 'stuck',
    blockedCount: 7,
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
  return [t1, t2, t3, t4, t5];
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
    totalAdsBlocked: 97,
    siteShieldDisabled: {},
    tabs,
    activeTabId: tabs[0].id,
    closedTabs: [],
    shortcuts: DEFAULT_SHORTCUTS,
    extensions: DEFAULT_EXTENSIONS,
    autoSleepTabs: true,
    optInCrashReports: false,
    httpsOnly: true,
    blockThirdPartyCookies: true,
    aspectUnlocked: false,
    echoHighScore: 0,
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
  if (d.includes('orca://aspect')) return 'aspect';
  if (d.includes('orca://offline')) return 'offline';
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
  if (domain.includes('github')) return 'orca-browser/orca — GitHub';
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
