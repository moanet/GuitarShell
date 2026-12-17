package com.guitarshell;

import android.content.Context;
import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewParent;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.core.view.ViewCompat;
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
        applyWebViewInsets();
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

    /**
     * WebView 的 CSS env(safe-area-inset-top) 在 Android 上不包含状态栏高度，
     * 窗口铺满后顶栏会直接钻到状态栏下面。这里只给 WebView 补上下系统栏内边距，
     * 左右仍交给页面按 cutout 局部避让，避免横屏重新出现整条空白带。
     * 内边距随旋转和系统栏显隐实时刷新。
     */
    private void applyWebViewInsets() {
        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView == null) {
            View root = findViewById(android.R.id.content);
            if (root != null) root.post(this::applyWebViewInsets);
            return;
        }
        ViewCompat.setOnApplyWindowInsetsListener(webView, (view, insets) -> {
            applySystemBarMargins(view);
            return insets;
        });
        ViewCompat.requestApplyInsets(webView);
        webView.post(() -> applySystemBarMargins(webView));
    }

    private void applySystemBarMargins(View view) {
        WindowInsets insets = view.getRootWindowInsets();
        if (insets == null) return;
        int top;
        int bottom;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars());
            top = bars.top;
            bottom = bars.bottom;
        } else {
            top = insets.getSystemWindowInsetTop();
            bottom = insets.getSystemWindowInsetBottom();
        }
        ViewGroup.LayoutParams params = view.getLayoutParams();
        if (!(params instanceof ViewGroup.MarginLayoutParams)) return;
        ViewGroup.MarginLayoutParams margins = (ViewGroup.MarginLayoutParams) params;
        if (margins.topMargin == top && margins.bottomMargin == bottom) return;
        // 用外边距把 WebView 整体让进系统栏，而不是给 WebView 加 padding：
        // padding 会裁掉网页顶部内容，导致主界面顶栏和播放页顶栏一起消失。
        margins.topMargin = top;
        margins.bottomMargin = bottom;
        view.setLayoutParams(margins);
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        applyWebViewInsets();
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
        // 与网页 --bg0 对齐：deep #161412 / light #F6F3EC，状态栏、logo 栏、搜索栏、底栏同色（主题配色重构 T4）
        int barColor = light ? Color.rgb(246, 243, 236) : Color.rgb(22, 20, 18);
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
        applyWebViewBackground(theme);
    }

    /**
     * 主 WebView 背景对齐网页 --bg0（light #F6F3EC / deep #161412）。
     * GP-lite 是同 WebView 整页跳转，返回 index.html 若 bfcache 未命中会重新加载，
     * HTML/CSS 首帧前 WebView 默认白底会闪一下；原生层先铺主题底色消除该白帧（T2）。
     * 主题切换由 ThemeBarsPlugin 经 applyThemeSystemBars 同步；webView 尚未就绪时 post 重试。
     */
    private void applyWebViewBackground(String theme) {
        boolean light = "light".equals(theme);
        int bg = light ? Color.rgb(246, 243, 236) : Color.rgb(22, 20, 18);
        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView != null) {
            webView.setBackgroundColor(bg);
            return;
        }
        View root = findViewById(android.R.id.content);
        if (root != null) {
            root.post(() -> {
                WebView wv = getBridge() != null ? getBridge().getWebView() : null;
                if (wv != null) wv.setBackgroundColor(bg);
            });
        }
    }

    private void showSplashOverlay(String theme) {
        if (splashOverlay != null) return;
        FrameLayout root = findViewById(android.R.id.content);
        if (root == null) return;

        boolean light = THEME_LIGHT.equals(theme);
        WebView splash = new WebView(this);
        // 与 splash.html 背景层（--bg0）一致，避免页面加载前/透明区域露出旧色
        splash.setBackgroundColor(light ? Color.rgb(246, 243, 236) : Color.rgb(22, 20, 18));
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
