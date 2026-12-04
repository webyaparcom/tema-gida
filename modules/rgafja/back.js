/* eticaret-teslim-tahmini v1.1.0 — 1.1.0 (25 Kas 2026, parite #28): desi/agirlik + bolgeye gore kargo tutari (KARGO KOPYASI;
   urun detayinda desi ya da agirlik + boyut → data-mx-desi, paket satiri, bolge secimi kargo tutarini da degistirir).
   v1.0.0 (25 Kas 2026, parite #29 — Ticimax «tahmini teslim tarihi / kargoya verilis suresi»).
   PDP (urun detayi) teslim karti: «27 Kas Cum – 28 Kas Cmt arasi kapinizda», bolge secici (Istanbul · Marmara · Ege …),
   kesim saati geri sayimi («2 sa 14 dk icinde siparis verin, bugun kargoda» / «Yarin kargoya verilir»), urune ozel hazirlik
   suresi ve kargo ucreti / ucretsiz kargo esigi.
   Kaynak: site belgesi matrix/magaza-teslim.json → render webmakerdata["magaza-teslim"] (kural: kesimSaati, hazirlikGun,
   kargoGunleri, teslimGunleri, tatiller, saatDilimi, bolgeler[{id, ad, min, max, iller}]); urun detayinda (page/<id>/index.json)
   istege bagli hazirlikGun (0..30) site degerinin yerine gecer; kargo:false (hizmet / dijital urun) → kart gizli, sepet tahmini
   bu satiri saymaz. Kural ham/src/mx-store.js teslimNormal ile AYNI (KURAL KOPYASI).
   TARIH SUNUCUDA HESAPLANMAZ: statik sayfa gunlerce yayinda kalir → sunucu yalniz «2–3 is gununde teslim» basar, tarih ve geri
   sayimi istemci MxStore.teslim.hesapla ile yazar (saat dilimi kuraldan; tarayici saat diliminden bagimsiz).
   Kargo ucreti: desing.kargoUcret / desing.ucretsizEsik bossa sitenin odeme-demo desing.shipping {fee, free_over}, o da yoksa
   sepet-pro {kargoUcret, ucretsizKargoLimit} okunur (modules.json) — sepet ve odeme ile ayni rakam.
   Belge yoksa modul gizli basilir (data-mx-teslim="null": eski defter kaydi silinir). Kok data-mx-teslim (MxStore mxTeslimV1)
   + data-mx-id / data-mx-hazirlik (sepet tahmini urunun hazirligini bilsin). Tutar ve tarih <bdi dir="ltr"> icinde. */
var tslD = json.desing || {};
var tslL = json.lang || "tr";
var tslPg = page && typeof page === "object" ? page : {};

