# Test raporu — Android sürümü 1.0.0 + hayalet yarış (31 Ekim 2026)

## Ortam kısıtı (açıkça)

Bu proje Android SDK'sı **olmayan** ve Google Maven / Maven Central / Gradle dağıtım sunucularına **erişimi kapalı** bir ortamda hazırlandı.
- `./gradlew assembleDebug` → Gradle 8.14.3 indirilemedi (proxy 403).
- Yerel Gradle ile `--offline` → `com.android.tools.build:gradle:8.13.0` çözülemedi.
- **Sonuç: APK/AAB üretilmedi.** Derleme adımları `docs/01` ve `docs/02` içinde; ilk derleme sizin bilgisayarınızda yapılacak.

## 1. Gerçekten çalıştırılan testler (geçti)

| Grup | Sayı | Kapsam |
|---|---|---|
| Reklam/rıza/yaşam döngüsü birim testleri (`npm test`) | 17/17 | dinleyiciler bir kez; rıza yoksa reklam isteği yok; rıza formu; internet yokken devam + dönüşte yeniden deneme; test/üretim bayrakları; ilk yarıştan sonra reklam yok; 3 yarış + 120 sn kuralı; açılıştan sonraki 120 sn; reklam hazır değilse beklemeden devam; yükleme hatasında tek zamanlayıcı + geri çekilme; gösterim hatası; hızlı tekrar dokunma → tek reklam; aktif yarışta asla; kapanma olayı gelmezse zaman aşımı; geri tuşu (oyun/menü/reklam açıkken); arka plan; gizlilik seçenekleri; 13 yaş altı işaretlerinin SDK'ya iletimi |
| Tarayıcı entegrasyon testleri (`npm run test:web`) | 19/19 | **internetsiz** oynama, **sıfır ağ isteği**; gerçek arayüzle 3 yarış sonrası reklam; reklam açıkken çoklu dokunma/geri tuşu; reklam kapanınca geri sayım ve süre sıçraması olmaması; yarışta geri tuşu → duraklatma; arka plan → duraklama, "Devam et" olmadan ilerlememe; menüde geri → arka plana alma; reklam hazır değil → 76 ms'de geçiş; gizlilik düğmesi |
| Oyun regresyon testleri (Android köprülü `www/index.html` üzerinde) | 54/54 | öğretici (doğrulanmış atış), 10/15/30/60/120 FPS zaman tutarlılığı, ıska geri bildirimi, pointer güvenliği (capture kaybı, sağ tık, ikinci parmak, boyut değişimi), puan/sıra/bitiş tutarlılığı, duraklatma/yeniden başlatma, yön değişimi, kalite/azaltılmış hareket, 320–430 px ekranlar |
| Hayalet yarış testleri | 27/27 | kod gidiş-dönüş; bozuk/yanlış önekli kod reddi; gerçek yarışın koddan tekrarında puanların aynı anlarda (≤0,02 sn) ve rakiplerin birebir aynı gelmesi; hayaletin yarışı kazanabilmesi; fiziksel olarak imkânsız atış aralığı, uyuşmayan puan, yarış sonrası atış ve farklı fizik sürümü kodlarının reddi; günlük yarış tohumu; arayüz (hata mesajı, 7 at, paylaşım/kopyalama, tekrar yarış, menüye dönüş, rekor) |
| Önceki inceleme risklerinin doğrulaması | 7/7 giderilmiş | merkez hat öğreticisi, 50 ms zaman kaybı, capture kaybı atışı, sağ tık, 4 ıskada zorla bitiş, "her ağızdan dönüş = fazla güçlü", puan/görsel tutarsızlığı |
| Üretim derleme korumaları | 4/4 | boş kimlik, test kimliği, hedef kitle kararı yok, gizlilik URL'si yok → derleme durur; geçerli ayarda çıktıda test kimliği kalmaz |
| Güvenli alan (çentik) simülasyonu | geçti | Capacitor'ın enjekte ettiği `--safe-area-inset-*` değerleriyle üst bilgi ve platform taşmıyor |
| Paket adı betiği | geçti | `com.example` reddi; paket/ad/Java klasörü taşıma |
| Android XML biçim kontrolü | 13/13 | manifest, değerler, simge/açılış kaynakları |
| `npx cap sync android` | geçti | iki eklenti tanındı (admob 8.3.0, app 8.1.2) |

## 2. Yalnız kod incelemesiyle değerlendirilenler

- `android/app/build.gradle` imzalama yapılandırması (keystore.properties yoksa imzasız release; varsa imzalı) — Gradle çalıştırılamadı.
- Manifest birleştirmesinde AdMob SDK'sının eklediği izinler (reklam kimliği, ağ durumu) — derleme olmadan görülemedi.
- `screenOrientation="portrait"`: Android 16'da büyük ekranlarda (tablet, katlanabilir) sistem yönlendirme kısıtını yok sayabilir; oyun bu durumda ortada 520 px genişlikte çalışır.
- Gizlilik politikası bağlantısı (`target="_blank"`) Capacitor'da harici tarayıcıda açılmalı — cihazda doğrulanmalı.
- Eklentinin `prepareInterstitial` / `showInterstitial` yerel davranışı: Kaynak ve tip tanımları okundu, sahtelerle test edildi; gerçek SDK ile değil.

## 3. Gerçek Android cihazında doğrulanması gerekenler

| Kontrol | Nasıl |
|---|---|
| Derleme ve kurulum | `./gradlew assembleDebug`, telefona kur, aç |
| Google test reklamı görünüyor ("Test Ad" etiketi) | 3 yarış + 2 dk → sonuç ekranında "Tekrar yarış" |
| Reklam kapanınca yarış sorunsuz başlıyor, ses geri geliyor | Reklamı kapat → geri sayım, atış sesi |
| UMP rıza formu | `consentDebugGeography: "EEA"` + test cihazı kimliği ile |
| Geri tuşu / hareketle geri (predictive back, Android 16) | Yarışta, duraklatmada, sonuçta, menüde |
| Arka plan → dönüş | Ana ekran tuşu, uygulama değiştirici, ekran kilidi |
| Çentik / gezinme çubuğu / jest gezinmesi | Farklı telefonlarda |
| Uçak modunda oynama | Reklam olmadan tam yarış |
| Hayalet kodu kopyalama (WebView panosu) | Sonuç → "Kodu kopyala" → WhatsApp'a yapıştır |
| Düşük donanımlı cihazda FPS ve otomatik kalite düşürme | Android 7–9, 2–3 GB RAM cihaz |
| Ses (WebAudio) | Sessiz mod, kulaklık, reklam sonrası |
| Gizlilik politikası bağlantısı harici tarayıcıda açılıyor | Menü → Gizlilik politikası |
| Release AAB imzası ve Play yüklemesi | Dahili test kanalı |
