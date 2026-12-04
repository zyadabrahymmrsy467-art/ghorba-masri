# Android wrapper for Ghorba Masri (branch fcm: Firebase push, NOT live)
Package com.ghorbamasri.app. WebView wrapper around the live site.
Build: `gradle :app:assembleRelease` (JDK 17, Gradle 8.7, AGP 8.5.2). Signing keystore path/password come from env GHORBA_KS_FILE / GHORBA_KS_PASS and are never in the repo.
Push: put the Firebase `google-services.json` at app/src/main/res/raw/google_services.json. Without it the app builds and runs, push stays off.