function tslEsc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
    .replace(/\{\{/g, "&#123;&#123;");
}
function tslP(v) { return wmPickLang(v, tslL); }
function tslTrue(v, varsayilan) {
  if (v === undefined || v === null || v === "") { return varsayilan; }
  return v === true || String(v).toLowerCase() === "true";
}
function tslDil(v) {
  if (v == null) { return ""; }
  if (typeof v === "string") { return v; }
  return v[tslL] || v.tr || v.en || "";
}

/* KURAL KOPYASI — ham/src/mx-store.js teslimNormal (+ kampanyaMetin, teslimTam, teslimGunListe, teslimIlAnahtar) (parite #29).
   Elle degistirme: kaynakla birlikte guncellenir, test (webmodules/test/eticaret-teslim.test.js) ciktilarin esitligini denetler. */
var TSL_BOLGE_MAX = 20;
var TSL_IL_MAX = 100;
var TSL_TATIL_MAX = 60;
var TSL_GUN_MAX = 30;
function tslMetin(v, sinir) {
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

function tslTam(v, alt, ust) {
  if (v === undefined || v === null || v === "") {
    return null;
  }
  var n = Number(v);
  return isFinite(n) && Math.floor(n) === n && n >= alt && n <= ust ? n : null;
}

function tslGunListe(v, varsayilan) {
  if (!Array.isArray(v)) {
    return varsayilan.slice();
  }
  var out = [];
  for (var i = 0; i < v.length && i < 14; i++) {
    var n = tslTam(v[i], 0, 6);
    if (n !== null && out.indexOf(n) === -1) {
      out.push(n);
    }
  }
  out.sort(function (a, b) { return a - b; });
  return out.length ? out : varsayilan.slice();
}

function tslIlAnahtar(v) {
  return String(v == null ? "" : v)
    .replace(/İ/g, "i").replace(/I/g, "ı").toLowerCase()
    .replace(/[çc]/g, "c").replace(/ğ/g, "g").replace(/[ıîi]/g, "i").replace(/[öô]/g, "o").replace(/ş/g, "s")
    .replace(/[üûu]/g, "u").replace(/[âa]/g, "a")
    .replace(/^\s+|\s+$/g, "").replace(/\s+/g, " ");
}

function tslNormal(v) {
  var ham = v;
  if (typeof ham === "string") {
    try {
      ham = JSON.parse(ham);
    } catch (e) {
      ham = null;
    }
  }
  if (!ham || typeof ham !== "object" || Array.isArray(ham) || !Array.isArray(ham.bolgeler)) {
    return null;
  }
  var bolgeler = [];
  var gorulen = {};
  for (var i = 0; i < ham.bolgeler.length && bolgeler.length < TSL_BOLGE_MAX; i++) {
    var b = ham.bolgeler[i];
    if (!b || typeof b !== "object") {
      continue;
    }
    var id = String(b.id == null ? "" : b.id).replace(/^\s+|\s+$/g, "").toLowerCase();
    var ad = tslMetin(b.ad, 60);
    var min = tslTam(b.min, 0, TSL_GUN_MAX);
    var max = tslTam(b.max == null || b.max === "" ? b.min : b.max, 0, TSL_GUN_MAX);
    if (!/^[a-z0-9_-]{1,40}$/.test(id) || !ad || min === null || max === null || max < min || gorulen[id]) {
      continue;
    }
    var iller = [];
    var ilGorulen = {};
    if (Array.isArray(b.iller)) {
      for (var j = 0; j < b.iller.length && iller.length < TSL_IL_MAX; j++) {
        var il = String(b.iller[j] == null ? "" : b.iller[j]).replace(/^\s+|\s+$/g, "").slice(0, 40);
        var ia = tslIlAnahtar(il);
        if (il && !ilGorulen[ia]) {
          ilGorulen[ia] = true;
          iller.push(il);
        }
      }
    }
    gorulen[id] = true;
    bolgeler.push({ id: id, ad: ad, min: min, max: max, iller: iller });
  }
  if (!bolgeler.length) {
    return null;
  }
  var km = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(ham.kesimSaati == null ? "" : ham.kesimSaati).replace(/^\s+|\s+$/g, ""));
  var hz = tslTam(ham.hazirlikGun, 0, TSL_GUN_MAX);
  var sd = tslTam(ham.saatDilimi, -720, 840);
  var tatiller = [];
  if (Array.isArray(ham.tatiller)) {
    for (var t = 0; t < ham.tatiller.length && tatiller.length < TSL_TATIL_MAX; t++) {
      var tk = String(ham.tatiller[t] == null ? "" : ham.tatiller[t]);
      var tm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tk);
      if (tm && Number(tm[2]) >= 1 && Number(tm[2]) <= 12 && Number(tm[3]) >= 1 && Number(tm[3]) <= 31 && tatiller.indexOf(tk) === -1) {
        tatiller.push(tk);
      }
    }
    tatiller.sort();
  }
  var vb = String(ham.varsayilanBolge == null ? "" : ham.varsayilanBolge).replace(/^\s+|\s+$/g, "").toLowerCase();
  return {
    kesimSaati: km ? km[1] + ":" + km[2] : "14:00",
    hazirlikGun: hz === null ? 0 : hz,
    kargoGunleri: tslGunListe(ham.kargoGunleri, [1, 2, 3, 4, 5]),
    teslimGunleri: tslGunListe(ham.teslimGunleri, [1, 2, 3, 4, 5, 6]),
    tatiller: tatiller,
    saatDilimi: sd === null ? 180 : sd,
    varsayilanBolge: gorulen[vb] ? vb : bolgeler[0].id,
    bolgeler: bolgeler
  };
}
/* KURAL KOPYASI SONU */

