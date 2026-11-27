# Roll a Ball Horse Racing — Android (Capacitor + AdMob)

Lunapark "roll a ball" at yarışı oyununun Google Play'e gönderilebilir Android projesi.
Oyun tek HTML dosyasıdır (`web/index.html`); Capacitor onu uygulamanın **içine** paketler, oyun internetsiz çalışır.
İnternet yalnız reklam ve rıza (gizlilik) formu içindir.

> **Durum:** Proje hazır ve test edildi; ancak APK/AAB bu dosyaları hazırlayan ortamda **derlenmedi** (Android SDK yok, Google Maven erişimi kapalı).
> Derleme iki yolla yapılır: GitHub Actions ile bulutta (Android Studio gerekmez, `docs/05-GITHUB-ACTIONS.md`) veya kendi bilgisayarınızda (`docs/01-TELEFONA-KURULUM.md`).

## Sürümler (sabitlenmiş, `package-lock.json` ile kilitli)

| Bileşen | Sürüm | Not |
|---|---|---|
| @capacitor/core, android, cli | 8.6.0 | targetSdk/compileSdk **36**, minSdk 24 |
| @capacitor/app | 8.1.2 | geri tuşu, arka plan/ön plan |
| @capacitor-community/admob | 8.3.0 | geçiş reklamı + UMP rıza |
| Google Mobile Ads SDK | 25.4.0 | `android/variables.gradle` içinde sabit |
| User Messaging Platform | 4.0.0 | rıza (GDPR vb.) formu |
| Android Gradle Plugin / Gradle | 8.13.0 / 8.14.3 | Capacitor 8 şablonu |
| esbuild, @capacitor/assets | 0.28.2, 4.0.0 | yalnız geliştirme |

Gereksinimler (kendi bilgisayarınızda): **Node.js 22+**, **Android Studio Otter 2025.2.1 veya üstü** (JDK 21 içinde gelir), Android SDK 36.

## Klasör yapısı

```
web/index.html            Oyunun kendisi (tek dosya). Oynanış burada.
src/host.js               Android kabuğu: reklam kuralları, rıza, geri tuşu, arka plan
src/native-entry.js       Kabuğu oyuna bağlar (yalnız Android'de çalışır)
ads.config.json           ★ Reklam kimlikleri, hedef kitle kararı, reklam sıklığı
scripts/build-web.mjs     web/index.html + köprü → www/index.html (tek dosya)
scripts/set-app-id.mjs    Paket adı / uygulama adı değiştirme
scripts/make-icon-sources.mjs  Simge kaynaklarını üretir (isteğe bağlı)
resources/                Simge ve açılış ekranı kaynakları (1024 px)
android/                  Android Studio projesi
tests/                    Otomatik testler
docs/                     Rehberler, gizlilik taslağı, kontrol listeleri
```

## Sık kullanılan komutlar

```bash
npm ci                    # bağımlılıkları kilit dosyasındaki sürümlerle kur
npm run sync              # TEST reklamlarıyla web'i derle + Android'e kopyala
npm run sync:prod         # GERÇEK reklam kimlikleriyle (ads.config.json doğrulanır)
npm run open              # Android Studio'da aç
npm test                  # reklam/rıza/yaşam döngüsü testleri (16)
npm run test:web          # tarayıcı testleri (Playwright gerekir: npm i -D playwright && npx playwright install chromium)
```

Oyunu değiştirdiğinizde (`web/index.html`) her zaman `npm run sync` çalıştırın.

## Değiştirmeniz gereken yerler

| Ne | Nerede | Nasıl |
|---|---|---|
| **Paket adı** (geçici: `com.example.rollaballhorseracing`) | birden çok dosya | `npm run set-app-id -- com.sirketiniz.rollaball` → `npm run sync`. **İlk Play yüklemesinden önce kesinleştirin; sonra değiştirilemez.** `com.example` Play'de kabul edilmez. |
| Uygulama adı | aynı komut | `npm run set-app-id -- com.sirketiniz.rollaball "Uygulama Adı"` |
| **Sürüm** | `android/app/build.gradle` | Her yüklemede `versionCode` +1 (1→2→3). `versionName` kullanıcıya görünen ("1.0.1"). |
| **Simge / açılış ekranı** | `resources/*.png` | Kendi 1024×1024 PNG'lerinizi koyun → `npm run icons` |
| **AdMob kimlikleri** | `ads.config.json` → `production` | `appId` (`~` içerir) ve `interstitialId` (`/` içerir). Ardından `npm run sync:prod`. |
| **Hedef kitle kararı** | `ads.config.json` → `audience` | `decided: true`, `includesChildrenUnder13: true/false`. Play Console beyanıyla aynı olmalı. Karar verilmeden üretim derlemesi durur. |
| **Gizlilik politikası URL'si** | `ads.config.json` → `app.privacyPolicyUrl` | https adresi. Menüde bağlantı olarak görünür; boşsa üretim derlemesi durur. |
| Reklam sıklığı | `ads.config.json` → `policy` | Varsayılan: 3 yarışta bir, en az 120 sn arayla (ürün ayarı, Google kuralı değil) |

