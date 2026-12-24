/* LLV-PALABRA2: nombre claro de la cantidad */
llvPalabra = function (nombre) {
  const n = " " + String(nombre || "").toLowerCase() + " ";
  const lista = [
    ["combos?", "combos"], ["packs?|paquetes?", "packs"],
    ["cervezas?", "cervezas"], ["refrescos?|sodas?|coca|pepsi", "refrescos"],
    ["jugos?", "jugos"], ["licuados?", "licuados"], ["caf[eé]s?", "cafés"],
    ["bebidas?|agua|horchata|chai|smoothie|frapp?[eé]", "bebidas"],
    ["tacos?", "tacos"], ["pupusas?", "pupusas"], ["baleadas?", "baleadas"],
    ["burritos?", "burritos"], ["hamburguesas?", "hamburguesas"],
    ["pizzas?", "pizzas"], ["bagels?", "bagels"], ["donas?", "donas"],
    ["tortas?", "tortas"], ["s[aá]ndwich(es)?", "sándwiches"]
  ];
  const t = lista.find(x => new RegExp("[\\s(](" + x[0] + ")[\\s),.]").test(n));
  return t ? t[1] : "unid.";
};
