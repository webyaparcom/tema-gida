/* eticaret-kampanya-firsat v1.0.0 (25 Kas 2026, parite #25 — Ticimax/IdeaSoft «X al Y ode», sepette indirim, hediye urun).
   PDP (urun detayi) kampanya paneli: bu urune uyan SIMDI gecerli miktar bazli kampanyalar kart kart — «3 Al 2 Öde» (her 3
   uygun urunde en ucuz 1 bedava, «3 adet sepete ekle»), «1.500 ₺ ve uzeri sepette %10», «750 ₺ ve uzeri alisveriste hediye».
   Istemci her karta canli sepet durumunu yazar (MxStore.kampanya.durum: «1 urun daha ekleyin» / «X ₺ daha» + ilerleme /
   «Sepetinizde uygulandi: −X»).
   Kaynak: site belgesi matrix/magaza-kampanya.json → render webmakerdata["magaza-kampanya"] ({ surum, kampanyalar:[…] });
   yonetim admin-kampanyalar (/api/admin/data/magaza-kampanya). Kural ham/src/mx-store.js kampanyaNormal / kampanyaGecerli
   ile AYNI (asagidaki KURAL KOPYASI; test esitligi denetler).
   Uyan kampanya: urunler listesinde bu urun olan her tip + urunler bos (site geneli) sepet / esikli hediye kampanyasi.
   Uyan kampanya yoksa ya da urunun fiyati yoksa modul gizli basilir: PDP sablonuna bir kez eklemek yeter.
   Kok data-mx-kampanyalar (MxStore mxKampanyaV1 defteri) + her kartta data-mx-kampanya-rozet (sure bitince MxStore gizler).
   Sayi bicimi MxStore.para ile ayni (tr/ar «1.234,50», diger «1,234.50»); tutar ve tarih <bdi dir="ltr"> icinde. */
var kfD = json.desing || {};
var kfL = json.lang || "tr";
var kfPg = page && typeof page === "object" ? page : {};

function kfEsc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
    .replace(/\{\{/g, "&#123;&#123;");
}
function kfP(v) { return wmPickLang(v, kfL); }
function kfTrue(v, varsayilan) {
  if (v === undefined || v === null || v === "") { return varsayilan; }
  return v === true || String(v).toLowerCase() === "true";
}

/* KURAL KOPYASI — ham/src/mx-store.js kampanyaNormal / kampanyaGecerli (parite #25). Elle degistirme: kaynakla
   birlikte guncellenir, test (webmodules/test/eticaret-kampanya.test.js) ciktilarin esitligini denetler. */
var KF_KAMPANYA_MAX = 20;
var KF_KAMPANYA_URUN_MAX = 200;
var KF_KAMPANYA_TIPLERI = ["xaly", "sepet", "hediye"];
function kfYuvarla2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}
function kfKampanyaMetin(v, sinir) {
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

function kfKampanyaDil(v, dil) {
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

function kfKampanyaTarih(v, gunSonu) {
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

function kfKampanyaPozitif(v) {
  var n = Number(v);
  return isFinite(n) && n > 0 ? kfYuvarla2(n) : 0;
}

function kfKampanyaNormal(v) {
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
  for (var i = 0; i < ham.length && out.length < KF_KAMPANYA_MAX; i++) {
    var x = ham[i];
    if (!x || typeof x !== "object") {
      continue;
    }
    var id = String(x.id == null ? "" : x.id).replace(/^\s+|\s+$/g, "").toLowerCase();
    var tip = KF_KAMPANYA_TIPLERI.indexOf(x.tip) !== -1 ? x.tip : "";
    var ad = kfKampanyaMetin(x.ad, 60);
    if (!/^[a-z0-9_-]{1,40}$/.test(id) || !tip || !ad || gorulen[id] || x.aktif === false) {
      continue;
    }
    var bas = kfKampanyaTarih(x.baslangic, false);
    var bit = kfKampanyaTarih(x.bitis, true);
    if ((bas !== null && !isFinite(bas)) || (bit !== null && !isFinite(bit)) || (bas !== null && bit !== null && bit < bas)) {
      continue;
    }
    var k = { id: id, tip: tip, ad: ad };
    var ac = kfKampanyaMetin(x.aciklama, 160);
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
      for (var u = 0; u < x.urunler.length && urunler.length < KF_KAMPANYA_URUN_MAX; u++) {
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
      var esik = kfKampanyaPozitif(x.esik);
      var it = x.indirimTip === "tutar" ? "tutar" : (x.indirimTip === "yuzde" ? "yuzde" : "");
      var deger = kfKampanyaPozitif(x.deger);
      if (!esik || !it || !deger || (it === "yuzde" && deger > 90)) {
        continue;
      }
      k.esik = esik;
      k.indirimTip = it;
      k.deger = deger;
      var mx = kfKampanyaPozitif(x.maxIndirim);
      if (mx && it === "yuzde") {
        k.maxIndirim = mx;
      }
    } else {
      var h = x.hediye && typeof x.hediye === "object" ? x.hediye : null;
      var hid = h ? String(h.id == null ? "" : h.id).replace(/^\s+|\s+$/g, "") : "";
      var had = h ? kfKampanyaMetin(h.ad, 80) : null;
      var hesik = Number(x.esik);
      hesik = isFinite(hesik) && hesik > 0 ? kfYuvarla2(hesik) : 0;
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
      var hdeg = kfKampanyaPozitif(h.deger);
      if (hdeg) {
        k.hediye.deger = hdeg;
      }
    }
    gorulen[id] = true;
    out.push(k);
  }
  return out;
}

function kfKampanyaGecerli(k, simdi) {
  var t = simdi == null ? Date.now() : Number(simdi);
  var bas = kfKampanyaTarih(k.baslangic, false);
  var bit = kfKampanyaTarih(k.bitis, true);
  return !(bas !== null && t < bas) && !(bit !== null && t > bit);
}


/* MxStore.para ile ayni bicim (Intl yerine elle — sunucu ICU'suna bagli kalmasin) */
function kfPara(n) {
  var x = kfYuvarla2(n);
  var p = Math.abs(x).toFixed(2).split(".");
  var trBicim = kfL === "tr" || kfL === "ar";
  var tam = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, trBicim ? "." : ",");
  var cur = kfD.currency != null ? String(kfD.currency) : "₺";
  return (x < 0 ? "−" : "") + tam + (trBicim ? "," : ".") + p[1] + (cur ? " " + cur : "");
}
function kfYuzde(n) {
  var m = String(kfYuvarla2(n));
  return kfL === "tr" ? "%" + m.replace(".", ",") : m + "%";
}
function kfLtr(s) { return '<bdi dir="ltr">' + kfEsc(s) + "</bdi>"; }
/* tarih: tr «31.12.2026», ar «31/12/2026», diger «2026-12-31» (yalniz YYYY-AA-GG basi okunur) */
function kfTarih(v) {
  var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ""));
  if (!m) { return ""; }
  if (kfL === "tr") { return m[3] + "." + m[2] + "." + m[1]; }
  if (kfL === "ar") { return m[3] + "/" + m[2] + "/" + m[1]; }
  return m[1] + "-" + m[2] + "-" + m[3];
}
/* {anahtar} sablonu: degerler ONCEDEN kacisli HTML (bdi) — metnin kendisi kacislanir */
function kfSablon(sablon, deg) {
  var parca = String(sablon || "").split(/(\{[a-z]+\})/);
  var out = "";
  for (var i = 0; i < parca.length; i++) {
    var m = /^\{([a-z]+)\}$/.exec(parca[i]);
    out += m && Object.prototype.hasOwnProperty.call(deg, m[1]) ? deg[m[1]] : kfEsc(parca[i]);
  }
  return out;
}

