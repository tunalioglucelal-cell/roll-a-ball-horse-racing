# 4. AdMob'u etkinleştirme

> Geliştirme ve testlerde **her zaman** Google'ın test kimlikleri kullanılır (`npm run sync`).
> Kendi reklamlarınıza kendiniz tıklamayın; geçersiz trafik hesabın askıya alınmasına yol açabilir.

## A. Hesap ve uygulama

1. https://admob.google.com → Google hesabınızla kaydolun; ödeme bilgilerini daha sonra tamamlayabilirsiniz.
2. **Uygulamalar → Uygulama ekle → Android**.
   - Uygulama henüz Play'de değilse "Hayır (listelenmemiş)" seçin; yayından sonra mağazaya **bağlayın**.
   - Yeni uygulamalar tam reklam sunmadan önce bir **uygulama hazırlık incelemesinden** geçer; mağazada listelenmiş ve bağlanmış olması gerekir.
3. Oluşan **Uygulama kimliği** (`ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY`) → `ads.config.json` → `production.appId`.

## B. Reklam birimi

**Reklam birimleri → Reklam birimi ekle → Geçiş (Interstitial)** → ad: "yarislar-arasi".
Oluşan kimlik (`ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ`) → `ads.config.json` → `production.interstitialId`.

```json
"production": {
  "appId": "ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY",
  "interstitialId": "ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ"
}
```

## C. Gizlilik ve mesajlaşma (rıza formu) — zorunlu adım

Uygulama, Google'ın UMP SDK'sı ile rıza formunu gösterir; ama formun **içeriğini AdMob panelinde siz oluşturursunuz**:

1. AdMob → **Gizlilik ve mesajlaşma (Privacy & messaging)**.
2. **Avrupa düzenlemeleri (European regulations)** mesajı oluşturun → uygulamanızı seçin → gizlilik politikası URL'nizi girin → yayınlayın.
   (AEA, Birleşik Krallık ve İsviçre'deki kullanıcılar için Google AB Kullanıcı Rızası Politikası gereği.)
3. ABD eyalet düzenlemeleri ve diğer bölgesel mesaj türlerini, hedeflediğiniz ülkelere göre değerlendirin.
4. Mesaj yayınlandıktan sonra uygulama, gereken kullanıcılara formu ilk açılışta gösterir; ana menüde **"Gizlilik seçenekleri"** düğmesi
   yalnız gerektiğinde görünür.

**Formu test etmek:** `ads.config.json → test.consentDebugGeography` değerini `"EEA"` yapın, test cihazınızın karma kimliğini
(Logcat'te "Use new ConsentDebugSettings.Builder().addTestDeviceHashedId(...)" satırında yazar) `test.testDeviceIds` içine ekleyin → `npm run sync`.
Bittiğinde `"NONE"` yapın.

## D. Hedef kitle kararı

`ads.config.json → audience`:
```json
"audience": { "decided": true, "includesChildrenUnder13": false, "maxAdContentRating": "General" }
```
- Play Console'daki **Hedef kitle ve içerik** beyanıyla aynı olmalı.
- `includesChildrenUnder13: true` → uygulama reklam isteklerini çocuklara yönelik ve rıza yaşı altında olarak işaretler; Aileler politikalarını ayrıca inceleyin.
- `maxAdContentRating`: `General` (genel), `ParentalGuidance`, `Teen`, `MatureAudience`. Oyun her yaşa uygun olduğundan `General` önerilir.
- Karar verilmeden `npm run sync:prod` çalışmaz (bilinçli koruma).

## E. Üretim derlemesi

```bash
npm run sync:prod          # kimlikler ve hedef kitle doğrulanır
cd android && ./gradlew bundleRelease
```

## F. app-ads.txt

1. Bir **geliştirici web siteniz** olmalı ve Play mağaza girişinde "Web sitesi" alanına yazılmalı.
2. AdMob → Uygulamalar → Tüm uygulamaları göster → **app-ads.txt** → "Nasıl kurulur" → size özel satırı kopyalayın.
   Şablon: `docs/app-ads.txt.sablon`.
3. Dosyayı sitenizin **kök dizinine** koyun: `https://ALANADINIZ/app-ads.txt` adresinde açılmalı (HTTP 200).
   `www.` alt alan adı taranmaz; kök alan adı ya dosyayı vermeli ya da ona yönlendirmeli.
4. AdMob'un dosyayı taraması ve doğrulaması en az 24 saat sürebilir; uygulamanın mağazada yayımlanmış olması gerekir.

## G. Reklam sıklığını değiştirmek

`ads.config.json → policy` (ürün ayarlarıdır, Google kuralı değildir):
- `racesBetweenAds`: kaç tamamlanan yarışta bir (varsayılan 3)
- `minSecondsBetweenAds`: iki reklam arası en az süre (120)
- `minSecondsAfterLaunch`: açılıştan sonra en az süre (120)
- `transitions`: reklamın gösterilebileceği geçişler (`again` = Tekrar yarış, `menu` = Ana menü)
