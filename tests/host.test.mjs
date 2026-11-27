/* Reklam/rıza/yaşam döngüsü mantığı — Node yerleşik test koşucusu: node --test tests/ */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHost, EV } from '../src/host.js';
import { createMockAdMob, createMockApp } from './mocks.js';

const cfgFile = JSON.parse(fs.readFileSync(new URL('../ads.config.json', import.meta.url)));
const flush = (ms = 30) => new Promise(r => setTimeout(r, ms));

function fakeTimers() {
  let id = 0; const q = new Map();
  return {
    setTimeout(fn, ms) { const k = ++id; q.set(k, { fn, ms }); return k; },
    clearTimeout(k) { q.delete(k); },
    pending() { return [...q.values()]; },
    runAll() { const items = [...q.entries()]; q.clear(); for (const [, t] of items) t.fn(); }
  };
}
function setup({ mode = 'test', admob = {}, active = false } = {}) {
  const clock = { t: 1_000_000 };
  const AdMob = createMockAdMob(admob), App = createMockApp(), timers = fakeTimers();
  const game = { activeFlag: active, calls: [], isActive() { return this.activeFlag; },
    pause(r) { this.calls.push(['pause', r]); }, resetClock() { this.calls.push(['resetClock']); }, suspendAudio() { this.calls.push(['suspendAudio']); },
    handleBack() { this.calls.push(['handleBack']); return this.backResult; }, backResult: true,
    setPrivacyOption(v, h) { this.privacy = v; this.privacyHandler = h; } };
  const config = { mode, ids: mode === 'production' ? { appId: 'ca-app-pub-1111111111111111~2222222222', interstitialId: 'ca-app-pub-1111111111111111/3333333333' } : { appId: cfgFile.test.appId, interstitialId: cfgFile.test.interstitialId },
    policy: cfgFile.policy, audience: { decided: true, includesChildrenUnder13: false, maxAdContentRating: 'General' }, testDeviceIds: [], consentDebugGeography: 'NONE' };
  const host = createHost({ AdMob, App, game, config, now: () => clock.t, timers });
  return { AdMob, App, game, host, clock, timers, adv: s => { clock.t += s * 1000; } };
}
const called = (m, name) => m.calls.filter(c => c[0] === name);
async function ready(env) { await env.host.start(); await flush(); }
function races(env, n) { for (let i = 0; i < n; i++) env.host.api.onRaceComplete(); }