/* KARGO KOPYASI — ham/src/mx-store.js kargoSayi · kargoYuvarla · kargoNormal · kargoUrunDesi · kargoBolgeBul · kargoHesapla (parite #28).
   Sunucu varsayilan bolgenin kargo tutarini basar (MxStore yokken de dogru rakam); istemci bolge degisince MxStore.kargo ile
   yeniden yazar. Elle degistirme: kaynakla birlikte guncellenir, test (webmodules/test/eticaret-kargo-desi.test.js) esitligi denetler. */
var TSL_KARGO_BAREM_MAX = 20;
var TSL_KARGO_DESI_MAX = 10000;
var TSL_KARGO_TUTAR_MAX = 10000000;
function tslKargoSayi(v, alt, ust) {
  if (v === undefined || v === null || v === "" || typeof v === "boolean") {
    return null;
  }
  var n = Number(v);
  return isFinite(n) && n >= alt && n <= ust ? n : null;
}

function tslKargoYuvarla(n) {
  return Math.round(n * 100) / 100;
}

function tslKargoNormal(v) {
  var ham = v;
  if (typeof ham === "string") {
    try {
      ham = JSON.parse(ham);
    } catch (e) {
      ham = null;
    }
  }
  if (!ham || typeof ham !== "object" || Array.isArray(ham)) {
    return null;
  }
  var k = ham.kargo && typeof ham.kargo === "object" && !Array.isArray(ham.kargo) ? ham.kargo : (Array.isArray(ham.baremler) ? ham : null);
  if (!k || !Array.isArray(k.baremler)) {
    return null;
  }
  var baremler = [];
  var gorulen = {};
  for (var i = 0; i < k.baremler.length && baremler.length < TSL_KARGO_BAREM_MAX; i++) {
    var b = k.baremler[i];
    if (!b || typeof b !== "object") {
      continue;
    }
    var d = tslKargoSayi(b.desi, 0.01, TSL_KARGO_DESI_MAX);
    var u = tslKargoSayi(b.ucret, 0, TSL_KARGO_TUTAR_MAX);
    if (d === null || u === null || gorulen[tslKargoYuvarla(d)]) {
      continue;
    }
    gorulen[tslKargoYuvarla(d)] = true;
    baremler.push({ desi: tslKargoYuvarla(d), ucret: tslKargoYuvarla(u) });
  }
  if (!baremler.length) {
    return null;
  }
  baremler.sort(function (a, c) { return a.desi - c.desi; });
  var bolgeler = [];
  var bg = {};
  if (Array.isArray(ham.bolgeler)) {
    for (var j = 0; j < ham.bolgeler.length && bolgeler.length < TSL_BOLGE_MAX; j++) {
      var x = ham.bolgeler[j];
      if (!x || typeof x !== "object") {
        continue;
      }
      var id = String(x.id == null ? "" : x.id).replace(/^\s+|\s+$/g, "").toLowerCase();
      if (!/^[a-z0-9_-]{1,40}$/.test(id) || bg[id]) {
        continue;
      }
      var ek = tslKargoSayi(x.kargoEk != null ? x.kargoEk : x.ek, 0, TSL_KARGO_TUTAR_MAX);
      bg[id] = true;
      bolgeler.push({ id: id, ek: ek === null ? 0 : tslKargoYuvarla(ek) });
    }
  }
  var bolen = tslKargoSayi(k.desiBolen, 1000, 10000);
  var vd = tslKargoSayi(k.varsayilanDesi, 0.01, TSL_KARGO_DESI_MAX);
  var esik = tslKargoSayi(k.ucretsizEsik, 0, TSL_KARGO_TUTAR_MAX);
  var sinir = tslKargoSayi(k.ucretsizDesiSiniri, 1, TSL_KARGO_DESI_MAX);
  var dek = tslKargoSayi(k.desiEk, 0, TSL_KARGO_TUTAR_MAX);
  var vb = String(ham.varsayilanBolge == null ? "" : ham.varsayilanBolge).replace(/^\s+|\s+$/g, "").toLowerCase();
  return {
    desiBolen: bolen === null ? 3000 : Math.round(bolen),
    varsayilanDesi: vd === null ? 1 : tslKargoYuvarla(vd),
    ucretsizEsik: esik === null ? null : tslKargoYuvarla(esik),
    ucretsizDesiSiniri: sinir === null ? null : Math.floor(sinir),
    desiEk: dek === null ? 0 : tslKargoYuvarla(dek),
    baremler: baremler,
    bolgeler: bolgeler,
    varsayilanBolge: bg[vb] ? vb : (bolgeler.length ? bolgeler[0].id : "")
  };
}

