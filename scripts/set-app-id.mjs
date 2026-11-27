/* Paket adını (applicationId) ve isteğe bağlı uygulama adını tek komutla değiştirir.
   Kullanım:  node scripts/set-app-id.mjs com.sirketiniz.rollaball "Roll a Ball Horse Racing"
   DİKKAT: Paket adı Play Console'a ilk yüklemeden sonra DEĞİŞTİRİLEMEZ. İlk yüklemeden önce kesinleştirin. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [newId, newName] = process.argv.slice(2);
const fail = m => { console.error('✖ ' + m); process.exit(1); };
if (!newId) fail('Kullanım: node scripts/set-app-id.mjs com.sirketiniz.oyunadi ["Uygulama Adı"]');
if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(newId)) fail('Paket adı küçük harf, rakam ve alt çizgiden oluşan, noktalı en az iki parça olmalı (ör. com.ornek.oyun).');
if (newId.startsWith('com.example.')) fail('"com.example." ile başlayan paket adları Google Play\'de kabul edilmez.');

const capPath = path.join(root, 'capacitor.config.json');
const cap = JSON.parse(fs.readFileSync(capPath, 'utf8'));
const oldId = cap.appId;
cap.appId = newId; if (newName) cap.appName = newName;
fs.writeFileSync(capPath, JSON.stringify(cap, null, 2) + '\n');

const gradlePath = path.join(root, 'android/app/build.gradle');
let g = fs.readFileSync(gradlePath, 'utf8');
g = g.replace(/namespace = "[^"]+"/, `namespace = "${newId}"`).replace(/applicationId "[^"]+"/, `applicationId "${newId}"`);
fs.writeFileSync(gradlePath, g);

const strPath = path.join(root, 'android/app/src/main/res/values/strings.xml');
let s = fs.readFileSync(strPath, 'utf8');
s = s.replace(/(<string name="package_name">)[^<]*(<\/string>)/, `$1${newId}$2`).replace(/(<string name="custom_url_scheme">)[^<]*(<\/string>)/, `$1${newId}$2`);
if (newName) {
  const esc = newName.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, "\\'");
  s = s.replace(/(<string name="app_name">)[^<]*(<\/string>)/, `$1${esc}$2`).replace(/(<string name="title_activity_main">)[^<]*(<\/string>)/, `$1${esc}$2`);
}
fs.writeFileSync(strPath, s);

// MainActivity.java paket klasörünü taşı
const javaRoot = path.join(root, 'android/app/src/main/java');
const oldDir = path.join(javaRoot, ...oldId.split('.')), newDir = path.join(javaRoot, ...newId.split('.'));
const mainOld = path.join(oldDir, 'MainActivity.java');
if (oldId !== newId && fs.existsSync(mainOld)) {
  fs.mkdirSync(newDir, { recursive: true });
  const src = fs.readFileSync(mainOld, 'utf8').replace(/^package [^;]+;/m, `package ${newId};`);
  fs.writeFileSync(path.join(newDir, 'MainActivity.java'), src);
  fs.rmSync(mainOld);
  let d = oldDir;                                    // boş kalan eski klasörleri temizle
  while (d.startsWith(javaRoot) && d !== javaRoot && fs.readdirSync(d).length === 0) { fs.rmdirSync(d); d = path.dirname(d); }
}
console.log(`✔ Paket adı: ${oldId} → ${newId}${newName ? ` · Uygulama adı: ${newName}` : ''}\n  Sonra: npm run sync`);
