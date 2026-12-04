/* eticaret-urun-vitrin v2 (25 Eki 2026) — modern urun vitrini.
   Veri: webmakerdata.products.data (canli katalog) > json.data.products (demo).
   Kart: tam kart tiklanabilir (ad linki kartin uzerine yayilir), gorsel, rozet, ad, aciklama
   parcasi, fiyat (yoksa blok gizlenir), sepete ekle (kart linkini tetiklemez).
   Kategori cipleri (filtre) modulun icindedir: urunlerin category alanindan turetilir + "Tumu".
   Kopru sozlesmesi degismedi: data-mx-id / data-mx-name / data-mx-price / data-mx-img / data-mx-url
   kart kokunde ve butonda; data-category / data-stock / data-price kart kokunde. */
var backhtml = "";
var chipsHtml = "";
var products = [];
try {
  if (webmakerdata["products"] && webmakerdata["products"].data) {
    products = webmakerdata["products"].data;
  } else if (json.data && json.data.products) {
    products = json.data.products;
  }
} catch(e) { products = []; }

var vitrinDesing = json.desing || {};

function vitrinLang(val) {
  if (val == null) { return ""; }
  if (typeof val === "object") {
    if (val[json.lang] != null) { return String(val[json.lang]); }
    if (val.tr != null) { return String(val.tr); }
    var vk = Object.keys(val);
    return vk.length ? String(val[vk[0]] || "") : "";
  }
  return String(val);
}

function vitrinEsc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/* Kategori satirinda fiyat/stok yoksa page/{id}/index.json detayindan zenginlestir
   (fiyat alanlari detay dosyasinda tutulur; satirda tekrarlanmayabilir).
   Koruma: detay dosyasinin path'i urunun path'inden farkliysa (ayni id'yi paylasan satirlar)
   zenginlestirme yapilmaz — baska urunun fiyati/gorseli karta sizmaz. */
function vitrinEnrich(p) {
  if (!p || !p.id || p.price != null) {
    return p;
  }
  try {
    var detailPath = "/public/data/proje/" + projePath + "/web/page/" + p.id + "/index.json";
    if (fsSync.existsSync(detailPath)) {
      var detail = JSON.parse(fsSync.readFileSync(detailPath, "utf8"));
      if (detail && detail.path && p.path && String(detail.path) !== String(p.path)) {
        return p;
      }
      var merged = {};
      var k;
      for (k in p) { merged[k] = p[k]; }
      var fields = ["price", "oldPrice", "image", "stock_status", "badges", "url", "description", "brand", "adetIndirim"];
      for (var fi = 0; fi < fields.length; fi++) {
        if (merged[fields[fi]] == null && detail[fields[fi]] != null) {
          merged[fields[fi]] = detail[fields[fi]];
        }
      }
      return merged;
    }
  } catch (enrichErr) {}
  return p;
}

/* 680 -> "680", 249.9 -> "249,90", 1250.5 -> "1.250,50" */
function vitrinMoney(value) {
  var n = Number(value) || 0;
  var parts = n.toFixed(2).split(".");
  var intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return parts[1] === "00" ? intPart : intPart + "," + parts[1];
}

