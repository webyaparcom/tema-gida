/* eticaret-favorilerim v2 — favori / istek listesi sayfası (20 Kas 2026, parite #33 · görev mcp:webmaker/20261120-030429-gt2c).
   v1 tanımsız genel işlevlere (dataListWeb, authStateListenerWeb — bu depoda yok) dayanıyordu ve hiçbir temada çalışmıyordu.
   v2: liste TARAYICIDA MxStore.favori (ham mx-store.js, localStorage mxFavoriV1 — misafir, sunucuya veri gitmez; üyelik gerekmez).
   Sunucu yalnız yapılandırmayı yazar: dil, para simgesi, karşılaştır düğmesi açık mı. Ürünler sayfası adresi desing.urunlerUrl
   (slug), karşılaştırma sayfası bağlantısı desing.karsilastirUrl (slug; boşsa basılmaz). Metinler lang.json (@wishlist-*@ …). */
const pick = (v) => {
  if (v == null) return "";
  if (typeof v !== "object") return String(v);
  if (typeof wmPickLang === "function") { try { return wmPickLang(v, json.lang) || ""; } catch (e) { /* alt satır */ } }
  return String(v[json.lang] ?? Object.values(v)[0] ?? "");
};
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const des = json.desing || {};
const dogru = (v) => v === true || String(v).toLowerCase() === "true";
/* slug → dil önekli iç adres; güvensiz/boş değer → "" */
const icAdres = (slug) => {
  const s = String(slug ?? "").trim().replace(/^\/+|\/+$/g, "");
  if (!s || !/^[a-zA-Z0-9_\/-]+$/.test(s)) return "";
  return typeof wxLangInternalHref === "function" ? wxLangInternalHref(s) : `/${s}/`;
};

const urunler = icAdres(des.urunlerUrl) || "/";
const kars = icAdres(des.karsilastirUrl);
const veri = {
  dil: String(json.lang || "tr").replace(/[^a-zA-Z-]/g, "").slice(0, 12),
  para: pick(des.para).trim(),
  karsilastir: dogru(des.karsilastirDugme),
};
const veriJson = JSON.stringify(veri).replace(/</g, "\\u003c");
const baslik = pick(des.baslik).trim();
const karsLink = kars
  ? `<a class="modulex-efv-kars" href="${esc(kars)}"><span class="material-symbols-outlined" aria-hidden="true">compare_arrows</span>@compare-view@ <b data-mx-karsilastir-sayi data-mx-bos="1">0</b></a>`
  : "";

html = html
  .replaceAll("{{efvbaslik}}", () => (baslik ? esc(baslik) : "@my-favorites@"))
  .replaceAll("{{efvurunler}}", () => esc(urunler))
  .replaceAll("{{efvkarslink}}", () => karsLink)
  .replaceAll("{{efvveri}}", () => veriJson);
