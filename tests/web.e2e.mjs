/* Tarayıcı testleri (isteğe bağlı geliştirme aracı: Playwright gerekir).
   1) www/index.html — yerel kabuk yokken oyun tek başına ve İNTERNETSİZ çalışır.
   2) tests/.out/harness.html — gerçek reklam mantığı + sahte AdMob/App ile tam arayüz akışı. */
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const req = createRequire(import.meta.url);
const { chromium } = req(req.resolve('playwright', { paths: [process.cwd(), ...(process.env.NODE_PATH || '').split(':').filter(Boolean)] }));
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let fails = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const wait = ms => new Promise(r => setTimeout(r, ms));

async function finishRace(page) {   // yarışı hızlıca bir rakibin kazanmasıyla bitir
  await page.evaluate(() => { const G = __rab.G; const r = G.racers[1]; r.points = 23; r.nextShot = G.raceT; __rab.CONFIG.ai[G.diff].probs = { 1: 1, 2: 0, 3: 0 }; });
  await page.waitForFunction(() => __rab.G.screen === 'results', null, { timeout: 8000 });
}
async function toRacing(page) { await page.waitForFunction(() => __rab.G.screen === 'racing', null, { timeout: 8000 }); }

const b = await chromium.launch();
/* ---------- 1. internetsiz, kabuksuz */
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, offline: true });
  await ctx.addInitScript(() => localStorage.setItem('rab_tutorial_done_v2', '1'));
  const page = await ctx.newPage(); const reqs = [], errs = [];
  page.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:')) reqs.push(r.url()); });
  page.on('pageerror', e => errs.push(e.message));
  await page.goto('file://' + path.join(root, 'www/index.html')); await wait(300);
  ok(await page.evaluate(() => !window.RAB_HOST && !!window.RAB_GAME), 'tarayıcıda yerel kabuk devre dışı, oyun API\'si hazır');
  ok(await page.evaluate(() => ['privBtn', 'privacyLink'].every(id => getComputedStyle(document.getElementById(id)).display === 'none')), 'gizlilik düğmesi/bağlantısı gerekmedikçe gizli');
  await page.tap('#startBtn'); await toRacing(page);
  await page.evaluate(() => __rab.tryLaunch(26, 0.73)); await page.waitForFunction(() => __rab.G.lastShot && __rab.G.lastShot.result, null, { timeout: 6000 });
  ok(await page.evaluate(() => __rab.G.lastShot.result) === '+2', 'internetsiz atış ve puanlama çalışıyor');
  await finishRace(page); await page.tap('#againBtn'); await wait(100);
  ok(await page.evaluate(() => __rab.G.screen) === 'countdown', 'kabuk yokken "Tekrar yarış" doğrudan geçer');
  ok(reqs.length === 0, `hiç ağ isteği yok (${reqs.length})`);
  ok(errs.length === 0, 'konsol hatası yok ' + JSON.stringify(errs));
  await ctx.close();
}
/* ---------- 2. reklam akışı (sahte eklentiler) */
async function harnessPage(setup) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => localStorage.setItem('rab_tutorial_done_v2', '1'));
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto('file://' + path.join(root, 'tests/.out/harness.html')); await wait(200);
  if (setup) await page.evaluate(setup);
  return { ctx, page, errs };
}
{
  const { ctx, page, errs } = await harnessPage(() => { __harness.clock.offset = 300000; });
  const shows = () => page.evaluate(() => __harness.AdMob.calls.filter(c => c[0] === 'showInterstitial').length);
  ok(await page.evaluate(() => __harness.AdMob.listenerCount()) === 5, 'reklam dinleyicileri: 5');
  await page.tap('#startBtn');
  for (let i = 1; i <= 3; i++) {
    await toRacing(page); await finishRace(page);
    if (i < 3) { await page.tap('#againBtn'); await wait(80); ok(await shows() === 0 && await page.evaluate(() => __rab.G.screen) === 'countdown', `${i}. yarıştan sonra reklam yok`); }
  }
  await page.tap('#againBtn'); await wait(80);
  const s1 = await page.evaluate(() => ({ screen: __rab.G.screen, dis: document.getElementById('againBtn').disabled, showing: __harness.host.state.showing }));
  ok(await shows() === 1 && s1.screen === 'results' && s1.dis && s1.showing, '3. yarıştan sonra "Tekrar yarış" → reklam açıldı, oyun sonuç ekranında bekliyor');
  await page.evaluate(() => { for (let i = 0; i < 5; i++) { document.getElementById('againBtn').click(); document.getElementById('menuBtn').click(); } });
  await page.evaluate(() => __harness.App.emit('backButton'));
  await wait(80);
  ok(await shows() === 1 && await page.evaluate(() => __rab.G.screen) === 'results', 'reklam açıkken tekrar dokunma/geri tuşu ikinci işlem üretmiyor');
  await wait(1500);
  await page.evaluate(() => __harness.AdMob.dismiss()); await wait(120);
  const s2 = await page.evaluate(() => ({ screen: __rab.G.screen, t: __rab.G.raceT, dis: document.getElementById('againBtn').disabled, cnt: __harness.AdMob.listenerCount() }));
  ok(s2.screen === 'countdown' && s2.t === 0 && !s2.dis, 'reklam kapanınca yarış geri sayımla başlar; süre sıçraması yok');
  ok(s2.cnt === 5, 'yeniden başlatmalardan sonra dinleyiciler çoğalmadı (5)');
  // Android geri tuşu ve yaşam döngüsü
  await toRacing(page);
  await page.evaluate(() => __harness.App.emit('backButton')); await wait(50);
  ok(await page.evaluate(() => __rab.G.paused && document.getElementById('pause').classList.contains('show')), 'yarışta geri tuşu → duraklatma ekranı');
  await page.evaluate(() => __harness.App.emit('backButton')); await wait(50);
  ok(await page.evaluate(() => __rab.G.paused) && await page.evaluate(() => __harness.App.calls.length) === 0, 'duraklatmadayken geri tuşu uygulamayı kapatmaz');
  await page.tap('#resumeBtn'); await wait(100);
  await page.evaluate(() => __harness.App.emit('pause')); const t1 = await page.evaluate(() => __rab.G.raceT);
  await wait(600); await page.evaluate(() => __harness.App.emit('resume')); await wait(300);
  const st = await page.evaluate(() => ({ p: __rab.G.paused, t: __rab.G.raceT }));
  ok(st.p && st.t === t1, 'arka plana geçişte duraklar; dönüşte "Devam et" demeden ilerlemez');
  await page.tap('#pMenuBtn'); await wait(50);
  await page.evaluate(() => __harness.App.emit('backButton')); await wait(50);
  ok(await page.evaluate(() => __harness.App.calls.filter(c => c[0] === 'minimizeApp').length) === 1, 'ana menüde geri tuşu → uygulama arka plana (kapanmaz)');
  ok(errs.length === 0, 'reklam akışı: konsol hatası yok ' + JSON.stringify(errs));
  await ctx.close();
}
{ // reklam yüklenemiyor → bekletmeden devam
  const { ctx, page } = await harnessPage(() => { __harness.clock.offset = 300000; __harness.AdMob.behavior.loadResult = 'fail'; __harness.host.state.loaded = false; });   // açılışta yüklenen reklam süresi dolmuş gibi
  await page.tap('#startBtn');
  for (let i = 0; i < 3; i++) { await toRacing(page); await finishRace(page); if (i < 2) await page.tap('#againBtn'); }
  const t0 = Date.now(); await page.tap('#againBtn'); await page.waitForFunction(() => __rab.G.screen === 'countdown', null, { timeout: 2000 });
  ok(Date.now() - t0 < 1000 && await page.evaluate(() => __harness.AdMob.calls.filter(c => c[0] === 'showInterstitial').length) === 0, `reklam hazır değil → beklemeden devam (${Date.now() - t0} ms)`);
  await ctx.close();
}
{ // gizlilik seçenekleri
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.addInitScript(() => { window.__consentRequired = true; });
  await page.goto('file://' + path.join(root, 'tests/.out/harness.html')); await wait(300);
  await page.evaluate(async () => { __harness.AdMob.behavior.consent.privacyOptionsRequirementStatus = 'REQUIRED'; __harness.App.emit('resume'); });
  await page.evaluate(async () => { __harness.host.state.consentChecked = false; __harness.App.emit('resume'); }); await wait(150);
  const vis = await page.evaluate(() => !document.getElementById('privBtn').hidden);
  await page.click('#privBtn'); await wait(100);
  ok(vis && await page.evaluate(() => __harness.AdMob.calls.some(c => c[0] === 'showPrivacyOptionsForm')), 'gerektiğinde menüde "Gizlilik seçenekleri" görünür ve formu açar');
  await ctx.close();
}
await b.close();
console.log(fails ? `\n${fails}/${n} BAŞARISIZ` : `\nTÜMÜ GEÇTİ (${n})`); process.exit(fails ? 1 : 0);
