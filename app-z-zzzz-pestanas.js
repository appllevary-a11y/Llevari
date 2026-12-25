/* LLV-PESTANAS: En Proceso e Historial */
;(function () {
  const ico = d => 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>') + '") center/contain no-repeat';
  const reloj = ico('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>');
  const recibo = ico('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>');
  const st = document.createElement("style");
  st.textContent = ".llv-tab::before{content:'';width:18px;height:18px;background:currentColor;flex:none}" +
    ".llv-tab0::before{-webkit-mask:" + reloj + ";mask:" + reloj + "}.llv-tab1::before{-webkit-mask:" + recibo + ";mask:" + recibo + "}" +
    ".llv-tab::after{content:'';position:absolute;left:22%;right:22%;bottom:-1px;height:3px;border-radius:3px;background:#3d5afe;transform:scaleX(0);transition:transform .25s}" +
    "";
  document.head.appendChild(st);
  const poner = (e, lista) => Object.entries(lista).forEach(([p, v]) => e.style.setProperty(p, v, "important"));
  const hoja = t => Array.from(document.querySelectorAll("body button, body div, body span, body a")).find(e => !e.children.length && e.textContent.trim() === t && e.getClientRects().length);
  setInterval(function () {
    const a = hoja("En Proceso"), b = hoja("Historial");
    if (!a || !b) return;
    let barra = a.parentElement;
    while (barra && !barra.contains(b)) barra = barra.parentElement;
    if (!barra || barra === document.body) return;
    const tabs = [a, b].map(x => { while (x.parentElement !== barra) x = x.parentElement; return x; });
    const lista = document.getElementById("listContHistorial");
    const tx = lista ? lista.textContent : ""; const hist = /en curso/i.test(tx) ? false : /Cancelado|Entregado/.test(tx) ? true : window.llvTab === 1;
    const oscuro = matchMedia("(prefers-color-scheme: dark)").matches;
    poner(barra, { display: "flex", background: "rgba(128,128,128,.14)", "border-radius": "18px", border: "0", "box-shadow": "none", padding: "5px" });
    Array.from(barra.children).forEach(c => { if (!tabs.includes(c)) poner(c, { display: "none" }); });
    tabs.forEach(function (t, i) {
      const activo = (i === 1) === hist;
      const color = activo ? "#fff" : (oscuro ? "#8b93a7" : "#64748b");
      t.classList.add("llv-tab", "llv-tab" + i);
      t.classList.toggle("llv-on", activo);
      poner(t, { flex: "1", position: "relative", display: "flex", "align-items": "center", "justify-content": "center", gap: "8px", height: "48px", background: activo ? "#0028ff" : "transparent", border: "0", "border-radius": "14px", "box-shadow": "none", "font-weight": activo ? "800" : "600", color: color, "-webkit-text-fill-color": color });
      t.querySelectorAll("*").forEach(x => poner(x, { color: color, "-webkit-text-fill-color": color, background: "transparent" }));
    });
  }, 200);
})();
/* LLV-TAB: recordar la pestana tocada */
addEventListener("click", function (e) {
  const t = e.target.closest && e.target.closest(".llv-tab");
  if (t) window.llvTab = t.classList.contains("llv-tab1") ? 1 : 0;
}, true);
