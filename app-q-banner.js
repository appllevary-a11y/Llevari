/* LLV-BANNER-MEMORIA : el banner recuerda lista y posicion al volver */
(function () {
  var salv = null, reusar = false, restoI = null;
  var armarOrig = _bnArmar, mostrarOrig = _bnMostrar, iniciarOrig = iniciarSliderPublicitario;

  _bnArmar = function () {
    if (reusar) {
      reusar = false;
      if (salv && salv.lista && salv.lista.length) {
        restoI = salv.i >= 0 ? salv.i : 0;
        return salv.lista.slice();
      }
    }
    return armarOrig.apply(this, arguments);
  };

  _bnMostrar = function (wrap, i, dir) {
    if (restoI !== null && i === 0) {
      i = Math.min(restoI, Math.max(0, _bn.lista.length - 1));
      restoI = null;
    }
    var r = mostrarOrig.call(this, wrap, i, dir);
    try { if (_bn.lista.length) salv = { lista: _bn.lista.slice(), i: _bn.i, t: Date.now() }; } catch (e) {}
    return r;
  };

  iniciarSliderPublicitario = function () {
    reusar = !!(salv && Date.now() - salv.t < 600000);
    restoI = null;
    if (reusar) setTimeout(function () { reusar = false; }, 20000);
    return iniciarOrig.apply(this, arguments);
  };
})();
