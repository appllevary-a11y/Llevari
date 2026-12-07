/* LLV-DEBUG2-TEMP */
(function () {
  try {
    var o = window.llvProdsCache, L = [], t0 = Date.now();
    window.llvProdsCache = function (rId) {
      var s = Date.now(), p = o.apply(this, arguments);
      var e = { r: String(rId).slice(0, 6), at: ((s - t0) / 1000).toFixed(1), ms: "..." };
      L.push(e);
      p.then(function () { e.ms = (Date.now() - s) + "ms"; }, function () { e.ms = "ERROR"; });
      return p;
    };
    setInterval(function () {
      if (!L.length) return;
      var d = document.getElementById("dbg2");
      if (!d) {
        d = document.createElement("div"); d.id = "dbg2";
        d.style.cssText = "position:fixed;left:10px;right:10px;bottom:240px;z-index:100002;background:#000;color:#ff0;padding:8px;border-radius:12px;font:12px monospace;white-space:pre-wrap;max-height:200px;overflow:auto";
        d.onclick = function () { d.remove(); };
        document.body.appendChild(d);
      }
      d.textContent = "PRODS (local, desde seg, duracion)\n" + L.slice(-8).map(function (x) { return x.r + " @" + x.at + "s -> " + x.ms; }).join("\n");
    }, 1000);
  } catch (e) {}
})();
/* /LLV-DEBUG2-TEMP */