function tslKargoUrunDesi(u, kural) {
  var p = u && typeof u === "object" ? u : {};
  var bolen = kural && kural.desiBolen ? kural.desiBolen : 3000;
  var dogrudan = tslKargoSayi(p.desi, 0.01, TSL_KARGO_DESI_MAX);
  if (dogrudan !== null) {
    return tslKargoYuvarla(dogrudan);
  }
  var kg = tslKargoSayi(p.agirlik, 0.001, TSL_KARGO_DESI_MAX);
  var b = p.boyut && typeof p.boyut === "object" && !Array.isArray(p.boyut) ? p.boyut : null;
  var en = b ? tslKargoSayi(b.en, 0.1, 1000) : null;
  var boy = b ? tslKargoSayi(b.boy, 0.1, 1000) : null;
  var yk = b ? tslKargoSayi(b.yukseklik, 0.1, 1000) : null;
  var hacim = en !== null && boy !== null && yk !== null ? (en * boy * yk) / bolen : null;
  if (kg === null && hacim === null) {
    return null;
  }
  return Math.max(0.01, tslKargoYuvarla(Math.max(kg || 0, hacim || 0)));
}

function tslKargoBolgeBul(k, id) {
  var aranan = String(id == null ? "" : id).toLowerCase();
  var vars = null;
  for (var i = 0; i < k.bolgeler.length; i++) {
    if (k.bolgeler[i].id === aranan) {
      return k.bolgeler[i];
    }
    if (k.bolgeler[i].id === k.varsayilanBolge) {
      vars = k.bolgeler[i];
    }
  }
  return vars || k.bolgeler[0] || { id: "", ek: 0 };
}

function tslKargoHesapla(kural, o) {
  var k = tslKargoNormal(kural);
  if (!k) {
    return null;
  }
  var s = o || {};
  var desi = Number(s.desi);
  if (!isFinite(desi) || desi < 0) {
    desi = 0;
  }
  desi = tslKargoYuvarla(desi);
  var ucretDesi = Math.max(1, Math.ceil(desi));
  var taban = null;
  for (var i = 0; i < k.baremler.length; i++) {
    if (ucretDesi <= k.baremler[i].desi) {
      taban = k.baremler[i].ucret;
      break;
    }
  }
  if (taban === null) {
    var son = k.baremler[k.baremler.length - 1];
    taban = son.ucret + (ucretDesi - son.desi) * k.desiEk;
  }
  taban = tslKargoYuvarla(taban);
  var b = tslKargoBolgeBul(k, s.bolge);
  var tarife = tslKargoYuvarla(taban + b.ek);
  var ara = Number(s.ara);
  if (!isFinite(ara) || ara < 0) {
    ara = 0;
  }
  var esik = k.ucretsizEsik !== null ? k.ucretsizEsik : tslKargoSayi(s.esik, 0, TSL_KARGO_TUTAR_MAX);
  var esikGecti = esik !== null && esik > 0 && ara >= esik;
  var asiriDesi = esikGecti && k.ucretsizDesiSiniri !== null && ucretDesi > k.ucretsizDesiSiniri;
  var ucretsiz = esikGecti && !asiriDesi;
  return {
    bolge: b.id,
    desi: desi,
    ucretDesi: ucretDesi,
    taban: taban,
    ek: b.ek,
    tarife: tarife,
    tutar: ucretsiz ? 0 : tarife,
    ucretsiz: ucretsiz,
    esik: esik,
    kalan: esik !== null && esik > 0 && ara < esik ? tslKargoYuvarla(esik - ara) : 0,
    sinir: k.ucretsizDesiSiniri,
    asiriDesi: asiriDesi
  };
}
/* KARGO KOPYASI SONU */

