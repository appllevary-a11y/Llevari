;(function () {
  const s = document.createElement("style");
  s.textContent = `
.lv-nota{background:#fff!important;border:2px solid #0028ff!important;border-radius:20px!important;box-shadow:0 8px 24px rgba(0,40,255,.12)!important;padding:18px 16px!important}
.lv-nota .lv-titulo{display:flex;align-items:center;gap:10px;font-size:18px!important;color:#111827!important}
.lv-nota .lv-titulo::before{content:"✎";display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;background:#0028ff;color:#fff;font-size:18px}
.lv-nota .lv-titulo+*{color:#4b5563!important;font-size:14px!important;margin-top:6px!important}
.lv-nota button[data-lvn]{background:#eef1ff!important;border:1.5px solid #b9c4ff!important;color:#0a1f8f!important;border-radius:12px!important;padding:11px 15px!important;font-size:14px!important;font-weight:700!important}
.lv-nota button[data-on="1"]{background:#0028ff!important;border-color:#0028ff!important;color:#fff!important}
.lv-nota textarea{background:#f8fafc!important;border:1.5px solid #94a3b8!important;border-radius:14px!important;color:#111827!important;font-size:15px!important}
.lv-nota textarea::placeholder{color:#64748b!important}
.lv-nota textarea:focus{border-color:#0028ff!important;background:#fff!important;outline:3px solid rgba(0,40,255,.18)}`;
  document.head.appendChild(s);
  function vestir() {
    const fila = document.querySelector("[data-lvfila]");
    let caja = fila;
    while (caja && !(caja.querySelector("textarea") && caja.textContent.indexOf("Nota para tu pedido") >= 0)) caja = caja.parentElement;
    if (!caja || caja.classList.contains("lv-nota")) return;
    caja.classList.add("lv-nota");
    const titulo = Array.from(caja.querySelectorAll("div")).find(function (d) { return d.textContent === "Nota para tu pedido"; });
    if (titulo) titulo.classList.add("lv-titulo");
  }
  new MutationObserver(vestir).observe(document.body, { childList: true, subtree: true });
})();
