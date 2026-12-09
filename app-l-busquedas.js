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
    var r = et.getBoundingClientRect();
    caja = el("div", "position:fixed;z-index:99990;left:16px;right:16px;top:" + (r.bottom + 8) + "px;background:#fff;color:#14102E;border-radius:18px;padding:8px 6px;box-shadow:0 10px 30px rgba(76,29,149,.25);max-height:60vh;overflow-y:auto");
    var enc = el("div", "display:flex;justify-content:space-between;align-items:center;padding:6px 12px");
    enc.appendChild(el("b", "font-size:14px", "Búsquedas recientes"));
    var tod = el("span", "font-size:13px;font-weight:700;color:#5B21B6;padding:6px", "Borrar todo");
    tod.onpointerdown = function (e) { e.preventDefault(); guardar([]); quitar(); };
    enc.appendChild(tod);
    caja.appendChild(enc);
    L.forEach(function (t) {
      var f = el("div", "display:flex;align-items:center;gap:10px;padding:11px 12px;border-radius:12px;font-size:15px;font-weight:600");
      f.appendChild(el("span", "opacity:.55", "🕘"));
      f.appendChild(el("span", "flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap", t));
      var x = el("span", "padding:4px 8px;font-size:16px;opacity:.5", "✕");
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
  }

  et.addEventListener("focus", mostrar);
  et.addEventListener("input", function () { if (et.value.trim()) quitar(); else mostrar(); });
  et.addEventListener("blur", function () { agregar(et.value); setTimeout(quitar, 120); });
  et.addEventListener("keydown", function (e) { if (e.key === "Enter") agregar(et.value); });
})();
