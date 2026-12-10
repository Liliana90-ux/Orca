package com.orca.browser;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.URLUtil;
import android.widget.FrameLayout;

import org.json.JSONObject;

import java.io.File;
import java.util.ArrayList;
import java.util.concurrent.ConcurrentHashMap;
import java.util.List;
import java.util.Map;

public class MainActivity extends Activity {
    private FrameLayout root;
    private WebView appWebView;
    private String activeBrowserTabId;
    private final Map<String, WebView> browserViews = new ConcurrentHashMap<>();
    private final Map<String, FrameLayout.LayoutParams> browserLayouts = new ConcurrentHashMap<>();
    private final Map<String, Boolean> canGoBackState = new ConcurrentHashMap<>();
    private final Map<String, Boolean> canGoForwardState = new ConcurrentHashMap<>();
    private final Handler downloadHandler = new Handler(Looper.getMainLooper());
    private final List<Runnable> downloadPollers = new ArrayList<>();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.rgb(11, 30, 51));
        getWindow().setNavigationBarColor(Color.rgb(11, 30, 51));

        root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(11, 30, 51));

        appWebView = new WebView(this);
        configureWebView(appWebView, false);
        appWebView.addJavascriptInterface(new BrowserBridge(), "OrcaAndroid");
        appWebView.setWebChromeClient(new WebChromeClient());
        appWebView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                // The JavaScript bridge is exposed only to the bundled local UI.
                return !request.getUrl().toString().startsWith("file:///android_asset/www/");
            }
        });
        root.addView(appWebView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));

        setContentView(root);
        appWebView.loadUrl("file:///android_asset/www/index.html");
    }

    private void configureWebView(WebView view, boolean browserSurface) {
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setLoadsImagesAutomatically(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setAllowFileAccess(!browserSurface);
        settings.setAllowContentAccess(true);
        settings.setGeolocationEnabled(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        if (android.os.Build.VERSION.SDK_INT >= 26) {
            settings.setSafeBrowsingEnabled(true);
        }
        view.setOverScrollMode(View.OVER_SCROLL_IF_CONTENT_SCROLLS);
        view.setBackgroundColor(Color.WHITE);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(view, false);
    }

    private WebView getOrCreateBrowserView(String tabId) {
        WebView existing = browserViews.get(tabId);
        if (existing != null) return existing;

        WebView view = new WebView(this);
        configureWebView(view, true);
        view.setBackgroundColor(Color.WHITE);
        view.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onReceivedTitle(WebView webView, String title) {
                dispatchNavigation(tabId, webView.getUrl(), title);
            }
        });
        view.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView webView, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase();
                if (scheme.equals("http") || scheme.equals("https")) return false;
                openExternalScheme(uri);
                return true;
            }

            @Override
            public void onPageFinished(WebView webView, String url) {
                dispatchNavigation(tabId, url, webView.getTitle());
            }

            @Override
            public void doUpdateVisitedHistory(WebView webView, String url, boolean isReload) {
                dispatchNavigation(tabId, url, webView.getTitle());
            }

            @Override
            public void onReceivedError(WebView webView, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) {
                    dispatchError(tabId, error.getDescription() == null
                            ? "Page load failed" : error.getDescription().toString());
                }
            }
        });
        view.setDownloadListener(new BrowserDownloadListener(tabId));
        view.setVisibility(View.GONE);
        view.setFocusable(true);
        view.setFocusableInTouchMode(true);

        FrameLayout.LayoutParams layout = new FrameLayout.LayoutParams(1, 1, Gravity.TOP | Gravity.LEFT);
        browserViews.put(tabId, view);
        browserLayouts.put(tabId, layout);
        root.addView(view, layout);
        return view;
    }

    private void openExternalScheme(Uri uri) {
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase();
        if (!(scheme.equals("mailto") || scheme.equals("tel") || scheme.equals("sms") || scheme.equals("geo"))) {
            return;
        }
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (ActivityNotFoundException ignored) {
            // The device has no app registered for this link type.
        }
    }

    private void dispatchNavigation(String tabId, String url, String title) {
        if (url == null || !(url.startsWith("http://") || url.startsWith("https://"))) return;
        runOnUiThread(() -> {
            WebView page = browserViews.get(tabId);
            boolean canGoBack = page != null && page.canGoBack();
            if (page != null) {
                canGoBackState.put(tabId, canGoBack);
                canGoForwardState.put(tabId, page.canGoForward());
            }
            String script = "window.dispatchEvent(new CustomEvent('orca:android-navigation',{detail:{tabId:"
                    + JSONObject.quote(tabId) + ",url:" + JSONObject.quote(url) + ",title:"
                    + JSONObject.quote(title == null ? "" : title) + ",canGoBack:" + canGoBack + "}}));";
            if (appWebView != null) appWebView.evaluateJavascript(script, null);
        });
    }

    private void dispatchError(String tabId, String message) {
        String script = "window.dispatchEvent(new CustomEvent('orca:android-error',{detail:{tabId:"
                + JSONObject.quote(tabId) + ",message:" + JSONObject.quote(message) + "}}));";
        runOnUiThread(() -> {
            if (appWebView != null) appWebView.evaluateJavascript(script, null);
        });
    }

    private void dispatchDownload(long downloadId, String filename, long received, long total, String state) {
        int percent = total > 0 ? (int) Math.min(100, Math.round((received * 100.0) / total)) : 0;
        try {
            JSONObject detail = new JSONObject();
            detail.put("id", "android-" + downloadId);
            detail.put("filename", filename);
            detail.put("received", received);
            detail.put("total", Math.max(0, total));
            detail.put("percent", percent);
            detail.put("state", state);
            String script = "window.dispatchEvent(new CustomEvent('orca:android-download',{detail:" + detail + "}));";
            runOnUiThread(() -> {
                if (appWebView != null) appWebView.evaluateJavascript(script, null);
            });
        } catch (Exception ignored) {
            // Download progress is informational and must not interrupt the transfer.
        }
    }

    private void monitorDownload(long downloadId, String filename, DownloadManager manager) {
        Runnable poller = new Runnable() {
            @Override
            public void run() {
                boolean finished = false;
                DownloadManager.Query query = new DownloadManager.Query().setFilterById(downloadId);
                try (android.database.Cursor cursor = manager.query(query)) {
                    if (cursor != null && cursor.moveToFirst()) {
                        long received = cursor.getLong(cursor.getColumnIndexOrThrow(
                                DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));
                        long total = cursor.getLong(cursor.getColumnIndexOrThrow(
                                DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
                        int status = cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                        String state = "progressing";
                        if (status == DownloadManager.STATUS_SUCCESSFUL) {
                            state = "completed";
                            finished = true;
                        } else if (status == DownloadManager.STATUS_FAILED) {
                            state = "failed";
                            finished = true;
                        }
                        dispatchDownload(downloadId, filename, received, total, state);
                    } else {
                        finished = true;
                    }
                } catch (Exception error) {
                    finished = true;
                }

                if (finished) {
                    downloadPollers.remove(this);
                } else {
                    downloadHandler.postDelayed(this, 750);
                }
            }
        };
        downloadPollers.add(poller);
        downloadHandler.post(poller);
    }

    private class BrowserBridge {
        @JavascriptInterface
        public void openUrl(String tabId, String rawUrl) {
            if (tabId == null || rawUrl == null
                    || !(rawUrl.startsWith("https://") || rawUrl.startsWith("http://"))) return;
            runOnUiThread(() -> {
                WebView view = getOrCreateBrowserView(tabId);
                activeBrowserTabId = tabId;
                view.setVisibility(View.VISIBLE);
                view.bringToFront();
                if (!rawUrl.equals(view.getUrl())) view.loadUrl(rawUrl);
            });
        }

        @JavascriptInterface
        public void setBounds(String tabId, int x, int y, int width, int height, boolean visible) {
            if (tabId == null) return;
            runOnUiThread(() -> {
                WebView view = getOrCreateBrowserView(tabId);
                FrameLayout.LayoutParams layout = browserLayouts.get(tabId);
                if (!visible || width < 2 || height < 2) {
                    view.setVisibility(View.GONE);
                    if (tabId.equals(activeBrowserTabId)) activeBrowserTabId = null;
                    return;
                }
                activeBrowserTabId = tabId;
                layout.width = width;
                layout.height = height;
                layout.leftMargin = Math.max(0, x);
                layout.topMargin = Math.max(0, y);
                view.setLayoutParams(layout);
                view.setVisibility(View.VISIBLE);
                view.bringToFront();
            });
        }

        @JavascriptInterface
        public void hide(String tabId) {
            if (tabId == null) return;
            runOnUiThread(() -> {
                WebView view = browserViews.get(tabId);
                if (view != null) view.setVisibility(View.GONE);
                if (tabId.equals(activeBrowserTabId)) activeBrowserTabId = null;
            });
        }

        @JavascriptInterface
        public void closeTab(String tabId) {
            if (tabId == null) return;
            runOnUiThread(() -> {
                WebView view = browserViews.remove(tabId);
                browserLayouts.remove(tabId);
                if (tabId.equals(activeBrowserTabId)) activeBrowserTabId = null;
                canGoBackState.remove(tabId);
                canGoForwardState.remove(tabId);
                if (view != null) {
                    root.removeView(view);
                    view.stopLoading();
                    view.destroy();
                }
            });
        }

        @JavascriptInterface
        public void goBack(String tabId) {
            runOnUiThread(() -> {
                WebView view = browserViews.get(tabId);
                if (view != null && view.canGoBack()) view.goBack();
            });
        }

        @JavascriptInterface
        public void goForward(String tabId) {
            runOnUiThread(() -> {
                WebView view = browserViews.get(tabId);
                if (view != null && view.canGoForward()) view.goForward();
            });
        }

        @JavascriptInterface
        public boolean canGoBack(String tabId) {
            return Boolean.TRUE.equals(canGoBackState.get(tabId));
        }

        @JavascriptInterface
        public boolean canGoForward(String tabId) {
            return Boolean.TRUE.equals(canGoForwardState.get(tabId));
        }

        @JavascriptInterface
        public void reload(String tabId) {
            runOnUiThread(() -> {
                WebView view = browserViews.get(tabId);
                if (view != null) view.reload();
            });
        }
    }

    private class BrowserDownloadListener implements DownloadListener {
        private final String tabId;

        BrowserDownloadListener(String tabId) {
            this.tabId = tabId;
        }

        @Override
        public void onDownloadStart(String url, String userAgent, String contentDisposition,
                                    String mimeType, long contentLength) {
            try {
                DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url));
                request.setMimeType(mimeType);
                request.addRequestHeader("User-Agent", userAgent);
                String cookie = CookieManager.getInstance().getCookie(url);
                if (cookie != null) request.addRequestHeader("Cookie", cookie);
                String downloadName = new File(URLUtil.guessFileName(url, contentDisposition, mimeType)).getName();
                request.setTitle(downloadName);
                request.setDescription("Downloading with Orca Browser");
                request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, downloadName);
                DownloadManager manager = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
                if (manager == null) throw new IllegalStateException("Android Download Manager is unavailable");
                long downloadId = manager.enqueue(request);
                monitorDownload(downloadId, downloadName, manager);
            } catch (Exception error) {
                dispatchError(tabId, "Download could not be started: " + error.getMessage());
            }
        }
    }

    @Override
    public void onBackPressed() {
        WebView active = activeBrowserTabId == null ? null : browserViews.get(activeBrowserTabId);
        if (active != null && active.getVisibility() == View.VISIBLE) {
            if (active.canGoBack()) {
                active.goBack();
            } else if (appWebView != null) {
                appWebView.evaluateJavascript(
                        "window.dispatchEvent(new CustomEvent('orca:android-system-back'));", null);
            }
            return;
        }
        super.onBackPressed();
    }

    @Override
    protected void onPause() {
        for (WebView view : browserViews.values()) view.onPause();
        if (appWebView != null) appWebView.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        for (WebView view : browserViews.values()) view.onResume();
        if (appWebView != null) appWebView.onResume();
    }

    @Override
    protected void onDestroy() {
        for (Runnable poller : downloadPollers) downloadHandler.removeCallbacks(poller);
        downloadPollers.clear();
        for (WebView view : browserViews.values()) {
            view.stopLoading();
            view.destroy();
        }
        browserViews.clear();
        browserLayouts.clear();
        canGoBackState.clear();
        canGoForwardState.clear();
        if (appWebView != null) {
            appWebView.stopLoading();
            appWebView.destroy();
        }
        super.onDestroy();
    }
}
