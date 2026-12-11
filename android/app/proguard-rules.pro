# The JavaScript bridge methods are called by name from the bundled browser UI.
-keepclassmembers class com.orca.browser.MainActivity$BrowserBridge {
    @android.webkit.JavascriptInterface <methods>;
}
