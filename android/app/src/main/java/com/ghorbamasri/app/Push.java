package com.ghorbamasri.app;

import android.content.Context;
import android.content.SharedPreferences;

import com.google.android.gms.common.ConnectionResult;
import com.google.android.gms.common.GoogleApiAvailability;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.messaging.FirebaseMessaging;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.security.SecureRandom;

/** Firebase setup and FCM token storage. Does nothing (and never crashes) when Firebase config or Play Services are missing. */
final class Push {
    private static final String PREFS = "ghorba_push";

    private Push() {}

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static boolean playAvailable(Context c) {
        try {
            return GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(c) == ConnectionResult.SUCCESS;
        } catch (Throwable t) {
            return false;
        }
    }

    /** Firebase config is bundled as res/raw/google_services.json (the file from the Firebase console). */
    static boolean configured(Context c) {
        return c.getResources().getIdentifier("google_services", "raw", c.getPackageName()) != 0;
    }

    static boolean init(Context c) {
        try {
            if (!FirebaseApp.getApps(c).isEmpty()) return true;
            int id = c.getResources().getIdentifier("google_services", "raw", c.getPackageName());
            if (id == 0) return false;
            InputStream in = c.getResources().openRawResource(id);
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[4096];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            in.close();
            JSONObject root = new JSONObject(new String(out.toByteArray(), "UTF-8"));
            JSONObject info = root.getJSONObject("project_info");
            JSONArray clients = root.getJSONArray("client");
            JSONObject match = null;
            for (int i = 0; i < clients.length(); i++) {
                JSONObject cl = clients.getJSONObject(i);
                String pkg = cl.getJSONObject("client_info").getJSONObject("android_client_info").getString("package_name");
                if (c.getPackageName().equals(pkg)) { match = cl; break; }
            }
            if (match == null) return false;
            FirebaseOptions opts = new FirebaseOptions.Builder()
                    .setApplicationId(match.getJSONObject("client_info").getString("mobilesdk_app_id"))
                    .setApiKey(match.getJSONArray("api_key").getJSONObject(0).getString("current_key"))
                    .setProjectId(info.getString("project_id"))
                    .setGcmSenderId(info.getString("project_number"))
                    .build();
            FirebaseApp.initializeApp(c.getApplicationContext(), opts);
            return true;
        } catch (Throwable t) {
            return false;
        }
    }

    /** Ask Firebase for the current token and keep it for the web app. Safe to call on every start. */
    static void refreshToken(final Context c) {
        try {
            if (!playAvailable(c) || !init(c)) return;
            FirebaseMessaging.getInstance().getToken().addOnCompleteListener(task -> {
                try {
                    if (task.isSuccessful() && task.getResult() != null) saveToken(c, task.getResult());
                } catch (Throwable ignored) {}
            });
        } catch (Throwable ignored) {}
    }

    static void saveToken(Context c, String token) {
        prefs(c).edit().putString("token", token == null ? "" : token).apply();
    }

    static String token(Context c) {
        return prefs(c).getString("token", "");
    }

    /** Random per-install secret. The server needs it to change or delete this device's registration. */
    static String secret(Context c) {
        SharedPreferences p = prefs(c);
        String s = p.getString("secret", "");
        if (s.length() < 16) {
            String abc = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
            SecureRandom r = new SecureRandom();
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < 32; i++) sb.append(abc.charAt(r.nextInt(abc.length())));
            s = sb.toString();
            p.edit().putString("secret", s).apply();
        }
        return s;
    }
}
