/* LLV-ICONO: dibujo para productos sin foto */
function llvIcono(nombre) {
  const n = String(nombre || "").toLowerCase();
  const tipos = [
    [/hamburg|burger/, '<path d="M4 10a8 6 0 0 1 16 0zM3 13.500h18M4 17h16a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/>'],
    [/pizza/, '<path d="M12 21L3 6q9-5 18 0zM5 9q7-3 14 0"/><circle cx="10" cy="11" r="1"/><circle cx="13" cy="15" r="1"/>'],
    [/taco|burrito|pupusa|torta|quesadilla|baleada/, '<path d="M3 18a9 10 0 0 1 18 0zM6 11l2-2 2 1 2-2 2 2 2-1 2 2"/>'],
    [/pollo|alita|chicken/, '<path d="M14 4a5.500 5.500 0 0 1 2 10c-3 1-4 0-6 1l-3-3c1-2 0-3 1-5a5.500 5.500 0 0 1 6-3zM8.500 13.500L5 17m0 0a2 2 0 1 0-1 2a2 2 0 1 0 2 1a2 2 0 0 0-1-3"/>'],
    [/refresco|bebida|jugo|soda|coca|pepsi|agua|caf[eé]|licuado|horchata/, '<path d="M6 8h12l-1.500 13h-9zM5 8h14M12 8l2-6h3"/>'],
    [/pastel|postre|helado|dona|cake/, '<path d="M7 11a5 5 0 0 1 10 0zM7 11l5 11 5-11"/>']
  ];
  const t = tipos.find(x => x[0].test(n));
  const d = t ? t[1] : '<path d="M3 17h18M5 17a7 7 0 0 1 14 0M12 10V8M10.500 7h3M5 20h14"/>';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="400" height="400"><rect width="48" height="48" fill="#E9EDFF"/><g transform="translate(12 12)" fill="none" stroke="#3D5AFE" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">' + d + '</g></svg>';
  return "data:image/svg+xml," + encodeURIComponent(svg);
}
