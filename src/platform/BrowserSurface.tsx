import React, { useEffect, useRef, useState } from 'react';

interface BrowserSurfaceProps {
  tabId: string;
  url: string;
  onNavigation: (tabId: string, url: string, title?: string, canGoBack?: boolean) => void;
  onTitle: (tabId: string, title: string) => void;
}

const isWebAddress = (value: string) => /^https?:\/\//i.test(value);

/**
 * The actual webpage is rendered by a native platform view. The div below is
 * its geometry anchor; it lets each platform place its browser surface exactly
 * over Orca's content pane while keeping the React browser chrome shared.
 */
export const BrowserSurface: React.FC<BrowserSurfaceProps> = ({
  tabId,
  url,
  onNavigation,
  onTitle,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const lastRequestedUrlRef = useRef('');
  const androidRequestedUrlRef = useRef('');
  const callbacksRef = useRef({ onNavigation, onTitle });
  const [engineError, setEngineError] = useState<string | null>(null);

  useEffect(() => {
    callbacksRef.current = { onNavigation, onTitle };
  }, [onNavigation, onTitle]);

  // Windows: Electron WebContentsView, controlled through a context-isolated preload.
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
      callbacksRef.current.onNavigation(tabId, event.url, event.title, event.canGoBack);
    });
    const removeTitle = bridge.onTitle((event) => {
      if (event.tabId === tabId && event.title) callbacksRef.current.onTitle(tabId, event.title);
    });
    const removeError = bridge.onError((event) => {
      if (event.tabId === tabId) setEngineError(event.message || 'The page could not be loaded.');
    });

    const resizeObserver = new ResizeObserver(updateBounds);
    resizeObserver.observe(host);
    window.addEventListener('resize', updateBounds);
    window.addEventListener('scroll', updateBounds, true);
    updateBounds();

    return () => {
      removeNavigation();
      removeTitle();
      removeError();
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateBounds);
      window.removeEventListener('scroll', updateBounds, true);
      bridge.setBrowserBounds(tabId, { x: 0, y: 0, width: 0, height: 0, visible: false });
    };
  }, [tabId, window.orcaDesktop?.platform]);

  useEffect(() => {
    const bridge = window.orcaDesktop;
    if (!bridge || !isWebAddress(url) || lastRequestedUrlRef.current === url) return;
    lastRequestedUrlRef.current = url;
    void bridge.navigate(tabId, url).catch((error: unknown) => {
      setEngineError(error instanceof Error ? error.message : 'Navigation failed.');
    });
  }, [tabId, url]);

  // Android: the local app WebView asks MainActivity to position a native WebView
  // sibling over this viewport. Website content never receives the JS bridge.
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
      const custom = event as CustomEvent<{ tabId?: string; url?: string; title?: string; canGoBack?: boolean }>;
      if (custom.detail?.tabId === tabId && custom.detail.url && isWebAddress(custom.detail.url)) {
        androidRequestedUrlRef.current = custom.detail.url;
        setEngineError(null);
        callbacksRef.current.onNavigation(tabId, custom.detail.url, custom.detail.title, custom.detail.canGoBack);
      }
    };
    const onError = (event: Event) => {
      const custom = event as CustomEvent<{ tabId?: string; message?: string }>;
      if (custom.detail?.tabId === tabId) setEngineError(custom.detail?.message || 'The page could not be loaded.');
    };

    window.addEventListener('orca:android-navigation', onNavigation);
    window.addEventListener('orca:android-error', onError);
    const resizeObserver = new ResizeObserver(updateBounds);
    resizeObserver.observe(host);
    window.addEventListener('resize', updateBounds);
    window.addEventListener('scroll', updateBounds, true);
    updateBounds();

    return () => {
      window.removeEventListener('orca:android-navigation', onNavigation);
      window.removeEventListener('orca:android-error', onError);
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateBounds);
      window.removeEventListener('scroll', updateBounds, true);
      bridge.hide(tabId);
    };
  }, [tabId, window.OrcaAndroid]);

  useEffect(() => {
    const bridge = window.OrcaAndroid;
    if (bridge && isWebAddress(url) && androidRequestedUrlRef.current !== url) {
      androidRequestedUrlRef.current = url;
      bridge.openUrl(tabId, url);
    }
  }, [url]);

  useEffect(() => {
    const onHistory = (event: Event) => {
      const detail = (event as CustomEvent<{ tabId?: string; direction?: 'back' | 'forward' }>).detail;
      if (detail?.tabId !== tabId) return;
      if (window.OrcaAndroid) {
        if (detail.direction === 'back') {
          if (window.OrcaAndroid.canGoBack(tabId)) window.OrcaAndroid.goBack(tabId);
          else window.dispatchEvent(new CustomEvent('orca:history-fallback', { detail }));
        }
        if (detail.direction === 'forward') {
          if (window.OrcaAndroid.canGoForward(tabId)) window.OrcaAndroid.goForward(tabId);
          else window.dispatchEvent(new CustomEvent('orca:history-fallback', { detail }));
        }
      } else if (window.orcaDesktop) {
        if (detail.direction === 'back') window.orcaDesktop.back(tabId);
        if (detail.direction === 'forward') window.orcaDesktop.forward(tabId);
      }
    };
    window.addEventListener('orca:history', onHistory);
    return () => window.removeEventListener('orca:history', onHistory);
  }, [tabId]);

  useEffect(() => {
    const onReload = (event: Event) => {
      const detail = (event as CustomEvent<{ tabId?: string }>).detail;
      if (detail?.tabId !== tabId) return;
      if (window.OrcaAndroid) window.OrcaAndroid.reload(tabId);
      else window.orcaDesktop?.reload(tabId);
    };
    window.addEventListener('orca:reload-tab', onReload);
    return () => window.removeEventListener('orca:reload-tab', onReload);
  }, [tabId]);

  return (
    <div ref={hostRef} className="relative h-full w-full overflow-hidden" style={{ background: '#fff' }}>
      {!window.orcaDesktop && !window.OrcaAndroid && (
        <div className="flex h-full items-center justify-center p-6 text-center" style={{ background: 'var(--bg-page)' }}>
          <div className="max-w-sm rounded-2xl p-5" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
            <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Native browser engine required</div>
            <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Run Orca as the Windows Electron app or the Android app to load full websites. A normal browser preview cannot embed many sites safely or reliably.
            </p>
          </div>
        </div>
      )}
      {engineError && (
        <div className="absolute inset-x-3 top-3 z-10 rounded-xl px-3 py-2 text-xs" style={{ background: '#fff1f0', color: '#9f2d26', border: '1px solid #f2b9b4' }}>
          {engineError}
        </div>
      )}
    </div>
  );
};
