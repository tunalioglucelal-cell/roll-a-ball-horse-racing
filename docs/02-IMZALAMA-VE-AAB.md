# 2. İmza anahtarı ve yayın paketi (AAB)

Google Play'e **Android App Bundle (.aab)** yüklenir. AAB, sizin oluşturduğunuz **yükleme anahtarı (upload key)** ile imzalanır;
Google Play App Signing, kullanıcılara giden asıl imzayı Google tarafında yönetir.

> Anahtar dosyasını ve parolaları **kimseyle paylaşmayın**, sohbet/e-posta ile göndermeyin, projeye (git) eklemeyin.
> `.gitignore` bunları zaten dışlar.

## A. Yükleme anahtarı oluşturma (bir kez)

Proje klasöründe `keys` adlı bir klasör oluşturun (git'e girmez) ve terminalde:

```bash
keytool -genkeypair -v -keystore keys/rollaball-upload.jks -alias upload \
  -keyalg RSA -keysize 2048 -validity 10000
```

- `keytool`, Android Studio'nun JDK'sı ile gelir. Bulunamazsa: Android Studio → Terminal sekmesinden çalıştırın
  veya tam yol: macOS `/Applications/Android Studio.app/Contents/jbr/Contents/Home/bin/keytool`,
  Windows `C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe`.
- Sorulan parolayı güçlü seçin; ad/kurum soruları serbesttir.

**Yedekleme:** `rollaball-upload.jks` dosyasını ve parolayı en az iki ayrı yerde saklayın (ör. şifreli bulut + parola yöneticisi).
Play App Signing kullandığınız için yükleme anahtarı kaybolursa Play Console'dan sıfırlama talep edilebilir; yine de süreç zaman alır.

## B. Projeye tanıtma

`android/keystore.properties.example` dosyasını `android/keystore.properties` adıyla kopyalayın ve doldurun:

```properties
storeFile=../keys/rollaball-upload.jks
storePassword=PAROLANIZ
keyAlias=upload
keyPassword=PAROLANIZ
```
(`storeFile` yolu `android/` klasörüne göredir; yukarıdaki örnek proje kökündeki `keys/` klasörünü gösterir.)

## C. Yayın paketi (AAB) üretme

1. Gerçek AdMob kimliklerini ve hedef kitle kararını `ads.config.json` içine yazın (`docs/04-ADMOB.md`).
2. `android/app/build.gradle` → `versionCode` değerini önceki yüklemeden **1 fazla** yapın.
3. Terminal:

```bash
npm run sync:prod
cd android
./gradlew bundleRelease          # Windows: gradlew.bat bundleRelease
```

Çıktı: `android/app/build/outputs/bundle/release/app-release.aab`

Android Studio ile: **Build → Generate Signed App Bundle or APK → Android App Bundle** → anahtar bilgilerinizi seçin → *release*.

> İlk iç testte (internal testing) **test reklamlarıyla** yükleme yapmak isterseniz `npm run sync` (test modu) ile de AAB üretebilirsiniz.
> Herkese açık sürümden önce `npm run sync:prod` ile yeniden üretmeyi unutmayın.

## D. Kontrol

- `npm run sync:prod` hata vermeden "reklam modu: production" yazmalı.
- AAB'yi Play Console'a yüklediğinizde hedef API uyarısı çıkmamalı (proje API 36 hedefler).