test('dinleyiciler bir kez eklenir; start() tekrarında çoğalmaz', async () => {
  const env = setup(); await ready(env); await env.host.start(); await env.host.start(); await flush();
  assert.equal(env.AdMob.listenerCount(), 5);
  assert.equal(Object.values(env.App.listeners).flat().length, 3);
});
test('rıza izin vermezse SDK başlatılmaz ve reklam istenmez', async () => {
  const env = setup({ admob: { consent: { status: 'REQUIRED', canRequestAds: false, isConsentFormAvailable: false, privacyOptionsRequirementStatus: 'NOT_REQUIRED' } } });
  await ready(env); races(env, 5); env.adv(600);
  assert.equal(await env.host.api.beforeTransition('again'), 'skipped');
  assert.equal(called(env.AdMob, 'initialize').length, 0);
  assert.equal(called(env.AdMob, 'prepareInterstitial').length, 0);
});
test('rıza formu gerekiyorsa gösterilir, sonra SDK başlatılır', async () => {
  const env = setup({ admob: { consent: { status: 'REQUIRED', canRequestAds: false, isConsentFormAvailable: true, privacyOptionsRequirementStatus: 'REQUIRED' } } });
  await ready(env);
  assert.equal(called(env.AdMob, 'showConsentForm').length, 1);
  assert.equal(called(env.AdMob, 'initialize').length, 1);
  assert.equal(env.game.privacy, true, 'gizlilik seçenekleri menüde görünür');
});
test('internet yoksa (rıza isteği hata verir) oyun devam eder; uygulamaya dönüşte yeniden denenir', async () => {
  const env = setup({ admob: { consentFails: true } }); await ready(env);
  assert.equal(called(env.AdMob, 'initialize').length, 0);
  assert.equal(await env.host.api.beforeTransition('menu'), 'skipped');
  env.AdMob.behavior.consentFails = false; env.App.emit('resume'); await flush();
  assert.equal(called(env.AdMob, 'initialize').length, 1);
});
test('test modunda isTesting/initializeForTesting açık; üretimde kapalı', async () => {
  const t = setup(); await ready(t);
  assert.equal(called(t.AdMob, 'prepareInterstitial')[0][1].isTesting, true);
  assert.equal(called(t.AdMob, 'initialize')[0][1].initializeForTesting, true);
  const p = setup({ mode: 'production' }); await ready(p);
  assert.equal(called(p.AdMob, 'prepareInterstitial')[0][1].isTesting, false);
  assert.equal(called(p.AdMob, 'prepareInterstitial')[0][1].adId, 'ca-app-pub-1111111111111111/3333333333');
});
test('ilk tamamlanan yarıştan sonra reklam yok; 3 yarış + 120 sn sonra gösterilir', async () => {
  const env = setup(); await ready(env); env.adv(300);
  races(env, 1); assert.equal(await env.host.api.beforeTransition('again'), 'skipped');
  races(env, 1); assert.equal(await env.host.api.beforeTransition('again'), 'skipped');
  races(env, 1);
  const p = env.host.api.beforeTransition('again'); await flush();
  assert.equal(called(env.AdMob, 'showInterstitial').length, 1);
  assert.ok(env.game.calls.some(c => c[0] === 'suspendAudio'), 'ses durduruldu');
  env.AdMob.dismiss(); assert.equal(await p, 'dismissed');
  assert.ok(env.game.calls.some(c => c[0] === 'resetClock'), 'zaman sıçraması yok (saat sıfırlandı)');
  assert.equal(env.host.state.racesSinceAd, 0);
  await flush(); assert.equal(called(env.AdMob, 'prepareInterstitial').length, 2, 'bir sonraki reklam önceden yüklendi');
});
test('açılıştan sonraki ilk 120 sn içinde reklam yok', async () => {
  const env = setup(); await ready(env); races(env, 5); env.adv(60);
  assert.equal(await env.host.api.beforeTransition('again'), 'skipped');
  env.adv(61); const p = env.host.api.beforeTransition('again'); await flush();
  assert.equal(called(env.AdMob, 'showInterstitial').length, 1); env.AdMob.dismiss(); await p;
});
test('iki reklam arasında en az 120 sn ve 3 yarış', async () => {
  const env = setup(); await ready(env); env.adv(200); races(env, 3);
  const p = env.host.api.beforeTransition('again'); await flush(); env.AdMob.dismiss(); await p; await flush();
  races(env, 3); env.adv(60);
  assert.equal(await env.host.api.beforeTransition('again'), 'skipped');
  env.adv(61); races(env, 0);
  const p2 = env.host.api.beforeTransition('menu'); await flush();
  assert.equal(called(env.AdMob, 'showInterstitial').length, 2); env.AdMob.dismiss(); await p2;
});
test('reklam hazır değilse beklemeden devam; yükleme hatasında yeniden deneme üst üste binmez', async () => {
  const env = setup({ admob: { loadResult: 'fail' } }); await ready(env); env.adv(300); races(env, 3);
  const t0 = Date.now(); assert.equal(await env.host.api.beforeTransition('again'), 'skipped'); assert.ok(Date.now() - t0 < 50);
  assert.equal(env.timers.pending().length, 1, 'tek yeniden deneme zamanlayıcısı');
  env.host.api.beforeTransition('again'); env.host.api.onRaceComplete(); await flush();
  assert.equal(env.timers.pending().length, 1, 'zamanlayıcı çoğalmadı');
  const d1 = env.timers.pending()[0].ms; env.timers.runAll(); await flush();
  const d2 = env.timers.pending()[0].ms; assert.ok(d2 === d1 * 2, `geri çekilme ${d1}→${d2} ms`);
  env.AdMob.behavior.loadResult = 'ok'; env.timers.runAll(); await flush();
  assert.equal(env.host.state.loaded, true);
});
test('gösterim hatası: oyun devam eder, sayaç sıfırlanmaz', async () => {
  const env = setup({ admob: { showResult: 'fail' } }); await ready(env); env.adv(300); races(env, 3);
  assert.equal(await env.host.api.beforeTransition('again'), 'failed');
  assert.equal(env.host.state.racesSinceAd, 3); assert.equal(env.host.state.showing, false);
});
test('hızlı tekrar dokunma aynı reklamı iki kez açamaz', async () => {
  const env = setup(); await ready(env); env.adv(300); races(env, 3);
  const a = env.host.api.beforeTransition('again'), b = env.host.api.beforeTransition('again'), c = env.host.api.beforeTransition('menu');
  assert.equal(a, b); assert.equal(a, c); await flush();
  assert.equal(called(env.AdMob, 'showInterstitial').length, 1);
  env.AdMob.dismiss(); env.AdMob.dismiss(); await a;
  assert.equal(env.host.state.counts.dismissed, 1);
});
test('aktif yarışta reklam asla gösterilmez', async () => {
  const env = setup({ active: true }); await ready(env); env.adv(300); races(env, 3);
  assert.equal(await env.host.api.beforeTransition('again'), 'skipped');
});
test('reklam kapanma olayı hiç gelmezse zaman aşımıyla devam edilir', async () => {
  const env = setup(); await ready(env); env.adv(300); races(env, 3);
  const p = env.host.api.beforeTransition('again'); await flush();
  const to = env.timers.pending().find(t => t.ms === cfgFile.policy.showTimeoutSeconds * 1000); assert.ok(to);
  to.fn(); assert.equal(await p, 'timeout');
});
test('Android geri tuşu: oyun işlerse uygulama kapanmaz; menüde arka plana alınır; reklam açıkken yok sayılır', async () => {
  const env = setup(); await ready(env);
  env.App.emit('backButton'); assert.equal(called(env.App, 'minimizeApp').length, 0);
  env.game.backResult = false; env.App.emit('backButton'); assert.equal(called(env.App, 'minimizeApp').length, 1);
  env.adv(300); races(env, 3); const p = env.host.api.beforeTransition('again'); await flush();
  const before = env.game.calls.filter(c => c[0] === 'handleBack').length;
  env.App.emit('backButton'); assert.equal(env.game.calls.filter(c => c[0] === 'handleBack').length, before);
  env.AdMob.dismiss(); await p;
});
test('arka plana geçiş oyunu ve sesi duraklatır; dönüşte otomatik devam etmez', async () => {
  const env = setup(); await ready(env);
  env.App.emit('pause'); assert.ok(env.game.calls.some(c => c[0] === 'pause' && c[1] === 'hidden'));
  assert.ok(env.game.calls.some(c => c[0] === 'suspendAudio'));
  const n = env.game.calls.length; env.App.emit('resume');
  assert.ok(!env.game.calls.slice(n).some(c => c[0] === 'resume'), 'devam kullanıcıya bırakıldı');
});
test('13 yaş altı hedef kitlede çocuk ve rıza-yaşı işaretleri hem rızaya hem SDK başlatmaya iletilir', async () => {
  const env = setup(); env.host.state; // yapı
  const AdMob = createMockAdMob(), App = createMockApp();
  const game = { isActive: () => false, pause() {}, resetClock() {}, suspendAudio() {}, handleBack: () => true, setPrivacyOption() {} };
  const config = { mode: 'test', ids: { appId: cfgFile.test.appId, interstitialId: cfgFile.test.interstitialId }, policy: cfgFile.policy,
    audience: { decided: true, includesChildrenUnder13: true, maxAdContentRating: 'General' }, testDeviceIds: [], consentDebugGeography: 'NONE' };
  const h = createHost({ AdMob, App, game, config, timers: fakeTimers() }); await h.start(); await flush();
  assert.equal(called(AdMob, 'requestConsentInfo')[0][1].tagForUnderAgeOfConsent, true);
  const init = called(AdMob, 'initialize')[0][1];
  assert.equal(init.tagForChildDirectedTreatment, true); assert.equal(init.tagForUnderAgeOfConsent, true); assert.equal(init.maxAdContentRating, 'General');
});
test('gizlilik seçenekleri menüden yeniden açılabilir', async () => {
  const env = setup({ admob: { consent: { status: 'OBTAINED', canRequestAds: true, isConsentFormAvailable: true, privacyOptionsRequirementStatus: 'REQUIRED' } } });
  await ready(env); assert.equal(env.game.privacy, true);
  await env.game.privacyHandler(); assert.equal(called(env.AdMob, 'showPrivacyOptionsForm').length, 1);
});
