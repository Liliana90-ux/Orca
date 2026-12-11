export interface OrcaBrowserBounds {
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
}

export interface OrcaBrowserEvent {
  tabId: string;
  url?: string;
  title?: string;
  message?: string;
  errorCode?: number;
  canGoBack?: boolean;
  canGoForward?: boolean;
  favicon?: string;
  loading?: boolean;
  progress?: number;
  requestId?: number;
  matchCount?: number;
  activeMatch?: number;
}

export interface OrcaCookie {
  url: string;
  name: string;
  value: string;
  domain?: string;
  path?: string;
  secure?: boolean;
  httpOnly?: boolean;
}

export interface OrcaExtensionInfo {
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

export interface OrcaDownloadInfo {
  id: string;
  filename: string;
  received?: number;
  total?: number;
  percent: number;
  state: string;
  path?: string;
}

export interface OrcaDesktopBridge {
  platform: 'electron';
  setBrowserBounds(tabId: string, bounds: OrcaBrowserBounds): void;
  navigate(tabId: string, url: string): Promise<boolean>;
  back(tabId: string): void;
  forward(tabId: string): void;
  reload(tabId: string): void;
  stop(tabId: string): void;
  closeTab(tabId: string): void;
  setPrivate(tabId: string, isPrivate: boolean): void;
  findInPage(tabId: string, text: string, forward: boolean): void;
  stopFindInPage(tabId: string, clearSelection: boolean): void;
  setZoom(tabId: string, level: number): void;
  getZoom(tabId: string): Promise<number>;
  sendPrefs(prefs: Record<string, unknown>): void;
  respondPermission(id: number, status: 'allow' | 'deny'): void;
  persistExtensions(list: unknown[]): void;
  openExternal(url: string): Promise<boolean>;
  setContentSize(width: number, height: number): void;
  setLanguages(languages: string[]): void;
  clearData(options: { dataTypes?: string[]; since?: number }): Promise<void>;
  getCookies(domain?: string): Promise<OrcaCookie[]>;
  removeCookie(url: string, name: string): Promise<void>;
  clearCookies(): Promise<void>;
  requestPermission(permission: string, origin: string): Promise<string>;
  getPermission(permission: string, origin: string): Promise<string>;
  setPermission(permission: string, origin: string, status: 'allow' | 'deny' | 'ask'): Promise<void>;
  loadExtension(): Promise<OrcaExtensionInfo>;
  listExtensions(): Promise<OrcaExtensionInfo[]>;
  removeExtension(id: string): Promise<boolean>;
  setExtensionEnabled(id: string, enabled: boolean): Promise<boolean>;
  openDownload(id: string): Promise<void>;
  showDownloadInFolder(id: string): Promise<void>;
  onNavigation(callback: (event: OrcaBrowserEvent) => void): () => void;
  onTitle(callback: (event: OrcaBrowserEvent) => void): () => void;
  onFavicon(callback: (event: OrcaBrowserEvent) => void): () => void;
  onError(callback: (event: OrcaBrowserEvent) => void): () => void;
  onLoading(callback: (event: OrcaBrowserEvent) => void): () => void;
  onFindResult(callback: (event: OrcaBrowserEvent) => void): () => void;
  onDownloadProgress(callback: (event: OrcaDownloadInfo) => void): () => void;
  onExtensionChanged(callback: () => void): () => void;
  onShieldBlocked(callback: (event: { tabId: string; host: string }) => void): () => void;
  onNewTabRequest(callback: (event: { url: string }) => void): () => void;
}

export interface OrcaAndroidBridge {
  platform: 'android';
  openUrl(tabId: string, url: string): void;
  setBounds(tabId: string, x: number, y: number, width: number, height: number, visible: boolean): void;
  hide(tabId: string): void;
  closeTab(tabId: string): void;
  goBack(tabId: string): void;
  goForward(tabId: string): void;
  reload(tabId: string): void;
  stop(tabId: string): void;
  canGoBack(tabId: string): boolean;
  canGoForward(tabId: string): boolean;
  findInPage(tabId: string, text: string, forward: boolean): void;
  stopFindInPage(tabId: string, clearSelection: boolean): void;
  setZoom(tabId: string, scale: number): void;
  clearCache(): void;
  clearCookies(): void;
  respondPermission(id: number, allow: boolean): void;
}

declare global {
  interface Window {
    orcaDesktop?: OrcaDesktopBridge;
    OrcaAndroid?: OrcaAndroidBridge;
  }
}

export {};
