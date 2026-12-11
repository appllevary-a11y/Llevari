/* LLV-BANNER-MEMORIA-V2 : el banner de app-7 recuerda donde iba al volver */
(function () {
  var S = null;
  try { S = window._cbDbg && window._cbDbg.S; } catch (e) {}
  if (!S || typeof iniciarSliderPublicitario !== "function") return;
  var iniciarOrig = iniciarSliderPublicitario, snap = null;

  function deslizar(wrap) {
    var r = wrap.getBoundingClientRect();
    var x = (r.left + r.width / 2) || 200, y = (r.top + r.height / 2) || 200;
    function ev(t, dx) {
      return new PointerEvent(t, { bubbles: true, cancelable: true, clientX: x + dx, clientY: y, pointerId: 1, pointerType: "touch", isPrimary: true });
    }
    wrap.dispatchEvent(ev("pointerdown", 0));
    wrap.dispatchEvent(ev("pointermove", -60));
    wrap.dispatchEvent(ev("pointermove", -140));
    wrap.dispatchEvent(ev("pointerup", -140));
  }

  iniciarSliderPublicitario = function () {
    try {
      if (S.hist && S.hist.length && S.idx >= 0) snap = { hist: S.hist.slice(), idx: S.idx, t: Date.now() };
    } catch (e) {}
    var r = iniciarOrig.apply(this, arguments);
    try {
      var wrap = document.querySelector(".hero-slider-wrap");
      if (wrap && snap && Date.now() - snap.t < 600000 && snap.hist.length) {
        S.hist = snap.hist.slice();
        S.idx = snap.idx - 1;
        deslizar(wrap);
      }
    } catch (e) {}
    return r;
  };
})();
