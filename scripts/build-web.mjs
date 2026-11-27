/* Oyunu (web/index.html) + Android köprüsünü tek HTML dosyasında birleştirir → www/index.html
   Kullanım:
     node scripts/build-web.mjs                 → test reklamları (varsayılan, güvenli)
     node scripts/build-web.mjs --production    → gerçek reklam kimlikleri (doğrulama yapılır)
     node scripts/build-web.mjs --harness       → tests/.out/harness.html (sahte eklentilerle test)
   Ayrıca android/ varsa AdMob uygulama kimliğini android/app/src/main/res/values/admob.xml dosyasına yazar. */
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = new Set(process.argv.slice(2));
const production = args.has('--production');
const harness = args.has('--harness');
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'ads.config.json'), 'utf8'));

const TEST_PUB = '3940256099942544';
function fail(msg) { console.error('\n✖ ' + msg + '\n'); process.exit(1); }

let ids;
if (production) {
  const p = cfg.production || {};
  if (!/^ca-app-pub-\d{16}~\d{10}$/.test(p.appId || '')) fail('ads.config.json → production.appId geçersiz veya boş (biçim: ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY).');
  if (!/^ca-app-pub-\d{16}\/\d{10}$/.test(p.interstitialId || '')) fail('ads.config.json → production.interstitialId geçersiz veya boş (biçim: ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ).');
  if ((p.appId + p.interstitialId).includes(TEST_PUB)) fail('Üretim ayarında Google TEST kimliği var. Kendi AdMob kimliklerinizi yazın.');
  if (!cfg.audience || cfg.audience.decided !== true || typeof cfg.audience.includesChildrenUnder13 !== 'boolean')
    fail('ads.config.json → audience: hedef kitle kararı verilmedi. "decided": true ve "includesChildrenUnder13": true/false yazın (Play Console beyanıyla aynı olmalı).');
  if (!/^https:\/\/[^\s"'<>]+$/.test((cfg.app && cfg.app.privacyPolicyUrl) || '')) fail('ads.config.json → app.privacyPolicyUrl boş veya https değil. Play, gizlilik politikasının uygulama içinden erişilebilir olmasını ister.');
  ids = { appId: p.appId, interstitialId: p.interstitialId };
} else {
  ids = { appId: cfg.test.appId, interstitialId: cfg.test.interstitialId };
  if (!ids.appId.includes(TEST_PUB) || !ids.interstitialId.includes(TEST_PUB)) fail('Test modunda yalnız Google test kimlikleri kullanılabilir.');
}

const runtimeConfig = {
  mode: production ? 'production' : 'test',
  ids,
  policy: cfg.policy,
  audience: cfg.audience,
  testDeviceIds: production ? [] : (cfg.test.testDeviceIds || []),
  consentDebugGeography: production ? 'NONE' : (cfg.test.consentDebugGeography || 'NONE')
};

const entry = harness ? path.join(root, 'tests/harness-entry.js') : path.join(root, 'src/native-entry.js');
const out = await build({
  entryPoints: [entry], bundle: true, write: false, format: 'iife', target: ['chrome89'], minify: true,
  define: { __ADS_CONFIG__: JSON.stringify(runtimeConfig) }, legalComments: 'none'
});
const bundle = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

let html = fs.readFileSync(path.join(root, 'web/index.html'), 'utf8');
if (!html.includes('</body>')) fail('web/index.html içinde </body> bulunamadı.');
const ppUrl = (cfg.app && cfg.app.privacyPolicyUrl) || '';
if (/^https:\/\/[^\s"'<>]+$/.test(ppUrl)) {
  html = html.replace('<a class="link" id="privacyLink" href="#" target="_blank" rel="noopener" hidden>', `<a class="link" id="privacyLink" href="${ppUrl}" target="_blank" rel="noopener">`);
}
html = html.replace('</body>', `<script id="rab-native">/* Android köprüsü — mod: ${runtimeConfig.mode} */\n${bundle}</script>\n</body>`);
if (/\bsrc\s*=\s*["']https?:/i.test(html) || /<link[^>]+href\s*=\s*["']https?:/i.test(html)) fail('Oyun dış kaynak yüklüyor; çevrimdışı çalışma için tüm kaynaklar dosyanın içinde olmalı.');

const outDir = harness ? path.join(root, 'tests/.out') : path.join(root, 'www');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, harness ? 'harness.html' : 'index.html'), html);

// AdMob uygulama kimliği (manifest bunu @string/admob_app_id ile okur)
const resDir = path.join(root, 'android/app/src/main/res/values');
if (!harness && fs.existsSync(resDir)) {
  fs.writeFileSync(path.join(resDir, 'admob.xml'),
    `<?xml version="1.0" encoding="utf-8"?>\n<!-- OTOMATİK ÜRETİLİR: scripts/build-web.mjs (ads.config.json). Elle düzenlemeyin. Mod: ${runtimeConfig.mode} -->\n<resources>\n    <string name="admob_app_id" translatable="false">${ids.appId}</string>\n</resources>\n`);
}
console.log(`✔ ${harness ? 'tests/.out/harness.html' : 'www/index.html'} hazır · reklam modu: ${runtimeConfig.mode} · köprü ${(bundle.length / 1024).toFixed(1)} KB`);
