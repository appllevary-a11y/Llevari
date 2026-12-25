/* LLV-CATEGORIAS: filtro inteligente del menu */
;(function () {
  const CAT = [["Pizzas","pizzas?|calzones?"],["Hamburguesas","hamburguesas?|burgers?|whopper"],["Pollo","pollo|alitas?|chicken|tenders|nuggets"],
    ["Tacos","tacos?|quesadillas?|nachos|enchiladas?"],["Burritos","burritos?"],["Típicos","baleadas?|pupusas?|catrachas?|tamal(es)?"],
    ["Sándwiches","sandwich(es)?|tortas?|subs?|bagels?|toast|panini|hot ?dog"],["Desayunos","desayunos?|pancakes?|waffles?|huevos?|omelette"],
    ["Carnes","carne|res|cerdo|chuletas?|costillas?|asado|steak|birria"],["Mariscos","camaron(es)?|pescado|mariscos?|ceviche"],["Pastas","pastas?|espagueti|lasagna"],
    ["Ensaladas","ensaladas?"],["Sopas","sopas?|caldo"],["Acompañantes","papas|fries|aros|dips?|twists|salsas?|tajadas|extras?"],
    ["Postres","postres?|pastel(es)?|cake|cheesecake|pie|donas?|donut|galletas?|cookie|brownie|muffin|helado|sundae|croissant|pan"],
    ["Cervezas","cervezas?"],["Bebidas","bebidas?|refrescos?|jugos?|sodas?|coca|pepsi|agua|cafe|coffee|latte|espresso|expresso|americano|capp?uccino|mocha|mocaccino|mochaccino|macchiato|frappe?|frappuccino|te|tea|chai|licuados?|smoothie|horchata|limonada"]
  ].map(c => [c[0], new RegExp("\\b(" + c[1] + ")\\b")]);
  const ORDEN = ["Combos", "Packs"].concat(CAT.map(c => c[0]), "Otros");
  let elegido = "", listaAnt = null;
  function categoria(nombre) {
    const n = nombre.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (/\bcombos?\b/.test(n)) return "Combos";
    if (/\b(packs?|paquetes?|familiar)\b/.test(n)) return "Packs";
    let mejor = "Otros", pos = 999;
    CAT.forEach(c => { const m = n.match(c[1]); if (m && m.index < pos) { pos = m.index; mejor = c[0]; } });
    return mejor;
  }
  const st = document.createElement("style");
  st.textContent = "html body #listMenuPlatos>.llv-oc,html body .llv-vieja{display:none!important}.llv-mibar{position:sticky;top:0;z-index:20;background:#fff;display:flex;gap:10px;overflow-x:auto;padding:6px 16px;scrollbar-width:none}.llv-mibar::-webkit-scrollbar{display:none}";
  st.textContent += "@media (prefers-color-scheme:dark){.llv-mibar{background:#101014!important}}";
  document.head.appendChild(st);
  const caja = (css, t) => { const e = document.createElement("div"); e.style.cssText = css; if (t !== undefined) e.textContent = t; return e; };
  function elegir(v) { llvQuieto(); elegido = v; const f = document.getElementById("llvVista"); if (f) f.remove(); pintar(); }
  function abrir(grupos, total) {
    const osc = matchMedia("(prefers-color-scheme: dark)").matches, azul = osc ? "#9db0ff" : "#0028c8";
    const fondo = caja("position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.55);display:flex;align-items:flex-end");
    fondo.id = "llvVista";
    const hoja = caja("width:100%;max-height:75vh;overflow:auto;border-radius:28px 28px 0 0;padding:18px 18px 28px;background:" + (osc ? "#1a1a20;color:#f2f4f8" : "#fff;color:#1f2937"));
    hoja.append(caja("font-size:20px;font-weight:800;margin:0 4px 12px", "Menú"));
    [["", "Todos", total]].concat(grupos.map(g => [g[0], g[0], g[1]])).forEach(o => {
      const on = o[0] === elegido;
      const f = caja("display:flex;align-items:center;gap:14px;padding:11px 14px;border-radius:18px;margin-bottom:4px;font-weight:700;" + (on ? "background:rgba(0,40,255,.12);color:" + azul : ""));
      f.append(caja("flex:none;width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(0,40,255,.08);color:" + azul, o[0] ? o[1][0] : "★"), caja("flex:1", o[1]), caja("font-size:13px;opacity:.75", o[2] + (on ? " ✓" : "")));
      f.onclick = () => elegir(o[0]);
      hoja.appendChild(f);
    });
    fondo.onclick = e => { if (e.target === fondo) fondo.remove(); };
    fondo.appendChild(hoja);
    document.body.appendChild(fondo);
  }
  function pintar() {
    const lista = document.getElementById("listMenuPlatos"), cont = document.getElementById("contRestaurantes");
    if (!lista || !cont) return;
    if (lista !== listaAnt) { listaAnt = lista; elegido = ""; }
    const filas = Array.from(lista.querySelectorAll(":scope>.product-row-card"));
    if (!filas.length) return;
    const n = {};
    filas.forEach(f => { f.llvCat = f.llvCat || categoria((f.querySelector("h4") || f).textContent); n[f.llvCat] = (n[f.llvCat] || 0) + 1; });
    const grupos = ORDEN.filter(c => n[c]).map(c => [c, n[c]]);
    lista.style.display = "flex";
    lista.style.flexDirection = "column";
    Array.from(lista.children).forEach(e => { if (!e.classList.contains("product-row-card") && !e.classList.contains("llv-cab")) e.classList.add("llv-oc"); });
    filas.forEach(f => { f.style.order = ORDEN.indexOf(f.llvCat) * 2 + 1; f.classList.toggle("llv-oc", !!elegido && f.llvCat !== elegido); });
    lista.querySelectorAll(":scope>.llv-cab").forEach(h => { if (!n[h.textContent] || (elegido && h.textContent !== elegido)) h.remove(); });
    grupos.forEach(g => {
      if ((elegido && g[0] !== elegido) || Array.from(lista.querySelectorAll(":scope>.llv-cab")).some(h => h.textContent === g[0])) return;
      const h = caja("font-size:20px;font-weight:800;padding:12px 6px 8px;order:" + ORDEN.indexOf(g[0]) * 2, g[0]);
      h.className = "llv-cab";
      lista.appendChild(h);
    });
    let barra = cont.querySelector(".llv-mibar");
    if (!barra) { barra = caja(""); barra.className = "llv-mibar"; lista.before(barra); }
    const firma = JSON.stringify([grupos, elegido]);
    if (barra.dataset.f !== firma) {
      barra.dataset.f = firma;
      barra.replaceChildren(...[["Menú", "Menú ▾"]].concat(grupos.map(g => [g[0], g[0]])).map((o, i) => {
        const on = i && o[0] === elegido;
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = o[1];
        b.style.cssText = "flex:none;height:42px;padding:0 18px;border-radius:999px;font-weight:700;font-size:14px;border:1px solid " + (on ? "#0028ff;background:#0028ff;color:#fff" : "rgba(128,128,128,.35);background:" + (i ? "transparent" : "rgba(128,128,128,.14)") + ";color:inherit");
        b.onclick = e => { e.stopPropagation(); i ? elegir(o[0] === elegido ? "" : o[0]) : abrir(grupos, filas.length); };
        return b;
      }));
    }
    const info = Array.from(cont.querySelectorAll(".sub-muted")).find(e => !lista.contains(e) && /productos\s*•/.test(e.textContent));
    if (info && barra.nextElementSibling !== info) barra.after(info);
    if (info) info.childNodes.forEach(t => { if (t.nodeType === 3) { const v = t.nodeValue.replace(/\d+ productos/, filas.length + " productos"); if (v !== t.nodeValue) t.nodeValue = v; } });
  }
  setInterval(pintar, 300);
})();
/* LLV-QUIETO: nunca bajar al elegir */
function llvQuieto() {
  const lista = document.getElementById("listMenuPlatos");
  if (!lista) return;
  lista.style.minHeight = "100vh";
  setTimeout(function () {
    const b = document.querySelector(".llv-mibar");
    const d = b ? b.getBoundingClientRect().bottom - lista.getBoundingClientRect().top : 0;
    if (d <= 0) return;
    let z = lista.parentElement;
    while (z && !(z.scrollTop > 0)) z = z.parentElement;
    (z || document.scrollingElement).scrollTop -= d;
  }, 30);
}
