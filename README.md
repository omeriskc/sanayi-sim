# Sanayi Sim · DOSAB

**[Tarayıcıda oyna](https://omeriskc.github.io/sanayi-sim/)** · [G20 320i profili](https://omeriskc.github.io/sanayi-sim/?car=g20) · [M340i profili](https://omeriskc.github.io/sanayi-sim/?car=m340i) · [Şahin profili](https://omeriskc.github.io/sanayi-sim/?car=sahin)

Bursa Demirtaş Organize Sanayi Bölgesi'nin açık yol verisini kullanan tek oyunculu sürüş simülasyonu. WebGL 2 ve modern bir tarayıcı gerekir. Model dosyaları cihazda işlenir. Oyunun çalışması için ayrı oyun sunucusu gerekmez.

**Görsel gövde ve fizik profili ayrı seçilir.** Depoda Eric Chadwick'in ayrıntılı [Car Concept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept) modelinin uyarlaması vardır. BMW ve Tofaş gövdeleri pakete dahil değildir. Model yoksa ilgili motor ve şasi profili Concept gövdeyle çalışır. Garaj bunu bildirir. Profil değerleri oyun için oluşturulmuş yaklaşık parametrelerdir. Üretici verisiyle kalibre edilmiş araç, dyno ölçümü veya gerçek ECU yazılımı değildir.

## Proje

```text
index.html · game.css · manifest.json · sw.js
.github/workflows/deploy.yml
assets/
  cars/concept.glb
  cars/{concept,g20,m340i,sahin}/car.json
  dosab.json · credits.txt · *.hdr
textures/
  map.json · dosab_asphalt/ · facades/ · ground/ · worn/
src/
  main.js                 Uygulama ve sabit adımlı döngü
  render.js · emission.js Işık, kamera, yansımalar ve görüntü efektleri
  world.js · district.js  Yol ağı, engeller ve sanayi çevresi
  surfaces.js             PBR eşlemeleri
  model.js                GLB, eşleme, deformasyon ve parça ayrılması
  physics.js · math.js    Şasi, lastikler, süspansiyon ve aktarma
  engine.js · dyno.js     Ortak tork hesabı ve grafik
  audio.js · engine-worklet.js   Web Audio
  ui.js                   Kontroller, radar, garaj ve setup
tools/
  build.js · sw-template.js · test.js · map.py
```

## Kontroller

| İşlem | Masaüstü | Telefon |
|---|---|---|
| Gaz ve fren | W / S veya ↑ / ↓ | Pedalda yukarı kaydırınca artar |
| Direksiyon | A / D veya ← / → | Soldaki oklar |
| El freni | Boşluk | El freni |
| Debriyaj | X | Debriyaj |
| Vites artır / azalt | Shift / Ctrl veya E / Q | + / − |
| Kamera | C | Kamera simgesi |
| Onar ve başlangıca dön | R | Dairesel ok |
| Garaj | G | Garaj |
| Farlar | L | Far simgesi |
| Temiz kamera | H | Köşe simgesi, dönüş için HUD |
| Işık ve yol | Üst menü | Güneş ve zemin düğmeleri |

Yatay ekran önerilir. R geri, N boş vitestir. Durup birinci vitesten iki kez vites düşürerek geri vitese geçin. Otomatik mod ileri vites değiştirir. Kalkış için 1. viteste fren ve gaza birlikte basın, sonra freni bırakın. Kalkış devrini 0 yaparak bu işlevi kapatabilirsiniz. Şahin profili manuel başlar.

**Garaj** simülasyonu duraklatır. G20 profilleri 8 ileri oranlarla gelir. Aktarma bölümünde RWD veya xDrive seçin. xDrive ön aks payı %15–50 aralığındadır. Eksantrik için stok, 276°, 292°, 304° seçilebilir. Turbo basıncı, downpipe, hybrid turbo ve intercooler etkileri Turbo seçiliyken hesaplanır. Stage 2+ JSON'da 2.5 değeridir. Grafikte yatay eksen RPM, turuncu eğri hp, yeşil eğri Nm gösterir. İki eğri aynı sayısal ölçeği paylaşır. Grafik tam yükteki tahmini motor çıkışıdır. Sürüşte ayrıca turbo gecikmesi, kesici, volan ve aktarma etkisi vardır.

Setup indir ayarların JSON kopyasını alır. Setup al garaj alanlarını ve ileri vites oranlarını uygular. Gövdeyi veya temel şasi verilerini değiştirmez. Stok düğmesi açık profilin başlangıç değerlerini geri getirir. Profil değişimi sayfayı yeniden yükler, önce ayarlarınızı dışa aktarın.

## iPhone, Android ve çevrimdışı kullanım

1. iPhone'da adresi Safari ile açın. İlk yüklemede model ve dokuların inmesini bekleyin.
2. Paylaş → Ana Ekrana Ekle → varsa Web Uygulaması Olarak Aç → Ekle yolunu izleyin.
3. Ana ekrandaki simgeden açın. Standalone modda tarayıcı çubukları gizlenir. Durum çubuğu ve hareket göstergesi iOS tarafından yönetilir.
4. Android'de Chrome menüsünde Uygulamayı yükle veya Ana ekrana ekle seçeneğini kullanın. Ses ilk dokunuş veya tuşla başlar.

HTTPS veya localhost gereklidir. İlk önbellek tamamlandığında çevrimdışı açılış desteklenir. Tarayıcı alanı daralınca önbelleği silebilir. Güncelleme görünmezse internet açıkken sayfayı yenileyip kapatıp açın. Yeni GLB dosyalarının tamamı önbellek boyutunu artırır.

## Kendi G20 veya Şahin modelini kullanma

**Telefonda veya bilgisayarda** önce profili seçin. Garaj → Model Yükle (.glb) ile tek dosya seçin. Gömülü doku ve tampon içeren GLB veya data URI kullanan glTF desteklenir. Harici .bin ve resimlere bağlı glTF için klasör yöntemini kullanın. Yükleme oturum boyunca geçerlidir. Varsayılan gövde ile geri dönün.

**Depoda kalıcı kullanım** için dağıtım hakkı olan dosyaları ekleyin.

| Dosya | Profil |
|---|---|
| `assets/cars/g20.glb` | Hem 320i hem M340i |
| `assets/cars/sahin.glb` | Şahin |
| `assets/cars/m340i/car.json` | Sadece M340i için motor, aktarma ve model yolu |
| `assets/cars/g20/car.json` | 320i için profil |
| `assets/cars/sahin/car.json` | Şahin için profil |

`model` ve `skin` yolları car.json dizinine göredir. Örneğin M340i için ayrı gövde istiyorsanız m340i klasörüne arac.glb ve kaplama.png koyun, model alanına arac.glb, skin alanına kaplama.png yazın. Skin isteğe bağlıdır. car.json dosyasının geri kalan alanlarını koruyun. Yeni mod için bir profil klasörünü kopyalayın, modeli ve ayarları değiştirin. Klasör adında İngilizce harf, rakam, tire veya alt çizgi kullanın. Derledikten sonra `./?car=klasor_adi` ile açın. Yeni profili menüde göstermek için index.html içindeki profile seçicisine de ekleyin.

- Y yukarı, −Z ileri, +X sağ, birim metre. Merkezleme ve uzunluk ölçekleme otomatik yapılır. Ters duruyorsa modeli dışarı aktarmadan önce Y çevresinde 180° çevirin. Dönüş ve ölçeği uygulayın.
- Tekerlekleri ayrı düğümler halinde kaydedin. wheel_fl sol ön, wheel_fr sağ ön, wheel_rl sol arka, wheel_rr sağ arka. Kaliper ve diski caliper_fl, brake_disc_fl gibi adlandırın. Diğer köşelerde fr, rl, rr kullanın. Bir tekerlek grubundaki caliper ve brake_disc de tanınır. Kaliper direksiyonla döner, disk ayrıca jantla döner.
- chassis, hood, bumper_f, bumper_r, steering_wheel adlarını ve uygun menteşe noktalarını kullanın. Tek parça modelde bulunmayan bir eleman bağımsız hareket edemez. Deformasyon statik mesh'lere uygulanır. Jant değişikliği için rim_fl vb. ayrı gruplar gerekir. Malzemelerde paint, glass, rim, brakelight ve headlight isimleri önerilir. Kendi skin görseliniz için UV açılımı gerekir. GLTFLoader, Draco, KTX2/Basis ve Meshopt yerel dosyalardan yüklenir.
- mass ve unsprung kg, front ön statik pay, cog metre, inertia ve flywheel kg·m², length, track, wheelbase, radius, width ve travel metre, drop mm, pressure PSI, spring, tireK ve arb N/m, bump ve rebound N·s/m cinsindendir. torque artan [RPM,Nm] çiftleri, gears geri, boş ve ileri vitesler sırasındadır. Turbo profillerinde temel eğriye basınç çarpanı sonradan eklenir.

## DOSAB dokuları ve kaynakları

[© OpenStreetMap katkıcıları](https://www.openstreetmap.org/copyright). [Dönüştürülmüş yol ve bina verisi](assets/dosab.json) [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) kapsamındadır. 723 yol kaydı ve 140 bina izi içerir. `python3 tools/map.py bolge.osm` ile yerel OSM XML dosyasından yeniden üretilebilir. Parametre verilmezse betik OSM API'ye bir bölge isteği yapar.

Harita düzlemseldir. Yol genişlikleri, arazi, dolgu binaları, cepheler, tırlar, kasisler, levhalar ve ışık yerleşimleri temsilidir. Panoramalar ve fotoğraf tabanlı dokular Poly Haven CC0 arşivindendir. Bursa'da çekilmiş görüntüler değildir. Navigasyonda kullanmayın.

`textures/map.json` her yüzey için map, normalMap, roughnessMap ve aoMap adlarını ilgili klasörden okur. Mevcut base.jpg, normal.jpg ve arm.jpg dosyalarını aynı adlarla değiştirin veya map.json dosyasını düzenleyin. ARM kırmızı kanalda AO, yeşilde pürüzlülük taşır. Normal haritası OpenGL yönünde olmalıdır. Albedo sRGB, diğerleri doğrusal kabul edilir.

- dosab_asphalt/ ana yollar, worn/ servis yolları, facades/ duvarlar ve cephe detayları, ground/ temel zemin içindir.
- Uydu tabanı için textures/ground/dosab.webp ekleyip map.json içindeki satellite alanına dosab.webp yazın. Kuzey yukarı, batı 29.052°, doğu 29.089°, güney 40.253°, kuzey 40.285° olmalıdır.
- Aynı sunucudaki göreceli yollar harici CORS izni gerektirmez. Sadece paylaşma hakkına sahip olduğunuz görüntüleri kullanın. Street View'a erişebilmek yeniden dağıtım izni sağlamaz. [Tüm atıflar](assets/credits.txt).

## Yerel çalışma ve GitHub Pages

Node.js 22 ve npm kurulu bir terminalde çalıştırın.

```sh
npm ci
npm test
npm run build
node --check dist/sw.js
python3 -m http.server 4173 --directory dist
```

Tarayıcıda http://localhost:4173/ açın. Windows'ta python3 yerine py kullanılabilir. Web ZIP'ini açtıysanız doğrudan index.html bulunan klasörü HTTP sunucusuyla sunun. file:// üzerinden açılış modül ve dosya izinlerine takılabilir.

Kaynak kod src/ içindedir. Derleme dist/ dizinini yeniden oluşturur, yerel çözücüleri kopyalar ve içerik karmalı sw.js üretir. Dal üzerinden yayın da çalışsın diye app.js, sw.js, cars.json, engine-worklet.js, three.txt, basis/ ve draco/ çıktıları köke de kopyalanır. Bu dosyaları elle düzenlemeyin. Önbellek şablonu tools/sw-template.js içindedir. Push öncesi derlemeyi yenileyin.

GitHub Settings → Pages → Source için GitHub Actions seçeneği önerilir. github-pages ortamında main dalına izin verin. Her main push işleminde .github/workflows/deploy.yml test eder, derler ve dist/ dizinini yayımlar. Actions sayfasından yeniden çalıştırılabilir. Adres biçimi `https://<kullanici-adi>.github.io/sanayi-sim/`.

```sh
git clone https://github.com/omeriskc/sanayi-sim.git
cd sanayi-sim
# Değişikliklerinizi ekledikten sonra
npm ci && npm test && npm run build
git add .
git commit -m "Araç ve pist güncellemesi"
git push origin main
```

## Teknik kapsam

- 240 Hz sabit fizik adımı, dört yaylanmayan kütle, birleşik kayma için basitleştirilmiş Magic Formula, yük transferi, diferansiyel ve debriyaj hesabı kullanılır. Gövde temasları daire ve yönlü kutularla yaklaşık çözülür. Uygun mesh'lerde yerel ezilme ve kopma vardır. Tam yumuşak gövde, takla ve çok cisimli mafsal çözümü bulunmaz.
- ACES, HDR ortam ışığı, 2048 gölgeler, temas gölgesi, değişken görüş açısı ve HDR destekliyse seçici parlama, hafif lens işlemleri, radyal hız bulanıklığı ve FXAA uygulanır. Uygun masaüstlerinde yerel yansıma küpü yaklaşık 38 metrede bir yenilenir. Mobilde sabit çevre yansıması kullanılır. Performans cihaz ve model boyutuna bağlıdır.
- AudioWorklet silindir ateşleme darbelerini ve rezonansları üretir. Egzoz, emiş, turbo, lastik, süspansiyon ve darbe sesleri sentetiktir. Gerçek araç kaydı içermez.

## V2.2 · Çarpışmalar ve ana cadde

[Önbelleği güncelle](https://omeriskc.github.io/sanayi-sim/guncelle.html) · [Hafif mod](https://omeriskc.github.io/sanayi-sim/?lite=1)

Hafif mod 1024 gölge haritası, daha kısa görüş mesafesi ve azaltılmış ekran çözünürlüğü kullanır. HDR son işlem zincirini devreden çıkarır. Garajdan grafik modu değiştirmek sayfayı yeniler. İlk önce kaydetmek istediğiniz ayarları indirin.

Darbe hesapları yükleme sırasında hazırlanmış konum tamponlarına uygulanır. Büyük modlarda deformasyon için 450.000 köşe noktası bütçesi vardır. Kısa süre içinde birden fazla temas olursa gövde için en şiddetli darbe işlenir. Her temas fizik çözümüne katılır. Kopan parçalar kopyalanmadan sahneye taşınır. R veya ↻ ile araç ve parçalar geri yüklenir.

Mustafa Karaer Caddesi'nde orta refüj, yaya geçişleri, yönlendirme, kaldırımlar, tabela ve atölye ayrıntıları bulunur. Bitki görselleri Blender'da Poly Haven varlıklarından üretildi. Yerleştirmeler temsilidir.
