export type BuddyId = 'pod' | 'nimbus' | 'bolt' | 'mika';

export type ThemePaletteId = 'ocean' | 'warm-grey' | 'steel-blue' | 'pastel-pink';

export type ColorMode = 'dark' | 'light';

export type TabLayoutMode = 'auto' | 'horizontal' | 'vertical';

export type SearchEngineId = 'google' | 'bing' | 'duckduckgo';

export type WallpaperId = 'ocean' | 'kelp' | 'tide' | 'minimal';

export type ShieldLevel = 'light' | 'medium' | 'strict';

export type BuddyMood =
  | 'idle'
  | 'happy'
  | 'download'
  | 'celebrate'
  | 'offline'
  | 'flop'
  | 'dive';

export type FaviconKey =
  | 'orca'
  | 'mdn'
  | 'wiki'
  | 'map'
  | 'archive'
  | 'github'
  | 'ddg'
  | 'mastodon'
  | 'search'
  | 'globe'
  | 'aspect'
  | 'offline'
  | 'music'
  | 'book';

export type TabKind = 'newtab' | 'site' | 'search' | 'aspect' | 'offline';

export type TabStatus = 'awake' | 'asleep' | 'stuck';

export interface HistoryEntry {
  url: string;
  title: string;
  domain: string;
  kind: TabKind;
  favicon: FaviconKey;
  searchQuery?: string;
  searchEngine?: SearchEngineId;
}

export interface BrowserTab {
  id: string;
  title: string;
  url: string;
  domain: string;
  favicon: FaviconKey;
  kind: TabKind;
  status: TabStatus;
  memorySavedMb?: number;
  searchQuery?: string;
  searchEngine?: SearchEngineId;
  blockedCount: number;
  history: HistoryEntry[];
  historyIndex: number;
  pinned?: boolean;
}

export interface ShortcutItem {
  id: string;
  title: string;
  url: string;
  domain: string;
  favicon: FaviconKey;
  color: string;
}

export interface ExtensionItem {
  id: string;
  name: string;
  description: string;
  version: string;
  enabled: boolean;
}

export interface DownloadItem {
  id: string;
  filename: string;
  size: string;
  progress: number;
  status: 'downloading' | 'done' | 'failed';
  timeLabel: string;
}

export type SettingsSection =
  | 'appearance'
  | 'tabs'
  | 'privacy'
  | 'extensions'
  | 'sync'
  | 'about';

export interface BuddyMeta {
  id: BuddyId;
  name: string;
  role: string;
  tagline: string;
  palette: ThemePaletteId;
  paletteLabel: string;
  swatch: string;
  lines: {
    greeting: string;
    pet: string[];
    download: string;
    adBlocked: string;
    celebrate: string;
    offline: string;
    flop: string;
    shieldOff: string;
  };
}

export interface OrcaPersistedState {
  version: string;
  buddy: BuddyId;
  syncThemeWithBuddy: boolean;
  palette: ThemePaletteId;
  colorMode: ColorMode;
  wallpaper: WallpaperId;
  tabLayout: TabLayoutMode;
  searchEngine: SearchEngineId;
  shieldLevel: ShieldLevel;
  totalAdsBlocked: number;
  siteShieldDisabled: Record<string, boolean>;
  tabs: BrowserTab[];
  activeTabId: string;
  closedTabs: BrowserTab[];
  shortcuts: ShortcutItem[];
  extensions: ExtensionItem[];
  autoSleepTabs: boolean;
  optInCrashReports: boolean;
  httpsOnly: boolean;
  blockThirdPartyCookies: boolean;
  aspectUnlocked: boolean;
  echoHighScore: number;
}
