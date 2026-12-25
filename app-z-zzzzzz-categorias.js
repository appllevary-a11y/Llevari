/* LLV-CATEGORIAS2 */
;(function () {
  const REGLAS = [["Paquetes", "combos?|paquetes?|packs?"],
    ["Bebidas", "bebidas?|refrescos?|jugos?|licuados?|caf[eé]|cappuccino|americano|espresso|latte|macchiato|mocha|frapp?[eé]|smoothie|chai|horchata|agua|sodas?|coca|pepsi"],
    ["Burritos", "burritos?"], ["Tacos", "tacos?"], ["Pupusas", "pupusas?"], ["Baleadas", "baleadas?"],
    ["Hamburguesas", "hamburguesas?"], ["Pizzas", "pizzas?"], ["Bagels", "bagels?"], ["Donas", "donas?"],
    ["Pollo", "pollo|alitas|nuggets|tenders"]].map(r => [r[0], new RegExp("(^|[\\s(])(" + r[1] + ")([\\s),.]|$)", "i")]);
  const ORDEN = ["Bebidas", "Burritos", "Tacos", "Pupusas", "Baleadas", "Hamburguesas", "Pizzas", "Bagels", "Donas", "Pollo", "Otros", "Paquetes"];
  const st = document.createElement("style");
  st.textContent = "#llvCats{display:flex;gap:10px;overflow-x:auto;position:sticky;top:0;z-index:20;padding:10px 2px;background:var(--llv-fondo,#fff);scrollbar-width:none}" +
    "#llvCats::-webkit-scrollbar{display:none}" +
    "#llvCats button{flex:0 0 auto;border:1px solid #e2e8f0;border-radius:999px;padding:11px 20px;background:#fff;color:#1f2937;font:700 14px inherit;font-family:inherit}" +
    "#llvCats button.m{background:#eceef1;border-color:#eceef1}#llvCats button.on{background:#0028ff;border-color:#0028ff;color:#fff}" +
    "#listMenuPlatos.llv-agrupado{display:flex;flex-direction:column}" +
    ".llv-tit{font-size:20px;font-weight:800;margin:18px 4px 10px;scroll-margin-top:72px}";
  document.head.appendChild(st);
  const cat = c => {
    const t = (c.querySelector("h4, .product-name") || c).textContent.trim();
    const r = REGLAS.find(x => x[1].test(t));
    return r ? r[0] : "Otros";
  };
  function revisar() {
    const l = document.getElementById("listMenuPlatos");
    if (!l) return;
    const cards = Array.from(l.querySelectorAll(":scope > .product-row-card"));
    if (!cards.length) return;
    document.querySelectorAll("#contRestaurantes *").forEach(e => e.childNodes.forEach(n => {
      if (n.nodeType === 3 && /\b0 productos/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace("0 productos", cards.length + " productos");
    }));
    const vis = cards.filter(c => c.style.display !== "none" && !c.classList.contains("hidden"));
    const hay = ORDEN.filter(n => vis.some(c => cat(c) === n));
    l.classList.add("llv-agrupado");
    cards.forEach((c, i) => { const o = String((ORDEN.indexOf(cat(c)) + 1) * 1000 + i + 1); if (c.style.order !== o) c.style.order = o; });
    let bar = document.getElementById("llvCats");
    if (!bar) { bar = document.createElement("div"); bar.id = "llvCats"; l.parentNode.insertBefore(bar, l); }
    if (bar.dataset.f === hay.join() && l.querySelectorAll(":scope > .llv-tit").length === hay.length) return;
    bar.dataset.f = hay.join();
    bar.innerHTML = "";
    l.querySelectorAll(":scope > .llv-tit").forEach(e => e.remove());
    const boton = (txt, clase, fn) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = txt; b.className = clase;
      b.onclick = () => { bar.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b && clase !== "m")); fn(); };
      bar.appendChild(b);
    };
    boton("🍴 Menú", "m", () => bar.parentNode.scrollIntoView({ behavior: "smooth", block: "start" }));
    hay.forEach(n => {
      const h = document.createElement("h3");
      h.className = "llv-tit"; h.textContent = n; h.style.order = String((ORDEN.indexOf(n) + 1) * 1000);
      l.appendChild(h);
      boton(n, "", () => h.scrollIntoView({ behavior: "smooth", block: "start" }));
    });
  }
  setInterval(revisar, 400);
})();
