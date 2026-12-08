
/* LLV-RESUMEN-EXTRA: agrega al resumen lo elegido en "Algo para tomar" */
(function () {
  var raf = 0;
  function num(t) { return parseFloat(String(t).replace(/[^0-9.]/g, "")) || 0; }
  function money(x) { return "L. " + Number(x).toFixed(2); }
  function pintar() {
    raf = 0;
    var box = document.getElementById("dishResumen");
    if (box == null) return;
    var lista = box.querySelector(".res-lista");
    if (lista == null || lista.querySelector(".res-extra")) return;
    var sel = {};
    try { sel = window.llvSelGet ? window.llvSelGet() : {}; } catch (e) {}
    var nombres = Object.keys(sel);
    if (nombres.length === 0) return;
    var filas = lista.querySelectorAll(".res-fila");
    var prod = 0;
    box.querySelectorAll(".res-tot").forEach(function (t) {
      if (/Productos/.test(t.textContent) && t.lastElementChild) prod = num(t.lastElementChild.textContent);
    });
    var suma = 0;
    filas.forEach(function (f) { var p = f.querySelector(".res-precio"); if (p) suma += num(p.textContent); });
    var extras = 0;
    nombres.forEach(function (n) { extras += Number(sel[n]) || 0; });
    if (filas.length && Math.abs(suma - prod) < 0.01) {
      var p0 = filas[0].querySelector(".res-precio");
      var nuevo = num(p0.textContent) - extras;
      if (p0 && nuevo >= 0) p0.textContent = money(nuevo);
    }
    nombres.forEach(function (n) {
      var q = (window.llvQ && window.llvQ[n]) || 1;
      var f = document.createElement("div"); f.className = "res-fila res-extra";
      var a = document.createElement("span"); a.className = "res-q"; a.textContent = q + "x";
      var i = document.createElement("div"); i.className = "res-info";
      var b = document.createElement("b"); b.textContent = n;
      var s = document.createElement("small"); s.textContent = "🥤 Algo para tomar";
      i.appendChild(b); i.appendChild(s);
      var p = document.createElement("span"); p.className = "res-precio"; p.textContent = money(sel[n]);
      f.appendChild(a); f.appendChild(i); f.appendChild(p);
      lista.appendChild(f);
    });
  }
  function pedir() { if (raf === 0) raf = requestAnimationFrame(pintar); }
  try { new MutationObserver(pedir).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
})();
/* /LLV-RESUMEN-EXTRA */
