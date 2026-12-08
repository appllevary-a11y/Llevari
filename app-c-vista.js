/* LLV-VISTA-PREVIA: vista previa de imagenes con zoom */
(function () {
  var histOn = false, ov = null, im = null, flag = 0, t = 0, sx = 0, sy = 0;
  var S = 1, TX = 0, TY = 0, mode = "", d0 = 0, s0 = 1, px = 0, py = 0, mov = 0, lastTap = 0, tapT = 0;
  function aplicar() { if (im) im.style.transform = "translate(" + TX + "px," + TY + "px) scale(" + S + ")"; }
  function reset() { S = 1; TX = 0; TY = 0; aplicar(); }
  function limpiar() { clearTimeout(tapT); if (ov) { ov.remove(); ov = null; im = null; } }
  function cerrar() { if (!ov) return; limpiar(); if (histOn) { histOn = false; try { history.back(); } catch (e) {} } }
  window.addEventListener("popstate", function () { if (ov) { histOn = false; limpiar(); } });
  function dist(a, b) { return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); }
  function abrir(src) {
    if (!src || ov) return;
    S = 1; TX = 0; TY = 0; mode = ""; lastTap = 0;
    ov = document.createElement("div");
    ov.id = "llvVista";
    ov.style.cssText = "position:fixed;top:0;left:0;right:0;bottom:0;z-index:100003;background:rgba(10,5,25,.92);display:flex;align-items:center;justify-content:center;padding:16px;overflow:hidden;touch-action:none;-webkit-touch-callout:none;user-select:none";
    im = document.createElement("img");
    im.src = src; im.draggable = false;
    im.style.cssText = "max-width:100%;max-height:86vh;object-fit:contain;border-radius:16px;box-shadow:0 10px 40px rgba(0,0,0,.5);transform-origin:center center;will-change:transform";
    var x = document.createElement("div");
    x.textContent = "\u2715";
    x.style.cssText = "position:absolute;top:calc(env(safe-area-inset-top,0px) + 14px);right:16px;width:42px;height:42px;border-radius:50%;background:rgba(255,255,255,.18);color:#fff;font:700 20px system-ui,sans-serif;display:flex;align-items:center;justify-content:center;z-index:2";
    x.onclick = function (e) { e.stopPropagation(); cerrar(); };
    ov.addEventListener("touchstart", function (e) {
      if (e.target === x) return;
      e.preventDefault();
      if (e.touches.length === 2) { mode = "pinch"; d0 = dist(e.touches[0], e.touches[1]); s0 = S; mov = 99; }
      else if (e.touches.length === 1) { mode = "pan"; px = e.touches[0].clientX; py = e.touches[0].clientY; mov = 0; }
    }, { passive: false });
    ov.addEventListener("touchmove", function (e) {
      e.preventDefault();
      if (mode === "pinch" && e.touches.length === 2) {
        S = Math.max(1, Math.min(5, s0 * dist(e.touches[0], e.touches[1]) / d0));
        if (S === 1) { TX = 0; TY = 0; }
        aplicar();
      } else if (mode === "pan" && e.touches.length === 1) {
        var cx = e.touches[0].clientX, cy = e.touches[0].clientY;
        mov += Math.abs(cx - px) + Math.abs(cy - py);
        if (S > 1) { TX += cx - px; TY += cy - py; aplicar(); }
        px = cx; py = cy;
      }
    }, { passive: false });
    ov.addEventListener("touchend", function (e) {
      if (e.touches.length > 0) { if (e.touches.length === 1) { mode = "pan"; px = e.touches[0].clientX; py = e.touches[0].clientY; mov = 99; } return; }
      var fue = mode; mode = "";
      if (fue === "pinch" && S < 1.05) reset();
      if (fue !== "pan" || mov > 12) return;
      var ahora = Date.now(), c = e.changedTouches[0];
      if (ahora - lastTap < 300) {
        clearTimeout(tapT); lastTap = 0;
        if (S > 1) reset();
        else { S = 2.5; TX = -(c.clientX - window.innerWidth / 2) * (S - 1); TY = -(c.clientY - window.innerHeight / 2) * (S - 1); aplicar(); }
      } else {
        lastTap = ahora;
        clearTimeout(tapT);
        tapT = setTimeout(function () { if (S <= 1.05) cerrar(); }, 300);
      }
    }, { passive: false });
    ov.appendChild(im); ov.appendChild(x);
    document.body.appendChild(ov);
    try { history.pushState({ llvVista: 1 }, ""); histOn = true; } catch (e) {}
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
