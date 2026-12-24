/* LLV-TARJETA: pedir de nuevo ordenado */
;(function () {
  const poner = (e, css) => css.split(";").forEach(r => {
    const i = r.indexOf(":");
    if (i > 0) e.style.setProperty(r.slice(0, i), r.slice(i + 1), "important");
  });
  const crear = (css, txt) => {
    const e = document.createElement("div");
    poner(e, css);
    if (txt) e.textContent = txt;
    return e;
  };
  const corto = "white-space:nowrap;overflow:hidden;text-overflow:ellipsis;";
  setInterval(function () {
    const c = document.querySelector(".llv-repetir");
    if (!c || c.querySelector(".llv-t2")) return;
    let d;
    try { d = JSON.parse(localStorage.getItem("llvUlt")).d; } catch (e) { return; }
    if (!d) return;
    const local = String(d.restaurante_nombre || "").replace(/\s*\(.*\)/, "").toLowerCase();
    const plato = String(d.nombre_plato || "").split("\n").join(", ")
      .replace(/(\d+)x /g, "$1 × ").replace(/\(([^:()]+: )?/g, "· ").replace(/\)/g, "");
    const fila = crear("display:flex;align-items:center;gap:12px;width:100%;min-width:0");
    fila.className = "llv-t2";
    const ico = crear("flex:none;width:42px;height:42px;border-radius:13px;background:rgba(255,255,255,.16);display:flex;align-items:center;justify-content:center;font-size:22px", "↻");
    const txt = crear("flex:1;min-width:0;text-align:left");
    txt.append(
      crear("font-size:11px;font-weight:600;opacity:.75", "Pedir de nuevo"),
      crear("font-size:16px;font-weight:800;text-transform:capitalize;" + corto, local),
      crear("font-size:13px;opacity:.85;" + corto, plato));
    const btn = crear("flex:none;padding:9px 14px;border-radius:999px;background:#fff;font-size:13px;font-weight:800", "Repetir");
    poner(btn, "color:#0028ff;-webkit-text-fill-color:#0028ff");
    fila.append(ico, txt, btn);
    c.replaceChildren(fila);
    poner(c, "padding:14px;border-radius:18px;min-height:0;background:linear-gradient(135deg,#0028ff,#3d5afe)");
  }, 200);
})();
