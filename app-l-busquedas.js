/* LLV-BUSQUEDAS-RECIENTES */
;(function () {
  var K = "llvBusquedas";
  var et = document.getElementById("etBuscador");
  if (!et) return;
  var caja = null;

  function leer() {
    try { return JSON.parse(localStorage.getItem(K)) || []; } catch (e) { return []; }
  }
  function guardar(L) {
    try { localStorage.setItem(K, JSON.stringify(L.slice(0, 6))); } catch (e) {}
  }
  function agregar(t) {
    t = String(t || "").trim().replace(/\s+/g, " ");
    if (t.length < 2 || document.getElementById("listMenuPlatos")) return;
    var low = t.toLowerCase();
    guardar([t].concat(leer().filter(function (x) { return x.toLowerCase() !== low; })));
  }
  function quitar() {
    if (caja) { caja.remove(); caja = null; }
  }
  function el(tag, css, txt) {
    var x = document.createElement(tag);
    x.style.cssText = css;
    if (txt) x.textContent = txt;
    return x;
  }
  function buscar(t) {
    et.value = t;
    quitar();
    et.dispatchEvent(new Event("input", { bubbles: true }));
    agregar(t);
    et.blur();
  }

  function mostrar() {
    quitar();
    var L = leer();
    if (!L.length || et.value.trim() || document.getElementById("listMenuPlatos")) return;
    var osc = window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches;
    var tinta = osc ? "#F5F3FF" : "#14102E";
    var suave = osc ? "#2D2646" : "#F3F0FF";
    var r = et.getBoundingClientRect();
    caja = el("div", "position:fixed;z-index:99990;left:14px;right:14px;top:" + (r.bottom + 10) + "px;box-sizing:border-box;padding:12px 10px 8px;border-radius:24px;max-height:62vh;overflow-y:auto;opacity:0;transform:translateY(-8px);transition:opacity .16s ease,transform .16s ease;box-shadow:0 14px 36px rgba(76,29,149,.28);border:1px solid " + (osc ? "#3B3358" : "#EDE9FE") + ";background:" + (osc ? "#1F1A30" : "#fff") + ";color:" + tinta);

    var enc = el("div", "display:flex;justify-content:space-between;align-items:center;padding:2px 8px 8px");
    enc.appendChild(el("b", "font-size:15px;font-weight:800", "Búsquedas recientes"));
    var tod = el("span", "font-size:13px;font-weight:800;color:#7C3AED;padding:6px 10px;border-radius:12px;background:" + suave, "Borrar todo");
    tod.onpointerdown = function (e) { e.preventDefault(); guardar([]); quitar(); };
    enc.appendChild(tod);
    caja.appendChild(enc);

    L.forEach(function (t, i) {
      var f = el("div", "display:flex;align-items:center;gap:12px;padding:10px 8px;border-radius:16px" + (i ? ";border-top:1px solid " + (osc ? "#2D2646" : "#F3F0FF") : ""));
      f.appendChild(el("div", "flex:0 0 36px;width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:16px;background:" + suave, "🕘"));
      f.appendChild(el("span", "flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:16px;font-weight:700", t));
      var x = el("div", "flex:0 0 32px;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:800;opacity:.55;background:" + suave, "✕");
      x.onpointerdown = function (e) {
        e.preventDefault();
        e.stopPropagation();
        guardar(leer().filter(function (y) { return y !== t; }));
        mostrar();
      };
      f.appendChild(x);
      f.onpointerdown = function (e) { e.preventDefault(); buscar(t); };
      caja.appendChild(f);
    });
    document.body.appendChild(caja);
    requestAnimationFrame(function () {
      if (caja) { caja.style.opacity = "1"; caja.style.transform = "none"; }
    });
  }

  document.addEventListener("pointerdown", function (e) {
    if (!caja || caja.contains(e.target) || e.target === et) return;
    quitar();
    et.blur();
  }, true);
  document.addEventListener("scroll", function () { if (caja) quitar(); }, true);

  et.addEventListener("focus", mostrar);
  et.addEventListener("input", function () { if (et.value.trim()) quitar(); else mostrar(); });
  et.addEventListener("blur", function () { agregar(et.value); setTimeout(quitar, 120); });
  et.addEventListener("keydown", function (e) { if (e.key === "Enter") agregar(et.value); });
})();
