/* eticaret-kdv v1.0.0 (25 Kas 2026, parite #30 — OpenCart / WooCommerce «tax class / tax rate» · KDV dahil/haric gosterim).
   PDP (urun detayi) KDV karti: fiyatin yaninda «KDV dahil 4.990,00 ₺» + «KDV hariç 4.158,33 ₺ (KDV %20: 831,67 ₺)» +
   «Vergi sınıfı: Giyim» (belgede sinif adi varsa).
   Oran sirasi (KDV KOPYASI = ham/src/mx-store.js kdvUrun): belgenin vergisiz listesi → 0 · urun detayi kdvOrani ·
   urun detayi vergiSinifi → belgenin sinif orani · (detayda ikisi de yoksa belgenin urunler ozeti) · belge varsayilanOran ·
   belge yoksa Turkiye genel orani %20.
   Kaynak: page (price, kdvOrani, vergiSinifi — R15: products.json satirina degil, urun detayina) + site belgesi
   matrix/magaza-vergi.json → render webmakerdata["magaza-vergi"] (yonetim: Worker genel belge ucu /api/admin/data/magaza-vergi).
   Fiyatlar KDV DAHIL (TR perakende): haric = dahil / (1 + oran/100), KDV = dahil − haric (kurus). Fiyat statik oldugu icin
   satirlar sunucuda basilir (MxStore gerekmez). Kok nitelikleri: data-mx-vergi (belge → MxStore mxVergiV1; yoksa "null":
   kaldirilan kural defterden duser) + data-mx-id / data-mx-kdv (cozulmus oran — sepet ve odeme KDV kirilimi PDP'si gezilen
   urunun oranini bilsin). KDV'siz urun (oran 0) ya da fiyatsiz urun: kart gizli, oran yine defterde. Tutar ve oran
   <bdi dir="ltr"> icinde (ar sayfada rakam/₺ ve yuzde sirasi korunur). */
var ekdvD = json.desing || {};
var ekdvL = json.lang || "tr";
var ekdvPg = page && typeof page === "object" ? page : {};

