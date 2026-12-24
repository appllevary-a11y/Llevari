;(function () {
  const s = document.createElement("style");
  const f = "#modalDishOptions .option-group-card:not(.lv-multi) .option-row";
  s.textContent = "#modalDishOptions .option-row .opt-radio{display:none!important}"
    + f + "::after{content:''!important;display:block!important;order:3;position:static!important;flex:0 0 22px!important;width:22px!important;height:22px!important;box-sizing:border-box!important;margin:0 0 0 auto!important;padding:0!important;border:2px solid #8b95a7!important;border-radius:50%!important;background:transparent!important;box-shadow:none!important;transform:none!important;opacity:1!important}"
    + f + ".sel::after{border-color:#0028ff!important;background:#0028ff!important}"
    + "button[data-r]{flex:0 0 22px!important;width:22px!important;height:22px!important;min-height:0!important;padding:0!important;box-shadow:none!important}";
  document.head.appendChild(s);
})();
