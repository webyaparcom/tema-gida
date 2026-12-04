/* eticaret-urun-detay — sayfa (page) baglamindan gercek urun detayi uretir.
   Veri kaynagi: page/{id}/index.json alanlari (price, oldPrice, image, stock_status,
   badges, text, slider) + iliskili urunler icin webmakerdata.products. */

function mxDetLang(val, lang) {
  if (val == null) {
    return "";
  }
  if (typeof val === "object") {
    return val[lang] || val.tr || "";
  }
  return String(val);
}

function mxDetDesing(key) {
  var v = json.desing ? json.desing[key] : null;
  return mxDetLang(v, json.lang);
}

var mxDetCurrency = (json.desing && json.desing.currency) ? String(json.desing.currency) : "\u20BA";

function mxDetMoney(value) {
  var n = Number(value) || 0;
  return n.toFixed(2).replace(".", ",") + " " + mxDetCurrency;
}

var mxDetName = mxDetLang(page.name, json.lang);
/* text yoksa kısa açıklama (2 Kas 2026, antepinici: ürün verisi description taşır, sayfa «açıklama yok» diyordu) */
var mxDetText = mxDetLang(page.text, json.lang);
if (!mxDetText && mxDetLang(page.description, json.lang)) {
  mxDetText = "<p>" + mxDetEsc(mxDetLang(page.description, json.lang)) + "</p>";
}
var mxDetPrice = Number(page.price) || 0;
var mxDetOldPrice = Number(page.oldPrice) || 0;
var mxDetHasOld = mxDetOldPrice > mxDetPrice && mxDetPrice > 0;
var mxDetSoldOut = page.stock_status === "out_of_stock";

function mxDetIsPlaceholder(file) {
  if (file == null || file === undefined) {
    return true;
  }
  var f = String(file).replace(/^\s+|\s+$/g, "");
  return (
    f === "" ||
    f === "placeholder" ||
    f === "placeholder.webp" ||
    f === "1.webp" ||
    f === "-" ||
    f === "null" ||
    f === "undefined"
  );
}

/* Gorsel yolu (eticaret-urun-vitrin vitrinImage ile ayni): mutlak aynen; "img/x.webp" -> "/img/x.webp"; "x.webp" -> "/page/<id>/x.webp" */
function mxDetImgYol(pg, file) {
  var f = String(file).replace(/^\s+|\s+$/g, "");
  if (/^(https?:)?\/\//i.test(f) || f.charAt(0) === "/") {
    return f;
  }
  return f.indexOf("/") > -1 ? "/" + f : "/page/" + pg.id + "/" + f;
}

/* Galeri kaynak sirasi: page.imgs (kok) > page.img > page.slider (/slider/) — Paket 372 */
function mxDetCollectGalleryItems(pg) {
  var items = [];
  var seenRoot = {};
  var seenSlider = {};
  var cover = pg.img ? String(pg.img).replace(/^\s+|\s+$/g, "") : "";
  var hasCover = !mxDetIsPlaceholder(cover);

  function mxDetPushRoot(file) {
    if (typeof file !== "string") {
      return;
    }
    var f = String(file).replace(/^\s+|\s+$/g, "");
    if (mxDetIsPlaceholder(f) || seenRoot[f]) {
      return;
    }
    seenRoot[f] = true;
    items.push({ src: mxDetImgYol(pg, f), file: f });
  }

  function mxDetPushSliderEntry(gItem) {
    var gFile = gItem && gItem.img ? gItem.img : gItem;
    if (!gFile || typeof gFile !== "string") {
      return;
    }
    if (gFile.indexOf("/") === 0) {
      items.push({ src: gFile, file: gFile });
      return;
    }
    var f = String(gFile).replace(/^\s+|\s+$/g, "");
    if (mxDetIsPlaceholder(f) || seenSlider[f]) {
      return;
    }
    seenSlider[f] = true;
    items.push({ src: "/page/" + pg.id + "/slider/" + f, file: f });
  }

  if (Array.isArray(pg.imgs) && pg.imgs.length > 0) {
    if (hasCover) {
      mxDetPushRoot(cover);
    }
    var mxDetGi;
    for (mxDetGi = 0; mxDetGi < pg.imgs.length; mxDetGi++) {
      mxDetPushRoot(pg.imgs[mxDetGi]);
    }
    return items;
  }

  if (hasCover) {
    mxDetPushRoot(cover);
    return items;
  }

  if (Array.isArray(pg.slider) && pg.slider.length > 0) {
    var mxDetSi;
    for (mxDetSi = 0; mxDetSi < pg.slider.length; mxDetSi++) {
      mxDetPushSliderEntry(pg.slider[mxDetSi]);
    }
  }

  return items;
}