/* Gorsel: image (mutlak) > img ("img/x.webp" -> "/img/x.webp"; "x.webp" -> "/page/<id>/x.webp") */
function vitrinImage(p) {
  if (p.image) { return String(p.image); }
  if (!p.img) { return ""; }
  var raw = String(p.img).trim();
  if (!raw) { return ""; }
  if (/^(https?:)?\/\//i.test(raw) || raw.charAt(0) === "/") { return raw; }
  if (raw.indexOf("/") > -1) { return "/" + raw; }
  return "/page/" + p.id + "/" + raw;
}

/* Aciklama parcasi: HTML etiketleri atilir, tek satira indirilir, kelime sinirinda kesilir */
var vitrinDescMax = parseInt(vitrinDesing.descLength, 10);
if (!isFinite(vitrinDescMax) || vitrinDescMax < 20) { vitrinDescMax = 120; }
function vitrinSnippet(val) {
  var s = vitrinLang(val).replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  if (s.length > vitrinDescMax) {
    s = s.slice(0, vitrinDescMax - 1).replace(/\s+\S*$/, "") + "…";
  }
  return s;
}

/* Kart linki: p.url (gorsel dosyasi degilse) > /<lang>/<pathnext|path>/ */
function vitrinUrl(p) {
  var u = p.url ? String(p.url).trim() : "";
  if (u && !/\.(webp|jpe?g|png|gif|svg|avif)(\?.*)?$/i.test(u)) {
    return u;
  }
  return wxLangInternalHref(p.pathnext || p.path || "");
}

/* Kategori etiketi: category.json'daki ad (path/id eslesir) > slug bas harfi buyuk */
function vitrinCatLabel(slug) {
  try {
    var cats = webmakerdata.category && webmakerdata.category.data;
    if (cats && cats.length) {
      for (var ci = 0; ci < cats.length; ci++) {
        if (cats[ci] && (cats[ci].path === slug || cats[ci].id === slug)) {
          var nm = vitrinLang(cats[ci].name);
          if (nm) { return nm; }
        }
      }
    }
  } catch (catErr) {}
  var s = String(slug);
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/* Opt-in arama/siralama icin kart ozellikleri: data-new (rozet) + data-date (zaman damgasi, varsa). Varsayilan gorunumu etkilemez. */
function vitrinRankAttrs(p, isNew) {
  var out = isNew ? ' data-new="1"' : "";
  var ts = Date.parse(p.createdAt || p.date || p.updatedAt || "");
  if (isFinite(ts)) { out += ' data-date="' + ts + '"'; }
  return out;
}
/* Adet/kademeli indirim (parite #10, 25 Kas 2026): urun detayindaki adetIndirim [{min, indirimYuzde}] — kural
   ham/src/mx-store.js kademeNormal ile AYNI (min 2..99 tam sayi, 0 < y <= 90, artan, ayni min → buyuk yuzde, azalan yuzde
   atilir, en cok 6; test esitligi denetler). Kart kokune data-mx-kademe (MxStore kayit defteri: vitrinden sepete eklenen
   urun sepet sayfasinda kademeli fiyat alir) + gorsel rozeti «2+ adet −%5» (ilk kademe). Kademesiz urunde cikti degismez. */
function vitrinKademe(v) {
  if (!Array.isArray(v)) { return []; }
  var ad = [];
  for (var i = 0; i < v.length; i++) {
    var x = v[i];
    if (!x || typeof x !== "object") { continue; }
    var min = Number(x.min);
    var y = Number(x.indirimYuzde != null ? x.indirimYuzde : x.yuzde);
    if (!isFinite(min) || Math.floor(min) !== min || min < 2 || min > 99 || !isFinite(y) || y <= 0 || y > 90) { continue; }
    ad.push({ min: min, indirimYuzde: Math.round(y * 100) / 100 });
  }
  ad.sort(function (a, b) { return a.min - b.min || b.indirimYuzde - a.indirimYuzde; });
  var out = [];
  for (var j = 0; j < ad.length && out.length < 6; j++) {
    var son = out.length ? out[out.length - 1] : null;
    if (son && (son.min === ad[j].min || ad[j].indirimYuzde <= son.indirimYuzde)) { continue; }
    out.push(ad[j]);
  }
  return out;
}
/* yuzde: tr «%5», diger diller «5%» */
function vitrinYuzde(n) {
  var m = String(n);
  return json.lang === "tr" ? "%" + m.replace(".", ",") : m + "%";
}
function vitrinKademeRozet(k) {
  if (!k.length) { return ""; }
  var ozet = [];
  for (var i = 0; i < k.length; i++) { ozet.push(k[i].min + "+ −" + vitrinYuzde(k[i].indirimYuzde)); }
  return '<span class="modulexBadge modulexBadgeKademe" title="@tier-discount@: ' + vitrinEsc(ozet.join(" · ")) + '">' +
    '<bdi dir="ltr">' + k[0].min + '+</bdi> @tier-pcs@ <bdi dir="ltr">−' + vitrinEsc(vitrinYuzde(k[0].indirimYuzde)) + '</bdi></span>';
}

/* Miktar bazli kampanya (parite #25, 25 Kas 2026): site belgesi matrix/magaza-kampanya.json (webmakerdata["magaza-kampanya"]).
   Kart rozeti yalniz URUNE OZEL kampanyada (urunler listesinde bu urun var; site geneli sepet/hediye kampanyasi her karti
   rozetlemez) — oncelik xaly > hediye > sepet, karta tek rozet. Render anindaki tarih penceresi uygulanir; MxStore
   [data-mx-kampanya-rozet] rozetini kampanya bitince/kalkinca istemcide gizler (yeniden yayin beklemeden).
   Kok nitelik data-mx-kampanyalar: MxStore mxKampanyaV1 defteri (vitrinden eklenen urun sepette kampanyayi gorur). */
/* KURAL KOPYASI — ham/src/mx-store.js kampanyaNormal / kampanyaGecerli (parite #25). Elle degistirme: kaynakla
   birlikte guncellenir, test (webmodules/test/eticaret-kampanya.test.js) ciktilarin esitligini denetler. */
var VITRINKMP_KAMPANYA_MAX = 20;
var VITRINKMP_KAMPANYA_URUN_MAX = 200;
var VITRINKMP_KAMPANYA_TIPLERI = ["xaly", "sepet", "hediye"];
function vitrinKmpYuvarla2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}
function vitrinKmpKampanyaMetin(v, sinir) {
  if (v == null) {
    return null;
  }
  if (typeof v === "string") {
    var s = v.replace(/^\s+|\s+$/g, "").slice(0, sinir);
    return s ? s : null;
  }
  if (typeof v !== "object" || Array.isArray(v)) {
    return null;
  }
  var out = {};
  var var1 = false;
  for (var k in v) {
    if (Object.prototype.hasOwnProperty.call(v, k) && /^[a-z]{2}$/.test(k) && typeof v[k] === "string") {
      var m = v[k].replace(/^\s+|\s+$/g, "").slice(0, sinir);
      if (m) {
        out[k] = m;
        var1 = true;
      }
    }
  }
  return var1 ? out : null;
}

function vitrinKmpKampanyaDil(v, dil) {
  if (v == null) {
    return "";
  }
  if (typeof v === "string") {
    return v;
  }
  if (dil && v[dil]) {
    return v[dil];
  }
  if (v.tr) {
    return v.tr;
  }
  for (var k in v) {
    if (Object.prototype.hasOwnProperty.call(v, k) && v[k]) {
      return v[k];
    }
  }
  return "";
}

function vitrinKmpKampanyaTarih(v, gunSonu) {
  if (v == null || v === "") {
    return null;
  }
  var s = String(v);
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (m) {
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), gunSonu ? 23 : 0, gunSonu ? 59 : 0, gunSonu ? 59 : 0, gunSonu ? 999 : 0);
    return isFinite(d.getTime()) ? d.getTime() : NaN;
  }
  var t = Date.parse(s);
  return isFinite(t) ? t : NaN;
}

