/* LLV-LOADER-PLATO: aviso de carga mientras salen bebidas y sugerencias */
(function () {
  try {
    var st = document.createElement("style");
    st.textContent = "@keyframes llvSpin{to{transform:rotate(360deg)}}#dishCargando{display:flex;align-items:center;gap:12px;margin:18px 4px;padding:14px 16px;border-radius:18px;font-weight:700;font-size:15px;color:var(--c-primary,#6D28D9);background:rgba(124,58,237,.08)}#dishCargando i{width:22px;height:22px;flex:none;border-radius:50%;border:3px solid rgba(124,58,237,.25);border-top-color:#7C3AED;animation:llvSpin .8s linear infinite}";
    document.head.appendChild(st);
    var o = mostrarPlatoPro;
    mostrarPlatoPro = function () {
      var r = o.apply(this, arguments);
      try {
        var old = document.getElementById("dishCargando");
        if (old) old.remove();
        var cont = document.getElementById("modalDishOptions");
        if (!cont) return r;
        var box = document.createElement("div");
        box.id = "dishCargando";
        var sp = document.createElement("i");
        var tx = document.createElement("span");
        tx.textContent = "Cargando complementos y sugerencias…";
        box.appendChild(sp); box.appendChild(tx);
        cont.appendChild(box);
        var t0 = Date.now(), visto = 0;
        var iv = setInterval(function () {
          var md = document.getElementById("modalPlatoPro");
          var ya = document.getElementById("dishSugs") && document.getElementById("dishComp");
          var alguna = document.getElementById("dishSugs") || document.getElementById("dishComp");
          if (alguna && !visto) visto = Date.now();
          var fin = ya || (visto && Date.now() - visto > 1500) || Date.now() - t0 > 12000 || !md || md.classList.contains("hidden");
          if (fin) { clearInterval(iv); var b = document.getElementById("dishCargando"); if (b) b.remove(); }
        }, 150);
      } catch (e) {}
      return r;
    };
  } catch (e) {}
})();
/* /LLV-LOADER-PLATO */
