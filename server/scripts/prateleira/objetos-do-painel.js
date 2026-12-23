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
  conferencia() {
    const g = grupo(0, 0, 0.94), claro = massa("#FFFFFF"), verde = massa(TOM.verde);
    add(recorte(placaRedonda(0.6, 1, 0.09), 0.07, 0.018), massa(TOM.escuro), 0, 0.5, -0.035, g);
    add(recorte(placaRedonda(0.545, 0.945, 0.066), 0.008, 0.002), massa("#EBDDCB"), 0, 0.5, 0.036, g);
    add(recorte(placaRedonda(0.545, 0.12, 0.05), 0.012, 0.003), verde, 0, 0.91, 0.038, g);
    add(new T.SphereGeometry(0.036, 24, 18), claro, -0.2, 0.91, 0.042, g).scale.z = 0.4;
    add(caixa(0.2, 0.028, 0.012, 0.005), claro, -0.04, 0.91, 0.05, g);
    const bolha = (x, y, w, h, m, lado) => { add(recorte(placaRedonda(w, h, 0.045), 0.03, 0.01), m, x, y, 0.045, g); const p = new T.Shape(); p.moveTo(0, 0.05); p.lineTo(lado * 0.055, -0.03); p.lineTo(-lado * 0.05, 0); p.closePath(); add(recorte(p, 0.026, 0.008), m, x + lado * (w / 2 - 0.02), y - h / 2 + 0.025, 0.046, g); };
    bolha(-0.03, 0.605, 0.43, 0.42, claro, -1);
    add(recorte(placaRedonda(0.385, 0.375, 0.03), 0.004, 0.001), massa("#F4CFC6", { clearcoat: 0.1 }), -0.03, 0.605, 0.074, g);
    bolha(0.045, 0.275, 0.4, 0.13, verde, 1);
    add(recorte(placaRedonda(0.36, 0.085, 0.038), 0.02, 0.006), claro, -0.05, 0.1, 0.042, g);
    const envia = add(new T.CylinderGeometry(0.045, 0.045, 0.025, 36), verde, 0.2, 0.1, 0.055, g); envia.rotation.x = Math.PI / 2;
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

const estrela = (fora, dentro) => { const s = new T.Shape(), p = Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? dentro : fora; return new T.Vector2(Math.cos(a) * r, Math.sin(a) * r); }); const entre = (a, b, t) => a.clone().lerp(b, t); s.moveTo(...entre(p[9], p[0], 0.8).toArray()); for (let i = 0; i < 10; i++) { const q = p[(i + 1) % 10]; s.quadraticCurveTo(p[i].x, p[i].y, ...entre(p[i], q, i % 2 ? 0.1 : 0.2).toArray()); s.lineTo(...entre(p[i], q, i % 2 ? 0.8 : 0.9).toArray()); } s.closePath(); return s; };
const florido = () => {
  const c = document.createElement("canvas"); c.width = c.height = 1024;
  const g = c.getContext("2d"); g.fillStyle = "#FBF1E6"; g.fillRect(0, 0, 1024, 1024);
  const florzinha = (x, y, e, cor, giro) => { for (const dx of [-1024, 0, 1024]) for (const dy of [-1024, 0, 1024]) { g.save(); g.translate(x + dx, y + dy); g.rotate(giro); g.fillStyle = "#7FA37C"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * e * 1.35, e * 0.75, e * 0.62, e * 0.26, s * 0.6, 0, 7); g.fill(); } g.fillStyle = cor; for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * Math.PI * 0.4); g.beginPath(); g.ellipse(0, -e * 0.62, e * 0.42, e * 0.6, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = "#E9AE3C"; g.beginPath(); g.arc(0, 0, e * 0.3, 0, 7); g.fill(); g.restore(); } };
  [[190, 190, "#D9576A", 0.2], [700, 190, "#B4582A", 0.9], [445, 445, "#E08A98", 0.5], [955, 445, "#D9576A", 1.3], [190, 700, "#B4582A", 1.1], [700, 700, "#E08A98", 0.1], [445, 955, "#D9576A", 0.8], [955, 955, "#B4582A", 0.4]].forEach(([x, y, cor, giro]) => florzinha(x, y, 92, cor, giro));
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
};

