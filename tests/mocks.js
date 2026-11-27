/* Eklenti sahteleri: @capacitor-community/admob 8.3.0 ve @capacitor/app 8.1.2 imzalarına uygun alt küme */
export function createMockAdMob(opts = {}) {
  const listeners = {}; const calls = [];
  const m = {
    calls, listeners,
    behavior: { consent: { status: 'NOT_REQUIRED', canRequestAds: true, isConsentFormAvailable: false, privacyOptionsRequirementStatus: 'NOT_REQUIRED' },
      consentFails: false, loadResult: 'ok', loadDelay: 10, showResult: 'ok', autoDismissMs: null, ...opts },
    emit(ev, data) { (listeners[ev] || []).forEach(f => f(data)); },
    listenerCount() { return Object.values(listeners).reduce((n, a) => n + a.length, 0); },
    async addListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); calls.push(['addListener', ev]); return { remove: async () => { listeners[ev] = listeners[ev].filter(f => f !== fn); } }; },
    async requestConsentInfo(o) { calls.push(['requestConsentInfo', o]); if (m.behavior.consentFails) throw new Error('offline'); return { ...m.behavior.consent }; },
    async showConsentForm() { calls.push(['showConsentForm']); m.behavior.consent = { ...m.behavior.consent, status: 'OBTAINED', canRequestAds: true }; return { ...m.behavior.consent }; },
    async showPrivacyOptionsForm() { calls.push(['showPrivacyOptionsForm']); },
    async resetConsentInfo() {},
    async initialize(o) { calls.push(['initialize', o]); },
    prepareInterstitial(o) {
      calls.push(['prepareInterstitial', o]);
      return new Promise((res, rej) => setTimeout(() => {
        if (m.behavior.loadResult === 'ok') { m.emit('interstitialAdLoaded', { adUnitId: o.adId }); res({ adUnitId: o.adId }); }
        else { m.emit('interstitialAdFailedToLoad', { code: 2, message: 'network' }); rej(new Error('load failed')); }
      }, m.behavior.loadDelay));
    },
    async showInterstitial() {
      calls.push(['showInterstitial']);
      if (m.behavior.showResult === 'fail') { setTimeout(() => m.emit('interstitialAdFailedToShow', { code: 3 }), 5); return; }
      setTimeout(() => m.emit('interstitialAdShowed'), 5);
      if (m.behavior.autoDismissMs !== null) setTimeout(() => m.emit('interstitialAdDismissed'), m.behavior.autoDismissMs);
    },
    dismiss() { m.emit('interstitialAdDismissed'); }
  };
  return m;
}
export function createMockApp() {
  const listeners = {}; const calls = [];
  return {
    calls, listeners,
    emit(ev, d) { (listeners[ev] || []).forEach(f => f(d)); },
    async addListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); return { remove: async () => {} }; },
    async minimizeApp() { calls.push(['minimizeApp']); }
  };
}
