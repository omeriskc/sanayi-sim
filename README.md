# Sanayi Sim • DOSAB

Bursa Demirtaş Organize Sanayi Bölgesi yol verisi üzerinde arkadan itişli S16 ile serbest sürüş. WebGL 2, Three.js, Web Audio ve 240 Hz sabit adımlı bir araç modeli kullanır. Tek oyunculudur. Model dosyası seçildiğinde tarayıcı yerelde okur. Kayıt veya oyun sunucusu gerekmez.

## Dosyalar

- `index.html`, `manifest.json`, `sw.js` mobil arayüz, kurulum ve çevrimdışı önbellek
- `assets/cars/16/` örnek araç ve fizik parametreleri
- `assets/dosab.json` OSM'den dönüştürülmüş yol çizgileri ve bina izleri
- `textures/map.json` özel doku eşlemesi
- `src/main.js` sahne, kamera, zaman adımı ve ışıklar
- `src/world.js` harita, çevre ve temaslar
- `src/model.js` glTF, Draco, parça eşlemesi, boya, plaka ve deformasyon
- `src/physics.js` tekerlekler, gövde, motor ve aktarma
- `src/audio.js` prosedürel motor ve olay sesleri
- `src/ui.js` dokunmatik giriş, mini harita, garaj ve setup
- `tools/` derleme, model üretimi, harita dönüştürme ve test
- `.github/workflows/deploy.yml` Pages iş akışı

## Yerelde çalıştırma

Node.js 22 ve npm kurulu bir terminalde proje kökünde çalıştırın.

```sh
npm ci
npm test
npm run build
node --check dist/sw.js
python3 -m http.server 4173 --directory dist
```

Tarayıcıda http://localhost:4173/ adresini açın. Windows'ta python3 yerine py kullanabilirsiniz. Hazır web paketinde doğrudan index.html bulunan klasörü HTTP ile sunun. HTML'yi çift tıklayarak file protokolünde açmak modül ve dosya yüklemelerini engelleyebilir. Kaynaklar değişince tekrar derleyin. Derleme, Three.js'i paketler ve Draco dosyalarını yerel olarak kopyalar. Oyun çalışırken CDN gerektirmez.

## GitHub Pages

