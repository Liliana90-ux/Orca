interface OrcaBrowserBounds {
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
}

interface OrcaBrowserEvent {
  tabId: string;
  url?: string;
  title?: string;
  message?: string;
  errorCode?: number;
  canGoBack?: boolean;
}

interface OrcaDesktopBridge {
  platform: 'electron';
  setBrowserBounds(tabId: string, bounds: OrcaBrowserBounds): void;
  navigate(tabId: string, url: string): Promise<void>;
  back(tabId: string): void;
  forward(tabId: string): void;
  reload(tabId: string): void;
  closeTab(tabId: string): void;
  onNavigation(callback: (event: OrcaBrowserEvent) => void): () => void;
  onTitle(callback: (event: OrcaBrowserEvent) => void): () => void;
  onError(callback: (event: OrcaBrowserEvent) => void): () => void;
  onDownloadProgress(callback: (event: Record<string, unknown>) => void): () => void;
}

interface OrcaAndroidBridge {
  openUrl(tabId: string, url: string): void;
  setBounds(tabId: string, x: number, y: number, width: number, height: number, visible: boolean): void;
  hide(tabId: string): void;
  closeTab(tabId: string): void;
  goBack(tabId: string): void;
  goForward(tabId: string): void;
  reload(tabId: string): void;
  canGoBack(tabId: string): boolean;
  canGoForward(tabId: string): boolean;
}

declare global {
  interface Window {
    orcaDesktop?: OrcaDesktopBridge;
    OrcaAndroid?: OrcaAndroidBridge;
  }
}

export {};
