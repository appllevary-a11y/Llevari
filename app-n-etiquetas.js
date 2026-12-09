/* LLV-ETIQUETAS */
;(function () {
  var TOP_POP = 3, MIN_POP = 5;
  var tags = null, t = 0, cargando = false;
  var key = function (s) { return String(s || "").trim().toLowerCase(); };

  function calcular(snap) {
    var L = [], m = {};
    snap.forEach(function (d) {
      var x = d.data();
      if (x && x.nombre) L.push(x);
    });
    L.forEach(function (x) {
      if (x.nuevo === true) m[key(x.nombre)] = { n: 1 };
    });
    L.filter(function (x) { return (Number(x.contador_pedidos) || 0) >= MIN_POP; })
      .sort(function (a, b) { return b.contador_pedidos - a.contador_pedidos; })
      .slice(0, TOP_POP)
      .forEach(function (x) {
        var k = key(x.nombre);
        (m[k] = m[k] || {}).p = 1;
      });
    return m;
  }

  function pill(txt, bg, fg) {
    var s = document.createElement("span");
    s.textContent = txt;
    s.style.cssText = "display:inline-block;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:800;line-height:1.3;background:" + bg + ";color:" + fg;
    return s;
  }

  function pintar() {
    t = 0;
    if (!tags) return;
    document.querySelectorAll(".rest-card-big:not([data-llvt]), .rest-card-grid:not([data-llvt])").forEach(function (c) {
      var h = c.querySelector("h4");
      if (!h || !h.parentNode) return;
      c.dataset.llvt = "1";
      var g = tags[key(h.textContent)];
      if (!g) return;
      var f = document.createElement("div");
      f.className = "llvt-row";
      f.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;margin:0 0 5px";
      if (g.p) f.appendChild(pill("🔥 Popular", "#FFEDD5", "#C2410C"));
      if (g.n) f.appendChild(pill("🆕 Nuevo", "#DCFCE7", "#166534"));
      var b = c.querySelector(".badge-status");
      var cover = b && b.parentNode;
      if (cover) {
        if (getComputedStyle(cover).position === "static") cover.style.position = "relative";
        f.style.cssText = "position:absolute;z-index:3;display:flex;gap:6px;flex-wrap:wrap;left:" + (b.offsetLeft || 22) + "px;top:" + ((b.offsetTop || 22) + (b.offsetHeight || 34) + 6) + "px";
        Array.prototype.forEach.call(f.children, function (s) { s.style.boxShadow = "0 2px 8px rgba(0,0,0,.35)"; });
        cover.appendChild(f);
      } else {
        h.parentNode.insertBefore(f, h);
      }
    });
  }

  function cargar() {
    if (cargando) return Promise.resolve();
    cargando = true;
    return Promise.resolve(restaurantesRapido()).then(function (s) {
      tags = calcular(s);
    }).catch(function () {}).then(function () { cargando = false; });
  }

  new MutationObserver(function () {
    if (t || !document.querySelector(".rest-card-big:not([data-llvt]), .rest-card-grid:not([data-llvt])")) return;
    t = setTimeout(function () {
      if (tags) pintar();
      else cargar().then(pintar);
    }, 400);
  }).observe(document.body, { childList: true, subtree: true });
})();
