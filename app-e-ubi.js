
/* LLV-UBI-ANIM: la ubicacion larga se desplaza para poder leerla */
(function () {
  function el() { return document.getElementById("tvUbicacion"); }
  function medir() {
    var e = el(); if (e == null) return;
    var w = e.firstElementChild; if (w == null) return;
    var r = w.firstElementChild; if (r == null) return;
    var d = w.clientWidth - r.offsetWidth;
    if (w.clientWidth > 0 && d < -2) {
      e.style.setProperty("--ubi-d", d + "px");
      e.style.setProperty("--ubi-t", Math.max(4, -d / 24).toFixed(1) + "s");
      e.classList.add("ubi-corre");
    } else e.classList.remove("ubi-corre");
  }
  function envolver() {
    var e = el(); if (e == null) return;
    var w = e.firstElementChild;
    if (w == null || w.className != "ubi-win") {
      var t = e.textContent;
      e.textContent = "";
      w = document.createElement("span"); w.className = "ubi-win";
      var r = document.createElement("span"); r.className = "ubi-run"; r.textContent = t;
      w.appendChild(r); e.appendChild(w);
    }
    medir();
  }
  var e0 = el();
  if (e0 == null) return;
  try { new MutationObserver(envolver).observe(e0, { childList: true }); } catch (x) {}
  try { new ResizeObserver(medir).observe(e0); } catch (x) {}
  window.addEventListener("resize", medir);
  envolver();
})();
/* /LLV-UBI-ANIM */