Hedef adres biçimi `https://<kullanici-adi>.github.io/sanayi-sim/`. Bu depo için yayın başarıyla tamamlandığında [oyunu aç](https://omeriskc.github.io/sanayi-sim/).

1. GitHub'da herkese açık sanayi-sim deposunu açın. Settings → Pages → Build and deployment → Source altında **GitHub Actions** seçin. Boş depoda seçenek görünmezse önce ilk push işlemini yapın.
2. ZIP'i açıp package.json dosyasının bulunduğu dizinde aşağıdaki komutları çalıştırın. Komutlar boş uzak depo içindir. Mevcut bir klona kopyaladıysanız init ve remote add adımlarını atlayın. Hesabın içerik ve workflow yazma yetkisi olmalıdır.
3. Actions → Sanayi Pages altında testi, derlemeyi ve deploy adımını izleyin. Pages ayarını sonradan açtıysanız Run workflow ile yeniden başlatın. Her main push işleminde yalnızca dist dizini yayınlanır.
4. Hata durumunda önce Actions günlüğünü ve Pages kaynağını kontrol edin. 403 için doğru GitHub hesabının depoya ve workflow dosyasına yazabildiğini doğrulayın. Anahtarları, tokenları veya özel belgeleri proje dizinine koymayın.

```sh
git init -b main
git remote add origin https://github.com/omeriskc/sanayi-sim.git
git add .
git commit -m "Sanayi Sim DOSAB"
git push -u origin main
```

## Telefon ve PWA

iPhone'da yayın adresini Safari ile açın. İlk yükleme sırasında internet bağlantısını açık tutun. Paylaş → Ana Ekrana Ekle → varsa Web Uygulaması Olarak Aç → Ekle yolunu izleyin. Uygulamayı ana ekrandaki simgeden başlatın. Standalone modda Safari çubukları gizlenir. Sistem durum çubuğu ve hareket göstergesi iOS denetimindedir. Android Chrome'da menüden Uygulamayı yükle veya Ana ekrana ekle seçilir. Yatay kullanım önerilir. İlk dokunuş ses motorunu başlatır.

Service worker için HTTPS veya localhost gerekir. Aynı Wi-Fi ağında düz HTTP ile bir IP adresini açmak kurulum için yeterli olmayabilir. İlk başarılı önbelleklemeden sonra ağ olmadan yeniden açabilirsiniz. Cihaz depolama alanı azaldığında tarayıcı bu veriyi temizleyebilir. Güncelleme görünmezse çevrimiçiyken uygulamayı kapatıp açın. Son çare olarak bu siteye ait web verilerini temizleyin. Yeni araç klasörleri de önbelleğe girer, toplam boyutu gözetin.

## Sürüş

| Eylem | Masaüstü | Dokunmatik |
|---|---|---|
| Gaz ve fren | W/S veya ↑/↓ | Sağdaki pedallar, yukarı kaydırınca artar |
| Direksiyon | A/D veya ←/→ | Sol oklar, basılı tuttukça dönme |
| El freni | Boşluk | El freni |
| Debriyaj | Shift | Debriyaj |
| Vites | Q düşür, E yükselt | − ve + |
| Kamera | C | Kamera |
| Onar ve başlangıca dön | R | ↻ |
| Ayarlar | G | Garaj |
| Saat ve zemin | Üst çubuk | Ay ve Kuru/Islak |

Geri gitmek için durun, birinci vitesten iki kademe düşürün. R geri, N boş anlamına gelir. Otomatik mod ileri vitesler arasında geçer. Drift için garajda otomatiği kapatıp kilitli diferansiyel, ikinci vites ve ITB ile başlayın. Virajda gaz verirken debriyaja kısa basıp bırakın. Arka kayarsa ters yönde direksiyon ve kademeli gaz deneyin. Bu davranış oyun içi simülasyona özgüdür.

Garajda eksantrik 0 stoktur. Turbo basıncı yalnız Turbo seçiliyken aktiftir. Varex ses seviyesini, düz boru ses ve torku etkiler. Arka lastik sıcaklığını devir göstergesinden izleyin. Garaj açıkken simülasyon durur. Setup indir ile JSON saklayın. Setup al yalnız garajın tanıdığı ayarları ve ileri vitesleri geri yükler. Plaka en fazla 11 karakterdir. Stok, etkin araç dosyasındaki varsayılanları uygular. Kayıtlar kendiliğinden buluta aktarılmaz.

## Model ve mod ekleme

**Hızlı deneme.** Garaj → Model Yükle (.glb) ile cihazdan gömülü dokulu GLB veya tüm tampon ve görselleri data URI olarak içeren glTF seçin. Seçim yalnız o oturumun görünümünü değiştirir. Referans fizik ve ölçüler aynı kalır. Dış dosyalara bağlı bir glTF için aşağıdaki klasör yöntemini kullanın. Çok büyük dokular mobil GPU belleğini tüketebilir. Önce 1K veya 2K dokularla deneyin.

**Kalıcı araç.** assets/cars/16 klasörünü örneğin assets/cars/sahin olarak kopyalayın. Kendi dağıtım hakkınız olan sedan.glb dosyanızı oraya yerleştirin. car.json içinde name, model ve gerekiyorsa skin değerlerini değiştirin. model alanı orijinal uzantısıyla araç klasörüne göre yazılır. Örneğin `"model":"sahin.gltf"` için .bin ve doku dosyalarını glTF'nin işaret ettiği göreceli konumlarda saklayın. Opsiyonel kaplama için `"skin":"skin.png"` yazın ve UV'li paint malzemesi kullanın. Yeniden derleyin ve `./?car=sahin` ile açın. Klasör adlarında ASCII harf, rakam, alt çizgi ve tire kullanın. Varsayılan araç her zaman 16 dizininden yüklenir. Garajdaki dönüş düğmesi o sayfanın başlangıç modeline döner.

- Metre, Y yukarı, burun −Z, sağ +X. Dönüş ve ölçeği modellerken uygulayın. Sahnenin en uzun yatay ekseni X ise yükleyici 90° döndürür. Burun yönünü yanlış görürseniz kaynağı Y ekseninde 180° çevirin.
- Tekerlekleri ayrı grup yapın. Sol ön wheel_fl, sağ ön wheel_fr, sol arka wheel_rl, sağ arka wheel_rr. Merkez olarak grup sınır kutusu kullanılır. Direksiyon simidi steering_wheel için yerel Z dönme ekseni olmalıdır.
- chassis gövde, hood kaput, bumper_f ve bumper_r tamponlardır. Menteşe noktalarını doğru ayarlayın. Hasar sabit mesh'lerde çalışır. Birleşik veya isimsiz modelde eksik parçalar bağımsız hareket edemez. Garaj tanınan isimleri gösterir.
- paint, glass, rim ve tail isimleri malzeme eşlemesini tetikler. Varsayılan S16 için ek beş kollu jant vardır. Diğer araçlar kendi geometrisini kullanır. S16'nın kaynağı tools/sedan.js, yeniden üretme komutu npm run model. Bu komut o klasördeki sedan.glb dosyasını değiştirir.
- car.json değerleri SI birimlerindedir. mass kg, front ön statik yük payı (0–1), inertia yaw ataleti kg·m², cog yerden yükseklik, wheelbase aks mesafesi, track iz genişliği, length uzunluk, radius ve width lastik ölçüleridir. torque artan [RPM,N·m] noktalarıdır. gears sırası geri, boş, ileri viteslerdir. final son dişlidir. spring ve arb N/m, bump ve rebound N·s/m, travel metre, drop mm, pressure PSI, camberRange ve diğer açılar derecedir. Örnek dosyanın tüm alanlarını koruyun. Fizik parametrelerini yalnız güvenilir dosyalardan alın.

## DOSAB dokuları ve harita

`textures/map.json` örneği aşağıdadır. Dosyaları textures içine kopyalayın, boş bıraktığınız alanlarda üretilen malzemeler kullanılır.

```json
{"facade":"fabrika.webp","asphalt":"asfalt.jpg","satellite":"dosab.webp"}
```

Cepheyi perspektifi düzeltilmiş yatay tekrar olarak, asfaltı dikişsiz doku olarak hazırlayın. Uydu tabanı kuzey yukarı, batı 29.052°, doğu 29.089°, güney 40.253°, kuzey 40.285° sınırlarına hizalanır. Aynı sunucudan yüklenen dosyalarda uzak alan adı CORS izni gerekmez. Sokak ve uydu görüntülerini yalnız yeniden yayınlama hakkınız varsa kullanın. Street View erişimi kendi başına bu hakkı vermez. Fotoğraflardaki yüz ve plakaları gerektiğinde anonimleştirin.

**Veri kaynağı** [© OpenStreetMap katkıcıları](https://www.openstreetmap.org/copyright). assets/dosab.json türetilmiş veritabanı [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) kapsamındadır. Bu sürümde 723 yol kaydı ve 140 bina izi vardır. python3 tools/map.py ile OSM API üzerinden tek seferlik güncellenebilir veya python3 tools/map.py bolge.osm ile yerel XML kullanılabilir. Sunucuyu sürekli sorgulamayın. Binaların yüksekliği, eksik parseller, yol genişlikleri, direkler, aydınlatma, tırlar, platformlar ve kasisler temsilidir. Arazi düzdür. Harita navigasyon veya birebir saha ölçümü için uygun değildir.

## Uygulama sınırları

Dört tekerlek başına kayma oranı, kayma açısı, birleşik tutuş, sıcaklık ve yük hesaplanır. Basitleştirilmiş Magic Formula katsayıları ve yay-sönümleyici modeli araç ölçümleriyle kalibre edilmedi. Kütle dağılımı, yükselme, yatma ve yunuslama modellenir. Bağımsız tekerlek taşıyıcılarının tam çok cisimli geometrisi, motorun stop etmesi ve takla çözümü yoktur. Darbe için üç daire ve yönlü kutu teması, yerel köşe noktası deformasyonu, parça ayrılması ve tekerlek açısı sapması kullanılır. Ayrılan parçalar basit zemin sekmesiyle durur. Tam yumuşak gövde ve ikinci çarpışmalar modellenmez.

PMREM stüdyo ortamı, dinamik gölgeler, ıslaklıkta değişen yansıma ve far çevresinde katkılı parlama kullanılır. Ayna hassasiyetinde yol yansımaları ve tüm ekranı işleyen bloom uygulanmaz. Sesler Web Audio sentezidir. Gerçek cihazlarda performans GPU ve model boyutuna bağlıdır. Kare süresi yükseldiğinde çözünürlük kademeli düşürülür.

Three.js MIT lisansı derlemede three.txt dosyasındadır. Draco için assets/draco-license.txt eklenmiştir. Yeni araç ve doku eklerken üreticinin atıf ve dağıtım koşullarını pakete ekleyin.