var mxDetGalleryItems = mxDetCollectGalleryItems(page);

/* Ana gorsel: mutlak image alani > galeri ilk > bos */
var mxDetImg = "";
if (page.image) {
  mxDetImg = String(page.image);
} else if (mxDetGalleryItems.length > 0) {
  mxDetImg = mxDetGalleryItems[0].src;
} else if (page.img) {
  mxDetImg = mxDetImgYol(page, page.img);
}

/* Galeri thumb'lari */
var mxDetThumbs = "";
if (mxDetGalleryItems.length > 0) {
  for (var gi = 0; gi < mxDetGalleryItems.length; gi++) {
    var gSrc = mxDetGalleryItems[gi].src;
    mxDetThumbs +=
      '<img src="' +
      gSrc +
      '" alt="' +
      mxDetName +
      '" loading="lazy"' +
      " onclick=\"selectThumb('" +
      gSrc +
      "', this)\"" +
      (gi === 0 ? ' class="modulexThumbActive"' : "") +
      " />";
  }
}

/* Fiyat blogu */
var mxDetPriceHtml = "";
if (mxDetHasOld) {
  mxDetPriceHtml += '<span class="modulexOldPrice">' + mxDetMoney(mxDetOldPrice) + "</span>";
  var mxDetDiscount = Math.round(((mxDetOldPrice - mxDetPrice) / mxDetOldPrice) * 100);
  mxDetPriceHtml += '<span class="modulexDiscountBadge">%' + mxDetDiscount + " " + mxDetDesing("discount") + "</span>";
}
mxDetPriceHtml += '<span class="modulexPrice">' + mxDetMoney(mxDetPrice) + "</span>";

/* Stok durumu */
var mxDetStockClass = mxDetSoldOut ? "modulexOutOfStock" : "modulexInStock";
var mxDetStockIcon = mxDetSoldOut ? "cancel" : "check_circle";
var mxDetStockText = mxDetSoldOut ? mxDetDesing("outOfStock") : mxDetDesing("inStock");

/* Ozellikler: page.desc key/value; etiketler kategori dosyasinin desc tanimindan */
var mxDetSpecs = "";
var mxDetDescLabels = {};
var mxDetCatKey = page.categorypage || "products";
if (webmakerdata[mxDetCatKey] && Array.isArray(webmakerdata[mxDetCatKey].desc)) {
  for (var dl = 0; dl < webmakerdata[mxDetCatKey].desc.length; dl++) {
    var dRow = webmakerdata[mxDetCatKey].desc[dl];
    if (dRow && dRow.path) {
      mxDetDescLabels[dRow.path] = mxDetLang(dRow.name, json.lang) || dRow.path;
    }
  }
}
if (page.desc && typeof page.desc === "object") {
  var mxDetSpecRows = "";
  for (var dk in page.desc) {
    var dVal = page.desc[dk];
    if (dVal == null || dVal === "") {
      continue;
    }
    mxDetSpecRows +=
      "<tr><th>" + (mxDetDescLabels[dk] || dk) + "</th><td>" + mxDetLang(dVal, json.lang) + "</td></tr>";
  }
  if (mxDetSpecRows) {
    mxDetSpecs = '<table class="modulexSpecTable"><tbody>' + mxDetSpecRows + "</tbody></table>";
  }
}
if (!mxDetSpecs) {
  mxDetSpecs = '<p class="modulexEmptyNote">' + mxDetDesing("noSpecs") + "</p>";
}

