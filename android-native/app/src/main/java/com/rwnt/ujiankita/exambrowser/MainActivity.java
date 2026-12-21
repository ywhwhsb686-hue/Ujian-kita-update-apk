package com.rwnt.ujiankita.exambrowser;

import android.accessibilityservice.AccessibilityServiceInfo;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.media.AudioManager;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.text.TextUtils;
import android.view.ActionMode;
import android.view.DisplayCutout;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.view.accessibility.AccessibilityManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import java.util.List;

public class MainActivity extends BridgeActivity {

    private boolean examModeActive = false;
    private long examSessionEnteredAtMs = 0L;
    private int targetExamVolume = 10;
    private WebView examContentWebView = null;
    private final Handler volumeGuardHandler = new Handler(Looper.getMainLooper());
    private final Runnable volumeGuardRunnable = new Runnable() {
        @Override
        public void run() {
            if (examModeActive) {
                enforceExamVolume();
                volumeGuardHandler.postDelayed(this, 600);
            }
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        applyWindowAndWebViewTheme();
        configureMainWebViewNavigation();
        applyBaseSecurityFlags();
        registerNativeWebBridge();
        registerBackPressGuard();
    }

    private void applyWindowAndWebViewTheme() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                WindowManager.LayoutParams lp = getWindow().getAttributes();
                lp.layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
                getWindow().setAttributes(lp);
            }
            int bgColor = Color.parseColor("#E8EFE9");
            getWindow().setBackgroundDrawable(new ColorDrawable(bgColor));
            if (getWindow().getDecorView() != null) {
                getWindow().getDecorView().setBackgroundColor(bgColor);
            }
            if (bridge != null && bridge.getWebView() != null) {
                WebView webView = bridge.getWebView();
                webView.setBackgroundColor(bgColor);
                WebSettings ws = webView.getSettings();
                ws.setJavaScriptEnabled(true);
                ws.setDomStorageEnabled(true);
            }
        } catch (Exception ignored) {
        }
    }

    private void configureMainWebViewNavigation() {
        try {
            if (bridge == null) {
                return;
            }
            bridge.setWebViewClient(new BridgeWebViewClient(bridge) {
                @Override
                public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                    if (request != null && request.getUrl() != null) {
                        String scheme = request.getUrl().getScheme();
                        if ("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme)) {
                            return false;
                        }
                    }
                    return super.shouldOverrideUrlLoading(view, request);
                }

                @Override
                public boolean shouldOverrideUrlLoading(WebView view, String url) {
                    if (url != null && (url.startsWith("http://") || url.startsWith("https://"))) {
                        return false;
                    }
                    return super.shouldOverrideUrlLoading(view, url);
                }
            });
        } catch (Exception ignored) {
        }
    }

    private void applyBaseSecurityFlags() {
        // Cegah screenshot / perekaman layar hanya saat sesi ujian aktif (di Beranda/Histori/Pengaturan diizinkan)
        if (examModeActive) {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        } else {
            getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
            getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            try {
                getWindow().setHideOverlayWindows(examModeActive);
            } catch (Exception ignored) {
            }
        }
    }

    private void registerNativeWebBridge() {
        if (bridge != null && bridge.getWebView() != null) {
            bridge.getWebView().addJavascriptInterface(new ExamNativeBridge(), "AndroidExamBridge");
        }
    }

    private void registerBackPressGuard() {
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (examModeActive) {
                    evaluateWebScript("if (window.onAndroidBackPressed) { window.onAndroidBackPressed(); }");
                    return;
                }
                setEnabled(false);
                getOnBackPressedDispatcher().onBackPressed();
                setEnabled(true);
            }
        });
    }

    public void setExamLockState(boolean active) {
        setExamLockState(active, 10);
    }

    public void setExamLockState(boolean active, int minVolumeLevel) {
        this.examModeActive = active;
        if (active) {
            this.examSessionEnteredAtMs = System.currentTimeMillis();
        } else {
            this.examSessionEnteredAtMs = 0L;
        }
        if (minVolumeLevel > 0) {
            this.targetExamVolume = minVolumeLevel;
        }
        runOnUiThread(() -> {
            applyBaseSecurityFlags();
            if (active) {
                enableImmersiveFullScreen();
                tryStartLockTaskSafe();
                enforceExamVolume();
                startVolumeGuard();
            } else {
                stopVolumeGuard();
                tryStopLockTaskSafe();
                restoreNormalSystemBars();
            }
        });
    }

    private void startVolumeGuard() {
        stopVolumeGuard();
        volumeGuardHandler.postDelayed(volumeGuardRunnable, 600);
    }

    private void stopVolumeGuard() {
        volumeGuardHandler.removeCallbacks(volumeGuardRunnable);
    }

    private void enforceExamVolume() {
        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am == null) {
                return;
            }
            int maxVol = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
            int desired = Math.min(maxVol, Math.max(targetExamVolume, (int) Math.ceil(maxVol * 0.7)));
            int current = am.getStreamVolume(AudioManager.STREAM_MUSIC);
            if (current < desired) {
                am.setStreamVolume(AudioManager.STREAM_MUSIC, desired, 0);
            }
        } catch (Exception ignored) {
            // Aman jika perangkat membatasi pengubahan stream volume
        }
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (examModeActive && event != null && event.getKeyCode() == KeyEvent.KEYCODE_VOLUME_DOWN) {
            enforceExamVolume();
            return true;
        }
        return super.dispatchKeyEvent(event);
    }

    public void enableImmersiveFullScreen() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            try {
                WindowManager.LayoutParams lp = getWindow().getAttributes();
                lp.layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
                getWindow().setAttributes(lp);
            } catch (Exception ignored) {
            }
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            getWindow().setDecorFitsSystemWindows(false);
            if (getWindow().getInsetsController() != null) {
                getWindow().getInsetsController().hide(
                    android.view.WindowInsets.Type.statusBars() |
                    android.view.WindowInsets.Type.navigationBars()
                );
                getWindow().getInsetsController().setSystemBarsBehavior(
                    android.view.WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                );
            }
        } else {
            View decorView = getWindow().getDecorView();
            int uiOptions = View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE;
            decorView.setSystemUiVisibility(uiOptions);
        }
    }

    private void restoreNormalSystemBars() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            if (getWindow().getInsetsController() != null) {
                getWindow().getInsetsController().show(
                    android.view.WindowInsets.Type.statusBars() |
                    android.view.WindowInsets.Type.navigationBars()
                );
            }
        } else {
            View decorView = getWindow().getDecorView();
            decorView.setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE);
        }
    }

    private void tryStartLockTaskSafe() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                startLockTask();
            }
        } catch (Exception ignored) {
            // Aman bila perangkat atau kebijakan pinning belum mengizinkan
        }
    }

    private void tryStopLockTaskSafe() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                stopLockTask();
            }
        } catch (Exception ignored) {
        }
    }

    public void openAccessibilitySettings() {
        Intent intent = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        startActivity(intent);
    }

    private void evaluateWebScript(String script) {
        if (bridge != null && bridge.getWebView() != null) {
            WebView webView = bridge.getWebView();
            webView.post(() -> webView.evaluateJavascript(script, null));
        }
    }

    private void notifyWebViolation(String reason) {
        String safeReason = reason.replace("'", "\\'");
        evaluateWebScript(
            "window.dispatchEvent(new CustomEvent('exambrowser:violation', { detail: { reason: '" + safeReason + "' } }));"
        );
    }

    @Override
    public void onActionModeStarted(ActionMode mode) {
        if (examModeActive && mode != null) {
            mode.finish();
            return;
        }
        super.onActionModeStarted(mode);
    }

    @Override
    public void onMultiWindowModeChanged(boolean isInMultiWindowMode, Configuration newConfig) {
        super.onMultiWindowModeChanged(isInMultiWindowMode, newConfig);
        if (examModeActive && isInMultiWindowMode) {
            evaluateWebScript("if (window.onAndroidMultiWindowDetected) { window.onAndroidMultiWindowDetected(); }");
            notifyWebViolation("window_focus_lost");
        }
    }

    private boolean isWithinEntryGracePeriod() {
        return examModeActive && (System.currentTimeMillis() - examSessionEnteredAtMs) < 3000L;
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus && examModeActive) {
            enableImmersiveFullScreen();
            enforceExamVolume();
        } else if (!hasFocus && examModeActive) {
            if (isWithinEntryGracePeriod()) {
                return;
            }
            if (examContentWebView != null && examContentWebView.hasFocus()) {
                return;
            }
            notifyWebViolation("window_focus_lost");
        }
    }

    @Override
    public void onPause() {
        super.onPause();
        if (examModeActive && !isWithinEntryGracePeriod()) {
            notifyWebViolation("app_paused");
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        applyWindowAndWebViewTheme();
        applyBaseSecurityFlags();
        if (examModeActive) {
            enableImmersiveFullScreen();
            tryStartLockTaskSafe();
            enforceExamVolume();
            if (!isWithinEntryGracePeriod()) {
                notifyWebViolation("app_resumed_during_exam");
            }
        }
    }

    @Override
    public void onDestroy() {
        stopVolumeGuard();
        closeExamWebViewInternal();
        super.onDestroy();
    }

    private void openExamWebViewInternal(String url, int topInsetCssPx) {
        try {
            if (url == null || url.trim().isEmpty()) {
                return;
            }
            float density = getResources().getDisplayMetrics().density;
            int topMarginPx = Math.max(0, Math.round(topInsetCssPx * density));
            int sideMarginPx = Math.round(6 * density);

            if (examContentWebView == null) {
                examContentWebView = new WebView(this);
                examContentWebView.setBackgroundColor(Color.WHITE);
                examContentWebView.setLongClickable(false);
                examContentWebView.setHapticFeedbackEnabled(false);
                examContentWebView.setOnLongClickListener(v -> true);

                WebSettings ws = examContentWebView.getSettings();
                ws.setJavaScriptEnabled(true);
                ws.setDomStorageEnabled(true);
                ws.setDatabaseEnabled(true);
                ws.setSupportMultipleWindows(false);
                ws.setJavaScriptCanOpenWindowsAutomatically(false);
                ws.setAllowFileAccess(false);
                ws.setAllowContentAccess(false);
                ws.setBuiltInZoomControls(true);
                ws.setDisplayZoomControls(false);

                CookieManager.getInstance().setAcceptCookie(true);
                CookieManager.getInstance().setAcceptThirdPartyCookies(examContentWebView, true);

                examContentWebView.setWebViewClient(new WebViewClient() {
                    @Override
                    public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                        if (request != null && request.getUrl() != null) {
                            String scheme = request.getUrl().getScheme();
                            if ("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme)) {
                                return false;
                            }
                        }
                        return true;
                    }

                    @Override
                    public boolean shouldOverrideUrlLoading(WebView view, String targetUrl) {
                        if (targetUrl != null && (targetUrl.startsWith("http://") || targetUrl.startsWith("https://"))) {
                            return false;
                        }
                        return true;
                    }
                });

                FrameLayout rootContainer = findViewById(android.R.id.content);
                if (rootContainer != null) {
                    FrameLayout.LayoutParams params = new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT
                    );
                    params.setMargins(sideMarginPx, topMarginPx, sideMarginPx, sideMarginPx);
                    rootContainer.addView(examContentWebView, params);
                }
            } else if (examContentWebView.getLayoutParams() instanceof FrameLayout.LayoutParams) {
                FrameLayout.LayoutParams params = (FrameLayout.LayoutParams) examContentWebView.getLayoutParams();
                params.setMargins(sideMarginPx, topMarginPx, sideMarginPx, sideMarginPx);
                examContentWebView.setLayoutParams(params);
            }

            examContentWebView.setVisibility(View.VISIBLE);
            examContentWebView.loadUrl(url.trim());
        } catch (Exception ignored) {
        }
    }

    private void setExamWebViewVisibleInternal(boolean visible) {
        if (examContentWebView != null) {
            examContentWebView.setVisibility(visible ? View.VISIBLE : View.GONE);
        }
    }

    private void reloadExamWebViewInternal() {
        if (examContentWebView != null) {
            examContentWebView.reload();
        }
    }

    private void closeExamWebViewInternal() {
        if (examContentWebView != null) {
            try {
                examContentWebView.stopLoading();
                examContentWebView.clearHistory();
                examContentWebView.clearFormData();
                examContentWebView.loadUrl("about:blank");
                ViewGroup parent = (ViewGroup) examContentWebView.getParent();
                if (parent != null) {
                    parent.removeView(examContentWebView);
                }
                examContentWebView.destroy();
            } catch (Exception ignored) {
            }
            examContentWebView = null;
        }
    }

    private class ExamNativeBridge {

        @JavascriptInterface
        public void setExamLockState(boolean active) {
            MainActivity.this.setExamLockState(active, 10);
        }

        @JavascriptInterface
        public void setExamLockStateWithVolume(boolean active, int minVolumeLevel) {
            MainActivity.this.setExamLockState(active, minVolumeLevel);
        }

        @JavascriptInterface
        public void startExamLockMode() {
            MainActivity.this.setExamLockState(true, 10);
        }

        @JavascriptInterface
        public void stopExamLockMode() {
            MainActivity.this.setExamLockState(false, 10);
        }

        @JavascriptInterface
        public void openAccessibilitySettings() {
            runOnUiThread(MainActivity.this::openAccessibilitySettings);
        }

        @JavascriptInterface
        public boolean isAccessibilityServiceEnabled() {
            try {
                AccessibilityManager am = (AccessibilityManager) getSystemService(Context.ACCESSIBILITY_SERVICE);
                if (am != null && am.isEnabled()) {
                    List<AccessibilityServiceInfo> enabled =
                        am.getEnabledAccessibilityServiceList(AccessibilityServiceInfo.FEEDBACK_ALL_MASK);
                    if (enabled != null && !enabled.isEmpty()) {
                        return true;
                    }
                }
                String settingValue = Settings.Secure.getString(
                    getContentResolver(),
                    Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
                );
                return !TextUtils.isEmpty(settingValue);
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void setExamSelectionBlocked(boolean blocked) {
            runOnUiThread(() -> {
                if (bridge != null && bridge.getWebView() != null) {
                    WebView webView = bridge.getWebView();
                    webView.setLongClickable(!blocked);
                    webView.setHapticFeedbackEnabled(!blocked);
                    webView.setOnLongClickListener(blocked ? v -> true : null);
                }
            });
        }

        @JavascriptInterface
        public boolean isInMultiWindowMode() {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                return MainActivity.this.isInMultiWindowMode();
            }
            return false;
        }

        @JavascriptInterface
        public boolean hasOverlayRisk() {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                return MainActivity.this.isInMultiWindowMode()
                    || MainActivity.this.isInPictureInPictureMode();
            }
            return false;
        }

        @JavascriptInterface
        public void collapseStatusBar() {
            runOnUiThread(() -> {
                if (examModeActive) {
                    enableImmersiveFullScreen();
                }
            });
        }

        @JavascriptInterface
        public int getDisplayCutoutTopPx() {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                View decorView = getWindow().getDecorView();
                WindowInsets insets = decorView.getRootWindowInsets();
                if (insets != null) {
                    DisplayCutout cutout = insets.getDisplayCutout();
                    if (cutout != null) {
                        return cutout.getSafeInsetTop();
                    }
                }
            }
            return 0;
        }

        @JavascriptInterface
        public int getBatteryLevel() {
            try {
                BatteryManager bm = (BatteryManager) getSystemService(Context.BATTERY_SERVICE);
                if (bm != null) {
                    int pct = bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY);
                    if (pct >= 0 && pct <= 100) {
                        return pct;
                    }
                }
                Intent status = registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
                if (status != null) {
                    int level = status.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
                    int scale = status.getIntExtra(BatteryManager.EXTRA_SCALE, -1);
                    if (level >= 0 && scale > 0) {
                        return Math.round((level * 100f) / scale);
                    }
                }
            } catch (Exception ignored) {
            }
            return 86;
        }

        @JavascriptInterface
        public boolean isBatteryCharging() {
            try {
                Intent status = registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
                if (status != null) {
                    int plugged = status.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0);
                    return plugged != 0;
                }
            } catch (Exception ignored) {
            }
            return false;
        }

        @JavascriptInterface
        public void openExamWebView(String url, int topInsetCssPx) {
            runOnUiThread(() -> openExamWebViewInternal(url, topInsetCssPx));
        }

        @JavascriptInterface
        public void setExamWebViewVisible(boolean visible) {
            runOnUiThread(() -> setExamWebViewVisibleInternal(visible));
        }

        @JavascriptInterface
        public void reloadExamWebView() {
            runOnUiThread(MainActivity.this::reloadExamWebViewInternal);
        }

        @JavascriptInterface
        public void closeExamWebView() {
            runOnUiThread(MainActivity.this::closeExamWebViewInternal);
        }
    }
}
