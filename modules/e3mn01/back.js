// Find the page with `modulestatus.page` set to true
var pagesettingjson = webmakerdata.pagesetting.data.find(
  function(item) { return item.modulestatus && item.modulestatus.page; },
);
var modulexmenulistactive = true;
var backhtml = "";
if (pagesettingjson) {
  // Iterate over the relevant data to create HTML content
  for (var iterator of webmakerdata[pagesettingjson.path].data) {
    if (iterator.status == "play" && iterator.category == "") {
      if (page.path == iterator.path) {
        backhtml += `<a class="modulex-menulistactive" href="${wxLangInternalHref(
          iterator.path,
        )}">${iterator.name[json.lang]}</a>`;
        modulexmenulistactive = false;
      } else {
        backhtml += `<a href="${wxLangInternalHref(iterator.pathnext || iterator.path)}">${
          iterator.name[json.lang]
        }</a>`;
      }
    }
  }
  if (modulexmenulistactive == true) {
    backhtml =
      `<a class="modulex-menulistactive" href="${wxLangInternalHref('')}">@home@ </a>` +
      backhtml;
  } else {
    backhtml = `<a href="${wxLangInternalHref('')}">@home@ </a>` + backhtml;
  }
  html = html.replace(new RegExp("{{html}}", "g"), backhtml);
}
/* G3 bulgusu (30 Eki 2026): "/slug" ile baslayan IC baglanti dil onekiyle cozulur ("/tr/slug/");
   dis baglanti, "#", "//" ve zaten "/tr/..." ile baslayan yollar aynen kalir. "#kesit" ve "?sorgu" korunur. */
