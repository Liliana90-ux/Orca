export type BuddyId = 'pod' | 'nimbus' | 'bolt' | 'mika';

export type ThemePaletteId = 'ocean' | 'warm-grey' | 'steel-blue' | 'pastel-pink';

export type ColorMode = 'dark' | 'light';

export type TabLayoutMode = 'auto' | 'horizontal' | 'vertical';

export type SearchEngineId = 'google' | 'bing' | 'duckduckgo';

export type WallpaperId = 'ocean' | 'kelp' | 'tide' | 'minimal';

export type ShieldLevel = 'off' | 'light' | 'medium' | 'strict';

export type GameId =
  | 'echo'
  | 'reconnect'
  | 'aspect'
  | 'popup-panic'
  | 'ram-garden'
  | 'tracker-tag'
  | 'deep-dive'
  | 'barrel-roll';

export type TabKind = 'newtab' | 'site' | 'search' | 'game' | 'internal';

export type InternalPageId =
  | 'settings'
  | 'bookmarks'
  | 'history'
  | 'downloads'
  | 'extensions'
  | 'arcade'
  | 'about'
  | 'donate';

export type TabStatus = 'awake' | 'asleep' | 'stuck';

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
  | 'book'
  | 'game'
  | 'settings'
  | 'bookmark'
  | 'history'
  | 'download'
  | 'extension';

export interface HistoryEntry {
  url: string;
  title: string;
  domain: string;
  kind: TabKind;
  favicon: FaviconKey;
  searchQuery?: string;
  searchEngine?: SearchEngineId;
  gameId?: GameId;
  pageId?: InternalPageId;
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
  gameId?: GameId;
  pageId?: InternalPageId;
  private?: boolean;
  pinned?: boolean;
  muted?: boolean;
  blockedCount: number;
  history: HistoryEntry[];
  historyIndex: number;
}

export interface ShortcutItem {
  id: string;
  title: string;
  url: string;
  domain: string;
  favicon: FaviconKey;
  color: string;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  domain: string;
  favicon: FaviconKey;
  folder: string;
  createdAt: number;
}

export interface HistoryRecord {
  id: string;
  url: string;
  title: string;
  domain: string;
  favicon: FaviconKey;
  visitedAt: number;
  visitCount: number;
}

export interface InstalledExtension {
  id: string;
  name: string;
  description: string;
  version: string;
  path: string;
  enabled: boolean;
  author?: string;
  manifestVersion?: number;
  permissions: string[];
}

export interface DownloadItem {
  id: string;
  filename: string;
  size: string;
  progress: number;
  status: 'downloading' | 'done' | 'failed';
  timeLabel: string;
  path?: string;
}

export interface SiteShieldOverride {
  disabled: boolean;
}

export interface ExperimentalFlags {
  smoothScrolling: boolean;
  compactChrome: boolean;
  showTabPreview: boolean;
  agressiveSleep: boolean;
  askSaveLocation: boolean;
}

export type SettingsSection =
  | 'appearance'
  | 'home'
  | 'search'
  | 'tabs'
  | 'privacy'
  | 'downloads'
  | 'languages'
  | 'bookmarks'
  | 'extensions'
  | 'experimental'
  | 'advanced'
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
  bookmarks: BookmarkItem[];
  history: HistoryRecord[];
  autoSleepTabs: boolean;
  optInCrashReports: boolean;
  httpsOnly: boolean;
  blockThirdPartyCookies: boolean;
  defaultZoom: number;
  showBookmarksBar: boolean;
  language: string;
  homepage: string;
  startupBehavior: 'newtab' | 'resume' | 'homepage';
  permissions: Record<string, 'allow' | 'deny' | 'ask'>;
  experimental: ExperimentalFlags;
  gamesUnlocked: boolean;
  aspectUnlocked: boolean;
  echoHighScore: number;
  gameHighScores: Record<string, number>;
  fishCollected: number;
}

export interface ExtensionManifestInfo {
  id: string;
  name: string;
  version: string;
  description?: string;
  author?: string;
  manifestVersion?: number;
  permissions: string[];
  path: string;
  enabled: boolean;
}
