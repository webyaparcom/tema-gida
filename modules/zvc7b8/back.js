/* eticaret-kademeli-indirim v1.0.0 (25 Kas 2026, parite #10 — OpenCart urun indirimi / Ticimax adet indirimi).
   PDP (urun detayi) icin adet/kademeli indirim paneli. Sunucuda cizilir: kademe seridi (her kademenin indirimli birim fiyati),
   adet secici, ozet (birim · toplam · kazanc), ipucu, sepete ekle. Istemci betigi yalniz adet → kademe esitlemesini yapar.
   Kaynak (oncelik sirasi):
     1) page.adetIndirim — [{ min: 2, indirimYuzde: 5 }, { min: 5, indirimYuzde: 10 }]; urun detayinda (page/<id>/index.json)
        tutulur, products.json satirina yazilmaz (R15 beyaz listesi — brand / bedenTablosu ile ayni kalip).
     2) json.data.kategoriKademe[page.category] — kategori geneli kademe (urun alaninin yoklugunda).
     Kademe yoksa ya da urunun fiyati yoksa modul gizli basilir: PDP sablonuna bir kez eklemek kademesiz urunleri bozmaz.
   Kural ham/src/mx-store.js kademeNormal ile AYNI (min 2..99 tam sayi, 0 < y <= 90, artan; ayni min → buyuk yuzde; yuzdesi bir
   oncekinden buyuk olmayan kademe atilir; en cok 6) — test esitligi denetler. Birim = yuvarla(liste × (1 − y/100), 2 hane).
   Kok data-mx-id + data-mx-kademe: MxStore bagla() bunu kayit defterine (mxKademeV1) yazar → sepet-pro indirimi uygular.
   Sayi bicimi MxStore.para ile ayni: tr/ar «1.234,50», diger diller «1,234.50». Yuzde tr «%10», diger «10%».
   Tutar ve «5+» <bdi dir="ltr"> icinde: ar sayfada «−%10» / «5+» bidi kuraliyla ters dizilmesin. */
var kiD = json.desing || {};
var kiL = json.lang || "tr";
var kiData = json.data && typeof json.data === "object" && !Array.isArray(json.data) ? json.data : {};
var kiPg = page && typeof page === "object" ? page : {};