function vitrinKmpKampanyaPozitif(v) {
  var n = Number(v);
  return isFinite(n) && n > 0 ? vitrinKmpYuvarla2(n) : 0;
}

function vitrinKmpKampanyaNormal(v) {
  var ham = v;
  if (typeof ham === "string") {
    try {
      ham = JSON.parse(ham);
    } catch (e) {
      ham = null;
    }
  }
  if (ham && !Array.isArray(ham) && typeof ham === "object" && Array.isArray(ham.kampanyalar)) {
    ham = ham.kampanyalar;
  }
  if (!Array.isArray(ham)) {
    return [];
  }
  var out = [];
  var gorulen = {};
  for (var i = 0; i < ham.length && out.length < VITRINKMP_KAMPANYA_MAX; i++) {
    var x = ham[i];
    if (!x || typeof x !== "object") {
      continue;
    }
    var id = String(x.id == null ? "" : x.id).replace(/^\s+|\s+$/g, "").toLowerCase();
    var tip = VITRINKMP_KAMPANYA_TIPLERI.indexOf(x.tip) !== -1 ? x.tip : "";
    var ad = vitrinKmpKampanyaMetin(x.ad, 60);
    if (!/^[a-z0-9_-]{1,40}$/.test(id) || !tip || !ad || gorulen[id] || x.aktif === false) {
      continue;
    }
    var bas = vitrinKmpKampanyaTarih(x.baslangic, false);
    var bit = vitrinKmpKampanyaTarih(x.bitis, true);
    if ((bas !== null && !isFinite(bas)) || (bit !== null && !isFinite(bit)) || (bas !== null && bit !== null && bit < bas)) {
      continue;
    }
    var k = { id: id, tip: tip, ad: ad };
    var ac = vitrinKmpKampanyaMetin(x.aciklama, 160);
    if (ac) {
      k.aciklama = ac;
    }
    if (x.baslangic) {
      k.baslangic = String(x.baslangic);
    }
    if (x.bitis) {
      k.bitis = String(x.bitis);
    }
    var urunler = [];
    if (Array.isArray(x.urunler)) {
      for (var u = 0; u < x.urunler.length && urunler.length < VITRINKMP_KAMPANYA_URUN_MAX; u++) {
        var uid = String(x.urunler[u] == null ? "" : x.urunler[u]).replace(/^\s+|\s+$/g, "");
        if (uid && uid.length <= 64 && urunler.indexOf(uid) === -1) {
          urunler.push(uid);
        }
      }
    }
    k.urunler = urunler;
    if (tip === "xaly") {
      var al = Number(x.al);
      var ode = Number(x.ode);
      if (!(Math.floor(al) === al && al >= 2 && al <= 20 && Math.floor(ode) === ode && ode >= 1 && ode < al)) {
        continue;
      }
      k.al = al;
      k.ode = ode;
    } else if (tip === "sepet") {
      var esik = vitrinKmpKampanyaPozitif(x.esik);
      var it = x.indirimTip === "tutar" ? "tutar" : (x.indirimTip === "yuzde" ? "yuzde" : "");
      var deger = vitrinKmpKampanyaPozitif(x.deger);
      if (!esik || !it || !deger || (it === "yuzde" && deger > 90)) {
        continue;
      }
      k.esik = esik;
      k.indirimTip = it;
      k.deger = deger;
      var mx = vitrinKmpKampanyaPozitif(x.maxIndirim);
      if (mx && it === "yuzde") {
        k.maxIndirim = mx;
      }
    } else {
      var h = x.hediye && typeof x.hediye === "object" ? x.hediye : null;
      var hid = h ? String(h.id == null ? "" : h.id).replace(/^\s+|\s+$/g, "") : "";
      var had = h ? vitrinKmpKampanyaMetin(h.ad, 80) : null;
      var hesik = Number(x.esik);
      hesik = isFinite(hesik) && hesik > 0 ? vitrinKmpYuvarla2(hesik) : 0;
      /* esik 0 + tum urunler = her sepete hediye — anlamsiz, atilir */
      if (!/^[a-zA-Z0-9_-]{1,64}$/.test(hid) || !had || (!hesik && !urunler.length)) {
        continue;
      }
      k.esik = hesik;
      k.hediye = { id: hid, ad: had };
      var himg = h.img != null ? String(h.img) : "";
      if (himg && himg.length <= 300 && himg.indexOf("<") === -1 && himg.indexOf('"') === -1 && !/^\s*javascript:/i.test(himg)) {
        k.hediye.img = himg;
      }
      var hdeg = vitrinKmpKampanyaPozitif(h.deger);
      if (hdeg) {
        k.hediye.deger = hdeg;
      }
    }
    gorulen[id] = true;
    out.push(k);
  }
  return out;
}