/* MxStore.para ile ayni bicim (Intl yerine elle — sunucu ICU'suna bagli kalmasin) */
function tslPara(n) {
  var x = Math.round((Number(n) || 0) * 100) / 100;
  var p = Math.abs(x).toFixed(2).split(".");
  var trBicim = tslL === "tr" || tslL === "ar";
  var tam = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, trBicim ? "." : ",");
  var cur = tslD.currency != null ? String(tslD.currency) : "₺";
  return (x < 0 ? "−" : "") + tam + (trBicim ? "," : ".") + p[1] + (cur ? " " + cur : "");
}
function tslLtr(s) { return '<bdi dir="ltr">' + tslEsc(s) + "</bdi>"; }
/* {anahtar} sablonu: degerler ONCEDEN kacisli HTML (bdi) — metnin kendisi kacislanir */
function tslSablon(sablon, deg) {
  var parca = String(sablon || "").split(/(\{[a-z]+\})/);
  var out = "";
  for (var i = 0; i < parca.length; i++) {
    var m = /^\{([a-z]+)\}$/.exec(parca[i]);
    out += m && Object.prototype.hasOwnProperty.call(deg, m[1]) ? deg[m[1]] : tslEsc(parca[i]);
  }
  return out;
}
function tslSayi(v) {
  if (v === undefined || v === null || v === "") { return null; }
  var n = Number(v);
  return isFinite(n) && n >= 0 ? n : null;
}
/* «2–3 is gununde» / «1 is gununde»: aralik metni (ar'da da rakam-tire-rakam ltr bdi icinde) */
function tslGunMetin(min, max) {
  return min === max
    ? tslSablon(tslP(tslD.daysOneText), { gun: tslLtr(String(min)) })
    : tslSablon(tslP(tslD.daysText), { aralik: tslLtr(min + "–" + max) });
}

var tslBelge = null;
try {
  var tslHam = webmakerdata["magaza-teslim"];
  if (tslHam && typeof tslHam === "object" && Array.isArray(tslHam.bolgeler)) { tslBelge = tslHam; }
} catch (tslE) { tslBelge = null; }
var tslKural = tslNormal(tslBelge);
var tslId = tslPg.id != null ? String(tslPg.id) : "";
var tslUrunHz = tslTam(tslPg.hazirlikGun, 0, TSL_GUN_MAX);
var tslHz = tslKural ? (tslUrunHz === null ? tslKural.hazirlikGun : tslUrunHz) : 0;
var tslTukendi = tslPg.stock_status === "out_of_stock";
/* kargolanmayan urun (hizmet / dijital — urun detayinda kargo:false): kart basilmaz, sepet tahmininden duser */
var tslKargosuz = tslPg.kargo === false || String(tslPg.kargo) === "false";
var tslGoster = !!tslKural && !!tslId && !tslKargosuz;