function ekdvEsc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
    .replace(/\{\{/g, "&#123;&#123;");
}
function ekdvP(v) { return wmPickLang(v, ekdvL); }
function ekdvTrue(v, varsayilan) {
  if (v === undefined || v === null || v === "") { return varsayilan; }
  return v === true || String(v).toLowerCase() === "true";
}
function ekdvDil(v) {
  if (v == null) { return ""; }
  if (typeof v === "string") { return v; }
  return v[ekdvL] || v.tr || v.en || "";
}

/* KDV KOPYASI — ham/src/mx-store.js kampanyaMetin · yuvarla2 · kdvOranNormal · kdvSinifId · kdvNormal · kdvSinifBul · kdvUrun · kdvAyir ·
   kdvYuzde (parite #30; adlar ekdv* onekli). Elle degistirme: kaynakla birlikte guncellenir, test
   (webmodules/test/eticaret-kdv.test.js) ciktilarin esitligini denetler. */
var EKDV_TR = 20;
var EKDV_SINIF_MAX = 20;
var EKDV_URUN_MAX = 500;
function ekdvMetin(v, sinir) {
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

function ekdvYuvarla(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function ekdvOranNormal(v) {
  if (v === undefined || v === null || v === "" || typeof v === "boolean") {
    return null;
  }
  var n = Number(typeof v === "string" ? v.replace(/^\s*%?\s*|\s*%?\s*$/g, "").replace(",", ".") : v);
  return isFinite(n) && n >= 0 && n <= 100 ? Math.round(n * 100) / 100 : null;
}

function ekdvSinifId(v) {
  var s = String(v == null ? "" : v).replace(/^\s+|\s+$/g, "").toLowerCase();
  return /^[a-z0-9_-]{1,40}$/.test(s) ? s : "";
}

function ekdvNormal(v) {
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
  var vo = ekdvOranNormal(ham.varsayilanOran);
  var varsayilan = vo === null ? EKDV_TR : vo;
  var ko = ekdvOranNormal(ham.kargoOrani);
  var siniflar = [];
  var gorulen = {};
  if (Array.isArray(ham.siniflar)) {
    for (var i = 0; i < ham.siniflar.length && siniflar.length < EKDV_SINIF_MAX; i++) {
      var s = ham.siniflar[i];
      if (!s || typeof s !== "object") {
        continue;
      }
      var sid = ekdvSinifId(s.id);
      var so = ekdvOranNormal(s.oran);
      if (!sid || so === null || gorulen[sid]) {
        continue;
      }
      gorulen[sid] = true;
      siniflar.push({ id: sid, ad: ekdvMetin(s.ad, 60), oran: so });
    }
  }
  var vergisiz = [];
  if (Array.isArray(ham.vergisiz)) {
    for (var j = 0; j < ham.vergisiz.length && vergisiz.length < EKDV_URUN_MAX; j++) {
      var vid = String(ham.vergisiz[j] == null ? "" : ham.vergisiz[j]).replace(/^\s+|\s+$/g, "");
      if (vid && vid.length <= 64 && vergisiz.indexOf(vid) === -1) {
        vergisiz.push(vid);
      }
    }
  }
  var urunler = {};
  var say = 0;
  if (ham.urunler && typeof ham.urunler === "object" && !Array.isArray(ham.urunler)) {
    for (var uid in ham.urunler) {
      if (!Object.prototype.hasOwnProperty.call(ham.urunler, uid) || say >= EKDV_URUN_MAX || !uid || uid.length > 64) {
        continue;
      }
      var u = ham.urunler[uid];
      var uo = ekdvOranNormal(u && typeof u === "object" ? u.oran : u);
      var us = u && typeof u === "object" ? ekdvSinifId(u.sinif) : "";
      if (uo === null && !us) {
        continue;
      }
      urunler[uid] = { sinif: us || null, oran: uo };
      say++;
    }
  }
  return { varsayilanOran: varsayilan, kargoOrani: ko === null ? varsayilan : ko, siniflar: siniflar, vergisiz: vergisiz, urunler: urunler };
}

function ekdvSinifBul(k, id) {
  if (!k || !id) {
    return null;
  }
  for (var i = 0; i < k.siniflar.length; i++) {
    if (k.siniflar[i].id === id) {
      return k.siniflar[i];
    }
  }
  return null;
}

function ekdvUrun(k, u) {
  var p = u && typeof u === "object" ? u : {};
  var id = p.id == null ? "" : String(p.id);
  var sid = ekdvSinifId(p.vergiSinifi);
  var s = ekdvSinifBul(k, sid);
  if (k && id && k.vergisiz.indexOf(id) !== -1) {
    return { oran: 0, sinif: sid || null, vergisiz: true, kaynak: "liste" };
  }
  var o = ekdvOranNormal(p.kdvOrani);
  var oran = EKDV_TR;
  var kaynak = "tr";
  if (o !== null) {
    oran = o;
    kaynak = "urun";
  } else if (s) {
    oran = s.oran;
    kaynak = "sinif";
  } else if (k) {
    oran = k.varsayilanOran;
    kaynak = "varsayilan";
  }
  return { oran: oran, sinif: sid || null, vergisiz: oran === 0, kaynak: kaynak };
}

function ekdvAyir(tutar, oran) {
  var d = Number(tutar);
  if (!isFinite(d) || d < 0) {
    d = 0;
  }
  d = ekdvYuvarla(d);
  var r = ekdvOranNormal(oran);
  if (r === null) {
    r = EKDV_TR;
  }
  var haric = ekdvYuvarla(d / (1 + r / 100));
  return { dahil: d, haric: haric, kdv: ekdvYuvarla(d - haric), oran: r };
}

function ekdvYuzde(oran, dil) {
  var x = Math.round((Number(oran) || 0) * 100) / 100;
  var kod = String(dil || "tr").toLowerCase().split(/[-_]/)[0];
  return kod === "tr" ? "%" + String(x).replace(".", ",") : String(x) + "%";
}
/* KDV KOPYASI SONU */

/* MxStore.para ile ayni bicim (Intl yerine elle — sunucu ICU'suna bagli kalmasin; tr ve ar «1.234,50 ₺») */
function ekdvPara(n) {
  var x = Math.round((Number(n) || 0) * 100) / 100;
  var p = Math.abs(x).toFixed(2).split(".");
  var trBicim = ekdvL === "tr" || ekdvL === "ar";
  var tam = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, trBicim ? "." : ",");
  var cur = ekdvD.currency != null ? String(ekdvD.currency) : "₺";
  return (x < 0 ? "−" : "") + tam + (trBicim ? "," : ".") + p[1] + (cur ? " " + cur : "");
}
function ekdvLtr(s) { return '<bdi dir="ltr">' + ekdvEsc(s) + "</bdi>"; }
/* {anahtar} sablonu: degerler ONCEDEN kacisli HTML (bdi) — metnin kendisi kacislanir */
function ekdvSablon(sablon, deg) {
  var parca = String(sablon || "").split(/(\{[a-z]+\})/);
  var out = "";
  for (var i = 0; i < parca.length; i++) {
    var m = /^\{([a-z]+)\}$/.exec(parca[i]);
    out += m && Object.prototype.hasOwnProperty.call(deg, m[1]) ? deg[m[1]] : ekdvEsc(parca[i]);
  }
  /* parcalara bolunen «{{» de kacislanir (motor yer tutucusuna donusmesin) */
  return out.replace(/\{\{/g, "&#123;&#123;");
}

var ekdvBelge = null;
try {
  var ekdvHam = webmakerdata["magaza-vergi"];
  if (ekdvHam && typeof ekdvHam === "object" && !Array.isArray(ekdvHam)) { ekdvBelge = ekdvHam; }
} catch (ekdvE) { ekdvBelge = null; }
var ekdvKural = ekdvNormal(ekdvBelge);
var ekdvId = ekdvPg.id != null ? String(ekdvPg.id) : "";
var ekdvFiyat = Number(ekdvPg.price);
/* urun detayinda oran/sinif yoksa belgenin urunler ozeti (sepet / odeme ile ayni cozum sirasi — MxStore kdvHesapla) */
var ekdvBu = ekdvKural && ekdvId && ekdvKural.urunler[ekdvId] ? ekdvKural.urunler[ekdvId] : null;
var ekdvDetayVar = ekdvOranNormal(ekdvPg.kdvOrani) !== null || !!ekdvSinifId(ekdvPg.vergiSinifi);
var ekdvR = ekdvDetayVar || !ekdvBu
  ? ekdvUrun(ekdvKural, { id: ekdvId, kdvOrani: ekdvPg.kdvOrani, vergiSinifi: ekdvPg.vergiSinifi })
  : ekdvUrun(ekdvKural, { id: ekdvId, kdvOrani: ekdvBu.oran, vergiSinifi: ekdvBu.sinif });
var ekdvGoster = !!ekdvId && isFinite(ekdvFiyat) && ekdvFiyat > 0 && ekdvR.oran > 0;
var ekdvA = ekdvAyir(ekdvGoster ? ekdvFiyat : 0, ekdvR.oran);

var ekdvDahil = "";
var ekdvHaric = "";
var ekdvSinifHtml = "";
if (ekdvGoster) {
  ekdvDahil = ekdvSablon(ekdvP(ekdvD.inclText), { dahil: ekdvLtr(ekdvPara(ekdvA.dahil)) });
  ekdvHaric = ekdvSablon(ekdvP(ekdvD.exclText), {
    haric: ekdvLtr(ekdvPara(ekdvA.haric)), oran: ekdvLtr(ekdvYuzde(ekdvA.oran, ekdvL)), kdv: ekdvLtr(ekdvPara(ekdvA.kdv))
  });
  var ekdvS = ekdvSinifBul(ekdvKural, ekdvR.sinif);
  var ekdvSad = ekdvS ? ekdvDil(ekdvS.ad) : "";
  if (ekdvSad && ekdvTrue(ekdvD.sinifSatiri, true)) {
    ekdvSinifHtml = '<p class="modulexEkdvClass" data-ekdv-sinif="' + ekdvEsc(ekdvS.id) + '">' +
      ekdvSablon(ekdvP(ekdvD.classText), { sinif: "<bdi>" + ekdvEsc(ekdvSad) + "</bdi>" }) + "</p>";
  }
}

var ekdvRoot = ' id="modulex-ekdv-{{id}}" data-ekdv-kok="1" data-mx-vergi="' + ekdvEsc(ekdvBelge ? JSON.stringify(ekdvBelge) : "null") + '"' +
  (ekdvId ? ' data-mx-id="' + ekdvEsc(ekdvId) + '" data-mx-kdv="' + ekdvR.oran + '" data-ekdv-kaynak="' + ekdvR.kaynak + '"' : "") +
  (ekdvGoster
    ? ' data-ekdv-dahil="' + ekdvA.dahil + '" data-ekdv-haric="' + ekdvA.haric + '" data-ekdv-kdv="' + ekdvA.kdv + '"'
    : " hidden");
html = html.replace(/\{\{ekdvRoot\}\}/g, function () { return ekdvRoot; });
html = html.replace(/\{\{ekdvDahil\}\}/g, function () { return ekdvDahil; });
html = html.replace(/\{\{ekdvHaric\}\}/g, function () { return ekdvHaric; });
html = html.replace(/\{\{ekdvSinif\}\}/g, function () { return ekdvSinifHtml; });
