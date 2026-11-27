# 3. Google Play'e gönderme

> Bu rehber 31 Ekim 2026 itibarıyla Google'ın resmî yardım sayfalarına göre hazırlandı. Kurallar değişebilir;
> her adımda Play Console'daki güncel uyarıları esas alın. Yayın onayı garanti edilemez.

## Önce bilmeniz gerekenler

- **Hedef API:** 31 Ağustos 2026'dan itibaren yeni uygulamalar Android 16'yı (API 36) hedeflemeli. Bu proje API 36 hedefler.
- **Kişisel hesap test şartı:** 13 Kasım 2023'ten sonra açılan kişisel geliştirici hesaplarında, üretime çıkmadan önce
  **en az 12 test kullanıcısının 14 gün kesintisiz** katıldığı bir **kapalı test** zorunludur. Bu, takviminize en az 2–3 hafta ekler.
  Kuruluş (organization) hesapları bu şarttan muaftır ama D-U-N-S numarası gerektirir.
- **Paket adı kaydı:** Play Console'da uygulama oluşturduğunuzda paket adı hesabınıza kaydedilir (Android geliştirici doğrulaması).
  Bu yüzden paket adını **önce** kesinleştirin (`npm run set-app-id`), Play'de uygulamayı oluşturun, sonra yükleme yapın.
  Debug sürümü `.debug` sonekiyle kurulduğu için gerçek paket adını etkilemez.

## A. Geliştirici hesabı (bir kez)

1. https://play.google.com/console adresinden kayıt olun (18 yaş ve üzeri).
2. Tek seferlik **25 ABD doları** kayıt ücreti (kredi/banka kartı; ön ödemeli kart kabul edilmez).
3. Hesap türü: **Kişisel** (bireysel) veya **Kuruluş**. Sonradan kuruluştan kişisele geçilemez; dikkatli seçin.
4. Kimlik doğrulama: yasal ad/adres (Google Payments profili), resmî kimlik belgesi istenebilir; e-posta ve telefon tek kullanımlık kodla doğrulanır.
5. Kişisel hesaplarda **cihaz doğrulaması**: Play Console mobil uygulamasıyla, Android 10+ gerçek bir telefondan.

## B. Uygulamayı oluşturma

Play Console → **Uygulama oluştur**: uygulama adı, varsayılan dil (Türkçe), "Oyun", "Ücretsiz".
Paket adı ilk AAB yüklemesiyle sabitlenir.

## C. Uygulama içeriği (App content) beyanları

Play Console → **Policy and programs → App content** (Uygulama içeriği):

| Beyan | Bu uygulama için |
|---|---|
| **Gizlilik politikası** | Herkese açık bir URL zorunlu. Taslak: `docs/GIZLILIK-POLITIKASI-TASLAK.md`. Uygulama içinden de erişilebilir olmalı (ör. menüye bağlantı — aşağıdaki not). |
| **Reklamlar** | "Evet, uygulamam reklam içeriyor". |
| **Uygulama erişimi** | "Tüm işlevler kısıtlama olmadan kullanılabilir" (hesap/giriş yok). |
| **İçerik derecelendirmesi** | IARC anketi: şiddet/kumar yok. Not: oyunda **gerçek para veya bahis yok**; yarış temalı beceri oyunu. Soruları dürüstçe yanıtlayın. |
| **Hedef kitle ve içerik** | **Sizin kararınız.** 13 yaş altını dahil ederseniz Aileler (Families) politikaları ve reklam kısıtları devreye girer. Kararı `ads.config.json → audience` ile **aynı** yapın. |
| **Veri güvenliği** | `docs/VERI-GUVENLIGI-KONTROL-LISTESI.md` |
| **Reklam kimliği** | AdMob SDK reklam kimliği kullanır → "Evet", amaç: reklam. |
| Haber, sağlık, finans vb. | Hayır. |

> **Gizlilik politikası uygulama içinde:** Politika URL'nizi `ads.config.json → app.privacyPolicyUrl` alanına yazın (https).
> Ana menüde "Gizlilik politikası" bağlantısı otomatik çıkar. Bu alan boşsa `npm run sync:prod` bilinçli olarak durur.

## D. Mağaza girişi (Store listing)

- Kısa açıklama (80 karakter), tam açıklama (4000 karakter)
- Uygulama simgesi 512×512 PNG (`resources/icon-only.png` dosyasını 512'ye küçültebilirsiniz)
- Öne çıkan görsel 1024×500
- En az 2 telefon ekran görüntüsü
- **İletişim e-postası** ve **geliştirici web sitesi** (AdMob `app-ads.txt` için web sitesi gerekir)

## E. Test kanalları ve yayın sırası

1. **Dahili test (Internal testing):** AAB'yi yükleyin (`docs/02-IMZALAMA-VE-AAB.md`), kendinizi test kullanıcısı ekleyin, Play'den kurup deneyin.
2. **Kapalı test (Closed testing):** En az 12 kişilik e-posta listesi oluşturun. Test bağlantısını paylaşın; testçiler katılıp uygulamayı kursun ve
   **14 gün boyunca testten ayrılmasınlar**. Geri bildirimleri not edin (başvuruda özet istenir).
3. **Üretime erişim başvurusu:** Şartlar sağlanınca Play Console → Gösterge paneli → **Apply for production**. Kapalı test, uygulamanız ve hazırlığınız hakkında sorular gelir. İnceleme genellikle 7 gün veya daha kısa sürer, uzayabilir.
4. **Üretim sürümü:** Yeni AAB (`versionCode` +1) → Production → incelemeye gönder.

Her sürümde: `versionCode` +1 → `npm run sync:prod` → `./gradlew bundleRelease` → yükle.

## F. Sık ret/uyarı nedenleri (kontrol edin)

- Gizlilik politikası URL'si açılmıyor veya reklam/SDK kullanımını anlatmıyor.
- Veri güvenliği formu ile gerçek SDK davranışı uyuşmuyor.
- Hedef kitle "çocuklar" iken reklam ayarları uygun değil.
- Mağaza görsellerinde başkasına ait marka/karakter.
