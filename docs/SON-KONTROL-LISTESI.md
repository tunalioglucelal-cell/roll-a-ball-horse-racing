# Son kontrol listesi — hesap erişiminizi gerektiren adımlar

Geliştirme tarafı tamam. Aşağıdakileri **siz** yapacaksınız (sırası önemlidir).

## Karar verilecekler (yayından önce)
- [ ] **Paket adı** (kalıcı): `npm run set-app-id -- com.ALANINIZ.rollaball "Uygulama Adı"` → `npm run sync`
- [ ] **Hedef kitle** (13 yaş altı dahil mi?) → `ads.config.json → audience` ve Play Console'da aynı cevap
- [ ] **Gizlilik politikası** metni (`docs/GIZLILIK-POLITIKASI-TASLAK.md`) dolduruldu, gerekiyorsa hukuki kontrol yapıldı, https adresinde yayınlandı → `ads.config.json → app.privacyPolicyUrl`
- [ ] **Geliştirici web sitesi** (app-ads.txt için)

## Bilgisayarınızda
- [ ] Node.js 22+, Android Studio Otter 2025.2.1+ kuruldu
- [ ] `npm ci` → `npm run sync` → `npm run open` → telefonda debug sürümü denendi (`docs/01`)
- [ ] `docs/TEST-RAPORU.md` bölüm 3'teki cihaz kontrolleri yapıldı
- [ ] Yükleme anahtarı oluşturuldu ve **iki ayrı yerde yedeklendi** (`docs/02`)

## Google Play Console
- [ ] Geliştirici hesabı (25 USD), kimlik doğrulaması, (kişisel hesapta) cihaz doğrulaması
- [ ] Uygulama oluşturuldu (paket adı kaydı)
- [ ] App content: gizlilik politikası, **reklam içerir**, uygulama erişimi, içerik derecelendirmesi, hedef kitle, **veri güvenliği** (`docs/VERI-GUVENLIGI-KONTROL-LISTESI.md`), reklam kimliği
- [ ] Mağaza girişi: açıklamalar, simge 512 px, öne çıkan görsel, ekran görüntüleri, iletişim e-postası, web sitesi
- [ ] Dahili test → **kapalı test (kişisel hesapta en az 12 testçi, 14 gün kesintisiz)** → üretime erişim başvurusu → üretim sürümü

## AdMob
- [ ] Hesap, uygulama, geçiş reklam birimi → kimlikler `ads.config.json → production`
- [ ] **Gizlilik ve mesajlaşma** → Avrupa düzenlemeleri mesajı (gizlilik URL'si ile) yayınlandı
- [ ] `npm run sync:prod` → `./gradlew bundleRelease` → AAB Play'e yüklendi
- [ ] Uygulama yayınlanınca AdMob'da mağazaya bağlandı; uygulama hazırlık incelemesi
- [ ] `app-ads.txt` sitenin kök dizininde (`docs/app-ads.txt.sablon`); 24+ saat sonra AdMob'da doğrulandı

## Her güncellemede
- [ ] `versionCode` +1, `versionName` güncel
- [ ] `npm test` (ve isteğe bağlı `npm run test:web`)
- [ ] `npm run sync:prod` → `./gradlew bundleRelease`
- [ ] Veri güvenliği / gizlilik metni hâlâ doğru mu (yeni SDK eklendiyse)
