# 1. Bilgisayarda açma ve telefona kurma (debug APK)

Bu adımlar Windows, macOS ve Linux'ta aynıdır. İlk kurulum 30–60 dakika sürebilir (indirmeler).

## A. Bir kez yapılacak kurulum

1. **Node.js 22 veya üstü** — https://nodejs.org adresinden "LTS" sürümünü kurun.
   Kontrol: terminalde `node -v` → `v22...` veya üstü görmelisiniz.
2. **Android Studio** — https://developer.android.com/studio adresinden kurun.
   Capacitor 8, **Android Studio Otter 2025.2.1 veya daha yeni** bir sürüm ister.
   İlk açılışta "Standard" kurulumu seçin; Android SDK otomatik iner.
3. Android Studio → **Settings → Languages & Frameworks → Android SDK**:
   - *SDK Platforms* sekmesinde **Android 16 (API 36)** işaretli olsun.
   - *SDK Tools* sekmesinde **Android SDK Build-Tools** ve **Android SDK Platform-Tools** işaretli olsun.

## B. Projeyi hazırlama

Proje klasörünü (ör. `roll-a-ball-android`) bilgisayarınıza çıkarın, klasörde terminal açın:

```bash
npm ci            # bağımlılıkları kilitli sürümlerle kurar (internet gerekir)
npm run sync      # oyunu TEST reklamlarıyla Android projesine kopyalar
npm run open      # Android Studio'da açar
```

Android Studio açılınca alt kısımda "Gradle sync" çalışır (ilk seferde birkaç dakika). Bitmesini bekleyin.

## C. Telefonu hazırlama

1. Telefonda **Ayarlar → Telefon hakkında → Yapım numarası**'na 7 kez dokunun ("Geliştirici oldunuz").
2. **Ayarlar → Sistem → Geliştirici seçenekleri → USB hata ayıklama**'yı açın.
3. Telefonu USB kabloyla bağlayın, telefonda çıkan "USB hata ayıklamaya izin ver" sorusuna **İzin ver** deyin.

## D. Çalıştırma

Android Studio'nun üst çubuğunda telefonunuzu seçin ve yeşil **▶ Run** düğmesine basın.
Uygulama telefona kurulur ve açılır. Debug sürümünün paket adının sonunda `.debug` vardır;
bu, gerçek paket adınızı Google Play kaydından önce cihazlara "tanıtmamak" içindir.

**Komut satırından APK üretmek isterseniz:**

```bash
cd android
./gradlew assembleDebug          # Windows: gradlew.bat assembleDebug
```
APK: `android/app/build/outputs/apk/debug/app-debug.apk`.
Kurmak için (telefon bağlıyken): `adb install -r app/build/outputs/apk/debug/app-debug.apk`

## E. İlk açılışta kontrol edin

- Menü açılıyor, "Yarışa başla" öğreticiyi başlatıyor.
- Ekranın üst/alt kenarları çentik veya gezinme çubuğunun altında kalmıyor.
- Yarış sırasında **geri tuşu** duraklatma ekranını açıyor.
- Uygulamadan çıkıp dönünce yarış duraklatılmış bekliyor.
- 3 yarış tamamlayıp en az 2 dakika geçince, sonuç ekranında "Tekrar yarış"a basınca **"Test Ad"** etiketli Google test reklamı çıkıyor.
- Uçak modunda oyun oynanabiliyor (reklam çıkmaz).

## Sık sorunlar

| Sorun | Çözüm |
|---|---|
| `SDK location not found` | Android Studio'da projeyi bir kez açın; `android/local.properties` otomatik oluşur. |
| `Unsupported class file major version` | Android Studio → Settings → Build Tools → Gradle → **Gradle JDK: JDK 21** (Android Studio'nun kendi JDK'sı) seçin. |
| Gradle indirme hatası | İnternet/proxy ayarlarını kontrol edin; şirket ağında Gradle ve Google Maven'a erişim gerekir. |
| Reklam hiç çıkmıyor | Normal olabilir: kural 3 yarış + 120 sn. Logcat'te `Ads` filtreleyin. Test kimlikleri `npm run sync` ile otomatik gelir. |
| Oyunu değiştirdim, telefonda eski hali | `npm run sync` çalıştırıp yeniden ▶ Run. |
