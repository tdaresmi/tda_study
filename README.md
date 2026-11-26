> # TDA Study
>
> TDA Study, TDA Flow’dan ayrı bir öğrenci çalışma alanıdır. Ders ve konu takibi, sınav geri sayımı, aralıklı tekrar planı, günlük çalışma önerisi ve basit bir odak sayacı içerir. Arayüz Türkçedir ve koyu yeşil temayı kullanır.
>
> ## Çalıştırma
>
> Projeyi yerel olarak açmak için `index.html` dosyasını bir tarayıcıda açın. Gerekirse proje klasöründe küçük bir yerel sunucu başlatın:
>
> ```bash
> python3 -m http.server 8000
> ```
>
> Ardından `http://localhost:8000` adresini ziyaret edin. Statik web barındırma için `index.html`, `styles.css` ve `app.js` dosyalarını birlikte yükleyin.
>
> ## Özellikler
>
> * Ders adıyla birlikte konu ve tahmini çalışma süresi ekleme; ilk tekrar tarihini seçme.
> * Sınav adı, dersi ve tarihini ekleme; yaklaşan sınav için kalan günleri görme.
> * Geciken ve bugünkü tekrarları ayrı ayrı gösterme. Konu için **Zor**, **Orta** veya **Kolay** seçildiğinde bir sonraki tekrar sırasıyla 1, 3 veya 7 gün sonrasına alınır ve konu ilerlemesi artar.
> * Tekrar sırasına ve sınav takvimine göre günlük çalışma önerisi.
> * 25 dakikalık başlat/duraklat/sıfırla kontrolleri bulunan odak sayacı.
> * Çalışma planını JSON olarak dışa aktarma ve örnek plana sıfırlama.
> * Mobil uyumlu gezinme ve erişilebilir form etiketleri.
>
> ## Veriler ve gizlilik
>
> Konular, sınavlar ve çalışma etkinliği yalnızca o tarayıcının `localStorage` alanında saklanır; sunucuya, hesaba veya API’ye veri gönderilmez. Tarayıcı verilerini temizlemek kayıtları silebilir. **Verilerimi dışa aktar** ile bir JSON yedeği indirebilirsiniz. İlk açılışta görünen ders ve sınavlar düzenlenebilir örnek verilerdir.
>
> ## Lisans
>
> Bu proje MIT lisansı ile sunulur. Lisansın tam metni `LICENSE` dosyasındadır.
>
> ## Dosyalar
>
> * `index.html` — sayfa yapısı ve erişilebilir etiketler
> * `styles.css` — koyu yeşil tema ve responsive düzen
> * `app.js` — yerel kayıt, tekrar planlama, sınav takvimi ve sayaç