function vitrinKmpKampanyaGecerli(k, simdi) {
  var t = simdi == null ? Date.now() : Number(simdi);
  var bas = vitrinKmpKampanyaTarih(k.baslangic, false);
  var bit = vitrinKmpKampanyaTarih(k.bitis, true);
  return !(bas !== null && t < bas) && !(bit !== null && t > bit);
}


var vitrinKampanyaHam = [];
try {
  var vitrinKd = webmakerdata["magaza-kampanya"];
  if (vitrinKd && Array.isArray(vitrinKd.kampanyalar)) { vitrinKampanyaHam = vitrinKd.kampanyalar.slice(0, 20); }
} catch (vitrinKe) { vitrinKampanyaHam = []; }
var vitrinKampanyalar = vitrinKmpKampanyaNormal(vitrinKampanyaHam);
var vitrinKmpSimdi = Date.now();
var vitrinKmpSira = { xaly: 0, hediye: 1, sepet: 2 };
function vitrinKampanyaRozet(id) {
  var aday = null;
  for (var i = 0; i < vitrinKampanyalar.length; i++) {
    var k = vitrinKampanyalar[i];
    if (!k.urunler.length || k.urunler.indexOf(String(id)) === -1 || !vitrinKmpKampanyaGecerli(k, vitrinKmpSimdi)) { continue; }
    if (!aday || vitrinKmpSira[k.tip] < vitrinKmpSira[aday.tip]) { aday = k; }
  }
  if (!aday) { return ""; }
  var ad = vitrinKmpKampanyaDil(aday.ad, json.lang);
  var baslik = vitrinKmpKampanyaDil(aday.aciklama, json.lang) || ad;
  return '<span class="modulexBadge modulexBadgeKampanya" data-mx-kampanya-rozet="' + vitrinEsc(aday.id) + '" title="' + vitrinEsc(baslik) + '">' +
    '<span class="material-symbols-outlined" aria-hidden="true">local_offer</span>' + vitrinEsc(ad) + '</span>';
}

