/* eticaret-favorilerim.js — hesap eşitleme katmanının davranış TEK KAYNAĞI (E-V10 favoriler sunucuda, 3 Ara 2026).
 * index.html sonundaki «mxv-favori» bloğu bu dosyanın aynısını gömer: skills/eticaret/script/tools/uye-modul-esitle.js
 * (elle index.html'deki kopyayı düzeltme; burada değiştir → aracı koş).
 * Sözleşme değişmez: liste yine MxStore.favori (localStorage mxFavoriV1) üzerinden çizilir; v2 betiği (kart, sepet
 * mxCartV1, karşılaştır) olduğu gibi kalır. Bu katman yalnız ÜYE oturumu varken yerel listeyi hesaba eşitler:
 *   GET    /api/public/uye/favori                 → [{id, name, price, img, url, stokta, eklenme}]
 *   POST   /api/public/uye/favori {liste:[{id, url, img, name}]} | {urunId, url, img, name} → güncel liste
 *   DELETE /api/public/uye/favori/:urunId         → güncel liste
 * Üç yönlü birleştirme (bu cihazda son eşitlenen kimlikler localStorage mxFavoriSunucuV1 {uye, ids}):
 *   sunucuda var, yerelde yok, daha önce eşitlenmiş → bu cihazda silinmiş: sunucudan DELETE
 *   sunucuda var, yerelde yok, hiç eşitlenmemiş    → başka cihazdan gelmiş: yerele ekle
 *   yerelde var, sunucuda yok                       → POST {liste}
 * Bu sayfadaki ekle/sil/temizle (mx:favori olayı) anında sunucuya yazılır. Bağlantı yalnız MxStore.api ile.
 * Durumlar (kök data-durum): "hazir" (eşitlendi) · "misafir" (oturum yok — liste yalnız bu cihazda) ·
 *   "devre-disi" (API yok / üyelik kullanılamıyor — liste yine yerelde çalışır, T.devre_disi yazılır).
 * kur(kok, T, MxStore, w): kok = modül kökü (#modulex-efv-<id>), T = metinler (desing mxv_* → önek atılmış), w = window.
 * Dönüş: { durum, hazir, esitle(), degisti(detay) }.
 */
