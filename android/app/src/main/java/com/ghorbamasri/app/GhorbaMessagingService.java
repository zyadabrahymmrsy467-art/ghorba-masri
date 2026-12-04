package com.ghorbamasri.app;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;

public class GhorbaMessagingService extends FirebaseMessagingService {
    @Override
    public void onNewToken(String token) {
        Push.saveToken(this, token);
    }

    /** The server sends data-only messages, so this runs in the foreground and background alike. */
    @Override
    public void onMessageReceived(RemoteMessage message) {
        Map<String, String> d = message.getData();
        if (d == null || d.isEmpty()) return;
        Notifier.show(this, d.get("title"), d.get("body"), d.get("tag"), d.get("url"));
    }
}