Test ve üretim ayrımı: `npm run sync` her zaman Google'ın resmî **test** kimliklerini kullanır. Üretim derlemesi; boş kimlik, test kimliği, verilmemiş hedef kitle kararı veya eksik gizlilik politikası URL'siyle **hata verip durur**.

## Uygulama davranışı

- Dikey ekran; çentik, durum çubuğu ve gezinme alanı güvenli boşluklarla yönetilir.
- **Geri tuşu:** yarışta → duraklatma ekranı; duraklatmada → bir şey yapmaz; sonuç ekranında → ana menü; ana menüde → uygulama arka plana alınır (kapanmaz).
- **Arka plana geçiş:** yarış ve ses durur; dönüşte "Devam et"e basılana kadar yarış ilerlemez.
- **Reklam:** yalnız sonuç ekranından "Tekrar yarış" veya "Ana menü" geçişinde. Açılışta, öğreticide ve aktif yarışta asla gösterilmez. İlk yarıştan sonra gösterilmez. Reklam hazır değilse beklenmez. Reklam açıkken tekrarlanan dokunuşlar ikinci reklam açmaz.
- **Rıza:** Google UMP. SDK izin vermeden reklam istenmez. Gerekirse ana menüde "Gizlilik seçenekleri" görünür.
- İnternet yoksa oyun normal çalışır; reklam istenmez.
- Tercihler ve öğretici durumu cihazda saklanır.
- Düşük donanımda grafik kalitesi otomatik düşer; oyuncu fiziği değişmez.
- **Hayalet yarış (sunucusuz):** Her yarışın sonunda bir hayalet kodu (`RAB1-…`) üretilir. Arkadaş bu kodu "Hayalet yarış" ekranına yapıştırınca
  aynı rakiplerle aynı yarışı koşar; kodu üretenin atı yarı saydam olarak aynı kulvarda, kaydedilen atışlarla yeniden hesaplanarak koşar.
  Kod; sürüm, ayar parmak izi, sağlama toplamı, fiziksel olarak mümkün atış aralıkları ve puan tutarlılığıyla doğrulanır.
  "Günlük yarış" herkese aynı gün aynı yarışı verir; "Kendi rekorunla yarış" en iyi yarışını hayalet olarak getirir.
  **Uyarı:** Fizik, rakip veya puanlama ayarlarını (`CONFIG`) değiştirirseniz eski kodlar bilinçli olarak geçersiz olur.
- Ek cihaz izni istenmez (yalnız internet; AdMob SDK kendi izinlerini otomatik ekler: reklam kimliği, ağ durumu — derlemeden sonra Android Studio → AndroidManifest.xml → "Merged Manifest" sekmesinden görebilirsiniz).

## Rehberler

1. `docs/01-TELEFONA-KURULUM.md` — Bilgisayarda açma, telefona kurma (debug APK)
2. `docs/02-IMZALAMA-VE-AAB.md` — İmza anahtarı ve yayın paketi (AAB)
3. `docs/03-GOOGLE-PLAY-YAYIN.md` — Google Play'e gönderme
4. `docs/04-ADMOB.md` — AdMob'u etkinleştirme
5. `docs/05-GITHUB-ACTIONS.md` — Bulutta APK/AAB derleme (GitHub Actions)
5. `docs/GIZLILIK-POLITIKASI-TASLAK.md`, `docs/VERI-GUVENLIGI-KONTROL-LISTESI.md`, `docs/app-ads.txt.sablon`
6. `docs/SON-KONTROL-LISTESI.md` — Hesap erişimi gerektiren adımlar
7. `docs/TEST-RAPORU.md` — Ne test edildi, ne edilmedi