/* Degerlendirmeler: veri kaynagi yok — bos durum metni */
var mxDetReviews = '<p class="modulexEmptyNote">' + mxDetDesing("noReviews") + "</p>";
var mxDetStars = "";
var mxDetReviewCount = 0;

/* Iliskili urunler: ayni kategori, kendisi haric */
var mxDetRelated = "";
var mxDetRelatedMax = (json.desing && Number(json.desing.relatedCount)) || 4;
if (webmakerdata.products && Array.isArray(webmakerdata.products.data)) {
  var mxDetAll = webmakerdata.products.data;
  var mxDetPicked = 0;
  for (var ri = 0; ri < mxDetAll.length && mxDetPicked < mxDetRelatedMax; ri++) {
    var rp = mxDetAll[ri];
    if (!rp || rp.id === page.id || rp.status !== "play") {
      continue;
    }
    if (page.category && rp.category && rp.category !== page.category) {
      continue;
    }
    var rpName = mxDetLang(rp.name, json.lang);
    var rpUrl = rp.url || wxLangInternalHref(rp.pathnext || rp.path || "");
    var rpImg = rp.image || (mxDetIsPlaceholder(rp.img) ? "" : mxDetImgYol(rp, rp.img));
    mxDetRelated +=
      '<a class="modulexRelatedCard" href="' + rpUrl + '">' +
      (rpImg ? '<img src="' + rpImg + '" alt="' + rpName + '" loading="lazy" />' : "") +
      '<div class="modulexRelatedCardBody">' +
      "<h4>" + rpName + "</h4>" +
      (rp.price != null ? '<div class="modulexRelatedCardPrice"><span class="modulexPrice">' + mxDetMoney(rp.price) + "</span></div>" : "") +
      "</div>" +
      "</a>";
    mxDetPicked++;
  }
}
if (!mxDetRelated) {
  mxDetRelated = '<p class="modulexEmptyNote">' + mxDetDesing("noRelated") + "</p>";
}