var kfHam = [];
try {
  var kfDoc = webmakerdata["magaza-kampanya"];
  if (kfDoc && Array.isArray(kfDoc.kampanyalar)) { kfHam = kfDoc.kampanyalar.slice(0, 20); }
} catch (kfE) { kfHam = []; }
var kfListe = kfKampanyaNormal(kfHam);
var kfSimdi = Date.now();
var kfId = kfPg.id != null ? String(kfPg.id) : "";
var kfFiyat = Number(kfPg.price);
var kfTukendi = kfPg.stock_status === "out_of_stock";
var kfUyan = [];
for (var kfi = 0; kfi < kfListe.length && kfId; kfi++) {
  var kfK = kfListe[kfi];
  if (!kfKampanyaGecerli(kfK, kfSimdi)) { continue; }
  var kfOzel = kfK.urunler.length > 0 && kfK.urunler.indexOf(kfId) !== -1;
  var kfGenel = !kfK.urunler.length && (kfK.tip === "sepet" || (kfK.tip === "hediye" && kfK.esik > 0));
  if (kfOzel || kfGenel) { kfUyan.push(kfK); }
}
/* sira: urune ozel once, sonra xaly > hediye > sepet */
var kfSira = { xaly: 0, hediye: 1, sepet: 2 };
kfUyan.sort(function (a, b) {
  var oa = a.urunler.length ? 0 : 1;
  var ob = b.urunler.length ? 0 : 1;
  return oa - ob || kfSira[a.tip] - kfSira[b.tip];
});
var kfGoster = kfUyan.length > 0 && isFinite(kfFiyat) && kfFiyat > 0;

