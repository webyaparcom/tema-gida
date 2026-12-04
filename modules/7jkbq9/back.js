html = html;

/* ---- Kırık taraması (g-20261203-9dd0, 3 Ara 2026): yayında olmayan sayfaya bağlantı basma ----
   mxKtSayfaVar(slug): true = sitede yayında (status play) sayfa var · false = kesin yok (pause ya da hiç yok) · null = veri eksik
   (Worker/eksik koleksiyon) → çağıran dokunmaz. Koleksiyonlar pagesetting'den; menu:false kayıtlar header görünümünden
   süzüldüğü için ham <koleksiyon>.json da okunur (yalnız yerel render; okunamazsa görünüm). */
var mxKtSayfaOnbellek = {};
function mxKtKoleksiyon(ad) {
  if (Object.prototype.hasOwnProperty.call(mxKtSayfaOnbellek, ad)) return mxKtSayfaOnbellek[ad];
  var veri = null;
  try {
    if (typeof fsSync !== "undefined" && fsSync && typeof webDir === "string" && webDir && path && path.join) {
      var f = path.join(webDir, ad + ".json");
      if (fsSync.existsSync(f)) {
        var ham = JSON.parse(fsSync.readFileSync(f, "utf8"));
        if (ham && Array.isArray(ham.data)) veri = ham.data;
      }
    }
  } catch (e) {
    veri = null;
  }
  if (!veri && webmakerdata && webmakerdata[ad] && Array.isArray(webmakerdata[ad].data)) veri = webmakerdata[ad].data;
  mxKtSayfaOnbellek[ad] = veri;
  return veri;
}
function mxKtSayfaVar(slug) {
  var s = String(slug == null ? "" : slug).split(/[?#]/)[0].replace(/^\/+|\/+$/g, "");
  if (!s) return true;
  var ps = webmakerdata && webmakerdata.pagesetting && Array.isArray(webmakerdata.pagesetting.data) ? webmakerdata.pagesetting.data : null;
  if (!ps || !ps.length) return null;
  var eksik = false;
  for (var i = 0; i < ps.length; i++) {
    var ad = ps[i] && ps[i].path;
    if (!ad || !/^[A-Za-z0-9_-]+$/.test(String(ad))) continue;
    var veri = mxKtKoleksiyon(String(ad));
    if (!veri) { eksik = true; continue; }
    for (var j = 0; j < veri.length; j++) {
      var it = veri[j];
      if (it && it.path === s) return it.status !== "pause";
    }
  }
  return eksik ? null : false;
}
/* desing.<ad>Url (slug) yayında değilse o yuvaya giden <a> / onclick'li <button> öğesini kaldırır. */
function mxKtOluBagSil(h, anahtarlar) {
  var d = (json && json.desing) || {};
  for (var i = 0; i < anahtarlar.length; i++) {
    var k = anahtarlar[i];
    var v = d[k];
    if (v != null && typeof v === "object") v = v[json.lang] != null ? v[json.lang] : v.tr;
    if (mxKtSayfaVar(v == null ? "" : v) !== false) continue;
    var yuva = "\\{\\{" + k + "\\}\\}";
    h = h.replace(new RegExp("<a\\b[^>]*href=\"[^\"]*" + yuva + "[^\"]*\"[^>]*>[\\s\\S]*?<\\/a>", "g"), "");
    h = h.replace(new RegExp("<button\\b[^>]*onclick=\"[^\"]*" + yuva + "[^\"]*\"[^>]*>[\\s\\S]*?<\\/button>", "g"), "");
  }
  return h;
}
(function () {
  /* #7 (g-20261203-9dd0): giriş sayfası yayında, kayıt / şifre sıfırlama / hesabım sayfaları değilse (tema demosu: back/kayit,
     sifre-sifirlama · user/hesabim pause) bağlantıları 404'e gidiyordu → yayında olmayan sayfanın bağlantısını çizme.
     «Hesabınız yok mu? Üye olun» satırı bağlantısız anlamsız kalacağı için bütün olarak düşer. */
  var d = (json && json.desing) || {};
  if (mxKtSayfaVar(d.kayitUrl || "kayit") === false) {
    html = html.replace(/<p class="modulex-uyegiris-kayitol">[\s\S]*?<\/p>/, "");
  }
  html = mxKtOluBagSil(html, ["kayitUrl", "sifreUrl", "hesabimUrl", "urunlerUrl"]);
})();