/* Sepet butonu: data-mx-* nitelikleri sepet-widget koprusu icin */
var mxDetCartAttrs =
  ' data-mx-id="' + page.id + '"' +
  ' data-mx-name="' + mxDetName.replace(/"/g, "&quot;") + '"' +
  ' data-mx-price="' + mxDetPrice + '"' +
  ' data-mx-img="' + mxDetImg + '"' +
  ' data-mx-url="' + (page.url || "") + '"';

/* Favori + karsilastir (parite #33/#34, 20 Kas 2026) — desing.favoriDugme / desing.karsilastirDugme true iken sepet dugmesinin
   altina basilir; varsayilan KAPALI (cikti degismez). Durum ve tik ham mx-store.js (MxStore.favori / .karsilastir, localStorage)
   belge temsilcisiyle yonetilir; metinler lang.json (@wishlist-*@ · @compare-*@). Sepet koprusundeki data-mx-url bos olabilir
   (page.url yoksa) — favori/karsilastir kaydi icin urun adresi dil onekli ic yoldan cozulur. Karsilastirma sayfasi baglantisi
   desing.karsilastirUrl (slug, ornek "karsilastir"); bos ise baglanti basilmaz. */
function mxDetTrue(v) {
  return v === true || String(v).toLowerCase() === "true";
}
var mxDetFavOn = mxDetTrue(json.desing && json.desing.favoriDugme);
var mxDetKarsOn = mxDetTrue(json.desing && json.desing.karsilastirDugme);
/* Fiyat alarmi (E-V03, 3 Ara 2026) — desing.fiyatAlarmDugme true iken (varsayilan KAPALI, cikti degismez) ve urunun fiyati
   + gecerli kimligi varsa «Fiyati dusunce haber ver» dugmesi basilir. Tik: acik ticari ileti onayi (checkbox) isaretlenmeden
   istek gitmez; sonra MxStore.api POST /api/public/uye/alarm {urunId, tur:"fiyat", ticariIzin:true, onayMetni} (uye oturumu;
   Worker src/uyeFazV.js). API yoksa (mx-api-base=none) dugme gizlenir. Kurulan alarmlar: body/uye-fiyat-alarm. Metinler
   lang.json (@price-alert-*@). Istemci betigi index.html'de (fiyat-alarm IIFE). */
var mxDetFiyatAlarmOn = mxDetTrue(json.desing && json.desing.fiyatAlarmDugme) && mxDetPrice > 0 && /^[a-zA-Z0-9_-]{1,64}$/.test(String(page.id == null ? "" : page.id));
var mxDetAksiyon = "";
if (mxDetFavOn || mxDetKarsOn || mxDetFiyatAlarmOn) {
  var mxDetUrunUrl = String(page.url || "").replace(/^\s+|\s+$/g, "");
  if (!(mxDetUrunUrl.charAt(0) === "/" || /^https?:\/\//i.test(mxDetUrunUrl))) {
    mxDetUrunUrl = typeof wxLangInternalHref === "function" ? wxLangInternalHref(page.pathnext || page.path || "") : "";
  }
  var mxDetAdAttr = mxDetEsc(mxDetName);
  var mxDetUrunAttrs =
    ' data-mx-id="' + mxDetEsc(page.id) + '"' +
    ' data-mx-name="' + mxDetAdAttr + '"' +
    ' data-mx-price="' + mxDetPrice + '"' +
    ' data-mx-img="' + mxDetEsc(mxDetImg) + '"' +
    ' data-mx-url="' + mxDetEsc(mxDetUrunUrl) + '"' +
    ' data-mx-stok="' + (mxDetSoldOut ? "yok" : "var") + '"';
  mxDetAksiyon += '<div class="modulexAksiyon">';
  if (mxDetFavOn) {
    mxDetAksiyon +=
      '<button type="button" class="modulexAksBtn modulexAksFav" data-mx-favori-dugme aria-pressed="false"' + mxDetUrunAttrs +
      ' data-mx-etiket-ekle="@wishlist-add@" data-mx-etiket-cikar="@wishlist-remove@">' +
      '<span class="material-symbols-outlined" aria-hidden="true">favorite</span>' +
      '<span class="modulexAksEkle">@wishlist-add@</span><span class="modulexAksCikar">@wishlist-remove@</span></button>';
  }
  if (mxDetKarsOn) {
    mxDetAksiyon +=
      '<button type="button" class="modulexAksBtn modulexAksKars" data-mx-karsilastir-dugme aria-pressed="false"' + mxDetUrunAttrs +
      ' data-mx-etiket-ekle="@compare-add@" data-mx-etiket-cikar="@compare-remove@" data-mx-etiket-dolu="@compare-full@">' +
      '<span class="material-symbols-outlined" aria-hidden="true">compare_arrows</span>' +
      '<span class="modulexAksEkle">@compare-add@</span><span class="modulexAksCikar">@compare-remove@</span></button>';
    var mxDetKarsSlug = String((json.desing && json.desing.karsilastirUrl) || "").replace(/^\/+|\/+$/g, "");
    if (mxDetKarsSlug && /^[a-zA-Z0-9_\/-]+$/.test(mxDetKarsSlug) && typeof wxLangInternalHref === "function") {
      mxDetAksiyon +=
        '<a class="modulexAksLink" href="' + mxDetEsc(wxLangInternalHref(mxDetKarsSlug)) + '">' +
        '@compare-view@ <span class="modulexAksSayi" data-mx-karsilastir-sayi data-mx-bos="1">0</span></a>';
    }
  }
  if (mxDetFiyatAlarmOn) {
    var mxDetAlarmId = String(page.id);
    mxDetAksiyon +=
      '<button type="button" class="modulexAksBtn modulexAksAlarm" data-mx-fiyat-alarm-dugme aria-pressed="false"' +
      ' data-mx-alarm-urun="' + mxDetAlarmId + '"' +
      ' data-mx-etiket-onay="@price-alert-consent-required@" data-mx-etiket-tamam="@price-alert-done@"' +
      ' data-mx-etiket-giris="@price-alert-login@" data-mx-etiket-hata="@price-alert-error@">' +
      '<span class="material-symbols-outlined" aria-hidden="true">notifications</span><span>@price-alert-add@</span></button>' +
      '<label class="modulexAksOnay" data-mx-fiyat-alarm-onay="' + mxDetAlarmId + '" hidden>' +
      '<input type="checkbox"> <span>@price-alert-consent@</span></label>' +
      '<p class="modulexAksMesaj" data-mx-fiyat-alarm-mesaj="' + mxDetAlarmId + '" role="status" aria-live="polite"></p>';
  }
  if (mxDetFavOn || mxDetKarsOn) {
    mxDetAksiyon += '<p class="modulexAksMesaj" data-mx-karsilastir-mesaj role="status" aria-live="polite"></p>';
  }
  mxDetAksiyon += '</div>';
}
html = html.replace(/\{\{detAksiyon\}\}/g, function () { return mxDetAksiyon; });

html = html.replace(/\{\{name\}\}/g, mxDetName);
/* E1: breadcrumb kategori ADI — page.category kategori kimligi (ya da eski projede path); category.json'dan
   cozulur. Ozellik etiketleri (mxDetDescLabels) kategori adi DEGILDIR. Cozulemeyen kimlik ham basilmaz. */
function mxDetEsc(v) {
  return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
var mxDetCatName = "";
var mxDetCatHref = "";
var mxDetCats = webmakerdata.category && Array.isArray(webmakerdata.category.data) ? webmakerdata.category.data : null;
if (page.category && mxDetCats) {
  for (var mci = 0; mci < mxDetCats.length; mci++) {
    var mxDetC = mxDetCats[mci];
    if (mxDetC && (String(mxDetC.id) === String(page.category) || String(mxDetC.path) === String(page.category))) {
      mxDetCatName = mxDetLang(mxDetC.name, json.lang) || String(mxDetC.path || "");
      mxDetCatHref = mxDetC.path ? wxLangInternalHref(mxDetC.path) : "";
      break;
    }
  }
} else if (page.category) {
  /* kategori listesi yok (eski proje): deger slug kabul edilir */
  mxDetCatName = String(page.category);
}
if (!mxDetCatName) {
  html = html.replace(/<a href="\{\{categoryHref\}\}">\{\{category\}\}<\/a>\s*<span class="material-symbols-outlined">chevron_right<\/span>\s*/, "");
}
html = html.replace(/\{\{categoryHref\}\}/g, mxDetEsc(mxDetCatHref || "#"));
html = html.replace(/\{\{category\}\}/g, mxDetEsc(mxDetCatName));
html = html.replace(/\{\{img\}\}/g, mxDetImg);
html = html.replace(/\{\{galleryThumbs\}\}/g, mxDetThumbs);
html = html.replace(/\{\{ratingStars\}\}/g, mxDetStars);
html = html.replace(/\{\{reviewCount\}\}/g, String(mxDetReviewCount));
html = html.replace(/\{\{priceHtml\}\}/g, mxDetPriceHtml);
html = html.replace(/\{\{stockClass\}\}/g, mxDetStockClass);
html = html.replace(/\{\{stockIcon\}\}/g, mxDetStockIcon);
html = html.replace(/\{\{stockText\}\}/g, mxDetStockText);
html = html.replace(/\{\{cartDisabled\}\}/g, (mxDetSoldOut ? "disabled" : "") + mxDetCartAttrs);
html = html.replace(/\{\{mxProductId\}\}/g, String(page.id));
html = html.replace(/\{\{description\}\}/g, mxDetText || '<p class="modulexEmptyNote">' + mxDetDesing("noDescription") + "</p>");
html = html.replace(/\{\{specifications\}\}/g, mxDetSpecs);
html = html.replace(/\{\{reviewsHtml\}\}/g, mxDetReviews);
html = html.replace(/\{\{relatedHtml\}\}/g, mxDetRelated);