function vitrinTrue(v) { return v === true || String(v).toLowerCase() === "true"; }

/* Marka (parite #4, 24 Kas 2026): urunun `brand` alani (dize ya da dil nesnesi) kart kokune data-brand (slug) + data-brand-ad
   olarak yazilir — eticaret-marka-filtre / eticaret-kategori-filtre «marka» facet'i bunu okur. Marka yoksa nitelik basilmaz
   (markasiz temalarda cikti degismez). Slug: Turkce harfler sadelestirilir, harf/rakam disi «-» (eticaret-marka-* ile ayni kural). */
function vitrinMarkaSlug(ad) {
  return String(ad == null ? "" : ad).replace(/İ/g, "i").replace(/I/g, "i").toLowerCase()
    .replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u")
    .replace(/[âà]/g, "a").replace(/[îì]/g, "i").replace(/[ûù]/g, "u").replace(/[éè]/g, "e")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function vitrinMarkaAttrs(p) {
  var ad = vitrinLang(p.brand).trim();
  var slug = vitrinMarkaSlug(ad);
  return slug ? ' data-brand="' + vitrinEsc(slug) + '" data-brand-ad="' + vitrinEsc(ad) + '"' : "";
}

/* Favori kalbi (parite #33, 20 Kas 2026) — desing.favoriDugme true iken kart gorselinin ust kosesine basilir; varsayilan KAPALI
   (cikti degismez). Durum/tik ham mx-store.js (MxStore.favori, localStorage mxFavoriV1) belge temsilcisiyle yonetilir:
   dugme urun bilgisini kart kokundeki data-mx-* niteliklerinden okur, aria-pressed + etiketi MxStore yazar. Metin lang.json. */
var vitrinFav = vitrinTrue(vitrinDesing.favoriDugme);

var catOrder = [];
var catCount = {};
var visibleCount = 0;

for (var i = 0; i < products.length; i++) {
  var p = vitrinEnrich(products[i]);
  if (!p || (p.status === "stop" || p.status === "pause")) { continue; }
  var pName = vitrinLang(p.name);
  var pCat = p.category ? String(p.category) : "";
  var badges = p.badges || [];
  var hasSale = badges.indexOf("sale") > -1;
  var hasNew = badges.indexOf("new") > -1;
  var isSoldOut = p.stock_status === "out_of_stock";
  var priceNum = Number(p.price);
  var hasPrice = isFinite(priceNum) && priceNum > 0;
  var oldPriceNum = Number(p.oldPrice);
  var hasOldPrice = hasPrice && isFinite(oldPriceNum) && oldPriceNum > priceNum;
  var pImg = vitrinImage(p);
  var pUrl = vitrinUrl(p);
  var pDesc = vitrinSnippet(p.description);
  var pNameAttr = vitrinEsc(pName);
  var pKademe = hasPrice ? vitrinKademe(p.adetIndirim) : [];

  if (pCat) {
    if (!catCount[pCat]) { catCount[pCat] = 0; catOrder.push(pCat); }
    catCount[pCat]++;
  }
  visibleCount++;

  /* data-mx-*: sepet-widget koprusu urun bilgisini DOM'dan okur (kart koku + buton) */
  var mxAttrs = ' data-mx-id="' + vitrinEsc(p.id) + '"' +
    ' data-mx-name="' + pNameAttr + '"' +
    ' data-mx-price="' + (hasPrice ? priceNum : 0) + '"' +
    ' data-mx-img="' + vitrinEsc(pImg) + '"' +
    ' data-mx-url="' + vitrinEsc(pUrl) + '"';

  /* data-mx-stok yalniz kart kokunde (favori/karsilastir kaydi icin; sepet koprusu okumaz) */
  var mxStok = isSoldOut ? "yok" : (p.stock_status === "in_stock" ? "var" : "");
  backhtml += '<div class="modulexCard' + (isSoldOut ? ' modulexCardSoldout' : '') + '"' +
    ' data-category="' + vitrinEsc(pCat) + '"' +
    ' data-stock="' + vitrinEsc(p.stock_status || "") + '"' +
    ' data-price="' + (hasPrice ? priceNum : 0) + '"' + vitrinRankAttrs(p, hasNew) + vitrinMarkaAttrs(p) + mxAttrs +
    (mxStok ? ' data-mx-stok="' + mxStok + '"' : '') +
    (pKademe.length ? ' data-mx-kademe="' + vitrinEsc(JSON.stringify(pKademe)) + '"' : '') + '>';
  backhtml += '<div class="modulexCardImage">';
  if (pImg) {
    backhtml += '<img src="' + vitrinEsc(pImg) + '" alt="' + pNameAttr + '" loading="lazy" />';
  } else {
    backhtml += '<div class="modulexCardNoImage"><span class="material-symbols-outlined">restaurant</span></div>';
  }
  backhtml += '<div class="modulexBadges">';
  if (hasNew) { backhtml += '<span class="modulexBadge modulexBadgeNew">{{newText}}</span>'; }
  if (hasSale && hasOldPrice) { backhtml += '<span class="modulexBadge modulexBadgeSale">{{saleText}}</span>'; }
  if (pKademe.length && !isSoldOut) { backhtml += vitrinKademeRozet(pKademe); }
  if (!isSoldOut) { backhtml += vitrinKampanyaRozet(p.id); }
  backhtml += '</div>';
  if (isSoldOut) { backhtml += '<div class="modulexSoldout">{{soldOutText}}</div>'; }
  if (vitrinFav) {
    backhtml += '<button type="button" class="modulexFav" data-mx-favori-dugme aria-pressed="false"' +
      ' data-mx-etiket-ekle="@wishlist-add@: ' + pNameAttr + '" data-mx-etiket-cikar="@wishlist-remove@: ' + pNameAttr + '"' +
      ' aria-label="@wishlist-add@: ' + pNameAttr + '" title="@wishlist-add@">' +
      '<span class="material-symbols-outlined" aria-hidden="true">favorite</span></button>';
  }
  backhtml += '</div>';
  backhtml += '<div class="modulexCardInfo">';
  if (pCat) { backhtml += '<span class="modulexCardCat">' + vitrinEsc(vitrinCatLabel(pCat)) + '</span>'; }
  /* Ad linki ::after ile kartin tamamina yayilir — tam kart tiklanabilir */
  backhtml += '<a href="' + vitrinEsc(pUrl) + '" class="modulexCardName">' + vitrinEsc(pName) + '</a>';
  if (pDesc) { backhtml += '<p class="modulexCardDesc">' + vitrinEsc(pDesc) + '</p>'; }
  backhtml += '<div class="modulexCardBottom">';
  if (hasPrice) {
    backhtml += '<div class="modulexCardPrice">';
    if (hasOldPrice) { backhtml += '<span class="modulexOldPrice">' + vitrinMoney(oldPriceNum) + ' {{currency}}</span>'; }
    backhtml += '<span class="modulexPrice">' + vitrinMoney(priceNum) + ' {{currency}}</span>';
    backhtml += '</div>';
  }
  var disabledAttr = isSoldOut ? ' disabled aria-disabled="true"' : '';
  backhtml += '<button type="button" class="modulexAddCart" onclick="modulexAddCart(this, event)"' +
    disabledAttr + mxAttrs + ' aria-label="{{addToCart}}: ' + pNameAttr + '">';
  backhtml += '<span class="material-symbols-outlined" aria-hidden="true">add_shopping_cart</span>';
  backhtml += '<span>' + (isSoldOut ? '{{soldOutText}}' : '{{addToCart}}') + '</span>';
  backhtml += '</button>';
  backhtml += '</div>';
  backhtml += '</div></div>';
}

var vitrinEnh = vitrinTrue(vitrinDesing.search) || vitrinTrue(vitrinDesing.sort);
/* Kategori cipleri: showFilter false degilse ve en az 2 kategori varsa */
var showFilter = !(vitrinDesing.showFilter === false || String(vitrinDesing.showFilter).toLowerCase() === "false");
if (showFilter && catOrder.length > 1) {
  var chipClick = vitrinEnh ? "" : ' onclick="modulexFilter(this)"';
  chipsHtml += '<div class="modulexChips" role="group" aria-label="{{allText}}">';
  chipsHtml += '<button type="button" class="modulexChip modulexChipActive" data-cat="all" aria-pressed="true"' + chipClick + '>' +
    '{{allText}}<span class="modulexChipCount">' + visibleCount + '</span></button>';
  for (var ci2 = 0; ci2 < catOrder.length; ci2++) {
    var slug = catOrder[ci2];
    chipsHtml += '<button type="button" class="modulexChip" data-cat="' + vitrinEsc(slug) + '" aria-pressed="false"' + chipClick + '>' +
      vitrinEsc(vitrinCatLabel(slug)) + '<span class="modulexChipCount">' + catCount[slug] + '</span></button>';
  }
  chipsHtml += '</div>';
}

html = html.replace(/\{\{chips\}\}/g, function () { return chipsHtml; });
html = html.replace(/\{\{count\}\}/g, function () { return String(visibleCount); });
html = html.replace(/\{\{html\}\}/g, function () { return backhtml; });


/* ---- Opt-in arama + siralama (desing.search / desing.sort; varsayilan KAPALI → cikti degismez) ----
   Arac cubugu + bos durum yer tutucularini doldurur; suzme/siralama istemcide ham mx-filtre.js ile yapilir. */
var vtToolbar = "";
var vtEmpty = "";
var vtRoot = "";
if (vitrinEnh) {
  vtRoot = ' id="modulex-vt-{{id}}" data-vt-enh="1"';
  vtToolbar = '<div class="modulexTools">';
  if (vitrinTrue(vitrinDesing.search)) {
    vtToolbar += '<label class="modulexSearch"><span class="modulexVh">{{searchLabel}}</span>' +
      '<span class="material-symbols-outlined" aria-hidden="true">search</span>' +
      '<input type="search" data-vt-q placeholder="{{searchPlaceholder}}" autocomplete="off" /></label>';
  }
  if (vitrinTrue(vitrinDesing.sort)) {
    vtToolbar += '<label class="modulexSortBox"><span class="modulexSortLabel">{{sortLabel}}</span>' +
      '<select class="modulexSortSel" data-vt-sort>' +
      '<option value="">{{sortDefault}}</option><option value="priceAsc">{{sortPriceAsc}}</option>' +
      '<option value="priceDesc">{{sortPriceDesc}}</option><option value="new">{{sortNew}}</option></select></label>';
  }
  vtToolbar += "</div>";
  vtEmpty = '<div class="modulexEmpty" data-vt-empty role="status" hidden><p>{{noResult}}</p>' +
    '<button type="button" class="modulexChip" data-vt-reset>{{clearSearch}}</button></div>';
}
html = html.replace(/\{\{vtRoot\}\}/g, function () { return vtRoot; });
var vtKampanya = ' data-mx-kampanyalar="' + vitrinEsc(JSON.stringify(vitrinKampanyaHam)) + '"';
html = html.replace(/\{\{vtKampanya\}\}/g, function () { return vtKampanya; });
html = html.replace(/\{\{vtToolbar\}\}/g, function () { return vtToolbar; });
html = html.replace(/\{\{vtEmpty\}\}/g, function () { return vtEmpty; });
