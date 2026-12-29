FAMILIAS.remessa = parte => {
  const kraft = new T.MeshStandardMaterial({ map: textura(1024, 1024, (u, v) => { const k = 1 + (fbm(u * 60, v * 220, 4) - 0.5) * 0.12 + (fbm(u * 7, v * 5, 3) - 0.5) * 0.06; return [203 * k, 158 * k, 108 * k]; }), roughness: 0.92, bumpMap: grao(), bumpScale: 0.25 });
  const dentro = new T.MeshStandardMaterial({ color: "#A87C50", roughness: 1 }), L = 0.94, A = 0.56, D = 0.7, e = 0.014;
  const aba = (w, h, x, y, z, giro) => { const eixo = new T.Group(); eixo.position.set(x, y, z); eixo.rotation.x = giro; obj.add(eixo); add(caixa(w, h, e, 0.004), kraft, 0, h / 2, 0, eixo); };
  if (parte === "fechada") {
    add(caixa(L, A, D, 0.012), kraft, 0, A / 2, 0);
    add(new T.BoxGeometry(L + 0.004, 0.003, 0.1), new T.MeshStandardMaterial({ color: "#C74A12", roughness: 0.35 }), 0, A + 0.0005, 0);
    return;
  }
  if (parte === "fundo") {
    add(caixa(L, e, D, 0.004), dentro, 0, e / 2, 0);
    add(caixa(L, A, e, 0.004), dentro, 0, A / 2, -D / 2);
    for (const s of [-1, 1]) add(caixa(e, A, D, 0.004), dentro, s * (L - e) / 2, A / 2, 0);
    aba(L - 0.02, 0.3, 0, A, -D / 2, -0.55);
    return;
  }
  add(caixa(L, A, e, 0.004), kraft, 0, A / 2, D / 2);
  aba(L - 0.02, 0.3, 0, A, D / 2, 2.5);
};
