/* LLV-VISTA-PLATO: vista previa en el detalle del producto */
;(function () {
  const img = document.getElementById("modalHeroImg");
  if (!img) return;
  const caja = img.parentElement;
  if (getComputedStyle(caja).position === "static") caja.style.position = "relative";
  const b = document.createElement("button");
  b.type = "button";
  b.setAttribute("aria-label", "Ver imagen completa");
  b.style.cssText = "position:absolute;top:12px;right:12px;width:40px;height:40px;border-radius:12px;border:1px solid rgba(255,255,255,.4);background:rgba(20,20,30,.5);display:none;align-items:center;justify-content:center;z-index:5;padding:0";
  b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
  b.onclick = function (e) {
    e.stopPropagation();
    const v = document.createElement("div");
    v.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.95);z-index:2147483000;display:flex;align-items:center;justify-content:center";
    const g = document.createElement("img");
    g.src = img.src;
    g.style.cssText = "max-width:100%;max-height:100%;object-fit:contain";
    const x = document.createElement("span");
    x.textContent = "✕";
    x.style.cssText = "position:absolute;top:16px;right:20px;color:#fff;font-size:28px";
    v.append(g, x);
    v.onclick = () => v.remove();
    document.body.appendChild(v);
  };
  caja.appendChild(b);
  setInterval(function () {
    const src = img.getAttribute("src") || "";
    b.style.display = src && !src.startsWith("data:image/svg") && !img.classList.contains("hidden") ? "flex" : "none";
  }, 200);
})();
