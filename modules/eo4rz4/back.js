/* odeme-pro — sunucu tarafi (parite #25, 25 Kas 2026): miktar bazli kampanya tanimi; (parite #30) KDV belgesi.
   Site belgesi matrix/magaza-kampanya.json (render: webmakerdata["magaza-kampanya"]) kok nitelige
   data-mx-kampanyalar olarak yazilir → MxStore mxKampanyaV1 defteri (hesap istemcide: MxStore.kampanya).
   Belge yoksa bos dizi basilir (kaldirilan kampanya defterden duser). En cok 20 kayit, nitelik kacisli.
   Diger yer tutucular eskisi gibi desing'den doldurulur. */
var opKamp = "[]";
try {
  var opKd = typeof webmakerdata === "object" && webmakerdata ? webmakerdata["magaza-kampanya"] : null;
  if (opKd && Array.isArray(opKd.kampanyalar)) {
    opKamp = JSON.stringify(opKd.kampanyalar.slice(0, 20));
  }
} catch (opKe) {
  opKamp = "[]";
}
var opKampEsc = String(opKamp)
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&#39;");
html = html.split("{{opKampanyalar}}").join(' data-mx-kampanyalar="' + opKampEsc + '"');
/* KDV (parite #30): site belgesi magaza-vergi.json → kok nitelik data-mx-vergi (MxStore mxVergiV1). Ozetteki KDV satiri
   urunlerin tahmini KDV'sidir (kampanya + kupon sonrasi; kargo sunucuda hesaplandigi icin dahil degil). Belge yoksa "null". */
var opVer = "null";
try {
  var opVd = typeof webmakerdata === "object" && webmakerdata ? webmakerdata["magaza-vergi"] : null;
  if (opVd && typeof opVd === "object" && !Array.isArray(opVd)) {
    opVer = JSON.stringify(opVd);
  }
} catch (opVe) {
  opVer = "null";
}
var opVerEsc = String(opVer)
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&#39;");
html = html.split("{{opVergi}}").join(' data-mx-vergi="' + opVerEsc + '"');