/* kargo ucreti: modul > odeme-demo shipping > sepet-pro (ilk bulunan) */
var tslUcret = tslSayi(tslD.kargoUcret);
var tslEsik = tslSayi(tslD.ucretsizEsik);
if (tslUcret === null || tslEsik === null) {
  try {
    var tslMods = webmakerdata.modules && Array.isArray(webmakerdata.modules.data) ? webmakerdata.modules.data : [];
    var tslOd = null;
    var tslSp = null;
    for (var tslMi = 0; tslMi < tslMods.length; tslMi++) {
      var tslM = tslMods[tslMi] || {};
      if (!tslOd && tslM.path === "odeme-demo" && tslM.desing && tslM.desing.shipping) { tslOd = tslM.desing.shipping; }
      if (!tslSp && tslM.path === "sepet-pro" && tslM.desing) { tslSp = tslM.desing; }
    }
    if (tslOd) {
      if (tslUcret === null) { tslUcret = tslSayi(tslOd.fee); }
      if (tslEsik === null) { tslEsik = tslSayi(tslOd.free_over); }
    }
    if (tslSp) {
      if (tslUcret === null && tslSayi(tslSp.kargoUcret)) { tslUcret = tslSayi(tslSp.kargoUcret); }
      if (tslEsik === null && tslSayi(tslSp.ucretsizKargoLimit)) { tslEsik = tslSayi(tslSp.ucretsizKargoLimit); }
    }
  } catch (tslE2) { /* kargo satiri basilmaz */ }
}
/* parite #28: desi/agirlik + bolge tarifesi (belgenin kargo blogu + bolgeler[].kargoEk). Tarife varsa duz ucretin yerine
   gecer: «İstanbul için kargo: 59,90 ₺» + «500,00 ₺ ve üzeri siparişlerde kargo ücretsiz.» + paket satiri (kg · olcu · desi).
   Urun fiyati esigi asarsa «… için kargo ücretsiz». Esik belgede yoksa yukaridaki modul/odeme esigi kullanilir. */
var tslKargoK = tslGoster ? tslKargoNormal(tslBelge) : null;
var tslDesi = tslKargoK ? tslKargoUrunDesi(tslPg, tslKargoK) : null;
var tslFiyat = tslSayi(tslPg.price);
var tslKargo = "";
var tslPaket = "";
function tslSayiMetin(n) {
  var x = Math.round((Number(n) || 0) * 100) / 100;
  var s = String(x);
  /* tslPara ile ayni ondalik: tr ve ar virgul */
  return tslL === "tr" || tslL === "ar" ? s.replace(".", ",") : s;
}
if (tslKargoK && tslTrue(tslD.kargoSatiri, true)) {
  var tslKr = tslKargoHesapla(tslKargoK, {
    desi: tslDesi === null ? tslKargoK.varsayilanDesi : tslDesi, bolge: tslKargoK.varsayilanBolge, ara: tslFiyat || 0, esik: tslEsik
  });
  var tslBolgeAd = "";
  for (var tslKb = 0; tslKb < tslKural.bolgeler.length; tslKb++) {
    if (tslKural.bolgeler[tslKb].id === tslKr.bolge) { tslBolgeAd = tslDil(tslKural.bolgeler[tslKb].ad); }
  }
  var tslBdeg = { bolge: "<bdi>" + tslEsc(tslBolgeAd || tslKr.bolge) + "</bdi>", ucret: tslLtr(tslPara(tslKr.tarife)) };
  tslKargo = tslKr.ucretsiz ? tslSablon(tslP(tslD.desiFreeText), tslBdeg) : tslSablon(tslP(tslD.desiFeeText), tslBdeg);
  /* ucretsiz kargo desi siniri (ucretsizDesiSiniri): urun tek basina siniri asarsa esik gecse de ucretli → aciklama;
     degilse esik cumlesi siniri da soyler */
  if (tslKr.asiriDesi) {
    tslKargo += " " + tslSablon(tslP(tslD.desiLimitText), { sinir: tslLtr(String(tslKr.sinir)), desi: tslLtr(String(tslKr.ucretDesi)) });
  } else if (!tslKr.ucretsiz && tslKr.esik) {
    tslKargo += " " + (tslKr.sinir
      ? tslSablon(tslP(tslD.desiOverLimitText), { esik: tslLtr(tslPara(tslKr.esik)), sinir: tslLtr(String(tslKr.sinir)) })
      : tslSablon(tslP(tslD.desiOverText), { esik: tslLtr(tslPara(tslKr.esik)) }));
  }
  var tslBoyut = tslPg.boyut && typeof tslPg.boyut === "object" ? tslPg.boyut : null;
  var tslParca = [];
  if (tslKargoSayi(tslPg.agirlik, 0.001, TSL_KARGO_DESI_MAX) !== null) { tslParca.push(tslSayiMetin(tslPg.agirlik) + " kg"); }
  if (tslBoyut && tslKargoSayi(tslBoyut.en, 0.1, 1000) !== null && tslKargoSayi(tslBoyut.boy, 0.1, 1000) !== null && tslKargoSayi(tslBoyut.yukseklik, 0.1, 1000) !== null) {
    tslParca.push(tslSayiMetin(tslBoyut.en) + " × " + tslSayiMetin(tslBoyut.boy) + " × " + tslSayiMetin(tslBoyut.yukseklik) + " cm");
  }
  if (tslDesi !== null && tslTrue(tslD.paketSatiri, true)) {
    tslPaket = '<p class="modulexTslPkg" data-tsl-paket><span class="material-symbols-outlined" aria-hidden="true">package_2</span><span>' +
      (tslParca.length
        ? tslSablon(tslP(tslD.pkgText), { paket: '<bdi dir="ltr">' + tslEsc(tslParca.join(" · ")) + "</bdi>", desi: tslLtr(tslSayiMetin(tslDesi)) })
        : tslSablon(tslP(tslD.pkgDesiText), { desi: tslLtr(tslSayiMetin(tslDesi)) })) +
      "</span></p>";
  }
} else if (tslTrue(tslD.kargoSatiri, true)) {
  if (tslUcret && tslEsik) {
    tslKargo = tslSablon(tslP(tslD.freeShipText), { esik: tslLtr(tslPara(tslEsik)), ucret: tslLtr(tslPara(tslUcret)) });
  } else if (tslUcret) {
    tslKargo = tslSablon(tslP(tslD.feeText), { ucret: tslLtr(tslPara(tslUcret)) });
  } else if (tslUcret === 0 || (tslUcret === null && tslEsik === 0)) {
    tslKargo = tslEsc(tslP(tslD.freeText));
  }
}

