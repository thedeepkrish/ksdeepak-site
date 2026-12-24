// platform.js — Local + Cloud Save & Leaderboard Bridge for Web, iOS (WKWebView + GameKit), and Android (WebView).

const SAVE_KEY = 'corporate_climb_save_v1';
const ANON_ID_KEY = 'cc_anon_id_v1';
const ANALYTICS_Q_KEY = 'cc_analytics_q_v1';
const POSTHOG_API_KEY = 'phc_khRgoQfyxUmuE3YcTgyW62x8mBnhkjxTiGhNb8PohkgU';
const POSTHOG_BATCH_URL = 'https://us.i.posthog.com/batch/';
const PUSH_REGISTER_URL = 'https://corporate-climb-push.ksdeepak-personal.workers.dev/register';
const PUSH_UNREGISTER_URL = 'https://corporate-climb-push.ksdeepak-personal.workers.dev/unregister';
const APP_VERSION = '1.0.403';

export class PlatformBridge {
  constructor() {
    this.isIOS = Boolean(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.gameBridge);
    this.isAndroid = Boolean(window.AndroidBridge);
    const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const isMobileUA = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '');
    this.isTouch = this.isIOS || this.isAndroid || (hasTouch && isMobileUA);
    this.platformName = this.isIOS ? 'iOS' : this.isAndroid ? 'Android' : 'Web';
    this._cloudSaveResolver = null;
    this._cloudSaveListeners = [];
    this._pushListeners = [];
    this.pushStatus = 'prompt'; // prompt | granted | denied
    this.pushToken = null;
    this.hapticsEnabled = true;
    try {
      if (localStorage.getItem('cc_haptics_enabled') === 'false') this.hapticsEnabled = false;
    } catch {}

    this._initAnalytics();

