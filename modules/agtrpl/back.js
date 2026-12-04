/* eticaret-marka-sayfa v1.0.0 (24 Kas 2026, parite #4 — OpenCart product/manufacturer.info karsiligi).
   Marka secimi: desing.marka (slug ya da ad) > page.path > page.id → slug. Tek modul ornegi birden cok marka sayfasinda
   kullanilabilir (her sayfa kendi yolundan markasini bulur; kayit: data.markalar[{ slug, ad, logo, aciklama }]).
   Urunler: webmakerdata.products.data (status play) — satirda eksik alanlar page/<id>/index.json detayindan tamamlanir
   (eticaret-urun-vitrin ile ayni koruma); markasi bu slug olanlar listelenir. Kart: vitrin sozlesmesi (data-mx-* sepet koprusu,
   data-category/stock/price/brand). SEO: Brand + ItemList JSON-LD (mutlak URL setting.domain'den; yoksa goreli). */
var msD = json.desing || {};

function msEsc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function msLang(v) {
  if (v == null) { return ""; }
  if (typeof v !== "object") { return String(v); }
  if (v[json.lang] != null && v[json.lang] !== "") { return String(v[json.lang]); }
  if (v.tr != null && v.tr !== "") { return String(v.tr); }
  if (v.en != null && v.en !== "") { return String(v.en); }
  for (var msK in v) { if (Object.prototype.hasOwnProperty.call(v, msK) && v[msK]) { return String(v[msK]); } }
  return "";
}
/* Slug kurali eticaret-urun-vitrin (data-brand) ve eticaret-marka-filtre ile AYNI */
function msSlug(ad) {
  return String(ad == null ? "" : ad).replace(/İ/g, "i").replace(/I/g, "i").toLowerCase()
    .replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u")
    .replace(/[âà]/g, "a").replace(/[îì]/g, "i").replace(/[ûù]/g, "u").replace(/[éè]/g, "e")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function msEnrich(p) {
  if (!p || !p.id) { return p; }
  var eksik = p.price == null || p.brand == null || p.image == null;
  if (!eksik) { return p; }
  try {
    var dp = "/public/data/proje/" + projePath + "/web/page/" + p.id + "/index.json";
    if (fsSync.existsSync(dp)) {
      var d = JSON.parse(fsSync.readFileSync(dp, "utf8"));
      if (d && d.path && p.path && String(d.path) !== String(p.path)) { return p; }
      var o = {};
      var k;
      for (k in p) { o[k] = p[k]; }
      var alan = ["price", "oldPrice", "image", "img", "stock_status", "badges", "url", "description", "brand"];
      for (var ai = 0; ai < alan.length; ai++) {
        if (o[alan[ai]] == null && d[alan[ai]] != null) { o[alan[ai]] = d[alan[ai]]; }
      }
      return o;
    }
  } catch (msErr) {}
  return p;
}
function msMoney(value) {
  var n = Number(value) || 0;
  var parts = n.toFixed(2).split(".");
  var intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return parts[1] === "00" ? intPart : intPart + "," + parts[1];
}
function msImage(p) {
  if (p.image) { return String(p.image); }
  if (!p.img) { return ""; }
  var raw = String(p.img).trim();
  if (!raw) { return ""; }
  if (/^(https?:)?\/\//i.test(raw) || raw.charAt(0) === "/") { return raw; }
  if (raw.indexOf("/") > -1) { return "/" + raw; }
  return "/page/" + p.id + "/" + raw;
}
function msUrl(p) {
  var u = p.url ? String(p.url).trim() : "";
  if (u && !/\.(webp|jpe?g|png|gif|svg|avif)(\?.*)?$/i.test(u)) { return u; }
  return wxLangInternalHref(p.pathnext || p.path || "");
}
var msDescMax = parseInt(msD.descLength, 10);
if (!isFinite(msDescMax) || msDescMax < 20) { msDescMax = 110; }
function msSnippet(v) {
  var s = msLang(v).replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  if (s.length > msDescMax) { s = s.slice(0, msDescMax - 1).replace(/\s+\S*$/, "") + "…"; }
  return s;
}
function msCatLabel(slug) {
  try {
    var cats = webmakerdata.category && webmakerdata.category.data;
    if (cats && cats.length) {
      for (var ci = 0; ci < cats.length; ci++) {
        if (cats[ci] && (cats[ci].path === slug || cats[ci].id === slug)) {
          var nm = msLang(cats[ci].name);
          if (nm) { return nm; }
        }
      }
    }
  } catch (catErr) {}
  var s = String(slug);
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function msSayfaVar(slug) {
  var kaynak = ["page", "category"];
  for (var ki = 0; ki < kaynak.length; ki++) {
    var col = webmakerdata[kaynak[ki]];
    var rows = col && Array.isArray(col.data) ? col.data : [];
    for (var ri = 0; ri < rows.length; ri++) {
      if (rows[ri] && rows[ri].status !== "stop" && rows[ri].status !== "pause" && String(rows[ri].path || "") === slug) { return true; }
    }
  }
  return false;
}

/* ---- marka secimi ---- */
var msPage = (typeof page !== "undefined" && page) ? page : {};
var msHedef = msSlug(msLang(msD.marka)) || msSlug(msPage.path) || msSlug(msPage.id);
var msKayit = null;
var msKayitlar = (json.data && Array.isArray(json.data.markalar)) ? json.data.markalar : [];
for (var kr = 0; kr < msKayitlar.length; kr++) {
  var kk = msKayitlar[kr] || {};
  if ((kk.slug && msSlug(kk.slug) === msHedef) || msSlug(msLang(kk.ad)) === msHedef) { msKayit = kk; break; }
}

/* ---- katalog: markalar + bu markanin urunleri ---- */
var msUrunler = [];
var msDigerSira = [];
var msDiger = {};
var msMarkaAd = "";
var msKatalog = webmakerdata.products && Array.isArray(webmakerdata.products.data) ? webmakerdata.products.data : [];
for (var pi = 0; pi < msKatalog.length; pi++) {
  var p0 = msKatalog[pi];
  if (!p0 || (p0.status === "stop" || p0.status === "pause")) { continue; }
  var p = msEnrich(p0);
  var bAd = msLang(p.brand).trim();
  var bSlug = msSlug(bAd);
  if (!bSlug) { continue; }
  if (bSlug === msHedef) {
    msUrunler.push(p);
    if (!msMarkaAd) { msMarkaAd = bAd; }
  } else if (!msDiger[bSlug]) {
    msDiger[bSlug] = bAd;
    msDigerSira.push(bSlug);
  }
}
if (msKayit && msLang(msKayit.ad)) { msMarkaAd = msLang(msKayit.ad); }
if (!msMarkaAd) { msMarkaAd = msHedef ? msHedef.charAt(0).toUpperCase() + msHedef.slice(1) : ""; }

/* ---- kartlar ---- */
var msCards = "";
for (var ui = 0; ui < msUrunler.length; ui++) {
  var u = msUrunler[ui];
  var uName = msLang(u.name);
  var uAttr = msEsc(uName);
  var badges = u.badges || [];
  var soldOut = u.stock_status === "out_of_stock";
  var priceNum = Number(u.price);
  var hasPrice = isFinite(priceNum) && priceNum > 0;
  var oldNum = Number(u.oldPrice);
  var hasOld = hasPrice && isFinite(oldNum) && oldNum > priceNum;
  var uImg = msImage(u);
  var uUrl = msUrl(u);
  var uDesc = msSnippet(u.description);
  var uCat = u.category ? String(u.category) : "";
  var mx = ' data-mx-id="' + msEsc(u.id) + '" data-mx-name="' + uAttr + '" data-mx-price="' + (hasPrice ? priceNum : 0) + '"' +
    ' data-mx-img="' + msEsc(uImg) + '" data-mx-url="' + msEsc(uUrl) + '"';
  msCards += '<article class="modulexCard' + (soldOut ? " modulexCardSoldout" : "") + '" data-category="' + msEsc(uCat) + '"' +
    ' data-stock="' + msEsc(u.stock_status || "") + '" data-price="' + (hasPrice ? priceNum : 0) + '"' +
    ' data-brand="' + msEsc(msHedef) + '" data-brand-ad="' + msEsc(msMarkaAd) + '"' + mx + '>';
  msCards += '<div class="modulexCardImage">';
  if (uImg) { msCards += '<img src="' + msEsc(uImg) + '" alt="' + uAttr + '" loading="lazy" />'; }
  else { msCards += '<div class="modulexCardNoImage"><span class="material-symbols-outlined" aria-hidden="true">inventory_2</span></div>'; }
  msCards += '<div class="modulexBadges">';
  if (badges.indexOf("new") > -1) { msCards += '<span class="modulexBadge modulexBadgeNew">{{newText}}</span>'; }
  if (badges.indexOf("sale") > -1 && hasOld) { msCards += '<span class="modulexBadge modulexBadgeSale">{{saleText}}</span>'; }
  msCards += '</div>';
  if (soldOut) { msCards += '<div class="modulexSoldout">{{soldOutText}}</div>'; }
  msCards += '</div><div class="modulexCardInfo">';
  if (uCat) { msCards += '<span class="modulexCardCat">' + msEsc(msCatLabel(uCat)) + '</span>'; }
  msCards += '<a href="' + msEsc(uUrl) + '" class="modulexCardName">' + msEsc(uName) + '</a>';
  if (uDesc) { msCards += '<p class="modulexCardDesc">' + msEsc(uDesc) + '</p>'; }
  msCards += '<div class="modulexCardBottom">';
  if (hasPrice) {
    msCards += '<div class="modulexCardPrice">';
    if (hasOld) { msCards += '<span class="modulexOldPrice">' + msMoney(oldNum) + ' {{currency}}</span>'; }
    msCards += '<span class="modulexPrice">' + msMoney(priceNum) + ' {{currency}}</span></div>';
  }
  msCards += '<button type="button" class="modulexAddCart" data-ms-sepet' + (soldOut ? ' disabled aria-disabled="true"' : '') + mx +
    ' aria-label="{{addToCart}}: ' + uAttr + '"><span class="material-symbols-outlined" aria-hidden="true">add_shopping_cart</span>' +
    '<span>' + (soldOut ? "{{soldOutText}}" : "{{addToCart}}") + '</span></button>';
  msCards += '</div></div></article>';
}
var msEmpty = msUrunler.length ? "" : '<p class="modulexEmpty">{{noProducts}}</p>';

/* ---- logo / monogram ---- */
var msLogo = msKayit && msKayit.logo ? String(msKayit.logo) : "";
var msLogoHtml = msLogo
  ? '<img class="modulexLogo" src="' + msEsc(msLogo) + '" alt="' + msEsc(msMarkaAd) + '" width="96" height="96" />'
  : '<span class="modulexMonogram" aria-hidden="true">' + msEsc(msMarkaAd.charAt(0).toUpperCase()) + '</span>';
var msAciklama = msKayit ? msLang(msKayit.aciklama) : "";

/* ---- diger markalar + tum urunler (yalniz sayfasi olanlar: kirik ic baglanti yok) ---- */
var msLinks = "";
for (var di = 0; di < msDigerSira.length; di++) {
  if (msSayfaVar(msDigerSira[di])) {
    msLinks += '<li><a class="modulexOther" href="' + msEsc(wxLangInternalHref(msDigerSira[di])) + '">' + msEsc(msDiger[msDigerSira[di]]) + '</a></li>';
  }
}
var msTum = String(msD.tumUrunlerYolu || "").replace(/^\/+|\/+$/g, "");
var msTumHtml = msTum && msSayfaVar(msTum)
  ? '<a class="modulexAll" href="' + msEsc(wxLangInternalHref(msTum)) + '"><span class="material-symbols-outlined" aria-hidden="true">storefront</span>{{allProducts}}</a>'
  : "";
var msNav = (msLinks || msTumHtml)
  ? '<nav class="modulexNav" aria-label="{{otherBrands}}">' + (msLinks ? '<span class="modulexNavTitle">{{otherBrands}}</span><ul>' + msLinks + '</ul>' : '') + msTumHtml + '</nav>'
  : "";

/* ---- JSON-LD: Brand + ItemList ---- */
var msSet = webmakerdata.setting || {};
var msHost = String(msSet.domain || "").trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "").split("/")[0];
function msAbs(u) {
  var s = String(u || "");
  if (!s || /^https?:\/\//i.test(s) || !msHost) { return s; }
  return "https://" + msHost + (s.charAt(0) === "/" ? s : "/" + s);
}
var msSayfaUrl = msAbs(wxLangInternalHref(msPage.path || msHedef));
var msLd = "";
if (msHedef) {
  var msItems = [];
  for (var li = 0; li < msUrunler.length; li++) {
    msItems.push({ "@type": "ListItem", position: li + 1, url: msAbs(msUrl(msUrunler[li])), name: msLang(msUrunler[li].name) });
  }
  var msBrand = { "@type": "Brand", "@id": msSayfaUrl + "#brand", name: msMarkaAd, url: msSayfaUrl };
  if (msLogo) { msBrand.logo = msAbs(msLogo); }
  if (msAciklama) { msBrand.description = msAciklama; }
  var msGraph = [msBrand];
  if (msItems.length) {
    msGraph.push({ "@type": "ItemList", "@id": msSayfaUrl + "#itemlist", name: msMarkaAd, numberOfItems: msItems.length, itemListElement: msItems });
  }
  msLd = '<script type="application/ld+json">' + JSON.stringify({ "@context": "https://schema.org", "@graph": msGraph }).replace(/</g, "\\u003c") + '</script>';
}

html = html.replace(/\{\{msLogo\}\}/g, function () { return msLogoHtml; });
html = html.replace(/\{\{msAd\}\}/g, function () { return msEsc(msMarkaAd); });
html = html.replace(/\{\{msSlug\}\}/g, function () { return msEsc(msHedef); });
html = html.replace(/\{\{msAciklama\}\}/g, function () { return msAciklama ? '<p class="modulexLead">' + msEsc(msAciklama) + '</p>' : ""; });
html = html.replace(/\{\{msSay\}\}/g, function () { return String(msUrunler.length); });
html = html.replace(/\{\{msCards\}\}/g, function () { return msCards; });
html = html.replace(/\{\{msEmpty\}\}/g, function () { return msEmpty; });
html = html.replace(/\{\{msNav\}\}/g, function () { return msNav; });
html = html.replace(/\{\{msLd\}\}/g, function () { return msLd; });