var tslBolgeHtml = "";
var tslAltHtml = "";
var tslVb = null;
if (tslGoster) {
  for (var tslBi = 0; tslBi < tslKural.bolgeler.length; tslBi++) {
    if (tslKural.bolgeler[tslBi].id === tslKural.varsayilanBolge) { tslVb = tslKural.bolgeler[tslBi]; }
  }
  tslVb = tslVb || tslKural.bolgeler[0];
  if (tslTrue(tslD.bolgeSecici, true) && tslKural.bolgeler.length > 1) {
    var tslOpt = "";
    for (var tslBj = 0; tslBj < tslKural.bolgeler.length; tslBj++) {
      var tslB = tslKural.bolgeler[tslBj];
      tslOpt += '<option value="' + tslEsc(tslB.id) + '" data-tsl-min="' + tslB.min + '" data-tsl-max="' + tslB.max + '"' +
        (tslB.id === tslVb.id ? " selected" : "") + ">" + tslEsc(tslDil(tslB.ad)) + "</option>";
    }
    tslBolgeHtml = '<div class="modulexTslRegion"><label class="modulexTslLabel" for="modulex-tsl-{{id}}-bolge">' +
      '<span class="material-symbols-outlined" aria-hidden="true">location_on</span><span>' + tslEsc(tslP(tslD.regionLabel)) + "</span></label>" +
      '<select class="modulexTslSelect" id="modulex-tsl-{{id}}-bolge" data-tsl-bolge>' + tslOpt + "</select></div>";
  }
  tslAltHtml = tslGunMetin(tslVb.min + tslHz, tslVb.max + tslHz);
}

