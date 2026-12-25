/* LLV-VERTODOS: cargando encima mientras se acomoda el diseño */
;(function () {
  const orig = window.verTodosLosRestaurantes;
  if (typeof orig !== "function" || typeof llvShow !== "function") return;
  window.verTodosLosRestaurantes = function () {
    if (document.getElementById("gridTodosLocales")) return orig.apply(this, arguments);
    const t = llvShow("Preparando tus antojos", { delay: 0, max: 3000 });
    const ini = Date.now();
    const r = orig.apply(this, arguments);
    const reloj = setInterval(function () {
      const listo = document.querySelector("#gridTodosLocales .llv-pil");
      const paso = Date.now() - ini;
      if ((listo && paso > 700) || paso > 3000) { clearInterval(reloj); llvHide(t); }
    }, 100);
    return r;
  };
})();
