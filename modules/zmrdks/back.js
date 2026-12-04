/* sepet-pro — sunucu tarafi: kupon alani (parite #22, 24 Kas 2026).
   desing.kuponAlani true iken ozet kartina kupon formu + «Kupon indirimi» satiri basilir; varsayilan KAPALI
   (yer tutucular bosalir, cikti eskisiyle ayni). Metinler lang.json (@coupon-*@) — W1/D18.
   desing.demoKuponlar: statik/demo yayinda (mx-api-base="none") gecerli kodlar, "KOD|yuzde|10|minSepet|bitis; ..."
   bicimi (JSON degil — nitelige guvenli). API'li sitede kod Worker'da dogrulanir (/api/public/kupon/dogrula),
   bu liste kullanilmaz. Kural ve depo: ham/src/mx-store.js MxStore.kupon. */
const spDesing = json.desing ?? {};
const spAcik = spDesing.kuponAlani === true || String(spDesing.kuponAlani ?? "").toLowerCase() === "true";
const spEsc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

let spKupon = "";
let spKuponSatir = "";
if (spAcik) {
  const demo = typeof spDesing.demoKuponlar === "string" ? spDesing.demoKuponlar.slice(0, 2000) : "";
  spKupon = `<div class="modulex-sp-coupon" data-sp-coupon data-sp-demo="${spEsc(demo)}"
    data-t-c-applied="@coupon-applied@" data-t-c-removed="@coupon-removed@" data-t-c-yok="@coupon-invalid@"
    data-t-c-pasif="@coupon-invalid@" data-t-c-baslamadi="@coupon-not-started@" data-t-c-suresi-doldu="@coupon-expired@"
    data-t-c-limit="@coupon-limit@" data-t-c-kisi-limit="@coupon-limit@" data-t-c-min-sepet="@coupon-min@"
    data-t-c-bos-sepet="@coupon-invalid@" data-t-c-kurulmamis="@coupon-unavailable@" data-t-c-ag="@coupon-error@">
    <form class="modulex-sp-cform" data-sp-cform novalidate>
      <label class="modulex-sp-clabel" for="sp-kupon-{{id}}">@coupon-label@</label>
      <div class="modulex-sp-crow">
        <input class="mx-input modulex-sp-cinput" id="sp-kupon-{{id}}" type="text" name="kupon"
          autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="32"
          placeholder="@coupon-placeholder@" data-sp-cinput />
        <button type="submit" class="mx-btn mx-btn--secondary modulex-sp-capply" data-sp-capply>@coupon-apply@</button>
      </div>
    </form>
    <div class="modulex-sp-capplied" data-sp-capplied hidden>
      <span class="material-symbols-outlined" aria-hidden="true">sell</span>
      <span class="modulex-sp-ccode" data-sp-ccode></span>
      <button type="button" class="modulex-sp-cremove" data-sp-cremove>@coupon-remove@</button>
    </div>
    <p class="modulex-sp-cmsg" data-sp-cmsg role="status" aria-live="polite"></p>
  </div>`;
  spKuponSatir = `<div class="modulex-sp-line modulex-sp-disc" data-sp-disc-line hidden><dt>@coupon-discount@ <span class="modulex-sp-dcode" data-sp-disc-code></span></dt><dd data-sp-disc></dd></div>`;
}
/* Miktar bazli kampanya (parite #25, 25 Kas 2026): site belgesi matrix/magaza-kampanya.json (render: webmakerdata["magaza-kampanya"])
   kok nitelige yazilir → MxStore mxKampanyaV1 defteri (kural istemcide: MxStore.kampanya). Belge yoksa bos dizi basilir:
   kampanya kaldirilinca eski defter kaydi da silinsin. En cok 20 kayit, nitelik kacisli. */
let spKampanyalar = "[]";
try {
  const kd = typeof webmakerdata === "object" && webmakerdata ? webmakerdata["magaza-kampanya"] : null;
  if (kd && Array.isArray(kd.kampanyalar)) {
    spKampanyalar = JSON.stringify(kd.kampanyalar.slice(0, 20));
  }
} catch (e) {
  spKampanyalar = "[]";
}
html = html.replaceAll("{{spKampanyalar}}", () => ` data-mx-kampanyalar="${spEsc(spKampanyalar)}"`);
/* Tahmini teslim (parite #29, 25 Kas 2026): site belgesi matrix/magaza-teslim.json (render: webmakerdata["magaza-teslim"]) kok
   nitelige → MxStore mxTeslimV1 (hesap istemcide: MxStore.teslim.sepet). Belge yoksa "null": kaldirilan kural defterden duser. */
let spTeslim = "null";
try {
  const td = typeof webmakerdata === "object" && webmakerdata ? webmakerdata["magaza-teslim"] : null;
  if (td && typeof td === "object" && Array.isArray(td.bolgeler)) {
    spTeslim = JSON.stringify(td);
  }
} catch (e) {
  spTeslim = "null";
}
html = html.replaceAll("{{spTeslim}}", () => ` data-mx-teslim="${spEsc(spTeslim)}"`);
/* KDV (parite #30, 25 Kas 2026): site belgesi matrix/magaza-vergi.json (render: webmakerdata["magaza-vergi"]) kok nitelige →
   MxStore mxVergiV1 (kirilim istemcide: MxStore.kdv.sepet — kampanya + kupon sonrasi net + kargo). Belge yoksa "null": KDV
   satiri gizli kalir, kaldirilan kural defterden duser. */
let spVergi = "null";
try {
  const vd = typeof webmakerdata === "object" && webmakerdata ? webmakerdata["magaza-vergi"] : null;
  if (vd && typeof vd === "object" && !Array.isArray(vd)) {
    spVergi = JSON.stringify(vd);
  }
} catch (e) {
  spVergi = "null";
}
html = html.replaceAll("{{spVergi}}", () => ` data-mx-vergi="${spEsc(spVergi)}"`);
html = html.replaceAll("{{spKupon}}", () => spKupon).replaceAll("{{spKuponSatir}}", () => spKuponSatir);
