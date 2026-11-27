/* =====================================================================
   Android kabuğu: AdMob geçiş reklamı + UMP rızası + Android yaşam döngüsü + geri tuşu.
   Saf mantık: eklentiler (AdMob, App), oyun API'si ve saat dışarıdan verilir → Node'da test edilebilir.

   Reklam kuralları (ads.config.json → policy; Google kuralı değil, ürün ayarı):
   - Uygulama açılışında, öğreticide ve aktif yarışta reklam yok.
   - Yalnız sonuç ekranından "Tekrar yarış" / "Ana menü" geçişinde fırsat oluşur.
   - Son reklamdan (veya açılıştan) beri en az N tamamlanan yarış ve en az T saniye.
   - Reklam hazır değilse beklemeden devam edilir.
   - SDK'nın izin verdiği durum (UMP canRequestAds) doğrulanmadan reklam istenmez.
   ===================================================================== */

export const EV = {
  Loaded: 'interstitialAdLoaded',
  FailedToLoad: 'interstitialAdFailedToLoad',
  Showed: 'interstitialAdShowed',
  FailedToShow: 'interstitialAdFailedToShow',
  Dismissed: 'interstitialAdDismissed'
};

export function createHost({ AdMob, App, game, config, now = () => Date.now(), timers = globalThis, log = () => {} }) {
  const P = config.policy;
  const ids = config.ids;               // { appId, interstitialId }
  const testing = config.mode !== 'production';
  const launchedAt = now();

  const st = {
    started: false, consentInFlight: false, consentChecked: false,
    canRequestAds: false, privacyRequired: false, initialized: false,
    loaded: false, loading: false, showing: false,
    completedRaces: 0, racesSinceAd: 0, lastAdAt: -Infinity,   // açılış için ayrı kural: minSecondsAfterLaunch
    retryDelay: 0, retryTimer: null, closeTimer: null, resolveClose: null, pending: null,
    listenerHandles: [], counts: { prepare: 0, show: 0, shown: 0, dismissed: 0, failedLoad: 0, failedShow: 0, skippedNotReady: 0 }
  };

  /* ---------------- rıza (UMP) ---------------- */
  function applyConsent(info) {
    st.canRequestAds = !!(info && info.canRequestAds);
    st.privacyRequired = !!(info && info.privacyOptionsRequirementStatus === 'REQUIRED');
    try { game.setPrivacyOption(st.privacyRequired, showPrivacyOptions); } catch (e) {}
  }
  async function gatherConsent() {
    if (st.consentInFlight) return;
    st.consentInFlight = true;
    try {
      const opts = {};
      if (testing && config.consentDebugGeography && config.consentDebugGeography !== 'NONE') opts.debugGeography = config.consentDebugGeography;
      if (testing && config.testDeviceIds && config.testDeviceIds.length) opts.testDeviceIdentifiers = config.testDeviceIds;
      if (config.audience && config.audience.includesChildrenUnder13 === true) opts.tagForUnderAgeOfConsent = true;
      let info = await AdMob.requestConsentInfo(opts);
      if (info && info.isConsentFormAvailable && info.status === 'REQUIRED') info = await AdMob.showConsentForm();
      applyConsent(info);
      st.consentChecked = true;
    } catch (e) {
      log('consent-error', e && e.message);          // ör. internet yok: reklam yok, oyun devam
    } finally { st.consentInFlight = false; }
    if (st.canRequestAds) await initAds();
  }
  async function showPrivacyOptions() {
    if (st.showing) return;
    try { await AdMob.showPrivacyOptionsForm(); } catch (e) { log('privacy-form-error', e && e.message); }
    try { applyConsent(await AdMob.requestConsentInfo({})); } catch (e) {}
    if (st.canRequestAds) await initAds();
  }

  /* ---------------- SDK + yükleme ---------------- */
  async function initAds() {
    if (st.initialized || !st.canRequestAds) return;
    const a = config.audience || {};
    const opts = { initializeForTesting: testing, testingDevices: testing ? (config.testDeviceIds || []) : [] };
    // UMP'deki 'rıza yaşı altında' işareti reklam SDK'sına kendiliğinden geçmez; burada ayrıca verilir
    if (a.includesChildrenUnder13 === true) { opts.tagForChildDirectedTreatment = true; opts.tagForUnderAgeOfConsent = true; }
    if (a.maxAdContentRating) opts.maxAdContentRating = a.maxAdContentRating;
    try { await AdMob.initialize(opts); st.initialized = true; } catch (e) { log('init-error', e && e.message); return; }
    preload();
  }
  async function addListenersOnce() {
    if (st.listenerHandles.length) return;              // yeniden başlatmalarda çoğalmaz
    const add = async (ev, fn) => { const h = await AdMob.addListener(ev, fn); st.listenerHandles.push(h); };
    await add(EV.Loaded, () => { st.loaded = true; st.loading = false; st.retryDelay = 0; });
    await add(EV.FailedToLoad, e => { st.loaded = false; st.loading = false; st.counts.failedLoad++; log('load-fail', e && e.code); scheduleRetry(); });
    await add(EV.Showed, () => { st.counts.shown++; st.lastAdAt = now(); });
    await add(EV.Dismissed, () => onClosed('dismissed'));
    await add(EV.FailedToShow, e => { st.counts.failedShow++; log('show-fail', e && e.code); onClosed('failed'); });
  }
  function preload() {
    if (!st.canRequestAds || !st.initialized || st.loaded || st.loading || st.showing) return;
    st.loading = true; st.counts.prepare++;
    Promise.resolve()
      .then(() => AdMob.prepareInterstitial({ adId: ids.interstitialId, isTesting: testing }))
      .then(() => { st.loaded = true; st.loading = false; st.retryDelay = 0; })
      .catch(() => { if (st.loading) { st.loading = false; st.loaded = false; scheduleRetry(); } });
  }
  function scheduleRetry() {
    if (st.retryTimer) return;                          // zamanlayıcılar üst üste binmez
    st.retryDelay = st.retryDelay ? Math.min(P.retryMaxSeconds, st.retryDelay * 2) : P.retryBaseSeconds;
    st.retryTimer = timers.setTimeout(() => { st.retryTimer = null; preload(); }, st.retryDelay * 1000);
  }

  /* ---------------- gösterim kararı ---------------- */
  function eligible(kind) {
    if (!P.transitions.includes(kind)) return false;
    if (!st.canRequestAds || !st.initialized || st.showing) return false;
    if (st.racesSinceAd < P.racesBetweenAds) return false;
    if ((now() - st.lastAdAt) / 1000 < P.minSecondsBetweenAds) return false;
    if ((now() - launchedAt) / 1000 < P.minSecondsAfterLaunch) return false;
    if (game.isActive && game.isActive()) return false;   // aktif yarışta asla
    if (!st.loaded) { st.counts.skippedNotReady++; return false; }
    return true;
  }
  function onClosed(reason) {
    if (!st.showing) return;
    st.showing = false; st.loaded = false;
    if (st.closeTimer) { timers.clearTimeout(st.closeTimer); st.closeTimer = null; }
    if (reason === 'dismissed') { st.counts.dismissed++; st.racesSinceAd = 0; st.lastAdAt = now(); }
    const r = st.resolveClose; st.resolveClose = null; st.pending = null;
    try { game.resetClock(); } catch (e) {}             // reklam süresi oyun saatine eklenmez
    if (r) r(reason);
    preload();
  }
  const api = {
    /* Oyun sonuç ekranına geldiğinde (öğretici sayılmaz) */
    onRaceComplete() { st.completedRaces++; st.racesSinceAd++; preload(); },
    /* Oyun "Tekrar yarış"/"Ana menü" geçişinden önce çağırır; dönen Promise bitince geçiş yapılır */
    beforeTransition(kind) {
      if (st.pending) return st.pending;                // tekrarlanan dokunuş aynı reklamı iki kez açamaz
      if (!eligible(kind)) { preload(); return Promise.resolve('skipped'); }
      st.showing = true; st.counts.show++;
      try { game.suspendAudio(); } catch (e) {}
      st.pending = new Promise(resolve => {
        st.resolveClose = resolve;
        st.closeTimer = timers.setTimeout(() => onClosed('timeout'), P.showTimeoutSeconds * 1000);
        Promise.resolve().then(() => AdMob.showInterstitial()).catch(() => { st.counts.failedShow++; onClosed('failed'); });
      });
      return st.pending;
    }
  };

  /* ---------------- Android yaşam döngüsü ---------------- */
  async function start() {
    if (st.started) return; st.started = true;
    await addListenersOnce();
    await App.addListener('backButton', () => {
      if (st.showing) return;
      let handled = false;
      try { handled = game.handleBack(); } catch (e) {}
      if (!handled) App.minimizeApp();                  // menüde geri: uygulamayı kapatmaz, arka plana alır
    });
    await App.addListener('pause', () => {
      try { game.pause('hidden'); game.suspendAudio(); } catch (e) {}   // aktif değilse pause() etkisizdir
    });
    await App.addListener('resume', () => {
      try { game.resetClock(); } catch (e) {}           // kullanıcı "Devam et" demeden yarış ilerlemez (oyun duraklatılmış kalır)
      if (!st.consentChecked) gatherConsent();          // açılışta internet yoksa tekrar dene
    });
    gatherConsent();
  }
  return { api, start, state: st };
}
