/* LLV-FPS (temporal) */
;(function () {
  if (location.search.indexOf("fps") < 0) return;
  var d = document.createElement("div");
  d.style.cssText = "position:fixed;top:6px;left:50%;transform:translateX(-50%);z-index:200000;padding:5px 12px;border-radius:12px;background:#000;color:#0f0;font:700 14px monospace;pointer-events:none;white-space:nowrap";
  document.body.appendChild(d);
  var n = 0, ini = performance.now(), antes = ini, peor = 0;
  function paso(t) {
    n++;
    peor = Math.max(peor, t - antes);
    antes = t;
    if (t - ini >= 1000) {
      var f = Math.round(n * 1000 / (t - ini));
      d.textContent = f + " fps | pausa " + Math.round(peor) + " ms";
      d.style.color = f >= 50 ? "#0f0" : f >= 30 ? "#ff0" : "#f55";
      n = 0;
      ini = t;
      peor = 0;
    }
    requestAnimationFrame(paso);
  }
  requestAnimationFrame(paso);
})();