    // Expose callback hook for native wrappers (e.g. GameKit cloud save / auth status)
    window.__corporateClimbNativeCallback = (event, payload) => {
      if (event === 'cloudSaveLoaded' && payload) {
        try {
          const parsed = typeof payload === 'string' ? JSON.parse(payload) : payload;
          const localRaw = localStorage.getItem(SAVE_KEY);
          const localParsed = localRaw ? JSON.parse(localRaw) : null;
          const useRemote = !localParsed || (parsed.savedAt || 0) >= (localParsed.savedAt || 0);
          if (useRemote) {
            localStorage.setItem(SAVE_KEY, JSON.stringify(parsed));
            this._cloudSaveListeners.forEach((fn) => fn(parsed));
          }
        } catch {}
        if (this._cloudSaveResolver) {
          this._cloudSaveResolver(payload || null);
          this._cloudSaveResolver = null;
        }
      } else if (event === 'pushStatus' && typeof payload === 'string') {
        let optedOut = false;
        try {
          optedOut = localStorage.getItem('cc_push_opted_out') === '1';
        } catch {}
        this.pushStatus = optedOut && payload === 'granted' ? 'off' : payload;
        this.track('push_permission_result', { status: this.pushStatus });
        this._pushListeners.forEach((fn) => fn(this.pushStatus));
      } else if (event === 'pushToken' && typeof payload === 'string') {
        let optedOut = false;
        try {
          optedOut = localStorage.getItem('cc_push_opted_out') === '1';
        } catch {}
        this.pushToken = payload;
        try {
          localStorage.setItem('cc_apns_token', payload);
        } catch {}
        if (!optedOut) this._registerPushToken(payload);
      } else if (event === 'pushOpened' && payload) {
        const title = typeof payload === 'string' ? payload : payload.title || '';
        const coldLaunch = Boolean(typeof payload === 'object' && payload.coldLaunch);
        this.track('push_opened', { title: String(title).slice(0, 100), cold_launch: coldLaunch });
      }
    };
    if (this.isIOS) {
      this.refreshPushStatus();
    }
  }

  _registerPushToken(token) {
    if (!token || !PUSH_REGISTER_URL || this._isDevEnv) return;
    const isDebugBuild = Boolean(typeof window !== 'undefined' && window.__ccIsDebug);
    try {
      fetch(PUSH_REGISTER_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          env: isDebugBuild ? 'dev' : 'prod',
          topic: 'new_floors',
        }),
        keepalive: true,
      })
        .then((res) => {
          if (res.ok) this.track('push_token_registered', { env: isDebugBuild ? 'dev' : 'prod' });
        })
        .catch(() => {});
    } catch {}
  }

  onPushStatus(fn) {
    this._pushListeners.push(fn);
  }

  refreshPushStatus() {
    if (!this.isIOS) return;
    try {
      window.webkit.messageHandlers.gameBridge.postMessage({ action: 'getPushStatus' });
    } catch {}
  }

  requestPushNotifications() {
    try {
      localStorage.setItem('cc_push_prompted', '1');
      localStorage.removeItem('cc_push_opted_out');
    } catch {}
    this.track('push_permission_requested');
    if (this.isIOS) {
      try {
        window.webkit.messageHandlers.gameBridge.postMessage({ action: 'requestPushPermission' });
        return true;
      } catch {}
    }
    return false;
  }

  disablePushNotifications() {
    let token = this.pushToken;
    try {
      localStorage.setItem('cc_push_opted_out', '1');
      if (!token) token = localStorage.getItem('cc_apns_token');
    } catch {}
    this.pushStatus = 'off';
    this._pushListeners.forEach((fn) => fn('off'));
    this.track('setting_changed', { setting: 'new_floor_alerts', value: false });
    if (this.isIOS) {
      try {
        window.webkit.messageHandlers.gameBridge.postMessage({ action: 'unregisterPush' });
      } catch {}
    }
    if (token && PUSH_UNREGISTER_URL) {
      try {
        fetch(PUSH_UNREGISTER_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
          keepalive: true,
        }).catch(() => {});
      } catch {}
    }
    return true;
  }

  onCloudSave(fn) {
    this._cloudSaveListeners.push(fn);
  }

  saveGame(stateObj) {
    const serialized = JSON.stringify({
      ...stateObj,
      savedAt: Date.now(),
    });
    try {
      localStorage.setItem(SAVE_KEY, serialized);
    } catch {
      // Ignore storage quota issues in restricted modes
    }

    if (this.isIOS) {
      try {
        window.webkit.messageHandlers.gameBridge.postMessage({
          action: 'saveGame',
          data: serialized,
        });
      } catch {}
    } else if (this.isAndroid) {
      try {
        window.AndroidBridge.saveGame(serialized);
      } catch {}
    }
    return true;
  }

  loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return null;
  }

  clearSave() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {}
    if (this.isIOS) {
      try {
        window.webkit.messageHandlers.gameBridge.postMessage({
          action: 'clearSave',
        });
      } catch {}
    }
  }

  submitScore(score, rankLevel) {
    if (this.isIOS) {
      try {
        window.webkit.messageHandlers.gameBridge.postMessage({
          action: 'submitScore',
          score: Math.round(score),
          rankLevel: Math.round(rankLevel),
        });
      } catch {}
    } else if (this.isAndroid) {
      try {
        window.AndroidBridge.submitScore(Math.round(score), Math.round(rankLevel));
      } catch {}
    }
  }

  showLeaderboard() {
    if (this.isIOS) {
      try {
        window.webkit.messageHandlers.gameBridge.postMessage({
          action: 'showLeaderboard',
        });
      } catch {}
      return true;
    }
    if (this.isAndroid) {
      try {
        window.AndroidBridge.showLeaderboard();
      } catch {}
      return true;
    }
    return false;
  }

  openExternalUrl(url) {
    if (!url) return;
    if (this.isIOS) {
      try {
        window.webkit.messageHandlers.gameBridge.postMessage({
          action: 'openExternalURL',
          url,
        });
        return;
      } catch {}
    } else if (this.isAndroid && typeof window.AndroidBridge?.openExternalUrl === 'function') {
      try {
        window.AndroidBridge.openExternalUrl(url);
        return;
      } catch {}
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  requestReview(milestoneId = 'chad') {
    const LAST_KEY = 'cc_last_review_prompt_at';
    const SEEN_KEY = 'cc_review_milestones';
    const COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;
    try {
      const last = Number(localStorage.getItem(LAST_KEY) || 0);
      if (Date.now() - last < COOLDOWN_MS) return false;
      const seen = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]');
      if (Array.isArray(seen) && seen.includes(milestoneId)) return false;
      localStorage.setItem(LAST_KEY, String(Date.now()));
      localStorage.setItem(SEEN_KEY, JSON.stringify([...(Array.isArray(seen) ? seen : []), milestoneId]));
    } catch {}
    this.track('review_prompt_requested', { milestone: milestoneId });
    if (this.isIOS) {
      try {
        window.webkit.messageHandlers.gameBridge.postMessage({ action: 'requestReview' });
        return true;
      } catch {}
    }
    return false;
  }

  reportAchievement(id) {
    if (!id) return;
    if (this.isIOS) {
      try {
        window.webkit.messageHandlers.gameBridge.postMessage({ action: 'reportAchievement', id });
      } catch {}
    } else if (this.isAndroid && typeof window.AndroidBridge?.unlockAchievement === 'function') {
      try {
        window.AndroidBridge.unlockAchievement(id);
      } catch {}
    }
  }

  toggleHaptics() {
    this.hapticsEnabled = !this.hapticsEnabled;
    try {
      localStorage.setItem('cc_haptics_enabled', String(this.hapticsEnabled));
    } catch {}
    return this.hapticsEnabled;
  }

  haptic(style = 'light') {
    if (!this.hapticsEnabled) return;
    if (this.isIOS) {
      try {
        window.webkit.messageHandlers.gameBridge.postMessage({ action: 'haptic', style });
        return;
      } catch {}
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const ms = style === 'success' ? [20, 40, 30] : style === 'heavy' ? 25 : style === 'medium' ? 16 : 8;
      try {
        navigator.vibrate(ms);
      } catch {}
    }
  }

  _initAnalytics() {
    const host = typeof location !== 'undefined' ? location.hostname : '';
    const proto = typeof location !== 'undefined' ? location.protocol : '';
    const search = typeof location !== 'undefined' ? location.search : '';
    const isLocalHost = ['localhost', '127.0.0.1', '0.0.0.0'].includes(host) || proto === 'file:';
    const isAutomated = Boolean(typeof navigator !== 'undefined' && navigator.webdriver);
    const isSimulator = Boolean(typeof window !== 'undefined' && window.__ccIsSimulator);
    this._isDevEnv = isLocalHost || isAutomated || isSimulator;

    let forceTrackDev = false;
    let optOut = false;
    try {
      forceTrackDev = /[?&]track_test=1\b/.test(search) || localStorage.getItem('cc_track_dev') === '1';
      optOut = localStorage.getItem('cc_disable_analytics') === '1';
    } catch {}
    this._analyticsEnabled = !optOut && (!this._isDevEnv || forceTrackDev);

    this._anonId = this._getOrCreateAnonId();
    this._sessionId = `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    this._sessionStartMs = Date.now();
    this._eventQueue = this._loadQueue();

    if (typeof window !== 'undefined') {
      this._flushTimer = setInterval(() => this.flushAnalytics(), 10000);
      window.addEventListener('pagehide', () => this.flushAnalytics());
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') this.flushAnalytics();
      });
    }
  }

  _getOrCreateAnonId() {
    try {
      let id = localStorage.getItem(ANON_ID_KEY);
      if (id) return id;
      id = typeof crypto !== 'undefined' && crypto.randomUUID
        ? `cc_${crypto.randomUUID()}`
        : `cc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
      localStorage.setItem(ANON_ID_KEY, id);
      return id;
    } catch {
      return `cc_mem_${Math.random().toString(36).slice(2, 12)}`;
    }
  }

  _loadQueue() {
    try {
      const raw = localStorage.getItem(ANALYTICS_Q_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.slice(-100) : [];
    } catch {
      return [];
    }
  }

  _saveQueue() {
    try {
      localStorage.setItem(ANALYTICS_Q_KEY, JSON.stringify(this._eventQueue.slice(-100)));
    } catch {}
  }

  track(eventName, props = {}) {
    if (!this._analyticsEnabled || !eventName || !POSTHOG_API_KEY) return;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 0;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 0;
    this._eventQueue.push({
      event: eventName,
      distinct_id: this._anonId,
      timestamp: new Date().toISOString(),
      properties: {
        $lib: 'corporate-climb-web',
        $ip: null,
        $geoip_disable: true,
        session_id: this._sessionId,
        platform: this.platformName,
        is_touch: this.isTouch,
        app_version: APP_VERSION,
        env: this._isDevEnv ? 'dev' : 'prod',
        is_automated: Boolean(typeof navigator !== 'undefined' && navigator.webdriver),
        viewport: `${vw}x${vh}`,
        is_portrait: vh > vw,
        ...props,
      },
    });
    if (this._eventQueue.length > 100) {
      this._eventQueue = this._eventQueue.slice(-100);
    }
    this._saveQueue();
    if (this._eventQueue.length >= 10) {
      this.flushAnalytics();
    }
  }

  flushAnalytics() {
    if (!this._analyticsEnabled || !this._eventQueue?.length) return;
    const batch = this._eventQueue.slice(0, 50);
    const remaining = this._eventQueue.slice(50);
    this._eventQueue = remaining;
    this._saveQueue();

    const payload = JSON.stringify({
      api_key: POSTHOG_API_KEY,
      batch,
    });
    try {
      fetch(POSTHOG_BATCH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      })
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
        })
        .catch(() => {
          // Re-queue failed batch (bounded to 100) so offline sessions aren't lost
          this._eventQueue = [...batch, ...this._eventQueue].slice(-100);
          this._saveQueue();
        });
    } catch {
      this._eventQueue = [...batch, ...this._eventQueue].slice(-100);
      this._saveQueue();
    }
  }
}

export const platform = new PlatformBridge();
