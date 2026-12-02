# Kudret Portfolyo v2 — WACZ uyarlaması

Bu sürüm gönderilen WACZ arşivinin gerçek HTML, CSS ve JavaScript dosyalarına dayanır. Ana sayfa, proje arşivi ve hakkımda sayfasının yerleşimi, Instrument Sans fontu, harf ve karakter fiziği, piksel menü, kaydırma ve fare efektleri arşivden korunmuştur. Kişisel içerikler mevcut portfolyodan alınmıştır.

## Açılış

Tarayıcıda açmak için `baslat.cmd` dosyasına çift tıkla. Terminalden başlatmak için bu klasörde `npm run dev` çalıştır ve `Portfolio v2` satırındaki adresi aç. Varsayılan adres http://127.0.0.1:3124 üzerinden çalışır. Bu portu başka bir uygulama kullanıyorsa sunucu boş bir port seçer. Node.js dışında kurulum gerekmez. ES modülleri nedeniyle HTML dosyasına çift tıklamak yerine sunucuyla açılmalıdır.

Ana Next.js uygulaması ve yönetim paneli değiştirilmedi. Ayrı portta çalışır. Yayın yapılmadı.

## Sayfalar

Ana sayfa, /work/index.html, /about/index.html, /contact/index.html ve /work/<slug>.html altında 11 proje detayı.

## Eşleşme sınırları

- Fotoğraf ve proje videoları kullanıcı tarafından sonra sağlanacak. bızz görseli gerçek; diğer medya alanlarında geçici proje başlıkları var. Kişisel karakter ana sayfada, iş birliği alanında ve alt bölümdeki kuklalarda, açılış ekranlarında, rozetlerde ve göz takipli profillerde kullanılır.
- İletişim sayfasının contact-page.css, contact-refinements.css ve contact-fluid.js dosyaları arşivde yok ve ağdan alınamadı. Geçici iletişim stili var; özgün sıvı animasyonu yok.
- Proje detayları arşivde yok. Özgün sitenin stil sınıflarıyla oluşturuldu.
- Artı düğmesinden düşen nesne görselleri arşivde yok. Aynı fizik motorunda kişisel proje kartları kullanıldı.
- Referans sahibinin analitiği, form gönderim adresi ve ödül rozeti çıkarıldı. İletişim formu e-posta uygulamasında taslak açar; kendiliğinden göndermez.
- Yerel bağlantı kısıtı nedeniyle tarayıcı doğrulaması yapılamadı. Dosya yolları, modül bağımlılıkları ve JavaScript sözdizimi kontrol edildi.

## Düzenleme

Ana sayfanın yeni animasyonları `src/portfolio-motion.js` ve `src/portfolio-motion.css` dosyalarında. GitHub grafiği ana projenin çizim kodu ve katkı verisinden derlenir. Katkı verisi güncellenince `v2` klasöründe `npm run build:activity` çalıştır. Eller WebGL desteklenmeyen cihazlarda vektör çizimiyle görünür.

src/: özgün stiller ve animasyonlar. personal.css ve personal.js: kişisel ekler. assets/personal/: değiştirilecek görseller. .reference/original/: arşivin korunmuş kopyası (sunucuda erişime kapalı).

adapt_archive.py ilk dönüşümü üretir; sonraki dosya düzenlemelerini üzerine yazabileceği için yeniden çalıştırmadan yedek alınmalıdır. Ana yönetim paneliyle otomatik içerik eşitlemesi yoktur.

## Canlı önizleme (GitHub Pages)

Adres: https://xkudcobi.github.io/portfolyo-v2-onizleme/

Telefondan ve bilgisayardan aynı adres açılır. `main` dalına her push'tan sonra GitHub Pages birkaç dakika içinde günceller. Yayın sırası: `git -C v2 add -A && git -C v2 commit -m "..." && git -C v2 push`.

Bu adres geçici bir **önizlemedir**: `robots.txt` ve her sayfadaki `noindex` ile arama motorlarına kapalıdır, ana site hâlâ www.kudretcoskun.com.

## Repoda neler yok

- `.reference/` (arşivin korunmuş kopyası) ve `assets/` altındaki referans sitenin medyası `.gitignore` ile dışarıda tutulur; yalnız `assets/personal/`, `assets/fonts/` ve `assets/bizz.png` yayınlanır. Bu dosyalar yerelde durmaya devam eder, sadece depoya ve yayına girmez.
- Referans sitenin kullanılan son görselleri kendi dosyalarımızla değiştirildi: yükleme ekranındaki imza `assets/personal/signature*.svg`, araç düğmeleri `assets/personal/icons/plus.svg` ve `reset.svg`, GitHub düğmesi `assets/personal/icons/projects*.svg`, hakkımda sayfasının kenar dokusu `assets/personal/edge.svg`.
- `assets/fonts/instrument-sans/` içindeki Instrument Sans açık lisanslı (OFL) bir fonttur, bu yüzden kalır.

Yerleşim, CSS ve etkileşim kodu bir arşivden uyarlanmış bir çalışma taslağıdır; metinler, karakter, projeler ve görseller Kudret Polat Coşkun'a aittir.
