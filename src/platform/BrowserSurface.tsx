import React, { useEffect, useRef, useState } from 'react';
import { AlertCircleIcon, ArrowLeftIcon, ArrowRightIcon, ReloadIcon, SearchIcon } from '../components/Icons';

interface BrowserSurfaceProps {
  tabId: string;
  url: string;
  zoom: number;
  isPrivate: boolean;
  onNavigation: (tabId: string, url: string, title?: string, canGoBack?: boolean, canGoForward?: boolean) => void;
  onTitle: (tabId: string, title: string) => void;
  onFavicon: (tabId: string, favicon: string) => void;
  onError: (tabId: string, message: string, errorCode?: number) => void;
  onLoading: (tabId: string, loading: boolean, progress: number) => void;
  onReload: (tabId: string) => void;
  onGoBack: (tabId: string) => void;
  onGoForward: (tabId: string) => void;
  onNavigateInput: (input: string) => void;
}

const isWebAddress = (value: string) => /^https?:\/\//i.test(value);

/**
 * The webpage itself is rendered by a native platform view (Electron
 * WebContentsView or Android WebView). This component is the geometry anchor
 * and state bridge for that native surface. It reports its exact pixel
 * rectangle on every layout change so the native view tracks the available
 * viewport continuously.
 */
export const BrowserSurface: React.FC<BrowserSurfaceProps> = ({
  tabId,
  url,
  zoom,
  isPrivate,
  onNavigation,
  onTitle,
  onFavicon,
  onError,
  onLoading,
  onReload,
  onGoBack,
  onGoForward,
  onNavigateInput,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const lastRequestedUrlRef = useRef('');
  const callbacksRef = useRef({
    onNavigation,
    onTitle,
    onFavicon,
    onError,
    onLoading,
    onReload,
    onGoBack,
    onGoForward,
    onNavigateInput,
  });
  const [engineError, setEngineError] = useState<{ message: string; code?: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    callbacksRef.current = {
      onNavigation,
      onTitle,
      onFavicon,
      onError,
      onLoading,
      onReload,
      onGoBack,
      onGoForward,
      onNavigateInput,
    };
  }, [onNavigation, onTitle, onFavicon, onError, onLoading, onReload, onGoBack, onGoForward, onNavigateInput]);

  // Windows: Electron WebContentsView controlled through a context-isolated preload.
  useEffect(() => {
    const bridge = window.orcaDesktop;
    const host = hostRef.current;
    if (!bridge || !host) return;

    const updateBounds = () => {
      const rect = host.getBoundingClientRect();
      bridge.setBrowserBounds(tabId, {
        x: rect.left,
        y: rect.top,
        width: rect.width,
        height: rect.height,
        visible: rect.width > 1 && rect.height > 1,
      });
    };
    const removeNavigation = bridge.onNavigation((event) => {
      if (event.tabId !== tabId || !event.url || !isWebAddress(event.url)) return;
      lastRequestedUrlRef.current = event.url;
      setEngineError(null);
      callbacksRef.current.onNavigation(tabId, event.url, event.title, event.canGoBack, event.canGoForward);
    });
    const removeTitle = bridge.onTitle((event) => {
      if (event.tabId === tabId && event.title) callbacksRef.current.onTitle(tabId, event.title);
    });
    const removeFavicon = bridge.onFavicon((event) => {
      if (event.tabId === tabId && event.favicon) callbacksRef.current.onFavicon(tabId, event.favicon);
    });
    const removeError = bridge.onError((event) => {
      if (event.tabId !== tabId) return;
      const message = event.message || 'The page could not be loaded.';
      setEngineError({ message, code: event.errorCode });
      callbacksRef.current.onError(tabId, message, event.errorCode);
    });
    const removeLoading = bridge.onLoading((event) => {
      if (event.tabId !== tabId) return;
      setLoading(Boolean(event.loading));
      setProgress(typeof event.progress === 'number' ? event.progress : event.loading ? 0.1 : 1);
      callbacksRef.current.onLoading(tabId, Boolean(event.loading), typeof event.progress === 'number' ? event.progress : 0);
    });

    const resizeObserver = new ResizeObserver(updateBounds);
    resizeObserver.observe(host);
    window.addEventListener('resize', updateBounds);
    window.addEventListener('scroll', updateBounds, true);
    updateBounds();

    return () => {
      removeNavigation();
      removeTitle();
      removeFavicon();
      removeError();
      removeLoading();
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateBounds);
      window.removeEventListener('scroll', updateBounds, true);
      bridge.setBrowserBounds(tabId, { x: 0, y: 0, width: 0, height: 0, visible: false });
    };
  }, [tabId, window.orcaDesktop?.platform]);

  // Android: the local app WebView asks MainActivity to position a native
  // WebView sibling over this viewport. Website content never receives the bridge.
  useEffect(() => {
    const bridge = window.OrcaAndroid;
    const host = hostRef.current;
    if (!bridge || !host) return;

    const updateBounds = () => {
      const rect = host.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      bridge.setBounds(
        tabId,
        Math.round(rect.left * ratio),
        Math.round(rect.top * ratio),
        Math.round(rect.width * ratio),
        Math.round(rect.height * ratio),
        rect.width > 1 && rect.height > 1
      );
    };
    const onNavigation = (event: Event) => {
      const custom = event as CustomEvent<{
        tabId?: string;
        url?: string;
        title?: string;
        canGoBack?: boolean;
        canGoForward?: boolean;
        favicon?: string;
      }>;
      if (custom.detail?.tabId !== tabId || !custom.detail.url || !isWebAddress(custom.detail.url)) return;
      lastRequestedUrlRef.current = custom.detail.url;
      setEngineError(null);
      callbacksRef.current.onNavigation(
        tabId,
        custom.detail.url,
        custom.detail.title,
        custom.detail.canGoBack,
        custom.detail.canGoForward
      );
    };
    const onTitle = (event: Event) => {
      const custom = event as CustomEvent<{ tabId?: string; title?: string }>;
      if (custom.detail?.tabId === tabId && custom.detail.title) {
        callbacksRef.current.onTitle(tabId, custom.detail.title);
      }
    };
    const onFaviconEvent = (event: Event) => {
      const custom = event as CustomEvent<{ tabId?: string; favicon?: string }>;
      if (custom.detail?.tabId === tabId && custom.detail.favicon) {
        callbacksRef.current.onFavicon(tabId, custom.detail.favicon);
      }
    };
    const onError = (event: Event) => {
      const custom = event as CustomEvent<{ tabId?: string; message?: string }>;
      if (custom.detail?.tabId !== tabId) return;
      const message = custom.detail?.message || 'The page could not be loaded.';
      setEngineError({ message });
      callbacksRef.current.onError(tabId, message);
    };
    const onLoadingEvent = (event: Event) => {
      const custom = event as CustomEvent<{ tabId?: string; loading?: boolean; progress?: number }>;
      if (custom.detail?.tabId !== tabId) return;
      const isLoading = Boolean(custom.detail.loading);
      setLoading(isLoading);
      setProgress(typeof custom.detail.progress === 'number' ? custom.detail.progress : isLoading ? 0.1 : 1);
      callbacksRef.current.onLoading(tabId, isLoading, typeof custom.detail.progress === 'number' ? custom.detail.progress : 0);
    };

    window.addEventListener('orca:android-navigation', onNavigation);
    window.addEventListener('orca:android-title', onTitle);
    window.addEventListener('orca:android-favicon', onFaviconEvent);
    window.addEventListener('orca:android-error', onError);
    window.addEventListener('orca:android-loading', onLoadingEvent);
    const resizeObserver = new ResizeObserver(updateBounds);
    resizeObserver.observe(host);
    window.addEventListener('resize', updateBounds);
    window.addEventListener('scroll', updateBounds, true);
    updateBounds();

    return () => {
      window.removeEventListener('orca:android-navigation', onNavigation);
      window.removeEventListener('orca:android-title', onTitle);
      window.removeEventListener('orca:android-favicon', onFaviconEvent);
      window.removeEventListener('orca:android-error', onError);
      window.removeEventListener('orca:android-loading', onLoadingEvent);
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateBounds);
      window.removeEventListener('scroll', updateBounds, true);
      bridge.hide(tabId);
    };
  }, [tabId, window.OrcaAndroid]);

  // Navigate when the URL changes.
  useEffect(() => {
    if (!isWebAddress(url) || lastRequestedUrlRef.current === url) return;
    lastRequestedUrlRef.current = url;
    setEngineError(null);
    if (window.orcaDesktop) {
      void window.orcaDesktop.navigate(tabId, url).catch((error: unknown) => {
        const message = error instanceof Error ? error.message : 'Navigation failed.';
        setEngineError({ message });
        callbacksRef.current.onError(tabId, message);
      });
    } else if (window.OrcaAndroid) {
      window.OrcaAndroid.openUrl(tabId, url);
    }
  }, [tabId, url]);

  // Keep the private flag in sync (main recreates the native view if needed).
  useEffect(() => {
    window.orcaDesktop?.setPrivate(tabId, isPrivate);
  }, [tabId, isPrivate]);

  // Apply page zoom.
  useEffect(() => {
    if (window.orcaDesktop) window.orcaDesktop.setZoom(tabId, zoom);
    else if (window.OrcaAndroid) window.OrcaAndroid.setZoom(tabId, zoom);
  }, [tabId, zoom]);

  return (
    <div ref={hostRef} className="relative h-full w-full overflow-hidden" style={{ background: '#fff' }}>
      {loading && (
        <div
          className="absolute top-0 left-0 h-[2px] z-20 transition-[width] duration-150"
          style={{ width: `${Math.max(4, Math.min(100, progress * 100))}%`, background: 'var(--accent)' }}
        />
      )}
      {!window.orcaDesktop && !window.OrcaAndroid && (
        <div
          className="flex h-full items-center justify-center p-6 text-center"
          style={{ background: 'var(--bg-page)' }}
        >
          <div
            className="max-w-sm rounded-2xl p-5"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
          >
            <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Native browser engine required
            </div>
            <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Run Orca as the Windows app or the Android app to load full websites. A plain web preview cannot
              embed many sites safely or reliably.
            </p>
          </div>
        </div>
      )}
      {engineError && (
        <div className="absolute inset-0 overflow-y-auto" style={{ background: 'var(--bg-page)' }}>
          <div className="mx-auto flex min-h-full max-w-lg flex-col items-center justify-center p-6 text-center">
            <div
              className="flex h-12 w-12 items-center justify-center rounded-2xl"
              style={{ background: 'var(--warm-soft)', color: 'var(--warm)' }}
            >
              <AlertCircleIcon size={24} />
            </div>
            <h1 className="font-display mt-3 text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
              This page could not be loaded
            </h1>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              {engineError.code ? `Error ${engineError.code} · ` : ''}
              {engineError.message}
            </p>
            <p className="mt-3 max-w-sm break-all rounded-xl px-3 py-2 text-[11px]" style={{ background: 'var(--bg-surface)', color: 'var(--text-secondary)', border: '1px solid var(--border-subtle)' }}>
              {url}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => onReload(tabId)}
                className="flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition hover:brightness-110"
                style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}
              >
                <ReloadIcon size={13} />
                Reload
              </button>
              <button
                type="button"
                onClick={() => onGoBack(tabId)}
                className="flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition hover:bg-[var(--bg-hover)]"
                style={{ background: 'var(--bg-surface)', color: 'var(--text-primary)', border: '1px solid var(--border-subtle)' }}
              >
                <ArrowLeftIcon size={13} />
                Back
              </button>
              <button
                type="button"
                onClick={() => onGoForward(tabId)}
                className="flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition hover:bg-[var(--bg-hover)]"
                style={{ background: 'var(--bg-surface)', color: 'var(--text-primary)', border: '1px solid var(--border-subtle)' }}
              >
                <ArrowRightIcon size={13} />
                Forward
              </button>
            </div>
            <form
              className="mt-5 flex w-full max-w-sm items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const value = (e.currentTarget.elements.namedItem('q') as HTMLInputElement).value;
                if (value.trim()) onNavigateInput(value);
              }}
            >
              <div
                className="flex flex-1 items-center gap-2 rounded-full px-3 py-2"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border-strong)' }}
              >
                <SearchIcon size={13} />
                <input
                  name="q"
                  type="text"
                  placeholder="Search or enter address"
                  className="min-w-0 flex-1 bg-transparent text-xs outline-none"
                  style={{ color: 'var(--text-primary)' }}
                />
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
