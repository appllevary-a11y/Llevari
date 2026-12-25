/* LLV-ZONA2: aviso al cambiar de ubicacion */
;(function () {
  const leer = () => {
    try {
      if (!miLat || !miLon) return null;
      return { c: String(miCiudad), d: String(miDireccionDesc), a: +miLat, o: +miLon };
    } catch (e) { return null; }
  };
  const cambio = (x, y) => x.c !== y.c || x.d !== y.d ||
    Math.abs(x.a - y.a) > 0.002 || Math.abs(x.o - y.o) > 0.002;
  function aviso() {
    if (document.getElementById("llvZona") || sessionStorage.getItem("llvActualiza")) return;
    const v = document.createElement("div");
    v.id = "llvZona";
    v.style.cssText = "position:fixed;inset:0;z-index:2147483646;background:#fff;color:#0028ff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;font-weight:700;font-size:16px";
    v.innerHTML = '<div style="width:42px;height:42px;border-radius:50%;border:4px solid #dbe1ff;border-top-color:#0028ff"></div><div>Actualizando tu zona…</div>';
    document.body.appendChild(v);
    v.firstChild.animate([{ transform: "rotate(0)" }, { transform: "rotate(360deg)" }], { duration: 700, iterations: Infinity });
    setTimeout(() => v.remove(), 2200);
  }
  let antes = null;
  try { antes = JSON.parse(sessionStorage.getItem("llvZonaUlt")); } catch (e) {}
  setInterval(function () {
    const u = leer();
    if (!u) return;
    if (antes && cambio(antes, u)) aviso();
    if (!antes || cambio(antes, u)) {
      antes = u;
      try { sessionStorage.setItem("llvZonaUlt", JSON.stringify(u)); } catch (e) {}
    }
  }, 300);
})();