Object.assign(FAMILIAS, {
  estampas() {
    const g = grupo(-0.32), t = florido(), papel = o => massa("#FFFFFF", { map: t, color: "#F4F0EA", clearcoat: 0.12, roughness: 0.75, ...o });
    const folha = new T.PlaneGeometry(0.72, 1, 1, 90), n = folha.attributes.position, uv = folha.attributes.uv;
    for (let i = 0; i < n.count; i++) { const s = (0.5 - n.getY(i)) * 1.05; let y, z; if (s < 0.62) { y = 0.72 - s; z = -0.06; } else { const a = Math.min((s - 0.62) / 0.1, Math.PI / 2), r = 0.1; y = 0.1 - Math.sin(a) * r + 0.004; z = -0.06 + (1 - Math.cos(a)) * r + Math.max(0, s - 0.62 - r * Math.PI / 2); } n.setXYZ(i, n.getX(i), y, z); uv.setXY(i, uv.getX(i) * 1.4, uv.getY(i) * 1.95); }
    folha.computeVertexNormals();
    add(folha, papel(), 0, 0, 0, g);
    const tubo = new T.CylinderGeometry(0.105, 0.105, 0.72, 72, 1, true), uvt = tubo.attributes.uv; for (let i = 0; i < uvt.count; i++) uvt.setXY(i, uvt.getX(i), uvt.getY(i) * 1.4);
    add(tubo, papel(), 0, 0.76, -0.06, g).rotation.z = Math.PI / 2;
    add(new T.CylinderGeometry(0.06, 0.06, 0.82, 48), massa("#B98553", { clearcoat: 0.1, roughness: 0.8 }), 0, 0.76, -0.06, g).rotation.z = Math.PI / 2;
    for (const x of [-0.361, 0.361]) add(new T.RingGeometry(0.06, 0.105, 60), massa("#F1E4D3", { clearcoat: 0 }), x, 0.76, -0.06, g).rotation.y = Math.PI / 2;
    for (const x of [-0.42, 0.42]) add(new T.SphereGeometry(0.078, 40, 30), massa(TOM.barro), x, 0.76, -0.06, g);
  },
  clientes() {
    const pessoa = (x, z, e, roupa, pele, cabelo, coque) => { const g = grupo(-0.12, 0, e); g.position.set(x, 0, z); add(torno([[0, 0.02], [0.27, 0.02], [0.3, 0.05], [0.29, 0.16], [0.25, 0.29], [0.17, 0.385], [0.08, 0.42], [0, 0.425]]), massa(roupa), 0, 0, 0, g); const cabeca = add(new T.SphereGeometry(0.19, 64, 48), massa(pele, { roughness: 0.6 }), 0, 0.585, 0, g); cabeca.scale.set(0.97, 1.03, 0.97); const h = massa(cabelo, { roughness: 0.55 }); const topo = add(new T.SphereGeometry(0.208, 64, 40, 0, Math.PI * 2, 0, Math.PI * 0.52), h, 0, 0.6, -0.018, g); topo.rotation.x = -0.52; if (coque) add(new T.SphereGeometry(0.085, 40, 30), h, 0, 0.845, -0.05, g); else add(new T.SphereGeometry(0.22, 64, 48), h, 0, 0.53, -0.085, g).scale.set(1.08, 1.22, 0.82); };
    pessoa(0.24, -0.12, 0.92, TOM.verde, "#C58A62", "#3A2620", false);
    pessoa(-0.16, 0.12, 1, TOM.rosa, "#EDBE9C", "#7A4326", true);
    add(recorte(coracao(0.13), 0.03, 0.01), massa("#D9576A"), -0.19, 0.24, 0.39, grupo(-0.05));
  },
  avaliacoes() {
    const g = grupo(-0.3), ouro = massa(TOM.ouro, { roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.9 });
    add(recorte(estrela(0.45, 0.235), 0.2, 0.055), ouro, 0, 0.41, -0.1, g);
    const rosto = massa(TOM.escuro); for (const x of [-0.085, 0.085]) add(new T.SphereGeometry(0.026, 28, 20), rosto, x, 0.46, 0.1, g).scale.set(1, 1.35, 0.5);
    fio([[-0.07, 0.375, 0.104], [-0.04, 0.35, 0.106], [0, 0.34, 0.107], [0.04, 0.35, 0.106], [0.07, 0.375, 0.104]], 0.011, rosto, 0, 0, 0, false, g);
  },
  cupons() {
    const tira = (giro, z, cor, letra, y, tomba) => {
      const g = grupo(giro, -0.12); g.position.set(0.02, y, z); g.rotation.z = tomba;
      const s = new T.Shape(), w = 0.49, h = 0.26, r = 0.065; s.moveTo(-w + 0.03, -h); s.lineTo(w - 0.03, -h); s.quadraticCurveTo(w, -h, w, -h + 0.03); s.lineTo(w, -r); s.absarc(w, 0, r, -Math.PI / 2, Math.PI / 2, true); s.lineTo(w, h - 0.03); s.quadraticCurveTo(w, h, w - 0.03, h); s.lineTo(-w + 0.03, h); s.quadraticCurveTo(-w, h, -w, h - 0.03); s.lineTo(-w, r); s.absarc(-w, 0, r, Math.PI / 2, -Math.PI / 2, true); s.lineTo(-w, -h + 0.03); s.quadraticCurveTo(-w, -h, -w + 0.03, -h);
      add(recorte(s, 0.05, 0.014), massa(cor), 0, 0, 0, g);
      if (!letra) return;
      const m = massa(letra); for (let i = 0; i < 6; i++) add(caixa(0.014, 0.045, 0.012, 0.004), m, 0.22, -0.2 + i * 0.08, 0.052, g);
      for (const [x, yy] of [[-0.23, 0.085], [-0.02, -0.085]]) add(new T.TorusGeometry(0.055, 0.021, 18, 48), m, x, yy, 0.056, g);
      const barra = add(caixa(0.04, 0.35, 0.03, 0.014), m, -0.125, 0, 0.056, g); barra.rotation.z = -0.62;
      add(recorte(coracao(0.13), 0.02, 0.006), m, 0.35, 0, 0.045, g);
    };
    tira(-0.3, -0.13, "#EFC079", null, 0.46, 0.2);
    tira(-0.24, 0.08, "#CF5A3A", "#FBF1E6", 0.33, -0.06);
  },
  vendas() {
    const g = grupo(-0.36), ouro = massa(TOM.ouro, { roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.9 });
    add(caixa(0.86, 0.05, 0.32, 0.02), massa(TOM.creme), 0, 0.027, 0, g);
    [[-0.28, 0.24, TOM.rosa], [-0.03, 0.42, "#D98A5E"], [0.22, 0.66, TOM.barro]].forEach(([x, h, cor]) => add(caixa(0.19, h, 0.19, 0.03), massa(cor), x, 0.05 + h / 2, -0.03, g));
    const moeda = (x, y, z, pai) => { const o = new T.Group(); o.position.set(x, y, z); pai.add(o); add(new T.CylinderGeometry(0.1, 0.1, 0.034, 64), ouro, 0, 0, 0, o); add(new T.TorusGeometry(0.088, 0.01, 14, 64), ouro, 0, 0.017, 0, o).rotation.x = Math.PI / 2; return o; };
    for (let i = 0; i < 4; i++) moeda(-0.3 + (i % 2) * 0.012, 0.018 + i * 0.036, 0.29, g);
    for (let i = 0; i < 2; i++) moeda(-0.05, 0.018 + i * 0.036, 0.32, g);
    const emPeNaPilha = moeda(-0.26, 0.255, 0.27, g); emPeNaPilha.rotation.set(Math.PI / 2 - 0.12, 0, 0.1);
    add(recorte(coracao(0.085), 0.012, 0.004), massa("#C98A1C"), -0.26, 0.255, 0.288, g);
  },
  ajustes() {
    const roda = (x, y, z, raio, dentes, cor, giro, pai) => { const s = new T.Shape(), N = dentes * 4; for (let i = 0; i <= N; i++) { const a = (i - 0.5) / N * Math.PI * 2 + giro, r = i % 4 < 2 ? raio : raio * 0.8; s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } const furo = new T.Path(); furo.absarc(0, 0, raio * 0.34, 0, Math.PI * 2, true); s.holes.push(furo); add(recorte(s, 0.15, 0.028), massa(cor), x, y, z, pai); add(new T.TorusGeometry(raio * 0.52, 0.016, 16, 70), massa(cor), x, y, z + 0.15, pai); };
    const g = grupo(-0.34);
    roda(-0.13, 0.385, -0.05, 0.37, 9, "#CC7443", 0.17, g);
    roda(0.325, 0.245, 0.02, 0.21, 7, TOM.rosa, 0.1, g);
  },
});
