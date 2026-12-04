# Wrapper plan
- Build: Bubblewrap (npm @bubblewrap/cli) from the live manifest; needs JDK + Android SDK (free). Target API 36 for new Play apps from 2026-08-31.
- Digital Asset Links: /.well-known/assetlinks.json must be at the ORIGIN ROOT. github.io project site (/ghorba-masri/) cannot serve it. Free option: create a user-site repo named zyadabrahymmrsy467-art.github.io and host the app (or just the file) there, which serves the root. Needs a decision before building: app URL would move to https://zyadabrahymmrsy467-art.github.io/ (or keep a redirect).
- Signing key: created by Ziad, via vault only. SHA-256 fingerprint goes into assetlinks.json (Play App Signing gives its own fingerprint too: add both).
- Not for stores without Google services: they use the same APK but TWA falls back to a Custom Tab if no Chrome-compatible browser.
