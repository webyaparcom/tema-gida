/* eticaret-marka-filtre v1.0.0 (24 Kas 2026, parite #4 — OpenCart manufacturer / Ticimax marka filtresi).
   Veri: webmakerdata.products.data (canli katalog; satirda brand yoksa page/<id>/index.json detayindan tamamlanir)
         > json.data.markalar (demo: { slug, ad, adet }).
   Cikti: marka cipleri (coklu secim) + acilir liste (tek marka) + marka sayfasi baglantilari (sayfa yolu = marka slug'i).
   Suzme istemcide: sayfada eticaret-kategori-filtre (gelismis mod) varsa onun MxFiltre ornegi (kok.mxKf, facet «marka»)
   surulur ve bu bolum o panele tasinir; yoksa kendi MxFiltre'si vitrin kartlarini ([data-mx-id][data-category]) suzer. */
var mfD = json.desing || {};

function mfEsc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
/* dil yedegi json.lang → tr → en → ilk dolu (marka adi cogu temada duz dizedir) */
function mfLang(v) {
  if (v == null) { return ""; }
  if (typeof v !== "object") { return String(v); }
  if (v[json.lang] != null && v[json.lang] !== "") { return String(v[json.lang]); }
  if (v.tr != null && v.tr !== "") { return String(v.tr); }
  if (v.en != null && v.en !== "") { return String(v.en); }
  for (var mfK in v) { if (Object.prototype.hasOwnProperty.call(v, mfK) && v[mfK]) { return String(v[mfK]); } }
  return "";
}
/* Slug kurali eticaret-urun-vitrin (data-brand) ve eticaret-marka-sayfa ile AYNI — biri degisirse ucu birlikte */
function mfSlug(ad) {
  return String(ad == null ? "" : ad).replace(/İ/g, "i").replace(/I/g, "i").toLowerCase()
    .replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u")
    .replace(/[âà]/g, "a").replace(/[îì]/g, "i").replace(/[ûù]/g, "u").replace(/[éè]/g, "e")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function mfTrue(v, varsayilan) {
  if (v === undefined || v === null || v === "") { return varsayilan; }
  return v === true || String(v).toLowerCase() === "true";
}
/* Satirda brand yoksa detay dosyasindan (vitrinEnrich ile ayni koruma: detay path'i satirinkinden farkliysa okunmaz) */
function mfBrand(p) {
  if (p.brand != null && p.brand !== "") { return p.brand; }
  try {
    if (typeof fsSync === "undefined" || !fsSync || !p.id) { return ""; }
    var dp = "/public/data/proje/" + projePath + "/web/page/" + p.id + "/index.json";
    if (fsSync.existsSync(dp)) {
      var d = JSON.parse(fsSync.readFileSync(dp, "utf8"));
      if (d && d.path && p.path && String(d.path) !== String(p.path)) { return ""; }
      return d && d.brand != null ? d.brand : "";
    }
  } catch (mfErr) {}
  return "";
}

var mfMarkalar = [];
try {
  var mfUrun = webmakerdata.products && Array.isArray(webmakerdata.products.data) ? webmakerdata.products.data : [];
  var mfMap = {};
  for (var mi = 0; mi < mfUrun.length; mi++) {
    var mp = mfUrun[mi];
    if (!mp || (mp.status === "stop" || mp.status === "pause")) { continue; }
    var mAd = mfLang(mfBrand(mp)).trim();
    var mSlug = mfSlug(mAd);
    if (!mSlug) { continue; }
    if (!mfMap[mSlug]) { mfMap[mSlug] = { slug: mSlug, ad: mAd, adet: 0 }; mfMarkalar.push(mfMap[mSlug]); }
    mfMap[mSlug].adet++;
  }
  if (!mfMarkalar.length && mfUrun.length === 0 && json.data && Array.isArray(json.data.markalar)) {
    for (var dj = 0; dj < json.data.markalar.length; dj++) {
      var dm = json.data.markalar[dj] || {};
      var dAd = mfLang(dm.ad).trim();
      var dSlug = dm.slug ? mfSlug(dm.slug) : mfSlug(dAd);
      if (dSlug) { mfMarkalar.push({ slug: dSlug, ad: dAd || dSlug, adet: Number(dm.adet) || 0 }); }
    }
  }
} catch (mfE) { mfMarkalar = []; }
/* Sira: ad (yerel karsilastirma, tr) — kullanici markayi alfabede arar; adet sirasi cipleri her temada farkli dizerdi */
mfMarkalar.sort(function (a, b) { return String(a.ad).localeCompare(String(b.ad), "tr"); });

/* Marka sayfasi: page.json / category.json'da path'i marka slug'ina esit, durdurulmamis satir */
function mfSayfaVar(slug) {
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

var mfSinir = parseInt(mfD.chipSiniri, 10);
if (!isFinite(mfSinir) || mfSinir < 1) { mfSinir = 8; }
var mfChips = "";
var mfOpts = "";
var mfLinks = "";
for (var ci = 0; ci < mfMarkalar.length; ci++) {
  var m = mfMarkalar[ci];
  var sAttr = mfEsc(m.slug);
  if (ci < mfSinir) {
    mfChips += '<button type="button" class="modulexMfChip" data-mf-marka="' + sAttr + '" aria-pressed="false">' +
      '<span>' + mfEsc(m.ad) + '</span><span class="modulexMfAdet" data-mf-adet>' + m.adet + '</span></button>';
  }
  mfOpts += '<option value="' + sAttr + '">' + mfEsc(m.ad) + ' (' + m.adet + ')</option>';
  if (mfTrue(mfD.sayfaBaglanti, true) && mfSayfaVar(m.slug)) {
    mfLinks += '<li><a class="modulexMfLink" href="' + mfEsc(wxLangInternalHref(m.slug)) + '">' + mfEsc(m.ad) +
      '<span class="material-symbols-outlined" aria-hidden="true">arrow_outward</span></a></li>';
  }
}
if (mfLinks) {
  mfLinks = '<nav class="modulexMfPages" aria-label="{{pagesTitle}}"><span class="modulexMfPagesTitle">{{pagesTitle}}</span><ul>' + mfLinks + '</ul></nav>';
}

var mfRoot = ' id="modulex-mf-{{id}}" data-mf-kok="1"' +
  ' data-mf-yerlesim="' + (String(mfD.yerlesim || "panel").toLowerCase() === "bagimsiz" ? "bagimsiz" : "panel") + '"' +
  ' data-mf-url="' + (mfTrue(mfD.urlState, true) ? "1" : "0") + '"' +
  ' data-mf-rc="' + mfEsc(wmPickLang(mfD.resultCount, json.lang)) + '"' +
  (mfMarkalar.length ? "" : " hidden");
html = html.replace(/\{\{mfRoot\}\}/g, function () { return mfRoot; });
html = html.replace(/\{\{mfChips\}\}/g, function () { return mfChips; });
html = html.replace(/\{\{mfOpts\}\}/g, function () { return mfOpts; });
html = html.replace(/\{\{mfLinks\}\}/g, function () { return mfLinks; });
