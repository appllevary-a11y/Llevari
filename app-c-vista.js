/* LLV-VISTA-PREVIA: vista previa de imagenes */
(function () {
  var ov = null, flag = 0, t = 0, sx = 0, sy = 0;
  function cerrar() { if (ov) { ov.remove(); ov = null; } }
  function abrir(src) {
    if (!src || ov) return;
    ov = document.createElement("div");
    ov.id = "llvVista";
    ov.style.cssText = "position:fixed;top:0;left:0;right:0;bottom:0;z-index:100003;background:rgba(10,5,25,.92);display:flex;align-items:center;justify-content:center;padding:16px;-webkit-touch-callout:none;user-select:none";
    var im = document.createElement("img");
    im.src = src;
    im.style.cssText = "max-width:100%;max-height:86vh;object-fit:contain;border-radius:16px;box-shadow:0 10px 40px rgba(0,0,0,.5)";
    var x = document.createElement("div");
    x.textContent = "\u2715";
    x.style.cssText = "position:absolute;top:calc(env(safe-area-inset-top,0px) + 14px);right:16px;width:42px;height:42px;border-radius:50%;background:rgba(255,255,255,.18);color:#fff;font:700 20px system-ui,sans-serif;display:flex;align-items:center;justify-content:center";
    ov.onclick = cerrar;
    ov.appendChild(im); ov.appendChild(x);
    document.body.appendChild(ov);
  }
  function imgDe(e) {
    var i = e.target && e.target.closest ? e.target.closest("img") : null;
    if (!i || !i.src || i.closest("#llvVista")) return null;
    return i;
  }
  document.addEventListener("touchstart", function (e) {
    var i = imgDe(e); if (!i) return;
    var p = e.touches[0]; sx = p.clientX; sy = p.clientY;
    clearTimeout(t);
    t = setTimeout(function () { flag = Date.now(); abrir(i.currentSrc || i.src); }, 450);
  }, { passive: true });
  document.addEventListener("touchmove", function (e) {
    var p = e.touches[0];
    if (Math.abs(p.clientX - sx) > 10 || Math.abs(p.clientY - sy) > 10) clearTimeout(t);
  }, { passive: true });
  ["touchend", "touchcancel"].forEach(function (ev) { document.addEventListener(ev, function () { clearTimeout(t); }, { passive: true }); });
  document.addEventListener("contextmenu", function (e) { if (imgDe(e)) e.preventDefault(); });
  document.addEventListener("click", function (e) {
    if (Date.now() - flag < 800) { e.stopPropagation(); e.preventDefault(); flag = 0; return; }
    if (ov) return;
    var hero = document.getElementById("modalHeroImg");
    if (!hero || hero.classList.contains("hidden") || !hero.src) return;
    var md = document.getElementById("modalPlatoPro");
    if (!md || md.classList.contains("hidden")) return;
    var cont = hero.parentElement;
    if (!cont || !cont.contains(e.target)) return;
    if (e.target.closest("button,a,.circle-btn,[onclick]")) return;
    abrir(hero.currentSrc || hero.src);
  }, true);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") cerrar(); });
})();
/* /LLV-VISTA-PREVIA */