function menuEt3Href(url) {
  var u = url == null ? "" : String(url).trim();
  if (!/^\/(?!\/)/.test(u) || (typeof wmLangInfo === "function" ? (function (m) { return !!m && !wmLangInfo(m[1]).katalogDisi; })(/^\/([a-z]{2,3})(\/|$|[?#])/.exec(u)) : /^\/(tr|en|ar|de|fr|ru|es|it|nl)(\/|$|[?#])/.test(u)) /* G1: dil öneki katalogdan */) {
    return u || "#";
  }
  var tail = "";
  var cut = u.search(/[?#]/);
  if (cut > -1) {
    tail = u.slice(cut);
    u = u.slice(0, cut);
  }
  return wxLangInternalHref(u.replace(/^\/+/, "").replace(/\/+$/, "")) + tail;
}
/* toplinks: desing pipe listesi "Ad|url|Ad|url" -> <a> listesi */
function menuEt3BuildTopLinks(raw, lang) {
  var out = "";
  if (!raw) {
    return out;
  }
  var value = (raw != null && typeof raw === "object" && raw[lang] !== undefined) ? raw[lang] : raw;
  var parts = String(value).split("|");
  for (var ti = 0; ti + 1 < parts.length; ti += 2) {
    out += '<a href="' + menuEt3Href(parts[ti + 1]) + '">' + parts[ti] + "</a>";
  }
  return out;
}
html = html.replace(new RegExp("{{toplinks}}", "g"), menuEt3BuildTopLinks(json.desing.toplinks, json.lang));

/* categoryhtml: data[] kategori agaci -> dropdown <li> listesi
   item: { name: {tr,en}, url, children: [{ name, url }] } */
var categoryhtml = "";
if (json.data && json.data.length) {
  for (var ci = 0; ci < json.data.length; ci++) {
    var cat = json.data[ci];
    var catName = (cat.name && cat.name[json.lang]) || "";
    var catUrl = menuEt3Href(cat.url);
    if (cat.children && cat.children.length) {
      categoryhtml += '<li class="modulex-has-submenu"><a href="' + catUrl + '">' + catName + '</a><ul class="modulex-submenu">';
      for (var si = 0; si < cat.children.length; si++) {
        var sub = cat.children[si];
        var subName = (sub.name && sub.name[json.lang]) || "";
        categoryhtml += '<li><a href="' + menuEt3Href(sub.url) + '">' + subName + "</a></li>";
      }
      categoryhtml += "</ul></li>";
    } else {
      categoryhtml += '<li><a href="' + catUrl + '">' + catName + "</a></li>";
    }
  }
}
html = html.replace(new RegExp("{{categoryhtml}}", "g"), categoryhtml);

/* Dil seçici: ortak {{langbar}} (langBar.js, moduleRender çözer). 20 Kas 2026 (eksik E-22f042fe ile aynı sınıf): burada
   üretilen langhtml index.html'de yer tutucusu olmadığından hiç basılmıyordu (ölü üretim) — kaldırıldı. */
/* G3: statik demo — desing.uyelik === false ise üye giriş / hesap / çıkış öğeleri çizilmez (API yok, üyelik sayfaları kapalı). */
if (json.desing && json.desing.uyelik === false) {
  html = html.replace(/<a [^>]*data-mx-uye-goster[\s\S]*?<\/a>/g, "").replace(/<button [^>]*data-mx-uye-goster[\s\S]*?<\/button>/g, "");
}

/* 16 Kas 2026 (mcp:webmaker/20261116-113333-ovs8): desing.logoimg / logoimgs {dil: dosya} — header'a özel logo (ust-* · menu-2 ile aynı anahtar).
   Boşsa desing.logo / {{logo}} aynen (geriye uyumlu); setting.logo değişmez → footer/SEO/og logosu aynı kalır. */
(function () {
  var d = (json && json.desing) || {};
  var l = d.logoimgs;
  var v = l && typeof l === "object" && l[json.lang] ? l[json.lang] : d.logoimg;
  var s = typeof v === "string" ? v.trim() : "";
  if (!s || !/^[^"'<>\s]+$/.test(s) || /^(javascript|vbscript|file|data):/i.test(s)) return;
  var src = s.charAt(0) === "/" || /^https?:\/\//i.test(s) ? s : "/img/" + s;
  html = html.replace(/\/img\/\{\{logo\}\}/g, function () { return src; });
})();

/* 20 Kas 2026 (parite #33, mcp:webmaker/20261120-030429-gt2c): «Favorilerim» düğmesi ölüydü (işleyicisiz button). desing.favoriUrl
   (slug, ör. "favorilerim") doluysa sepet düğmesiyle aynı kalıpta favoriler sayfasına gider + MxStore sayacı; boşsa çıktı aynen. */
(function () {
  var slug = String((json.desing && json.desing.favoriUrl) || "").replace(/^\/+|\/+$/g, "");
  if (!slug || !/^[a-zA-Z0-9_\/-]+$/.test(slug)) return;
  var href = wxLangInternalHref(slug).replace(/["'<>\\]/g, "");
  html = html.replace(/<button>(\s*<span class="material-symbols-outlined modulex-icon-favori"[\s\S]*?)<\/button>/, function (_m, ic) {
    return '<button type="button" onclick="window.location.href=\'' + href + '\'">' + ic +
      '<span class="modulex-mxbadge" data-mx-favori-sayi data-mx-bos="1" aria-hidden="true">0</span>\n        </button>';
  });
})();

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

/* ---- Kırık taraması (g-20261203-9dd0): başlık arama kutusu ölüydü (form/işleyici yok, /search/ sayfası yok → 404).
   Sitenin yayındaki kategori + ürün adlarından küçük bir dizin kutuya gömülür (data-mx-arama); istemci betiği yazılan
   metinle eşleşenleri kutunun altında bağlantı listesi olarak açar, boş aramada kutuya odaklanır. Sunucu/arama sayfası gerekmez. */
function mxKtAramaVeri() {
  var out = [];
  ["category", "products"].forEach(function (ad) {
    var c = webmakerdata && webmakerdata[ad];
    if (!c || !Array.isArray(c.data)) return;
    c.data.forEach(function (it) {
      if (!it || !it.path || it.status === "pause" || it.menu === false) return;
      var n = it.name;
      var t = n && typeof n === "object" ? (n[json.lang] || n.tr || n.en || "") : String(n || "");
      t = String(t).replace(/<[^>]*>/g, "").replace(/@/g, "").trim();
      if (t) out.push([t, wxLangInternalHref(it.path)]);
    });
  });
  return out.slice(0, 500);
}
function mxKtAramaOzn() {
  var yok = { tr: "Sonuç bulunamadı", en: "No results found", ar: "لا توجد نتائج", de: "Keine Ergebnisse", ru: "Ничего не найдено", fr: "Aucun résultat" };
  var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
  return ' data-mx-arama="' + esc(JSON.stringify(mxKtAramaVeri())) + '" data-mx-arama-yok="' + esc(yok[json.lang] || yok.en) + '"';
}
var MX_KT_ARAMA_BETIK =
  "<script>(function(){function n(s){return String(s||'').toLocaleLowerCase('tr').replace(/\\u0131/g,'i').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'');}" +
  "function b(k){if(k.getAttribute('data-mx-arama-bagli'))return;k.setAttribute('data-mx-arama-bagli','1');var i=k.querySelector('input'),d=k.querySelector('button');if(!i)return;" +
  "var v=[];try{v=JSON.parse(k.getAttribute('data-mx-arama')||'[]');}catch(e){v=[];}" +
  "var u=document.createElement('ul');u.hidden=true;u.setAttribute('aria-live','polite');" +
  "u.style.cssText='position:absolute;top:100%;left:0;right:0;z-index:1000;margin:6px 0 0;padding:6px 0;list-style:none;background:#fff;color:#1b1b1b;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.18);max-height:320px;overflow:auto;text-align:start;font-size:14px;line-height:1.4';" +
  "if(getComputedStyle(k).position==='static')k.style.position='relative';k.appendChild(u);" +
  "function c(){u.hidden=true;u.textContent='';}" +
  "function a(e){if(e)e.preventDefault();var q=n(i.value).trim();if(!q){c();i.focus();return;}var r=[];for(var j=0;j<v.length&&r.length<8;j++){if(n(v[j][0]).indexOf(q)>=0)r.push(v[j]);}" +
  "u.textContent='';if(!r.length){var l=document.createElement('li');l.textContent=k.getAttribute('data-mx-arama-yok')||'-';l.style.cssText='padding:8px 14px;opacity:.75';u.appendChild(l);}" +
  "r.forEach(function(x){var l=document.createElement('li'),h=document.createElement('a');h.href=x[1];h.textContent=x[0];h.style.cssText='display:block;padding:8px 14px;color:inherit;text-decoration:none';l.appendChild(h);u.appendChild(l);});u.hidden=false;}" +
  "if(d)d.addEventListener('click',a);i.addEventListener('keydown',function(e){if(e.key==='Enter')a(e);else if(e.key==='Escape')c();});" +
  "if(k.tagName==='FORM')k.addEventListener('submit',a);document.addEventListener('click',function(e){if(!k.contains(e.target))c();});}" +
  "var s=document.querySelectorAll('[data-mx-arama]');for(var j=0;j<s.length;j++)b(s[j]);})();</script>";
(function () {
  var d = (json && json.desing) || {};
  /* #5 üyelik: giriş/hesap sayfası yayında değilse (tema demosu: back/login pause) düğmeler 404'e gidiyordu → çizme */
  if (d.uyelik !== false && mxKtSayfaVar(d.girisUrl || "login") === false) {
    html = html.replace(/<button [^>]*data-mx-uye-goster[\s\S]*?<\/button>/g, "");
  }
  html = mxKtOluBagSil(html, ["girisUrl", "hesabimUrl", "urlsepet"]);
  /* #4 Favorilerim: favoriUrl boş ya da sayfa yayında değil → işleyicisiz/404 düğme yerine hiç çizme */
  var fav = String(d.favoriUrl || "").replace(/^\/+|\/+$/g, "");
  if (!fav || mxKtSayfaVar(fav) === false) {
    html = html.replace(/<button\b[^>]*>\s*<span class="material-symbols-outlined modulex-icon-favori"[\s\S]*?<\/button>\s*/, "");
  }
  /* #4 «Tüm Kategoriler»: yalnız :hover ile açılıyordu, tıklama etkisizdi (dokunmatikte hiç açılmaz) → aria-expanded aç/kapa */
  html = html.replace(
    '<button class="modulex-cat-btn">',
    '<button type="button" class="modulex-cat-btn" aria-expanded="false" data-mx-kat-dugme onclick="this.setAttribute(\'aria-expanded\',this.getAttribute(\'aria-expanded\')===\'true\'?\'false\':\'true\')">'
  );
  html = html.replace("</style>", "  .modulex-cat-btn[aria-expanded=\"true\"] + .modulex-cat-dropdown {\n    display: block;\n  }\n</style>");
  /* #4 «Tümünü Gör»: işleyicisiz düğme → ürün listesi sayfasına git; liste sayfası yoksa satırı çizme */
  var liste = "";
  var adaylar = [d.tumuUrl, "urunler", "urunlerimiz", "magaza", "koleksiyonlar", "products", "shop"];
  for (var i = 0; i < adaylar.length && !liste; i++) {
    if (adaylar[i] && mxKtSayfaVar(adaylar[i]) === true) liste = String(adaylar[i]).replace(/^\/+|\/+$/g, "");
  }
  html = html.replace(/<li class="modulex-view-all"><button>([\s\S]*?)<\/button><\/li>/, function (_m, ic) {
    if (!liste) return "";
    return '<li class="modulex-view-all"><button type="button" onclick="window.location.href=\'' + wxLangInternalHref(liste).replace(/["'<>\\]/g, "") + "'\">" + ic + "</button></li>";
  });
  /* #4 Ara: form/işleyici yoktu → sitenin kategori + ürün dizininde arama */
  html = html.replace('<div class="modulex-search-box">', function () { return '<div class="modulex-search-box"' + mxKtAramaOzn() + ">"; });
  html += MX_KT_ARAMA_BETIK;
  /* «Tüm Kategoriler» açıkken dışarı tıklanınca kapanır */
  html += "<script>document.addEventListener('click',function(e){var b=document.querySelectorAll('[data-mx-kat-dugme][aria-expanded=\"true\"]');for(var i=0;i<b.length;i++){if(!b[i].parentNode.contains(e.target))b[i].setAttribute('aria-expanded','false');}});</script>";
})();
