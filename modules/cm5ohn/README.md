# Kategori Filtre

`body/eticaret-kategori-filtre` · v1.1.0

## Amaç
Ürün listesi sayfalarında müşteriye kategori, fiyat aralığı ve stok durumu filtreleri sunan panel. Masaüstünde yan sütun, mobilde açılır düğmeli akordeon olarak çalışır. İsteğe bağlı arama kutusu, sıralama ve URL durumu (`?q=&cat=&sort=`) açılabilir.

## Ayarlar ve veri
`desing`: renkler (`color`, `bgcolor`, `bordercolor`, `activecolor`, `activebg`), metinler (`title`, `categoryTitle`, `priceTitle`, `stockTitle`, `inStockText`, `outOfStockText`, `allCategories`, `clearFilters`, `resultCount`), ve seçenekler: `layout` (`"yan"` varsayılan, `"ust"` tam genişlikte yatay panel), `search`, `sort`, `urlState` (hepsi varsayılan `false`) ile arama/sıralama etiketleri. `sayfaKategori` (v1.1.0, varsayılan `true`, yalnız gelişmiş modda): filtre bir kategori sayfasındaysa (`page.path` ya da `page.id` bir kategori slug'ına eşit) ve URL'de `?cat=` yoksa o kategori önceden seçilir.

Kategoriler: `webmakerdata.products.data` doluysa, `status === "play"` olan ürünlerin `category` alanından slug ve adet türetilir; etiket `webmakerdata.category` içinde `id` veya `path` eşleşmesinden (`json.lang`, `tr`, `en` sırasıyla), yoksa slug'ın baş harfi büyütülmüş hâlinden gelir. Ürün kataloğu yoksa `data.categories` (`slug`, `name`, `count`) kullanılır. Fiyat aralıkları `data.priceRanges` (`min`, `max` — `null` sınırsız, `label`) dizisindendir; radyo değeri `min-max` biçimindedir. Stok onay kutuları (`in_stock`, `out_of_stock`) `index.html`'de sabittir.

Varsayılan modda sayfa içi `applyFilters()` yalnızca `.modulexCard` öğelerini `data-category`, `data-stock`, `data-price` niteliklerine göre gizler/gösterir ve sonuç sayısını yazar. `search`/`sort`/`urlState` açılırsa satır içi olay bağları kaldırılır; süzme `MxFiltre` (`mxLoad("mxfiltre")`) ile `[data-mx-id][data-category]` taşıyan sayfadaki vitrin kartları üzerinde yapılır. API çağrısı yoktur.

Gelişmiş modda vitrinin başlık sayacı da güncellenir: kartları taşıyan `[data-vt-liste]` kökündeki `[data-vt-say]` öğesi görünen kart sayısına eşitlenir (eticaret-urun-vitrin bu nitelikleri taşır; sınıf adları render önekiyle değiştiği için nitelikle seçilir).

## Varyantlar
Tek üyeli. Süzdüğü kartlar `eticaret-urun-vitrin` (ve uyumlu vitrin) modülünden gelir.

## Kullanım
```json
{
  "desing": { "layout": "ust", "search": true, "sort": true, "urlState": true },
  "data": {
    "categories": [ { "slug": "baharat", "name": { "tr": "Baharat", "en": "Spices" }, "count": 15 } ],
    "priceRanges": [ { "min": 0, "max": 100, "label": { "tr": "0 - 100 TL", "en": "0 - 100 TL" } } ]
  }
}
```
Sayfada ürün vitrini modülü de bulunmalıdır; filtre tek başına kart üretmez.

**Temalarda (parite #13, 24 Kas 2026):** elektronik (`r15cvl`) · moda (`gl2msa`) · gida (`cm5ohn`) — ürün listesi sayfası (`/urunler/`, gida `/urunlerimiz/`) ve 3 kategori sayfasında vitrinin hemen üstünde, `layout:"ust"` + `search/sort/urlState:true`, kategoriler ürün kataloğundan türetilir (`data.categories: []`), fiyat aralıkları temaya özgü. Aynı sayfadaki vitrinin kendi çip/arama/sıralama/URL durumu **kapatılır** (`showFilter/search/sort/urlState:false`): iki MxFiltre aynı kartları ve aynı `?cat=` anahtarını yönetirse görünürlük son yazana göre titrer. D17 kotası bu üç temayla doludur (≤ 3).

## Notlar
- Varsayılan (arama/sıralama kapalı) modda `.modulexCard` seçicisi dikkate alınır; `eticaret-urun-vitrin` kartları bu sınıfı taşır, `eticaret-urun-vitrin-2` kartları taşımaz (`modulexVitrin2Card`), bu yüzden o modülle ancak gelişmiş modda çalışır.
- Kategori ve fiyat etiketi `json.lang` → `tr` → `en` → ilk dolu dil sırasıyla okunur (v1.1.0; önceden yedek yoktu).
- Örnek `index.json` metinleri ASCII yazılmıştır ("Tukenmis", "Fiyat Araligi").
- `{{id}}` kök kimliği için kullanılır.
- Slug ve etiketler HTML kaçışlı eklenir (v1.1.0).

## Dosyalar
- `index.html`
- `back.js`
- `index.json`
- `index.jpeg` (önizleme görseli)
