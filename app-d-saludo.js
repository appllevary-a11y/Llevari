/* LLV-SALUDO: frase rotativa en el encabezado */
(function () {
  var nombre = "", i = 0, lock = false;
  function frases() {
    var x = nombre ? ", " + nombre : "";
    return ["\u00A1Qu\u00E9 gusto verte" + x + "!", "\u00BFQu\u00E9 se te antoja" + x + "?", "Hoy mereces un gustito", "R\u00E1pido hasta tu puerta"];
  }
  function poner() {
    var el = document.getElementById("tvSaludo");
    if (!el || lock) return;
    var t = el.textContent || "";
    var m = t.match(/^Hola,\s*(\S+)/);
    if (m) nombre = m[1];
    if (!m && t !== "Entregar en") return;
    lock = true;
    el.textContent = frases()[i % 4];
    lock = false;
  }
  function iniciar() {
    var el = document.getElementById("tvSaludo");
    if (!el) { setTimeout(iniciar, 500); return; }
    try { new MutationObserver(poner).observe(el, { childList: true, characterData: true, subtree: true }); } catch (e) {}
    poner();
    setInterval(function () {
      var e2 = document.getElementById("tvSaludo");
      if (!e2) return;
      i++; lock = true; e2.textContent = frases()[i % 4]; lock = false;
    }, 4000);
  }
  iniciar();
})();
/* /LLV-SALUDO */
