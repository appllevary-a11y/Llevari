/* LLV-VISTA2: boton flotante sobre la foto */
;(function () {
  let b;
  function ver(src) {
    const v = document.createElement("div");
    v.style.cssText = "position:fixed;inset:0;" +
      "z-index:2147483647;background:#000 center/contain no-repeat";
    v.style.backgroundImage = 'url("' + src + '")';
    v.onclick = () => history.back();
    history.pushState(history.state, "");
    addEventListener("popstate", function cerrar(e) {
      e.stopImmediatePropagation();
      removeEventListener("popstate", cerrar, true);
      v.remove();
    }, true);
    document.body.appendChild(v);
  }
  setInterval(function () {
    const img = document.getElementById("modalHeroImg");
    const m = document.getElementById("modalPlatoPro");
    if (!b) {
      b = document.createElement("div");
      b.textContent = "⛶";
      b.style.cssText = "position:fixed;width:42px;height:42px;" +
        "border-radius:12px;background:rgba(20,20,30,.65);" +
        "color:#fff;font-size:24px;line-height:42px;" +
        "text-align:center;z-index:2147483000;display:none";
      b.onclick = e => { e.stopPropagation(); ver(b.dataset.src); };
      document.body.appendChild(b);
    }
    const src = img && img.src || "";
    const r = img && img.getBoundingClientRect();
    const ok = m && !m.classList.contains("hidden") && r &&
      r.height > 60 && r.top > -20 &&
      src && !src.startsWith("data:image/svg");
    b.style.display = ok ? "block" : "none";
    if (!ok) return;
    b.dataset.src = src;
    b.style.top = (r.top + 12) + "px";
    b.style.left = (r.right - 54) + "px";
  }, 200);
})();
