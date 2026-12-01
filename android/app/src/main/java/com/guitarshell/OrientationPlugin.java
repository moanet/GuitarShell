package com.guitarshell;

import android.content.pm.ActivityInfo;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * 页面级方向控制。
 *
 * 主应用在 Manifest 中锁定 portrait；GP-lite 播放页需要横屏时，
 * 由页面显式把 Activity 切到 USER，退出时再切回 PORTRAIT。
 * 不提供 landscape 强制档，避免绕过系统自动旋转设置。
 */
@CapacitorPlugin(name = "Orientation")
public class OrientationPlugin extends Plugin {

    @PluginMethod
    public void set(PluginCall call) {
        String requested = call.getString("mode");
        final String mode = requested == null ? "portrait" : requested;
        final int orientation;
        if ("user".equals(mode)) {
            orientation = ActivityInfo.SCREEN_ORIENTATION_USER;
        } else if ("portrait".equals(mode)) {
            orientation = ActivityInfo.SCREEN_ORIENTATION_PORTRAIT;
        } else {
            call.reject("Unsupported orientation mode: " + mode);
            return;
        }

        getActivity().runOnUiThread(() -> {
            getActivity().setRequestedOrientation(orientation);
            JSObject result = new JSObject();
            result.put("mode", mode);
            call.resolve(result);
        });
    }
}
