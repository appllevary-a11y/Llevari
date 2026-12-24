/* LLV-DIAG: solo con ?diag=1 */
;(function () {
  if (!/[?&]diag=1/.test(location.search)) return;
  const b = document.createElement("div");
  b.style.cssText = "position:fixed;top:0;left:0;right:0;max-height:35vh;overflow:hidden;background:rgba(0,0,0,.85);color:#0f0;font:11px monospace;white-space:pre-wrap;z-index:2147483647;pointer-events:none;padding:6px";
  document.body.appendChild(b);
  const log = t => { b.textContent = (new Date().toTimeString().slice(0, 8) + " " + t + "\n" + b.textContent).slice(0, 900); };
  addEventListener("error", e => log("ERROR " + e.message));
  addEventListener("unhandledrejection", e => log("PROMESA " + (e.reason && e.reason.message || e.reason)));
  const w = console.warn;
  console.warn = function () { log("AVISO " + Array.from(arguments).join(" ").slice(0, 150)); w.apply(console, arguments); };
  addEventListener("click", e => {
    const k = e.target.closest && e.target.closest(".llv-mp-card");
    log("toque " + e.target.tagName + "." + String(e.target.className).slice(0, 30));
    if (!k) return;
    log("tarjeta " + (k.querySelector("b") || {}).textContent);
    setTimeout(() => { const m = document.getElementById("modalPlatoPro"); log(m && !m.classList.contains("hidden") ? "ABRIO" : "NO ABRIO"); }, 4000);
  }, true);
  log("diagnostico activo");
})();