function kiEsc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
    .replace(/\{\{/g, "&#123;&#123;");
}
function kiP(v) { return wmPickLang(v, kiL); }
function kiTrue(v, varsayilan) {
  if (v === undefined || v === null || v === "") { return varsayilan; }
  return v === true || String(v).toLowerCase() === "true";
}
function kiYuvarla(n) { return Math.round((Number(n) || 0) * 100) / 100; }

/* MxStore kademeNormal kopyasi (bkz. baslik) */
function kiNormal(v) {
  var ham = v;
  if (typeof ham === "string") { try { ham = JSON.parse(ham); } catch (e) { ham = null; } }
  if (!Array.isArray(ham)) { return []; }
  var ad = [];
  for (var i = 0; i < ham.length; i++) {
    var x = ham[i];
    if (!x || typeof x !== "object") { continue; }
    var min = Number(x.min);
    var y = Number(x.indirimYuzde != null ? x.indirimYuzde : x.yuzde);
    if (!isFinite(min) || Math.floor(min) !== min || min < 2 || min > 99 || !isFinite(y) || y <= 0 || y > 90) { continue; }
    ad.push({ min: min, indirimYuzde: kiYuvarla(y) });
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

/* MxStore.para ile ayni bicim (Intl yerine elle — sunucu ICU'suna bagli kalmasin) */
function kiPara(n) {
  var x = kiYuvarla(n);
  var p = Math.abs(x).toFixed(2).split(".");
  var trBicim = kiL === "tr" || kiL === "ar";
  var bin = trBicim ? "." : ",";
  var ond = trBicim ? "," : ".";
  var tam = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, bin);
  var cur = kiD.currency != null ? String(kiD.currency) : "₺";
  return (x < 0 ? "−" : "") + tam + ond + p[1] + (cur ? " " + cur : "");
}
function kiYuzde(n) {
  var m = String(kiYuvarla(n));
  return kiL === "tr" ? "%" + m.replace(".", ",") : m + "%";
}
function kiLtr(s) { return '<bdi dir="ltr">' + kiEsc(s) + "</bdi>"; }

var kiKaynak = kiPg.adetIndirim;
if ((kiKaynak === undefined || kiKaynak === null || kiKaynak === "") && kiData.kategoriKademe && kiPg.category) {
  kiKaynak = kiData.kategoriKademe[kiPg.category];
}
var kiKademe = kiNormal(kiKaynak);
var kiFiyat = Number(kiPg.price);
var kiGoster = kiKademe.length > 0 && isFinite(kiFiyat) && kiFiyat > 0;
var kiTukendi = kiPg.stock_status === "out_of_stock";
var kiPcs = kiP(kiD.pcsText) || "adet";

var kiSerit = "";
var kiIc = "";
if (kiGoster) {
  /* 1. kutu: liste fiyati (1+ adet); sonra her kademe. En buyuk kademe «En avantajli» etiketi alir. */
  var kiSatir = [{ min: 1, indirimYuzde: 0 }].concat(kiKademe);
  for (var si = 0; si < kiSatir.length; si++) {
    var kiK = kiSatir[si];
    var kiSon = si === kiSatir.length - 1;
    var kiBirim = kiK.indirimYuzde > 0 ? kiYuvarla(kiFiyat * (1 - kiK.indirimYuzde / 100)) : kiFiyat;
    var kiUst = kiSatir[si + 1] ? kiSatir[si + 1].min - 1 : null;
    /* aralik metni: «1» · «2–4» · «5+» — son kademe acik uclu */
    var kiAralik = kiSon ? kiK.min + "+" : (kiUst > kiK.min ? kiK.min + "–" + kiUst : String(kiK.min));
    kiSerit += '<li class="modulexKiTierLi"><button type="button" class="modulexKiTier" data-ki-min="' + kiK.min + '" aria-pressed="' + (si === 0 ? "true" : "false") + '"' +
      (kiTukendi ? " disabled" : "") + ">" +
      '<span class="modulexKiTierQty">' + kiLtr(kiAralik) + " " + kiEsc(kiPcs) + "</span>" +
      '<span class="modulexKiTierPrice">' + kiLtr(kiPara(kiBirim)) + ' <small>' + kiEsc(kiP(kiD.unitSuffix)) + "</small></span>" +
      '<span class="modulexKiTierOff">' + (kiK.indirimYuzde > 0 ? kiLtr("−" + kiYuzde(kiK.indirimYuzde)) : kiEsc(kiP(kiD.baseText))) + "</span>" +
      (kiSon ? '<span class="modulexKiBest">' + kiEsc(kiP(kiD.bestText)) + "</span>" : "") +
      "</button></li>";
  }
  kiSerit = '<ol class="modulexKiStrip" role="list" aria-label="' + kiEsc(kiP(kiD.tiersLabel)) + '">' + kiSerit + "</ol>";

  var kiQty = "";
  if (kiTrue(kiD.adetSecici, true)) {
    kiQty = '<div class="modulexKiQty" role="group" aria-label="' + kiEsc(kiP(kiD.qtyLabel)) + '">' +
      '<span class="modulexKiQtyL" id="modulex-ki-{{id}}-adet">' + kiEsc(kiP(kiD.qtyLabel)) + "</span>" +
      '<span class="modulexKiStep">' +
      '<button type="button" class="modulexKiStepB" data-ki-adim="-1" aria-label="' + kiEsc(kiP(kiD.decText)) + '" disabled>&minus;</button>' +
      '<input class="modulexKiIn" type="number" inputmode="numeric" min="1" max="99" value="1" aria-labelledby="modulex-ki-{{id}}-adet" data-ki-adet' + (kiTukendi ? " disabled" : "") + ">" +
      '<button type="button" class="modulexKiStepB" data-ki-adim="1" aria-label="' + kiEsc(kiP(kiD.incText)) + '"' + (kiTukendi ? " disabled" : "") + ">+</button>" +
      "</span></div>";
  }
  var kiOzet = '<dl class="modulexKiSum">' +
    '<div><dt>' + kiEsc(kiP(kiD.unitText)) + '</dt><dd><del data-ki-liste hidden></del> <span data-ki-birim>' + kiLtr(kiPara(kiFiyat)) + "</span></dd></div>" +
    '<div><dt>' + kiEsc(kiP(kiD.totalText)) + '</dt><dd class="modulexKiTotal" data-ki-toplam>' + kiLtr(kiPara(kiFiyat)) + "</dd></div>" +
    (kiTrue(kiD.kazancGoster, true) ? '<div class="modulexKiSave" data-ki-kazanc-satir hidden><dt>' + kiEsc(kiP(kiD.saveText)) + '</dt><dd data-ki-kazanc></dd></div>' : "") +
    "</dl>";
  var kiBtn = "";
  if (kiTrue(kiD.sepetDugmesi, true)) {
    kiBtn = '<button type="button" class="modulexKiAdd" data-ki-ekle' + (kiTukendi ? " disabled" : "") + ">" +
      '<span class="material-symbols-outlined" aria-hidden="true">add_shopping_cart</span>' +
      '<span data-ki-ekle-metin>' + kiEsc(kiTukendi ? kiP(kiD.soldOutText) : String(kiP(kiD.addText)).replace("{adet}", "1")) + "</span></button>";
  }
  var kiIlk = kiKademe[0];
  var kiIpucu = String(kiP(kiD.hintText) || "").replace("{eksik}", String(kiIlk.min - 1)).replace("{min}", String(kiIlk.min)).replace("{yuzde}", kiYuzde(kiIlk.indirimYuzde));
  kiIc = kiSerit +
    '<div class="modulexKiBuy">' + kiQty + kiOzet + kiBtn + "</div>" +
    '<p class="modulexKiHint" data-ki-ipucu role="status" aria-live="polite"><span class="material-symbols-outlined" aria-hidden="true">trending_down</span><span data-ki-ipucu-metin>' + kiEsc(kiIpucu) + "</span></p>";
}

/* Urun kimligi / sepet bilgisi: eticaret-urun-detay data-mx-* kopru sozlesmesiyle ayni alanlar */
var kiAd = kiP(kiPg.name);
var kiImg = kiPg.image ? String(kiPg.image) : "";
var kiRoot = ' id="modulex-ki-{{id}}" data-ki-kok="1"' +
  (kiGoster
    ? ' data-mx-id="' + kiEsc(kiPg.id) + '" data-mx-kademe="' + kiEsc(JSON.stringify(kiKademe)) + '"' +
      ' data-ki-fiyat="' + kiFiyat + '" data-ki-ad="' + kiEsc(kiAd) + '" data-ki-img="' + kiEsc(kiImg) + '" data-ki-url="' + kiEsc(kiPg.url || "") + '"' +
      ' data-ki-lang="' + kiEsc(kiL) + '" data-ki-cur="' + kiEsc(kiD.currency != null ? kiD.currency : "₺") + '"' +
      ' data-ki-t-pcs="' + kiEsc(kiPcs) + '" data-ki-t-hint="' + kiEsc(kiP(kiD.hintText)) + '" data-ki-t-top="' + kiEsc(kiP(kiD.topText)) + '"' +
      ' data-ki-t-add="' + kiEsc(kiP(kiD.addText)) + '" data-ki-t-added="' + kiEsc(kiP(kiD.addedText)) + '"' +
      (kiTukendi ? ' data-ki-tukendi="1"' : "")
    : " hidden");
html = html.replace(/\{\{kiRoot\}\}/g, function () { return kiRoot; });
html = html.replace(/\{\{kiBody\}\}/g, function () { return kiIc; });