var kfKartlar = "";
if (kfGoster) {
  for (var kfj = 0; kfj < kfUyan.length; kfj++) {
    var kfX = kfUyan[kfj];
    var kfXad = kfKampanyaDil(kfX.ad, kfL);
    var kfXac = kfKampanyaDil(kfX.aciklama, kfL);
    var kfXikon = kfX.tip === "xaly" ? "local_offer" : (kfX.tip === "hediye" ? "redeem" : "savings");
    var kfXkural = "";
    var kfXdugme = "";
    if (kfX.tip === "xaly") {
      kfXkural = kfSablon(kfP(kfD.xalyText), { al: kfLtr(kfX.al), ode: kfLtr(kfX.ode), bedava: kfLtr(kfX.al - kfX.ode) });
      if (kfTrue(kfD.sepetDugmesi, true)) {
        kfXdugme = '<button type="button" class="modulexKfAdd" data-kf-ekle="' + kfX.al + '"' + (kfTukendi ? " disabled" : "") + ">" +
          '<span class="material-symbols-outlined" aria-hidden="true">add_shopping_cart</span><span>' +
          kfEsc(kfTukendi ? kfP(kfD.soldOutText) : String(kfP(kfD.addText)).replace("{adet}", String(kfX.al))) + "</span></button>";
      }
    } else if (kfX.tip === "sepet") {
      var kfXind = kfX.indirimTip === "yuzde" ? kfYuzde(kfX.deger) : kfPara(kfX.deger);
      kfXkural = kfSablon(kfP(kfD.sepetText), { esik: kfLtr(kfPara(kfX.esik)), indirim: kfLtr(kfXind) });
      if (kfX.maxIndirim) { kfXkural += " " + kfSablon(kfP(kfD.maxText), { tutar: kfLtr(kfPara(kfX.maxIndirim)) }); }
    } else {
      var kfXhAd = '<strong>' + kfEsc(kfKampanyaDil(kfX.hediye.ad, kfL)) + "</strong>";
      kfXkural = kfX.esik > 0
        ? kfSablon(kfP(kfD.hediyeEsikText), { esik: kfLtr(kfPara(kfX.esik)), hediye: kfXhAd })
        : kfSablon(kfP(kfD.hediyeUrunText), { hediye: kfXhAd });
      if (kfX.hediye.deger) { kfXkural += " " + kfSablon(kfP(kfD.degerText), { tutar: kfLtr(kfPara(kfX.hediye.deger)) }); }
    }
    var kfXbitis = kfX.bitis ? kfTarih(kfX.bitis) : "";
    kfKartlar += '<li class="modulexKfCard modulexKfCard--' + kfX.tip + '" data-kf-kart="' + kfEsc(kfX.id) + '" data-kf-tip="' + kfX.tip + '" data-mx-kampanya-rozet="' + kfEsc(kfX.id) + '">' +
      '<span class="modulexKfIcon material-symbols-outlined" aria-hidden="true">' + kfXikon + "</span>" +
      '<div class="modulexKfBody">' +
      '<h3 class="modulexKfName">' + kfEsc(kfXad) + "</h3>" +
      '<p class="modulexKfRule">' + kfXkural + "</p>" +
      (kfXac ? '<p class="modulexKfDesc">' + kfEsc(kfXac) + "</p>" : "") +
      (kfXbitis ? '<p class="modulexKfEnd"><span class="material-symbols-outlined" aria-hidden="true">event</span>' + kfSablon(kfP(kfD.bitisText), { tarih: kfLtr(kfXbitis) }) + "</p>" : "") +
      '<div class="modulexKfLive" data-kf-canli hidden><p class="modulexKfLiveText" data-kf-canli-metin></p>' +
      '<div class="modulexKfBar" data-kf-bar hidden aria-hidden="true"><span class="modulexKfFill" data-kf-fill></span></div></div>' +
      "</div>" + kfXdugme + "</li>";
  }
}
var kfAd = kfP(kfPg.name);
var kfRoot = ' id="modulex-kf-{{id}}" data-kf-kok="1" data-mx-kampanyalar="' + kfEsc(JSON.stringify(kfHam)) + '"' +
  (kfGoster
    ? ' data-mx-id="' + kfEsc(kfId) + '" data-kf-fiyat="' + kfFiyat + '" data-kf-ad="' + kfEsc(kfAd) + '"' +
      ' data-kf-img="' + kfEsc(kfPg.image ? String(kfPg.image) : "") + '" data-kf-url="' + kfEsc(kfPg.url || "") + '"' +
      ' data-kf-lang="' + kfEsc(kfL) + '" data-kf-cur="' + kfEsc(kfD.currency != null ? kfD.currency : "₺") + '"' +
      ' data-kf-t-eksik="' + kfEsc(kfP(kfD.xalyEksikText)) + '"' +
      ' data-kf-t-tutar="' + kfEsc(kfP(kfD.eksikTutarText)) + '" data-kf-t-uygulandi="' + kfEsc(kfP(kfD.uygulandiText)) + '"' +
      ' data-kf-t-hediye="' + kfEsc(kfP(kfD.hediyeUygulandiText)) + '" data-kf-t-added="' + kfEsc(kfP(kfD.addedText)) + '"' +
      (kfTukendi ? ' data-kf-tukendi="1"' : "")
    : " hidden");
html = html.replace(/\{\{kfRoot\}\}/g, function () { return kfRoot; });
html = html.replace(/\{\{kfCards\}\}/g, function () { return kfKartlar; });
