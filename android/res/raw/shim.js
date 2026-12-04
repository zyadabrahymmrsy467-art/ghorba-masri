(function () {
  try {
    if (window.__ghNotifyShim) { return; }
    window.__ghNotifyShim = true;
    if (!window.AndroidNotify || ('Notification' in window)) { return; }
    function GhNotification(title, opts) {
      opts = opts || {};
      this.title = title || '';
      this.body = opts.body || '';
      this.tag = opts.tag || '';
      this.data = opts.data || null;
      try {
        window.AndroidNotify.post(String(this.title), String(this.body), String(this.tag));
      } catch (e) {}
    }
    GhNotification.permission = 'granted';
    GhNotification.maxActions = 0;
    GhNotification.requestPermission = function (cb) {
      if (typeof cb === 'function') { try { cb('granted'); } catch (e) {} }
      return Promise.resolve('granted');
    };
    GhNotification.prototype.close = function () {};
    GhNotification.prototype.addEventListener = function () {};
    GhNotification.prototype.removeEventListener = function () {};
    GhNotification.prototype.dispatchEvent = function () { return true; };
    window.Notification = GhNotification;
  } catch (e) {}
})();
