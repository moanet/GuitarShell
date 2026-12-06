package com.guitarshell;

import android.content.Context;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewParent;
import android.view.WindowManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.core.view.WindowCompat;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.PluginHandle;

public class MainActivity extends BridgeActivity {

    // 启动层总时长 1.0s：显示 800ms + 淡出 200ms；160ms 淡入包含在显示窗口内
    private static final long SPLASH_HOLD_MS = 800;
    private static final long SPLASH_FADE_MS = 200;

    // 原生侧只需知道当前主题，供冷启动启动层与系统栏使用
    private static final String PREFS_NAME = "gs_native";
    private static final String KEY_THEME = "gs_theme";
    private static final String THEME_LIGHT = "light";
    private static final String THEME_DEEP = "deep";

    private WebView splashOverlay;
    private final Runnable splashFadeRunnable = new Runnable() {
        @Override
        public void run() {
            fadeOutSplash();
        }
    };

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(KeepAwakePlugin.class);
        registerPlugin(OrientationPlugin.class);
        registerPlugin(SaveBackupPlugin.class);
        registerPlugin(ThemeBarsPlugin.class);
        registerPlugin(BackGuardPlugin.class);
        registerPlugin(GalleryPickerPlugin.class);
        registerPlugin(ShareCardPlugin.class);
        super.onCreate(savedInstanceState);
        // ALWAYS 只放开窗口，不让 DecorView 自动内缩；不关掉 decorFits，WebView 仍会被
        // status bar / 横屏长边挖孔挤出 94px，留下一条空白。
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        applyCutoutLayout();
        String theme = readStoredTheme(this);
        applyThemeSystemBars(theme);
        if (savedInstanceState == null) showSplashOverlay(theme);
    }

    /**
     * 横屏时挖孔在长边：SHORT_EDGES 只允许铺进短边，仍会整条让出挖孔。
     * API 30+ 用 ALWAYS 让窗口铺进长边挖孔；API 28/29 没有 ALWAYS，退回 SHORT_EDGES。
     * 页面再用 safe-area-inset 只避让顶栏控件，谱面视口继续铺满。
     */
    private void applyCutoutLayout() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return;
        WindowManager.LayoutParams params = getWindow().getAttributes();
        params.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
            ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
            : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        getWindow().setAttributes(params);
    }

    public static String readStoredTheme(Context context) {
        String theme = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString(KEY_THEME, THEME_DEEP);
        return THEME_LIGHT.equals(theme) ? THEME_LIGHT : THEME_DEEP;
    }

    public static void saveStoredTheme(Context context, String theme) {
        String next = THEME_LIGHT.equals(theme) ? THEME_LIGHT : THEME_DEEP;
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit().putString(KEY_THEME, next).apply();
    }

    public void applyThemeSystemBars(String theme) {
        boolean light = "light".equals(theme);
        int barColor = light ? Color.rgb(243, 237, 227) : Color.rgb(14, 16, 19);
        getWindow().setStatusBarColor(barColor);
        getWindow().setNavigationBarColor(barColor);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            getWindow().setNavigationBarContrastEnforced(false);
        }
        int flags = getWindow().getDecorView().getSystemUiVisibility();
        if (light) {
            flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            }
        } else {
            flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            }
        }
        getWindow().getDecorView().setSystemUiVisibility(flags);
    }

    private void showSplashOverlay(String theme) {
        if (splashOverlay != null) return;
        FrameLayout root = findViewById(android.R.id.content);
        if (root == null) return;

        boolean light = THEME_LIGHT.equals(theme);
        WebView splash = new WebView(this);
        splash.setBackgroundColor(light ? Color.rgb(243, 237, 227) : Color.rgb(14, 16, 19));
        splash.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        splash.setVerticalScrollBarEnabled(false);
        splash.setHorizontalScrollBarEnabled(false);
        splash.setOverScrollMode(View.OVER_SCROLL_NEVER);
        splash.setFocusable(false);
        splash.setClickable(false);
        splash.setOnTouchListener((view, event) -> true);
        splash.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);

        WebSettings settings = splash.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setDomStorageEnabled(false);
        settings.setMediaPlaybackRequiresUserGesture(true);

        splash.setWebViewClient(new WebViewClient());
        splash.loadUrl("file:///android_asset/splash.html#" + (light ? "light" : "deep"));

        FrameLayout.LayoutParams params = new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
        );
        splash.setAlpha(0f);
        root.addView(splash, params);
        splashOverlay = splash;

        splash.animate().alpha(1f).setDuration(160).start();
        splash.postDelayed(splashFadeRunnable, SPLASH_HOLD_MS);
    }

    private void fadeOutSplash() {
        final WebView splash = splashOverlay;
        if (splash == null) return;
        splash.animate()
            .alpha(0f)
            .setDuration(SPLASH_FADE_MS)
            .withEndAction(new Runnable() {
                @Override
                public void run() {
                    ViewParent parent = splash.getParent();
                    if (parent instanceof ViewGroup) {
                        ((ViewGroup) parent).removeView(splash);
                    }
                    splash.destroy();
                    if (splashOverlay == splash) splashOverlay = null;
                }
            })
            .start();
    }

    @Override
    public void onBackPressed() {
        PluginHandle handle = getBridge() != null ? getBridge().getPlugin("BackGuard") : null;
        BackGuardPlugin guard = null;
        if (handle != null && handle.getInstance() instanceof BackGuardPlugin) {
            guard = (BackGuardPlugin) handle.getInstance();
        }

        // GP 查看页自己占返回栈一层：先交给页面处理，确保先恢复竖屏再回谱库，
        // 不依赖 WebView.canGoBack() 在横屏 / 冷启动直达时是否可用。
        if (guard != null && guard.isViewerActive()) {
            dispatchBackRequest("gs-back-request");
            return;
        }

        // 有浮层时先交给前端关闭最上层；只有层栈为空才考虑退出应用或云同步确认
        if (guard != null && guard.getLayerDepth() > 0) {
            dispatchBackRequest("gs-back-request");
            return;
        }

        if (guard != null && guard.isBusy()) {
            dispatchBackRequest("gs-cloud-exit-request");
            return;
        }

        // 页面栈内优先后退：书架进入 GP-lite 练习页等同壳内跳转，
        // 返回键应先返回上一页，而不是直接退出 App。
        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }

        super.onBackPressed();
    }

    private void dispatchBackRequest(String eventName) {
        if (getBridge() == null) return;
        getBridge().getWebView().post(() ->
            getBridge().getWebView().evaluateJavascript(
                "window.dispatchEvent(new CustomEvent('" + eventName + "'))", null));
    }

    @Override
    public void onDestroy() {
        if (splashOverlay != null) {
            splashOverlay.removeCallbacks(splashFadeRunnable);
            ViewParent parent = splashOverlay.getParent();
            if (parent instanceof ViewGroup) {
                ((ViewGroup) parent).removeView(splashOverlay);
            }
            splashOverlay.destroy();
            splashOverlay = null;
        }
        super.onDestroy();
    }
}
