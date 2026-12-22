const TOM = { rosa: "#E8A6AE", barro: "#B4582A", creme: "#F3E8DA", ouro: "#E9AE3C", verde: "#4E9A72", escuro: "#3A2A24", azul: "#6FA3C4" };
const massa = (cor, o = {}) => ceramica(cor, { roughness: 0.5, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 0.6, ...o });
const grupo = (giro = 0, tomba = 0, escala = 1) => { const g = new T.Group(); g.rotation.set(tomba, giro, 0); g.scale.setScalar(escala); obj.add(g); return g; };
const recorte = (forma, fundo, chanfro = 0.018) => { const g = new T.ExtrudeGeometry(forma, { depth: Math.max(0.001, fundo - chanfro * 2), bevelEnabled: true, bevelSize: chanfro, bevelThickness: chanfro, bevelSegments: 6, curveSegments: 40 }); g.translate(0, 0, chanfro); return g; };
const placaRedonda = (w, h, r) => { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
const coracao = e => { const s = new T.Shape(); s.moveTo(0, -0.5 * e); s.bezierCurveTo(-0.2 * e, -0.3 * e, -0.55 * e, -0.08 * e, -0.55 * e, 0.2 * e); s.bezierCurveTo(-0.55 * e, 0.46 * e, -0.16 * e, 0.56 * e, 0, 0.27 * e); s.bezierCurveTo(0.16 * e, 0.56 * e, 0.55 * e, 0.46 * e, 0.55 * e, 0.2 * e); s.bezierCurveTo(0.55 * e, -0.08 * e, 0.2 * e, -0.3 * e, 0, -0.5 * e); return s; };

Object.assign(FAMILIAS, {
  prazo() {
    const g = grupo(-0.42, 0, 0.94), roda = massa(TOM.escuro, { roughness: 0.75, clearcoat: 0.2 }), calota = massa(TOM.creme), vidraca = ceramica("#5F7F90", { roughness: 0.15 });
    add(caixa(0.98, 0.07, 0.36, 0.02), massa(TOM.escuro), 0.02, 0.135, 0, g);
    add(caixa(0.62, 0.46, 0.42, 0.035), massa(TOM.creme), -0.17, 0.4, 0, g);
    add(caixa(0.626, 0.075, 0.426, 0.02), massa(TOM.rosa), -0.17, 0.25, 0, g);
    add(recorte(coracao(0.2), 0.02, 0.006), massa(TOM.barro), -0.17, 0.44, 0.206, g);
    const cabine = new T.Shape(); cabine.moveTo(0, 0); cabine.lineTo(0.34, 0); cabine.lineTo(0.34, 0.17); cabine.quadraticCurveTo(0.33, 0.21, 0.29, 0.22); cabine.lineTo(0.21, 0.38); cabine.lineTo(0, 0.38); cabine.closePath();
    add(recorte(cabine, 0.4, 0.02), massa(TOM.barro), 0.18, 0.18, -0.2, g);
    const janela = new T.Shape(); janela.moveTo(0, 0); janela.lineTo(0.17, 0); janela.lineTo(0.105, 0.135); janela.lineTo(0, 0.135); janela.closePath();
    add(recorte(janela, 0.012, 0.004), vidraca, 0.235, 0.395, 0.196, g);
    const frente = add(caixa(0.012, 0.15, 0.31, 0.005), vidraca, 0.452, 0.478, 0, g); frente.rotation.z = 0.464;
    add(caixa(0.03, 0.05, 0.4, 0.012), massa(TOM.creme), 0.545, 0.17, 0, g);
    for (const z of [-0.13, 0.13]) add(new T.SphereGeometry(0.032, 24, 18), massa("#FFE9A8"), 0.536, 0.265, z, g);
    for (const x of [-0.27, 0.32]) for (const z of [-0.17, 0.17]) { add(new T.CylinderGeometry(0.105, 0.105, 0.09, 48), roda, x, 0.105, z, g).rotation.x = Math.PI / 2; add(new T.CylinderGeometry(0.05, 0.055, 0.1, 40), calota, x, 0.105, z, g).rotation.x = Math.PI / 2; }
  },
  categorias() {
    const g = grupo(-0.22), m = d => new T.MeshStandardMaterial({ map: madeira(1.2, 0.8, d), color: new T.Color(1.6, 1.62, 1.55), roughness: 0.7 }), fundo = new T.MeshStandardMaterial({ color: "#E9C3BA", roughness: 0.9 });
    const W = 0.92, H = 0.84, P = 0.3, E = 0.035;
    add(new T.BoxGeometry(W - 0.02, H - 0.02, 0.02), fundo, 0, H / 2, -P / 2 + 0.01, g);
    for (const y of [E / 2, H / 2, H - E / 2]) add(caixa(W, E, P, 0.008), m(31 + y * 40), 0, y, 0, g);
    for (const x of [-W / 2 + E / 2, 0, W / 2 - E / 2]) add(caixa(E, H, P - 0.004, 0.008), m(80 + x * 30), x, H / 2, 0, g);
    const movel = obj;
    for (const [nome, x, y, e] of [["caneca-rosa", -0.25, H / 2 + E / 2, 0.36], ["garrafa-azul", 0.225, H / 2 + E / 2, 0.36], ["xicara-verde", -0.23, E, 0.42], ["presente-ouro", 0.225, E, 0.46]]) { const p = montarPeca(nome); p.scale.setScalar(e); p.position.set(x, y, 0.02); g.add(p); }
    obj = movel;
  },
  depoimentos() {
    const g = grupo(-0.28), s = new T.Shape();
    s.moveTo(-0.33, 0.2); s.quadraticCurveTo(-0.46, 0.2, -0.46, 0.33); s.lineTo(-0.46, 0.68); s.quadraticCurveTo(-0.46, 0.82, -0.32, 0.82); s.lineTo(0.32, 0.82); s.quadraticCurveTo(0.46, 0.82, 0.46, 0.68); s.lineTo(0.46, 0.33); s.quadraticCurveTo(0.46, 0.2, 0.33, 0.2); s.lineTo(-0.06, 0.2); s.quadraticCurveTo(-0.13, 0.08, -0.27, 0.03); s.quadraticCurveTo(-0.2, 0.12, -0.22, 0.2); s.closePath();
    add(recorte(s, 0.17, 0.04), massa(TOM.creme), 0, 0.01, -0.085, g);
    add(recorte(coracao(0.4), 0.09, 0.03), massa("#D9576A"), 0, 0.5, 0.06, g);
  },
  novidades() {
    const g = grupo(-0.2, -0.1, 0.92), papel = massa(TOM.rosa, { clearcoat: 0.25, roughness: 0.65 }), carta = massa("#FBF6EE", { clearcoat: 0.15, roughness: 0.75 }), tinta = massa(TOM.barro);
    const aba = new T.Shape(); aba.moveTo(-0.47, 0); aba.lineTo(0.47, 0); aba.lineTo(0.06, 0.34); aba.quadraticCurveTo(0, 0.38, -0.06, 0.34); aba.closePath();
    add(recorte(aba, 0.02, 0.006), massa("#D88B96", { clearcoat: 0.25, roughness: 0.65 }), 0, 0.57, -0.07, g);
    add(caixa(0.96, 0.58, 0.02, 0.009), papel, 0, 0.29, -0.05, g);
    add(caixa(0.8, 0.66, 0.014, 0.006), carta, 0, 0.5, -0.02, g);
    add(recorte(coracao(0.2), 0.016, 0.005), tinta, 0, 0.69, -0.012, g);
    for (const [y, w] of [[0.55, 0.52], [0.49, 0.42]]) add(caixa(w, 0.02, 0.01, 0.004), massa("#D9C7B6"), 0, y, -0.01, g);
    const bolso = new T.Shape(); bolso.moveTo(-0.47, 0.01); bolso.lineTo(0.47, 0.01); bolso.lineTo(0.47, 0.57); bolso.lineTo(0.05, 0.29); bolso.quadraticCurveTo(0, 0.26, -0.05, 0.29); bolso.lineTo(-0.47, 0.57); bolso.closePath();
    add(recorte(bolso, 0.026, 0.009), papel, 0, 0, 0.01, g);
    for (const s of [-1, 1]) { const v = add(caixa(0.53, 0.008, 0.008, 0.003), massa("#CF7F8B"), s * 0.235, 0.14, 0.036, g); v.rotation.z = -s * 0.49; }
  },
  mensagens() {
    const g = grupo(-0.3, -0.12, 0.9), claro = massa("#FFFFFF"), verde = massa(TOM.verde);
    add(recorte(placaRedonda(0.5, 0.94, 0.085), 0.07, 0.016), massa(TOM.escuro), 0, 0.49, -0.035, g);
    add(recorte(placaRedonda(0.45, 0.88, 0.06), 0.008, 0.002), massa("#EBDDCB"), 0, 0.49, 0.036, g);
    add(recorte(placaRedonda(0.45, 0.13, 0.05), 0.012, 0.003), verde, 0, 0.865, 0.038, g);
    add(new T.SphereGeometry(0.036, 24, 18), claro, -0.15, 0.865, 0.042, g).scale.z = 0.4;
    add(caixa(0.17, 0.028, 0.012, 0.005), claro, -0.005, 0.865, 0.05, g);
    const bolha = (x, y, w, h, m, lado, linhas) => { const s = placaRedonda(w, h, 0.038); add(recorte(s, 0.035, 0.012), m, x, y, 0.045, g); const p = new T.Shape(); p.moveTo(0, 0.05); p.lineTo(lado * 0.055, -0.03); p.lineTo(-lado * 0.05, 0); p.closePath(); add(recorte(p, 0.03, 0.008), m, x + lado * (w / 2 - 0.02), y - h / 2 + 0.025, 0.046, g); linhas.forEach((c, i) => add(caixa(c, 0.018, 0.01, 0.004), m === claro ? massa("#CDBBA9") : claro, x - (w - 0.07 - c) / 2, y + 0.022 * (linhas.length - 1) - i * 0.044, 0.082, g)); };
    bolha(-0.05, 0.68, 0.3, 0.14, claro, -1, [0.22, 0.15]); bolha(0.05, 0.48, 0.3, 0.14, verde, 1, [0.22, 0.17]); bolha(-0.08, 0.29, 0.24, 0.1, claro, -1, [0.16]);
    add(recorte(placaRedonda(0.3, 0.075, 0.034), 0.02, 0.006), claro, -0.045, 0.115, 0.042, g);
    const envia = add(new T.CylinderGeometry(0.043, 0.043, 0.025, 36), verde, 0.165, 0.115, 0.055, g); envia.rotation.x = Math.PI / 2;
  },
  avisos() {
    const g = grupo(0, 0), ouro = massa(TOM.ouro, { roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.9 });
    add(torno([[0.39, 0.11], [0.405, 0.125], [0.4, 0.15], [0.345, 0.21], [0.295, 0.3], [0.275, 0.42], [0.265, 0.54], [0.225, 0.66], [0.14, 0.735], [0.05, 0.755], [0, 0.757]]), ouro, 0, 0, 0, g);
    add(new T.CircleGeometry(0.385, 64), massa("#B97F1E"), 0, 0.115, 0, g).rotation.x = Math.PI / 2;
    add(new T.TorusGeometry(0.398, 0.017, 18, 90), ouro, 0, 0.128, 0, g).rotation.x = Math.PI / 2;
    add(new T.TorusGeometry(0.06, 0.02, 18, 48), ouro, 0, 0.8, 0, g);
    add(new T.SphereGeometry(0.095, 40, 30), massa(TOM.barro), 0, 0.14, 0.05, g);
    g.position.y = -0.045;
  },
  copia() {
    const g = grupo(-0.38), papelao = massa("#D9A06A", { clearcoat: 0, roughness: 0.9 }), dentro = massa("#8A5A34", { clearcoat: 0, roughness: 1 });
    const W = 0.8, H = 0.46, P = 0.5;
    add(caixa(W, 0.02, P, 0.006), papelao, 0, 0.012, 0, g);
    for (const z of [-P / 2, P / 2]) add(caixa(W, H, 0.022, 0.008), papelao, 0, H / 2, z, g);
    for (const x of [-W / 2, W / 2]) add(caixa(0.022, H, P, 0.008), papelao, x, H / 2, 0, g);
    add(new T.BoxGeometry(W - 0.04, 0.01, P - 0.04), dentro, 0, 0.3, 0, g);
    [[TOM.azul, -0.24, 0.29], [TOM.creme, 0, 0.25], ["#E9B24A", 0.24, 0.2], [TOM.rosa, -0.12, 0.14]].forEach(([c, a, h], i) => { const z = -0.17 + i * 0.105, m = massa(c, { clearcoat: 0.15, roughness: 0.75 }); add(caixa(0.7, 0.42, 0.028, 0.01), m, 0, h + 0.18, z, g); add(caixa(0.2, 0.09, 0.024, 0.01), m, a, h + 0.41, z, g); });
    add(recorte(placaRedonda(0.36, 0.2, 0.025), 0.014, 0.004), massa("#FBF6EE", { clearcoat: 0.1 }), 0, 0.25, P / 2 + 0.01, g);
    for (const [y, w] of [[0.285, 0.24], [0.235, 0.24], [0.195, 0.15]]) add(caixa(w, 0.017, 0.008, 0.003), massa(TOM.barro), (w - 0.24) / 2, y - 0.005, P / 2 + 0.026, g);
  },
  seguranca() {
    const g = grupo(-0.3), corpo = massa(TOM.ouro, { roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.9 }), aco = metal("#D5D8DB"), furo = massa(TOM.escuro);
    add(caixa(0.7, 0.54, 0.26, 0.085), corpo, 0, 0.275, 0, g);
    fio([[-0.215, 0.5, 0], [-0.215, 0.66, 0], [-0.19, 0.78, 0], [-0.11, 0.865, 0], [0, 0.895, 0], [0.11, 0.865, 0], [0.19, 0.78, 0], [0.215, 0.66, 0], [0.215, 0.5, 0]], 0.052, aco, 0, 0, 0, false, g);
    for (const x of [-0.215, 0.215]) add(new T.TorusGeometry(0.06, 0.016, 14, 40), corpo, x, 0.545, 0, g).rotation.x = Math.PI / 2;
    const chave = new T.Shape(); chave.absarc(0, 0.055, 0.066, -0.9, Math.PI + 0.9, false); chave.lineTo(-0.058, -0.12); chave.lineTo(0.058, -0.12); chave.closePath();
    add(recorte(chave, 0.014, 0.005), furo, 0, 0.29, 0.122, g);
  },
});
