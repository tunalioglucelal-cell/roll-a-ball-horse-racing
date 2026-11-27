# Google Play Veri Güvenliği formu — kontrol listesi

> Formu doldurmak **sizin sorumluluğunuzdadır**; bu liste karar vermenize yardım eder, kesin cevap değildir.
> Kaynak: Google'ın "Google Play data disclosure" sayfası (Mobile Ads SDK) ve Play Console Yardım "Data safety section" sayfası.
> Google'ın listesi SDK'nın **en son** sürümünü anlatır; bu projede 25.4.0 kullanılıyor. Formu doldururken o sayfayı tekrar kontrol edin.

## Uygulamanın kendi davranışı (koddan doğrulandı)

- Hesap, giriş, form, konum izni, kamera, mikrofon, kişiler: **yok**.
- Geliştiriciye/sunucuya veri gönderimi: **yok**. Tercihler yalnız cihazda (localStorage).
- Ek analitik veya takip SDK'sı: **yok**.
- Hayalet yarış kodları: uygulama **göndermez**; kullanıcı kendisi kopyalayıp paylaşır (takma ad + atış verisi). Uygulama tarafından cihaz dışına
  aktarılmadığı için genellikle "toplanan veri" sayılmaz; yine de gizlilik politikasında açıklandı (bölüm 2a). Gelecekte sunuculu skor tablosu eklenirse form güncellenmeli.
- Tek üçüncü taraf SDK: **Google Mobile Ads SDK** (+ UMP rıza SDK'sı).

## Mobile Ads SDK'nın otomatik topladığı ve paylaştığı veriler (Google'ın beyanı)

| Form veri türü | SDK verisi | Toplanıyor | Paylaşılıyor | Amaç (Google'ın belirttiği) |
|---|---|---|---|---|
| Konum → **Yaklaşık konum** | IP adresi (genel konum tahmini) | Evet | Evet | Reklam veya pazarlama, Analiz, Sahtekârlığı önleme/güvenlik |
| Uygulama etkinliği → **Uygulama etkileşimleri** | açılış, dokunma, video görüntüleme | Evet | Evet | aynı |
| Uygulama bilgileri ve performansı → **Tanılama** | açılış süresi, takılma oranı, enerji kullanımı | Evet | Evet | aynı |
| Cihaz veya diğer kimlikler | Android reklam kimliği, app set ID | Evet | Evet | aynı |

Formda kontrol edeceğiniz diğer sorular:

- **Veriler aktarım sırasında şifreleniyor mu?** Google: SDK verileri TLS ile şifrelenir → "Evet".
- **Kullanıcılar verilerinin silinmesini isteyebilir mi?** Siz veri saklamadığınız için genellikle "Hayır"/uygulanamaz; Google'ın kendi veri araçlarına
  yönlendirme metnini gizlilik politikasında belirtin.
- **Toplama zorunlu mu, isteğe bağlı mı?** Uygulama açıldığında ve rıza izin veriyorsa SDK otomatik toplar; formdaki seçenekleri
  Play'in tanımlarına göre değerlendirin (bazı bölgelerde rıza ile sınırlanır).
- **Reklam kimliği beyanı** (App content → Advertising ID): "Evet, reklam için".

## Tutarlılık kontrolü

- [ ] Gizlilik politikasındaki veri listesi bu tabloyla aynı.
- [ ] Hedef kitle beyanı = `ads.config.json → audience`.
- [ ] Yeni SDK eklenirse (analitik vb.) form ve politika güncellenecek.
- [ ] Derlemeden sonra Android Studio → AndroidManifest → **Merged Manifest** ile izinleri kontrol ettim (reklam kimliği ve ağ izinleri SDK'dan gelir).

## Reklam ve hedef kitle beyanları

- [ ] App content → **Ads**: "Uygulama reklam içeriyor".
- [ ] App content → **Target audience**: yaş grupları seçildi; 13 altı varsa Aileler politikası gereklilikleri incelendi.
- [ ] İçerik derecelendirmesi anketi dolduruldu (gerçek para/kumar yok).
