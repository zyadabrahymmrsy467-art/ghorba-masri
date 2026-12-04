package com.ghorbamasri.app

import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage

/** Receives FCM messages. The server sends data-only messages, so this runs in the foreground and the background alike. */
class GhorbaMessagingService : FirebaseMessagingService() {
    override fun onNewToken(token: String) {
        Push.saveToken(this, token)
        Push.sync()
    }

    override fun onMessageReceived(message: RemoteMessage) {
        val d = message.data
        if (d.isNullOrEmpty()) return
        PushNotif.show(this, d["title"], d["body"], d["tag"], d["url"])
    }
}