(function (kapsam, fabrika) {
  if (typeof module === "object" && module.exports) { module.exports = fabrika; return; }
  (kapsam.MxUyeModul = kapsam.MxUyeModul || {})["eticaret-favorilerim"] = fabrika;
})(typeof window !== "undefined" ? window : this, function kur(kok, T, MxStore, w) {
  "use strict";
  var S = MxStore;
  var BILINEN = "mxFavoriSunucuV1";
  var PARCA = 100;
  var YOL = "/api/public/uye/favori";
  function q(s) { return kok.querySelector(s); }
  function goster(e, acik) {
    if (!e) { return; }
    if (acik) { e.removeAttribute("hidden"); } else { e.setAttribute("hidden", ""); }
  }
  function mesaj(metin, tur) {
    var m = q("[data-mxv-mesaj]");
    if (!m) { return; }
    m.textContent = metin || "";
    m.setAttribute("data-tur", tur || "bilgi");
    goster(m, !!metin);
  }
  function veri(g) { return g && g.data !== undefined ? g.data : g; }
  function hataMetni(err) {
    if (!err) { return T.hata; }
    if (err.status === 429) { return T.yogun; }
    if (err.kod === "zaman-asimi" || err.kod === "ag") { return T.ag; }
    return err.error || T.hata;
  }

  var ozet = { durum: "", hazir: null };
  function durum(d) { kok.setAttribute("data-durum", d); ozet.durum = d; }
  function devreDisi() {
    durum("devre-disi");
    mesaj(T.devre_disi, "bilgi");
  }

  var uye = null;
  var sessiz = false;
  function bilinenOku() {
    try {
      var o = JSON.parse(w.localStorage.getItem(BILINEN) || "null");
      if (!o || !uye || String(o.uye) !== String(uye.id) || !Array.isArray(o.ids)) { return null; }
      var m = {};
      o.ids.forEach(function (id) { m[String(id)] = true; });
      return m;
    } catch (e) { return null; }
  }
  function bilinenYaz(list) {
    try {
      w.localStorage.setItem(BILINEN, JSON.stringify({ uye: uye.id, ids: (list || []).map(function (x) { return String(x.id); }) }));
    } catch (e) { /* depo kapalı: bir sonraki eşitleme yeniden birleştirir */ }
  }
  function kume(list) {
    var m = {};
    (list || []).forEach(function (x) { m[String(x.id)] = true; });
    return m;
  }
  function yereleUygun(x) {
    var u = { id: x.id, name: x.name, price: x.price, img: x.img, url: x.url };
    if (x.stokta === false) { u.stok = "yok"; } else if (x.stokta === true) { u.stok = "var"; }
    return u;
  }
  function gonderUygun(x) { return { id: x.id, url: x.url || "", img: x.img || "", name: x.name || "" }; }

  function esitle() {
    if (!uye) { return Promise.resolve(null); }
    return S.api(YOL, { uyeGerekli: true }).then(function (g) {
      var sunucu = veri(g) || [];
      var yerel = S.favori.oku();
      var yK = kume(yerel);
      var sK = kume(sunucu);
      var bil = bilinenOku();
      var silinecek = sunucu.filter(function (x) { return !yK[x.id] && bil && bil[x.id]; });
      var gelen = sunucu.filter(function (x) { return !yK[x.id] && !(bil && bil[x.id]); });
      var giden = yerel.filter(function (x) { return !sK[x.id]; });
      /* sunucu yeniden eskiye sıralı; eski önce eklenir → en yenisi başa gelir */
      sessiz = true;
      try { gelen.slice().reverse().forEach(function (x) { S.favori.ekle(yereleUygun(x)); }); } finally { sessiz = false; }
      var son = sunucu;
      var zincir = Promise.resolve();
      silinecek.forEach(function (x) {
        zincir = zincir.then(function () {
          return S.api(YOL + "/" + encodeURIComponent(x.id), { method: "DELETE", uyeGerekli: true }).then(function (r) { son = veri(r) || son; });
        });
      });
      for (var i = 0; i < giden.length; i += PARCA) {
        (function (parca) {
          zincir = zincir.then(function () {
            return S.api(YOL, { method: "POST", body: { liste: parca.map(gonderUygun) }, uyeGerekli: true }).then(function (r) { son = veri(r) || son; });
          });
        })(giden.slice(i, i + PARCA));
      }
      return zincir.then(function () {
        bilinenYaz(son);
        durum("hazir");
        mesaj(T.esitlendi, "ok");
        return son;
      });
    }).catch(hata);
  }
  function hata(err) {
    if (err && (err.kod === "api-yok" || err.kod === "uye-kullanilamiyor")) { devreDisi(); return null; }
    if (err && err.status === 401) { uye = null; durum("misafir"); mesaj(T.misafir, "bilgi"); return null; }
    mesaj(hataMetni(err), "hata");
    return null;
  }
  /* mx:favori olayı (MxStore listeDeposu): {kaynak: ekle|tazele|sil|temizle|…, id, liste} */
  function degisti(d) {
    if (sessiz || !uye || ozet.durum !== "hazir" || !d) { return Promise.resolve(null); }
    var istek = null;
    if (d.kaynak === "ekle" && d.id) {
      var x = (d.liste || []).filter(function (u) { return u.id === d.id; })[0] || { id: d.id };
      istek = S.api(YOL, { method: "POST", body: { urunId: x.id, url: x.url || "", img: x.img || "", name: x.name || "" }, uyeGerekli: true });
    } else if (d.kaynak === "sil" && d.id) {
      istek = S.api(YOL + "/" + encodeURIComponent(d.id), { method: "DELETE", uyeGerekli: true });
    } else if (d.kaynak === "temizle") {
      var bil = bilinenOku() || {};
      var zincir = Promise.resolve(null);
      Object.keys(bil).forEach(function (id) {
        zincir = zincir.then(function () { return S.api(YOL + "/" + encodeURIComponent(id), { method: "DELETE", uyeGerekli: true }); });
      });
      istek = zincir.then(function (r) { return r || { data: [] }; });
    }
    if (!istek) { return Promise.resolve(null); }
    return istek.then(function (r) {
      var l = veri(r) || [];
      bilinenYaz(l);
      return l;
    }).catch(hata);
  }

  ozet.esitle = esitle;
  ozet.degisti = degisti;
  if (!S || !S.favori) {
    devreDisi();
    ozet.hazir = Promise.resolve();
    return ozet;
  }
  function apiYok() {
    if (typeof S.api !== "function") { return true; }
    var b = S.apiBilgi ? S.apiBilgi() : { yok: false, uye: true };
    return !!b.yok || b.uye === false;
  }
  if (apiYok()) {
    devreDisi();
    ozet.hazir = Promise.resolve();
    return ozet;
  }
  durum("yukleniyor");
  if (typeof S.favori.abone === "function") { S.favori.abone(degisti); }
  var ben = S.uye && typeof S.uye.ben === "function" ? S.uye.ben() : Promise.resolve(null);
  ozet.hazir = ben.then(function (u) {
    if (apiYok()) { devreDisi(); return null; }
    if (!u) { durum("misafir"); mesaj(T.misafir, "bilgi"); return null; }
    uye = u;
    return esitle();
  });
  return ozet;
});
