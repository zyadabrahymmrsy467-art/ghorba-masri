package com.ghorbamasri.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ProgressBar;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;

public class MainActivity extends Activity {

    private static final String START_URL = "https://zyadabrahymmrsy467-art.github.io/ghorba-masri/";
    private static final String SITE_HOST = "zyadabrahymmrsy467-art.github.io";
    private static final String CHANNEL_ID = "ghorba_notifications";
    private static final int REQ_FILE = 1001;
    private static final int REQ_GEO = 1002;
    private static final int REQ_NOTIF = 1003;

    private WebView web;
    private ProgressBar bar;
    private ValueCallback<Uri[]> fileCallback;
    private Uri cameraOutput;
    private GeolocationPermissions.Callback geoCallback;
    private String geoOrigin;
    private String shimSource;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.appBg));

        web = new WebView(this);
        web.setLayoutParams(new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        root.addView(web);

        bar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(3));
        lp.gravity = Gravity.TOP;
        bar.setLayoutParams(lp);
        bar.setMax(100);
        root.addView(bar);
        setContentView(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setGeolocationEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setSupportMultipleWindows(false);

        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);

        web.setBackgroundColor(getColor(R.color.appBg));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.addJavascriptInterface(new NotifyBridge(), "AndroidNotify");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
        web.setDownloadListener(new DownloadListener() {
            @Override
            public void onDownloadStart(String url, String userAgent, String contentDisposition,
                                        String mimeType, long contentLength) {
                openExternal(url);
            }
        });

        shimSource = readRaw(R.raw.shim);

        if (state != null) {
            web.restoreState(state);
        } else if (!handleAuthReturn(getIntent())) {
            web.loadUrl(START_URL);
        }

        createChannel();
        askNotificationPermission();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (web != null) web.saveState(out);
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.setWebChromeClient(null);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private String readRaw(int id) {
        InputStream in = null;
        try {
            in = getResources().openRawResource(id);
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[4096];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            return new String(out.toByteArray(), "UTF-8");
        } catch (Throwable t) {
            return "";
        } finally {
            if (in != null) try { in.close(); } catch (Throwable ignored) {}
        }
    }

    private void injectShim() {
        if (web == null || shimSource == null || shimSource.length() == 0) return;
        web.evaluateJavascript(shimSource, null);
    }

    private boolean isSiteHost(String url) {
        try {
            String host = Uri.parse(url).getHost();
            return host != null && (host.equals(SITE_HOST) || host.endsWith("." + SITE_HOST));
        } catch (Throwable t) {
            return false;
        }
    }

    private void openExternal(String url) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (Throwable ignored) {}
    }

    private static final String SB_HOST = "lxcrfmfakwkyropfpgut.supabase.co";
    private static final String AUTH_REDIRECT = "ghorbamasri://auth";

    private boolean isOAuthStart(String url) {
        try {
            Uri u = Uri.parse(url);
            return "https".equals(u.getScheme()) && SB_HOST.equals(u.getHost())
                    && "/auth/v1/authorize".equals(u.getPath());
        } catch (Throwable t) {
            return false;
        }
    }

    private void openOAuthInBrowser(String url) {
        Uri u = Uri.parse(url);
        Uri.Builder b = u.buildUpon().clearQuery();
        for (String name : u.getQueryParameterNames()) {
            if ("redirect_to".equals(name)) continue;
            for (String v : u.getQueryParameters(name)) b.appendQueryParameter(name, v);
        }
        b.appendQueryParameter("redirect_to", AUTH_REDIRECT);
        openExternal(b.build().toString());
    }

    private boolean handleAuthReturn(Intent intent) {
        try {
            if (intent == null) return false;
            Uri d = intent.getData();
            if (d == null || !"ghorbamasri".equals(d.getScheme()) || !"auth".equals(d.getHost())) return false;
            String frag = d.getEncodedFragment();
            if (frag == null || frag.length() == 0 || web == null) return true;
            web.loadUrl(START_URL + "?authret=" + System.currentTimeMillis() + "#" + frag);
            return true;
        } catch (Throwable t) {
            return false;
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleAuthReturn(intent);
    }

    private boolean handleUrl(String url) {
        if (url == null) return false;
        if (isOAuthStart(url)) {
            openOAuthInBrowser(url);
            return true;
        }
        if (url.startsWith("http://") || url.startsWith("https://")) {
            if (isSiteHost(url)) return false;
            openExternal(url);
            return true;
        }
        if (url.startsWith("mailto:") || url.startsWith("tel:") || url.startsWith("sms:")
                || url.startsWith("whatsapp:") || url.startsWith("tg:") || url.startsWith("geo:")
                || url.startsWith("market:") || url.startsWith("intent:")) {
            openExternal(url);
            return true;
        }
        return false;
    }

    private class Client extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, String url) {
            return handleUrl(url);
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, android.webkit.WebResourceRequest request) {
            return handleUrl(request.getUrl().toString());
        }

        @Override
        public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
            if (bar != null) {
                bar.setVisibility(View.VISIBLE);
                bar.setProgress(0);
            }
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            if (bar != null) bar.setVisibility(View.GONE);
            injectShim();
        }
    }

    private class Chrome extends WebChromeClient {
        @Override
        public void onProgressChanged(WebView view, int progress) {
            if (bar != null) bar.setProgress(progress);
        }

        @Override
        public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
            if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
                callback.invoke(origin, true, false);
                return;
            }
            geoCallback = callback;
            geoOrigin = origin;
            requestPermissions(new String[]{
                    Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION}, REQ_GEO);
        }

        @Override
        public void onGeolocationPermissionsHidePrompt() {
            if (geoCallback != null) {
                geoCallback.invoke(geoOrigin, false, false);
                geoCallback = null;
                geoOrigin = null;
            }
        }

        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                         FileChooserParams params) {
            if (fileCallback != null) {
                fileCallback.onReceiveValue(null);
                fileCallback = null;
            }
            fileCallback = callback;
            cameraOutput = null;

            Intent content;
            try {
                content = params.createIntent();
            } catch (Throwable t) {
                content = new Intent(Intent.ACTION_GET_CONTENT);
                content.setType("*/*");
            }
            content.addCategory(Intent.CATEGORY_OPENABLE);

            Intent chooser = Intent.createChooser(content, getString(R.string.choose_file));
            Intent camera = buildCameraIntent();
            if (camera != null) {
                chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{camera});
            }
            try {
                startActivityForResult(chooser, REQ_FILE);
            } catch (Throwable t) {
                fileCallback = null;
                cameraOutput = null;
                callback.onReceiveValue(null);
                return false;
            }
            return true;
        }
    }

    private Intent buildCameraIntent() {
        if (Build.VERSION.SDK_INT < 29) return null;
        try {
            ContentValues values = new ContentValues();
            values.put(MediaStore.Images.Media.DISPLAY_NAME, "ghorba_" + System.currentTimeMillis() + ".jpg");
            values.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
            cameraOutput = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
            if (cameraOutput == null) return null;
            Intent intent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            intent.putExtra(MediaStore.EXTRA_OUTPUT, cameraOutput);
            intent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            if (intent.resolveActivity(getPackageManager()) == null) {
                getContentResolver().delete(cameraOutput, null, null);
                cameraOutput = null;
                return null;
            }
            return intent;
        } catch (Throwable t) {
            cameraOutput = null;
            return null;
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQ_FILE) {
            Uri[] result = null;
            if (resultCode == RESULT_OK) {
                Uri picked = (data != null) ? data.getData() : null;
                if (picked != null) {
                    result = new Uri[]{picked};
                } else if (cameraOutput != null) {
                    result = new Uri[]{cameraOutput};
                }
            } else if (cameraOutput != null) {
                try { getContentResolver().delete(cameraOutput, null, null); } catch (Throwable ignored) {}
            }
            if (fileCallback != null) {
                fileCallback.onReceiveValue(result);
                fileCallback = null;
            }
            cameraOutput = null;
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        if (requestCode == REQ_GEO) {
            boolean granted = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
            if (geoCallback != null) {
                geoCallback.invoke(geoOrigin, granted, false);
                geoCallback = null;
                geoOrigin = null;
            }
            return;
        }
        super.onRequestPermissionsResult(requestCode, permissions, results);
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT < 26) return;
        try {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (nm == null) return;
            NotificationChannel ch = new NotificationChannel(CHANNEL_ID,
                    getString(R.string.app_name), NotificationManager.IMPORTANCE_DEFAULT);
            ch.setShowBadge(true);
            nm.createNotificationChannel(ch);
        } catch (Throwable ignored) {}
    }

    private void askNotificationPermission() {
        if (Build.VERSION.SDK_INT < 33) return;
        try {
            if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIF);
            }
        } catch (Throwable ignored) {}
    }

    private void showNotification(String title, String body, String tag) {
        try {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (nm == null) return;
            Intent open = new Intent(this, MainActivity.class);
            open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
            PendingIntent pending = PendingIntent.getActivity(this, 0, open, flags);

            Notification.Builder builder = (Build.VERSION.SDK_INT >= 26)
                    ? new Notification.Builder(this, CHANNEL_ID)
                    : new Notification.Builder(this);
            String safeTitle = (title == null || title.length() == 0) ? getString(R.string.app_name) : title;
            String safeBody = (body == null) ? "" : body;
            builder.setContentTitle(safeTitle)
                    .setContentText(safeBody)
                    .setSmallIcon(R.drawable.ic_stat)
                    .setAutoCancel(true)
                    .setContentIntent(pending)
                    .setStyle(new Notification.BigTextStyle().bigText(safeBody));
            if (Build.VERSION.SDK_INT < 26) builder.setPriority(Notification.PRIORITY_DEFAULT);
            int id = (tag == null || tag.length() == 0)
                    ? (int) (System.currentTimeMillis() & 0x7fffffff)
                    : tag.hashCode();
            nm.notify(id, builder.build());
        } catch (Throwable ignored) {}
    }

    public class NotifyBridge {
        @JavascriptInterface
        public void post(final String title, final String body, final String tag) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    showNotification(title, body, tag);
                }
            });
        }
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) {
            web.goBack();
            return;
        }
        super.onBackPressed();
    }
}
