/* LLV-DEBUG-TEMP */
(function () {
  try {
    var o = mostrarPlatoPro;
    mostrarPlatoPro = function (rId) {
      var t0 = Date.now(), id = rId, log = {};
      var r = o.apply(this, arguments);
      var chk = function () {
        ["dishSugs", "dishComp"].forEach(function (k) {
          if (!log[k] && document.getElementById(k)) log[k] = ((Date.now() - t0) / 1000).toFixed(1) + "s";
        });
      };
      var obs = new MutationObserver(chk);
      obs.observe(document.body, { childList: true, subtree: true });
      chk();
      setTimeout(function () {
        obs.disconnect();
        var all = todosLosProductosCache || [];
        var n = all.filter(function (p) { return p.rId === id; }).length;
        var c = ((window.llvComps && window.llvComps[id]) || []).length;
        var d = document.createElement("div");
        d.style.cssText = "position:fixed;left:10px;right:10px;top:120px;z-index:100002;background:#000;color:#0f0;padding:12px;border-radius:12px;font:13px monospace;white-space:pre-wrap";
        d.textContent = "DEBUG\ncache total: " + all.length + "\ncache de este local: " + n + "\nbebidas guardadas: " + c + "\ncombinaron con: " + (log.dishSugs || "NO SALIO") + "\nalgo para tomar: " + (log.dishComp || "NO SALIO");
        d.onclick = function () { d.remove(); };
        document.body.appendChild(d);
      }, 12000);
      return r;
    };
  } catch (e) {}
})();
/* /LLV-DEBUG-TEMP */
