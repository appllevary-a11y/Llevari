/* LLV-VISTA-PREVIA: boton en las imagenes + zoom + boton atras */
(function () {
  var histOn = false, ov = null, im = null;
  window.llvAbrirVista = function (s) { abrir(s); };
  window.llvCerrarVista = function () { limpiar(); };
  var S = 1, TX = 0, TY = 0, mode = "", d0 = 0, s0 = 1, px = 0, py = 0, mov = 0, lastTap = 0, tapT = 0;
  function aplicar() { if (im) im.style.transform = "translate(" + TX + "px," + TY + "px) scale(" + S + ")"; }
  function reset() { S = 1; TX = 0; TY = 0; aplicar(); }
  function limpiar() { clearTimeout(tapT); if (ov) { ov.remove(); ov = null; im = null; } }
  function cerrar() { if (!ov) return; limpiar(); if (histOn) { histOn = false; try { history.back(); } catch (e) {} } }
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
  }

  /* ---- boton en las imagenes ---- */
  var lista = [], raf = 0;
  var ICONO = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  function grande(i) { return i.src && !i.classList.contains("hidden") && i.offsetWidth >= 70 && i.offsetHeight >= 70; }
  function sincronizar() {
    lista = lista.filter(function (p) {
      if (!p.i.isConnected) { p.b.remove(); return false; }
      p.b.style.display = grande(p.i) ? "flex" : "none";
      return true;
    });
  }
  function agregar(i) {
    /* LLV-SIN-VISTA */
    if (i.closest('#layoutAnimacion, [id*="oader"], [class*="loader"], [id*="plash"], [class*="splash"]')) return;
    var s = i.getAttribute("src") || "";
    if (!/^(https?|data):/.test(s) && /logo/i.test(s)) return;
    if (i.dataset.llvv || i.closest("#llvVista") || i.closest(".hero-slider-wrap")) return;
    var padre = i.closest(".sug-row") || i.closest(".product-row-card") || i.parentElement; if (!padre) return;
    i.dataset.llvv = "1";
    if (getComputedStyle(padre).position === "static") padre.style.position = "relative";
    var b = document.createElement("button");
    b.type = "button"; b.className = "llvv-btn"; b._i = i; b.setAttribute("aria-label", "Ver imagen"); b.innerHTML = ICONO;
    b.style.cssText = "position:absolute;top:8px;right:8px;width:34px;height:34px;border-radius:12px;border:1px solid rgba(255,255,255,.35);padding:0;background:rgba(20,12,40,.45);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);box-shadow:0 2px 8px rgba(0,0,0,.3);display:none;align-items:center;justify-content:center;z-index:5;cursor:pointer;-webkit-tap-highlight-color:transparent";
    if (padre.classList.contains("sug-row")) { b.style.top = "6px"; b.style.left = "6px"; b.style.right = "auto"; }
    if (padre.classList.contains("product-row-card")) { b.style.top = "4px"; b.style.right = "6px"; b.style.width = "28px"; b.style.height = "28px"; b.style.borderRadius = "10px"; }
    ["click", "touchstart", "touchend", "pointerdown", "pointerup", "mousedown", "mouseup"].forEach(function (ev) {
      b.addEventListener(ev, function (e) { e.stopPropagation(); if (ev === "click") { e.preventDefault(); abrir(i.currentSrc || i.src); } }, ev === "touchstart" ? { passive: true } : false);
    });
    padre.appendChild(b);
    lista.push({ i: i, b: b });
    i.addEventListener("load", sincronizar);
  }
  function revisar() {
    raf = 0;
    document.querySelectorAll("img").forEach(function (i) { if (!i.dataset.llvv && !i.closest("#llvVista") && (i.offsetWidth >= 70 || !i.complete)) agregar(i); });
    sincronizar();
  }
  function pedir() { if (!raf) raf = requestAnimationFrame(revisar); }
  try { new MutationObserver(pedir).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "src"] }); } catch (e) {}
  window.addEventListener("load", pedir);
  setTimeout(pedir, 600);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") cerrar(); });
})();
/* /LLV-VISTA-PREVIA */

/* LLV-VISTA-BOTON-PRIORIDAD: el boton gana el toque en tarjetas de locales */
(function () {
  function btnDe(e) { return e.target && e.target.closest ? e.target.closest(".llvv-btn") : null; }
  ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend"].forEach(function (ev) {
    window.addEventListener(ev, function (e) { if (btnDe(e)) e.stopImmediatePropagation(); }, { capture: true, passive: true });
  });
  window.addEventListener("click", function (e) {
    var b = btnDe(e); if (!b || !b._i) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (window.llvAbrirVista) window.llvAbrirVista(b._i.currentSrc || b._i.src);
  }, true);
})();
/* /LLV-VISTA-BOTON-PRIORIDAD */
