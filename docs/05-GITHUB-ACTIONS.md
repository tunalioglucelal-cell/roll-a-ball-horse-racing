# GitHub Actions ile bulutta derleme (Android Studio gerekmez)

`.github/workflows/android-build.yml` her `main` push'unda ve elle tetiklendiğinde şunları üretir:

- `...-debug.apk` — telefona doğrudan kurup denemek için (paket adı `.debug` ekli, Play kaydıyla çakışmaz)
- `...-release.aab` — Play Console'a yüklenecek paket (Secrets tanımlıysa imzalı)

Çıktılar: depo → **Actions** → ilgili çalıştırma → sayfa altındaki **Artifacts** → zip'i indir. 30 gün saklanır.

`versionCode` otomatik olarak çalıştırma numarasıdır (1, 2, 3...), elle artırmanız gerekmez.

## 1. Bir kez: paket adını kesinleştirin

`com.example.` ile başlayan paket adı Play'de reddedilir. İlk yüklemeden sonra değiştirilemez.

```bash
node scripts/set-app-id.mjs com.ADINIZ.rollaball
```

Commit edip push edin.

## 2. Bir kez: yükleme anahtarı (upload key) oluşturun

Bilgisayarınızda (Java/Android Studio'daki `keytool` ile):

```bash
keytool -genkeypair -v -keystore rollaball-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

Dosyayı ve parolayı en az iki ayrı güvenli yerde yedekleyin. Depoya **eklemeyin** (`.gitignore` zaten engeller).

Dosyayı base64 metne çevirin:

- macOS / Linux: `base64 -i rollaball-upload.jks | pbcopy` (Linux: `base64 -w0 rollaball-upload.jks`)
- Windows PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("rollaball-upload.jks")) | Set-Clipboard`

## 3. Bir kez: Secrets ekleyin

Depo → **Settings → Secrets and variables → Actions → New repository secret**:

| Ad | Değer |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | 2. adımdaki base64 metin |
| `ANDROID_KEYSTORE_PASSWORD` | anahtar deposu parolası |
| `ANDROID_KEY_ALIAS` | `upload` |
| `ANDROID_KEY_PASSWORD` | anahtar parolası (aynıysa aynısı) |

## 4. Derleme

- **İç test / kapalı test (test reklamlarıyla):** her push otomatik derler. Ya da Actions → *Android derleme* → **Run workflow** → mode `test`.
- **Herkese açık sürüm:** önce `ads.config.json` içinde `production` kimliklerini, `privacyPolicyUrl` alanını ve `audience` kararını doldurun (`docs/04-ADMOB.md`), push edin, sonra **Run workflow** → mode `production`. Bu alanlar eksikse derleme bilinçli olarak durur.

İmza Secrets yoksa iş akışı uyarı verir ve imzasız AAB üretir; APK yine de telefonda denenebilir.
