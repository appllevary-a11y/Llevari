/* LLV-VERTODOS: tarjetas fantasma mientras se acomoda el diseño */
;(function () {
  const orig = window.verTodosLosRestaurantes;
  if (typeof orig !== "function") return;
  window.verTodosLosRestaurantes = function () {
    const ya = document.getElementById("gridTodosLocales");
    const r = orig.apply(this, arguments);
    const g = document.getElementById("gridTodosLocales");
    if (ya || !g) return r;
    const f = document.createElement("div");
    f.className = "grid-2";
    f.innerHTML = '<div class="llv-skc" data-llv="1"><div class="llv-sk-img"></div><div class="llv-sk-line w70"></div><div class="llv-sk-line w40"></div></div>'.repeat(4);
    g.parentNode.insertBefore(f, g);
    g.style.display = "none";
    const ini = Date.now();
    const reloj = setInterval(function () {
      const paso = Date.now() - ini;
      if ((g.querySelector(".llv-pil") && paso > 600) || paso > 3000) {
        clearInterval(reloj); f.remove(); g.style.display = "";
      }
    }, 100);
    return r;
  };
})();