var tslAd = tslP(tslPg.name);
var tslRoot = ' id="modulex-tsl-{{id}}" data-tsl-kok="1" data-mx-teslim="' + tslEsc(tslBelge ? JSON.stringify(tslBelge) : "null") + '"' +
  (tslGoster
    ? ' data-mx-id="' + tslEsc(tslId) + '"' + (tslUrunHz !== null ? ' data-mx-hazirlik="' + tslUrunHz + '"' : "") +
      ' data-tsl-hz="' + tslHz + '" data-tsl-ad="' + tslEsc(tslAd) + '" data-tsl-lang="' + tslEsc(tslL) + '"' +
      ' data-tsl-t-aralik="' + tslEsc(tslP(tslD.rangeText)) + '" data-tsl-t-tek="' + tslEsc(tslP(tslD.oneDayText)) + '"' +
      ' data-tsl-t-gun="' + tslEsc(tslP(tslD.daysText)) + '" data-tsl-t-gun1="' + tslEsc(tslP(tslD.daysOneText)) + '"' +
      ' data-tsl-t-kesim="' + tslEsc(tslP(tslD.cutoffText)) + '" data-tsl-t-yarin="' + tslEsc(tslP(tslD.shipTomorrowText)) + '"' +
      ' data-tsl-t-kargo="' + tslEsc(tslP(tslD.shipDateText)) + '" data-tsl-t-bugun="' + tslEsc(tslP(tslD.shipTodayText)) + '"' +
      ' data-tsl-t-sa="' + tslEsc(tslP(tslD.hoursText)) + '" data-tsl-t-dk="' + tslEsc(tslP(tslD.minutesText)) + '"' +
      ' data-tsl-t-kesimnot="' + tslEsc(tslP(tslD.cutoffNoteText)) + '"' +
      (tslTukendi ? ' data-tsl-tukendi="1"' : "") +
      (tslKargoK
        ? (tslDesi !== null ? ' data-mx-desi="' + tslDesi + '"' : "") + ' data-tsl-tarife="1" data-tsl-fiyat="' + (tslFiyat || 0) + '"' +
          (tslEsik !== null ? ' data-tsl-esik="' + tslEsik + '"' : "") + ' data-tsl-cur="' + tslEsc(tslD.currency != null ? String(tslD.currency) : "₺") + '"' +
          ' data-tsl-t-desiucret="' + tslEsc(tslP(tslD.desiFeeText)) + '" data-tsl-t-desibedava="' + tslEsc(tslP(tslD.desiFreeText)) + '"' +
          ' data-tsl-t-desiesik="' + tslEsc(tslP(tslD.desiOverText)) + '"' +
          ' data-tsl-t-desiesiksinir="' + tslEsc(tslP(tslD.desiOverLimitText)) + '" data-tsl-t-desisinir="' + tslEsc(tslP(tslD.desiLimitText)) + '"'
        : "")
    : (tslKargosuz && tslId ? ' data-mx-id="' + tslEsc(tslId) + '" data-mx-kargosuz="1"' : "") + " hidden");
var tslHazirlik = tslGoster && tslHz > 0 && tslUrunHz !== null
  ? '<p class="modulexTslPrep"><span class="material-symbols-outlined" aria-hidden="true">schedule</span><span>' +
    tslSablon(tslP(tslD.prepText), { gun: tslLtr(String(tslHz)) }) + "</span></p>"
  : "";
html = html.replace(/\{\{tslRoot\}\}/g, function () { return tslRoot; });
html = html.replace(/\{\{tslBolge\}\}/g, function () { return tslBolgeHtml; });
html = html.replace(/\{\{tslAlt\}\}/g, function () { return tslAltHtml; });
html = html.replace(/\{\{tslHazirlik\}\}/g, function () { return tslHazirlik; });
html = html.replace(/\{\{tslKargo\}\}/g, function () {
  return (tslKargo ? '<p class="modulexTslShip" data-tsl-kargo-satir><span class="material-symbols-outlined" aria-hidden="true">local_shipping</span><span data-tsl-kargo-metin>' + tslKargo + "</span></p>" : "") + tslPaket;
});
html = html.replace(/\{\{tslStok\}\}/g, function () {
  return tslGoster && tslTukendi ? '<p class="modulexTslSoldout">' + tslEsc(tslP(tslD.soldOutText)) + "</p>" : "";
});
