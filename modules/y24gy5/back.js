/* eticaret-karsilastir — ürün karşılaştırma sayfası (20 Kas 2026, parite #34 · görev mcp:webmaker/20261120-030429-gt2c; OpenCart/Ticimax).
   Liste TARAYICIDA MxStore.karsilastir (ham mx-store.js, localStorage mxKarsilastirV1; en çok 4 ürün, misafir — sunucuya veri gitmez).
   Ürünler PDP «Karşılaştır» düğmesiyle (eticaret-urun-detay desing.karsilastirDugme) ya da bu sayfada favorilerden eklenir.
   Sunucu yalnız yapılandırmayı yazar: dil, para simgesi, favorilerden ekleme açık mı. Boş listedeki bağlantı desing.urunlerUrl (slug).
   «karsilastirma-tablo» ile karıştırma: o modül hizmet paketi karşılaştırmasıdır. Metinler lang.json (@compare-*@). */
const pick = (v) => {
  if (v == null) return "";
  if (typeof v !== "object") return String(v);
  if (typeof wmPickLang === "function") { try { return wmPickLang(v, json.lang) || ""; } catch (e) { /* alt satır */ } }
  return String(v[json.lang] ?? Object.values(v)[0] ?? "");
};
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const des = json.desing || {};
const dogru = (v) => v === true || String(v).toLowerCase() === "true";
const icAdres = (slug) => {
  const s = String(slug ?? "").trim().replace(/^\/+|\/+$/g, "");
  if (!s || !/^[a-zA-Z0-9_\/-]+$/.test(s)) return "";
  return typeof wxLangInternalHref === "function" ? wxLangInternalHref(s) : `/${s}/`;
};

const veri = {
  dil: String(json.lang || "tr").replace(/[^a-zA-Z-]/g, "").slice(0, 12),
  para: pick(des.para).trim(),
  favoriden: !(des.favoridenEkle === false || String(des.favoridenEkle).toLowerCase() === "false"),
  enUcuz: dogru(des.enUcuzVurgu ?? true),
};
const veriJson = JSON.stringify(veri).replace(/</g, "\\u003c");
const baslik = pick(des.baslik).trim();

html = html
  .replaceAll("{{ekrbaslik}}", () => (baslik ? esc(baslik) : "@compare-title@"))
  .replaceAll("{{ekrurunler}}", () => esc(icAdres(des.urunlerUrl) || "/"))
  .replaceAll("{{ekrveri}}", () => veriJson);
