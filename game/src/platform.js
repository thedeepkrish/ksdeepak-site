// platform.js — Local + Cloud Save & Leaderboard Bridge for Web, iOS (WKWebView + GameKit), and Android (WebView).

const SAVE_KEY = 'corporate_climb_save_v1';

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
      }
    };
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
}

export const platform = new PlatformBridge();
