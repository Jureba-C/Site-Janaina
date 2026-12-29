const pinho = d => new T.MeshStandardMaterial({ map: madeira(1, 0.5, d), color: new T.Color(1.95, 2.55, 3.15), bumpMap: madeira(1, 0.5, d, true), bumpScale: 0.12, roughness: 0.65 });
const doTopo = (g, e = 0.62) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / e + 0.5, p.getZ(i) / e + 0.5); return g; };
const laminas = () => { const t = textura(1024, 1024, (u, v) => { const f = v * 13, k = Math.floor(f), junta = Math.abs(f - k - 0.5) > 0.485 ? 0.86 : 1, tom = 0.94 + 0.06 * Math.sin(k * 5.3), fibra = 1 + (fbm(u * 5 + k * 9, v * 260, 3) - 0.5) * 0.16; return [226, 190, 138].map(c => Math.min(255, c * junta * tom * fibra)); }); return new T.MeshStandardMaterial({ map: t, roughness: 0.6 }); };
const felpudo = (cor = 1) => new T.MeshStandardMaterial({ map: textura(1024, 1024, (u, v) => { const k = 238 + (fbm(u * 130, v * 150, 2) - 0.5) * 42 * cor; return [k + 8, k + 5, k]; }), roughness: 1, bumpMap: grao(), bumpScale: 1.2 });
const papelLiso = (cor = "#F4F1EC") => ceramica(cor, { roughness: 0.6, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 0.4 });
const pano = (cor, forca = 0.6) => new T.MeshStandardMaterial({ color: cor, roughness: 1, bumpMap: grao(), bumpScale: forca, side: T.DoubleSide });
const cromo = () => metal("#D3D6DA", { roughness: 0.22 });
const contorno = pontos => new T.Shape(new T.CatmullRomCurve3(pontos.map(([x, y]) => new T.Vector3(x, y, 0)), true, "centripetal").getPoints(120).map(p => new T.Vector2(p.x, p.y)));
const maior = (pontos, k, cy) => pontos.map(([x, y]) => [x * k, cy + (y - cy) * k]);
const deitado = m => { m.rotation.x = Math.PI / 2; return m; };
const sub = (pai, x = 0, y = 0, z = 0, giro = 0) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = giro; pai.add(g); return g; };

const chumaco = (w, h, d, cor) => {
  const g = new T.SphereGeometry(1, 60, 40), p = g.attributes.position, f = v => Math.sign(v) * Math.pow(Math.abs(v), 0.55);
  for (let i = 0; i < p.count; i++) p.setXYZ(i, f(p.getX(i)) * w / 2, f(p.getY(i)) * h / 2, p.getZ(i) * d);
  g.computeVertexNormals();
  return new T.Mesh(g, cor);
};

const borla = (pai, cor, x, y, comprimento, z = 0) => {
  const g = sub(pai, x, y, z), fios = new T.MeshStandardMaterial({ color: cor, roughness: 0.75 }), n = 170;
  const im = new T.InstancedMesh(new T.CylinderGeometry(0.0042, 0.0042, 1, 6), fios, n), aux = new T.Object3D(), de = new T.Vector3(), ate = new T.Vector3(), cima = new T.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const q = Math.sqrt((i + 0.5) / n), a = i * 2.39996;
    de.set(Math.cos(a) * q * 0.03, -0.05, Math.sin(a) * q * 0.03);
    ate.set(Math.cos(a) * q * 0.062, -comprimento + rnd() * 0.02, Math.sin(a) * q * 0.045);
    aux.position.copy(de).add(ate).multiplyScalar(0.5);
    aux.scale.set(1, de.distanceTo(ate), 1);
    aux.quaternion.setFromUnitVectors(cima, de.clone().sub(ate).normalize());
    aux.updateMatrix();
    im.setMatrixAt(i, aux.matrix);
  }
  im.castShadow = im.receiveShadow = true;
  im.frustumCulled = false;
  g.add(im);
  add(new T.SphereGeometry(0.037, 30, 22), fios, 0, -0.02, 0, g).scale.set(1, 0.9, 1);
  for (const dy of [-0.052, -0.06, -0.068]) deitado(add(new T.TorusGeometry(0.034, 0.0052, 10, 40), fios, 0, dy, 0, g));
  add(new T.TorusGeometry(0.03, 0.0045, 10, 40), fios, 0, 0.038, 0, g).scale.set(0.6, 1.2, 1);
};

const raminho = (pai, x, y, z, altura, abre, cores, quantos) => {
  const haste = new T.MeshStandardMaterial({ color: "#8E8455", roughness: 0.9 }), tons = cores.map(c => new T.MeshStandardMaterial({ color: c, roughness: 0.7 }));
  for (let i = 0; i < quantos; i++) {
    const q = Math.sqrt((i + 0.5) / quantos), a = i * 2.39996, fx = Math.cos(a) * q * abre, fz = Math.sin(a) * q * abre * 0.7, fy = altura * (1 - q * 0.28) + rnd() * 0.03;
    fio([[0, 0, 0], [fx * 0.3, fy * 0.5, fz * 0.3], [fx, fy, fz]], 0.0032, haste, x, y, z, false, pai);
    const n = 16, r = 0.017 + rnd() * 0.009, im = new T.InstancedMesh(new T.SphereGeometry(0.0085, 10, 8), tons[i % tons.length], n), aux = new T.Object3D();
    for (let k = 0; k < n; k++) {
      const v = 1 - (2 * (k + 0.5)) / n, s = Math.sqrt(1 - v * v), b = k * 2.39996;
      aux.position.set(x + fx + Math.cos(b) * s * r, y + fy + v * r, z + fz + Math.sin(b) * s * r);
      aux.updateMatrix();
      im.setMatrixAt(k, aux.matrix);
    }
    im.castShadow = im.receiveShadow = true;
    im.frustumCulled = false;
    pai.add(im);
  }
};

const palha = (pai, w, d, y, quantos = 260, cor = "#D9B988") => {
  const m = new T.MeshStandardMaterial({ color: cor, roughness: 0.9 });
  for (let i = 0; i < quantos; i++) {
    const x = (rnd() - 0.5) * w * 0.8, z = (rnd() - 0.5) * d * 0.62, a = rnd() * 6.28, k = 0.05 + rnd() * 0.05;
    fio([[x - Math.cos(a) * k, y - 0.01, z - Math.sin(a) * k * 0.6], [x, y + 0.012 + rnd() * 0.045, z], [x + Math.cos(a) * k, y - 0.01, z + Math.sin(a) * k * 0.6]], 0.0036, m, 0, 0, 0, false, pai);
  }
};

const lacada = (pai, x, y, z, e, cor, pontas = true) => {
  const cetim = ceramica(cor, { roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.2, envMapIntensity: 0.5 });
  const fitaDe = (pts, larg) => {
    const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), v = [], ix = [];
    for (let i = 0; i <= 60; i++) {
      const p = c.getPoint(i / 60), w = larg * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, i / 58)));
      v.push(p.x, p.y - w * 0.8, p.z - w * 0.6, p.x, p.y + w * 0.8, p.z + w * 0.6);
      if (i < 60) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const b = new T.BufferGeometry();
    b.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    b.setIndex(ix);
    b.computeVertexNormals();
    return b;
  };
  const g = sub(pai, x, y, z);
  g.scale.setScalar(e);
  for (const s of [-1, 1]) {
    add(fitaDe([[0, 0, 0], [s * 0.09, 0.075, 0.03], [s * 0.2, 0.09, 0.03], [s * 0.235, 0.02, 0.02], [s * 0.17, -0.045, 0.03], [s * 0.07, -0.02, 0.03], [0, 0, 0.01]], 0.045), cetim, 0, 0, 0, g);
    if (pontas) add(fitaDe([[0, 0, 0.02], [s * 0.05, -0.08, 0.045], [s * 0.09, -0.17, 0.04], [s * 0.13, -0.27, 0.045]], 0.036), cetim, 0, 0, 0, g);
  }
  add(new T.SphereGeometry(0.036, 28, 20), cetim, 0, 0, 0.025, g);
};

const quebraCabeca = (colunas, linhas, moldura) => {
  const c = document.createElement("canvas"), W = 1536, H = Math.round(W * linhas / colunas), g = c.getContext("2d");
  c.width = W; c.height = H;
  g.fillStyle = "#F3F1EE"; g.fillRect(0, 0, W, H);
  const lado = W / colunas, riscar = (cor, desl, larg) => {
    g.strokeStyle = cor; g.lineWidth = larg; g.lineJoin = "round";
    const corte = (x, y, dx, dy, s) => {
      const p = (t, n) => [x + (dx * t - dy * n * s) * lado + desl, y + (dy * t + dx * n * s) * lado + desl], q = (...a) => g.bezierCurveTo(...a.flat());
      g.beginPath(); g.moveTo(...p(0, 0));
      q(p(0.2, 0.03), p(0.42, 0.05), p(0.4, -0.03)); q(p(0.38, -0.08), p(0.33, -0.12), p(0.33, -0.17));
      q(p(0.33, -0.28), p(0.67, -0.28), p(0.67, -0.17)); q(p(0.67, -0.12), p(0.62, -0.08), p(0.6, -0.03)); q(p(0.58, 0.05), p(0.8, 0.03), p(1, 0));
      g.stroke();
    };
    for (let i = 0; i < colunas; i++) for (let j = 1; j < linhas; j++) corte(i * lado, j * lado, 1, 0, (i + j) % 2 ? 1 : -1);
    for (let i = 1; i < colunas; i++) for (let j = 0; j < linhas; j++) corte(i * lado, j * lado, 0, 1, (i + j) % 2 ? -1 : 1);
  };
  riscar("#FFFFFF", 4, 5); riscar("#A9A29B", 0, 5);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16;
  const base = emPe(0.012), w = 0.74, h = w * linhas / colunas, m = 0.03;
  if (moldura) add(recorte(placaRedonda(w + m * 2, h + m * 2, 0.04), 0.022, 0.006), papelLiso("#EFECE7"), 0, h / 2 + m, 0, base);
  else add(caixa(w, h, 0.022, 0.006), papelLiso("#EFECE7"), 0, h / 2 + m, 0, base);
  add(new T.PlaneGeometry(w - 0.004, h - 0.004), papelLiso("#FFFFFF"), 0, h / 2 + m, moldura ? 0.0235 : 0.0125, base).material.map = t;
};

const dobrado = (w, h, d, cor) => {
  const g = new T.SphereGeometry(1, 160, 110), p = g.attributes.position, uv = g.attributes.uv, f = v => Math.sign(v) * Math.pow(Math.abs(v), 0.16);
  for (let i = 0; i < p.count; i++) {
    const x = f(p.getX(i)) * w / 2, y = f(p.getY(i)) * h / 2;
    p.setXYZ(i, x, y, Math.sign(p.getZ(i)) * Math.pow(Math.abs(p.getZ(i)), 0.6) * d + (fbm(x * 5 + w, y * 5, 2) - 0.5) * 0.012);
    uv.setXY(i, x / 0.6 + 0.5, y / 0.7 + 0.5);
  }
  g.computeVertexNormals();
  const m = new T.Mesh(g, cor);
  m.castShadow = m.receiveShadow = true;
  return m;
};

const MOUSE_ERGONOMICO = [[0, 0.7], [0.17, 0.665], [0.275, 0.55], [0.285, 0.41], [0.235, 0.29], [0.2, 0.18], [0.165, 0.07], [0.07, 0.015], [-0.04, 0.015], [-0.13, 0.07], [-0.165, 0.18], [-0.215, 0.29], [-0.285, 0.41], [-0.275, 0.55], [-0.17, 0.665]];
const MASCARA = [[0, 0.3], [0.16, 0.315], [0.31, 0.285], [0.385, 0.19], [0.36, 0.08], [0.25, 0.012], [0.12, 0.035], [0.05, 0.1], [0, 0.118], [-0.05, 0.1], [-0.12, 0.035], [-0.25, 0.012], [-0.36, 0.08], [-0.385, 0.19], [-0.31, 0.285], [-0.16, 0.315]];

const baseDeMadeira = (largura, giro) => {
  const g = grupo(giro), m = pinho(31), escuro = pinho(47);
  escuro.color.multiplyScalar(0.62);
  add(caixa(largura, 0.05, 0.25, 0.008), m, 0, 0.026, 0, g);
  add(caixa(largura, 0.07, 0.115, 0.008), m, 0, 0.074, -0.0675, g);
  add(caixa(largura, 0.055, 0.095, 0.008), m, 0, 0.066, 0.0775, g);
  add(new T.BoxGeometry(largura - 0.012, 0.03, 0.05), escuro, 0, 0.046, 0.01, g);
  return g;
};

Object.assign(FAMILIAS, {
  espelho() {
    const g = emPe(0.012), prata = metal("#BFC3C8", { roughness: 0.2 }), W = 0.56, H = 0.54, reflexo = textura(256, 256, (u, v) => { const k = Math.max(0, 1 - Math.abs(u + v * 0.6 - 0.75) * 4), t = 150 + v * 45 + k * 60; return [t, t + 7, t + 12].map(c => Math.min(250, c)); }), vidraca = new T.MeshStandardMaterial({ map: reflexo, roughness: 0.3 });
    reflexo.repeat.set(1.9, 1.9); reflexo.offset.set(0.5, 0.5);
    const aberto = sub(g, 0.3, 0.05, -0.16, -0.62);
    aberto.scale.setScalar(0.8);
    for (const lado of [sub(aberto, 0, 0.27, 0)]) {
      add(recorte(placaRedonda(W, H, 0.15), 0.045, 0.012), prata, 0, 0, 0, lado);
      add(recorte(placaRedonda(W - 0.07, H - 0.07, 0.12), 0.006, 0.002), vidraca, 0, 0, 0.042, lado);
    }
    add(recorte(placaRedonda(W, H, 0.15), 0.075, 0.02), prata, -0.1, H / 2 + 0.02, 0, g);
    add(recorte(placaRedonda(W - 0.1, H - 0.1, 0.115), 0.014, 0.005), papelLiso("#FBFAF8"), -0.1, H / 2 + 0.02, 0.066, g);
    add(new T.CylinderGeometry(0.014, 0.014, 0.2, 20), prata, -0.1, H + 0.024, 0, g).rotation.z = Math.PI / 2;
    add(caixa(0.07, 0.02, 0.05, 0.007), prata, -0.1, 0.012, 0.012, g);
  },
  potinho() {
    const cortica = new T.MeshStandardMaterial({ color: "#C08F5C", roughness: 0.95, bumpMap: grao(), bumpScale: 1.1 }), ouro = metal("#C99A35", { roughness: 0.3 });
    add(torno([[0, 0.02], [0.17, 0.02], [0.196, 0.035], [0.203, 0.07], [0.205, 0.31], [0.2, 0.312], [0, 0.312]]), papelLiso("#F2EFEA")).castShadow = false;
    const g = sub(obj);
    raminho(g, 0, 0.3, 0, 0.1, 0.17, ["#EBD9A2", "#DCC27C", "#F8F0D6"], 34);
    add(torno([[0, 0], [0.18, 0], [0.208, 0.012], [0.218, 0.05], [0.218, 0.34], [0.205, 0.4], [0.176, 0.45], [0.168, 0.48], [0.176, 0.505], [0.187, 0.52], [0.176, 0.532]]), vidro(0.1)).castShadow = false;
    add(torno([[0, 0.49], [0.157, 0.49], [0.168, 0.54], [0.18, 0.545], [0.184, 0.555], [0.184, 0.61], [0.176, 0.622], [0, 0.624]]), cortica);
    const selo = add(recorte(coracao(0.13), 0.004, 0.001), new T.MeshStandardMaterial({ color: "#5A3218", roughness: 1 }), 0, 0.627, 0.01);
    selo.rotation.x = -Math.PI / 2;
    for (const y of [0.462, 0.474]) deitado(add(new T.TorusGeometry(0.176, 0.0052, 10, 90), ouro, 0, y));
    for (const s of [-1, 1]) {
      fio([[0, 0.468, 0.182], [s * 0.06, 0.5, 0.2], [s * 0.125, 0.49, 0.2], [s * 0.115, 0.452, 0.2], [0, 0.468, 0.184]], 0.0052, ouro);
      fio([[0, 0.468, 0.184], [s * 0.05, 0.42, 0.215], [s * 0.1, 0.37, 0.228]], 0.0052, ouro);
    }
    const etiqueta = sub(obj, 0.255, 0.4, 0.13, -0.25);
    etiqueta.rotation.z = 0.14;
    add(caixa(0.17, 0.14, 0.006, 0.002), papelLiso("#FBF9F5"), 0, 0, 0, etiqueta);
    add(recorte(coracao(0.05), 0.004, 0.001), massa("#C2302D"), 0, 0, 0.004, etiqueta);
    fio([[0.17, 0.468, 0.06], [0.2, 0.475, 0.1], [0.2, 0.455, 0.13]], 0.0035, ouro);
    for (const [x, z, a] of [[-0.31, 0.06, 1.2], [0.33, 0.02, -1.2]]) { const r = sub(obj, x, 0.03, z); r.rotation.z = a; raminho(r, 0, -0.1, 0, 0.17, 0.09, ["#F3E6B4", "#EAD79A", "#F8F0D2"], 18); }
  },
  quebra(tom) { quebraCabeca(...({ 48: [8, 6], 60: [10, 6] }[tom] || [6, 4]), tom === "24"); },
  mousepad(tom) {
    const g = emPe(0.012), borracha = massa("#262422", { roughness: 0.9, clearcoat: 0.1 }), tecido = papelLiso("#F1EFEC"), gel = ceramica("#ECE9E6", { roughness: 0.5, clearcoat: 0.7, clearcoatRoughness: 0.25, envMapIntensity: 0.5 });
    if (tom === "retangular") {
      add(recorte(placaRedonda(0.78, 0.63, 0.045), 0.02, 0.005), borracha, 0, 0.32, -0.012, g);
      add(recorte(placaRedonda(0.78, 0.63, 0.045), 0.014, 0.005), tecido, 0, 0.32, 0.006, g);
      return;
    }
    if (tom === "apoio") {
      const forma = [[0, 0.72], [0.2, 0.715], [0.275, 0.66], [0.3, 0.4], [0.325, 0.12], [0.265, 0.025], [0, 0.012], [-0.265, 0.025], [-0.325, 0.12], [-0.3, 0.4], [-0.275, 0.66], [-0.2, 0.715]];
      add(recorte(contorno(maior(forma, 1.012, 0.37)), 0.02, 0.005), borracha, 0, 0, -0.014, g);
      add(recorte(contorno(forma), 0.016, 0.006), tecido, 0, 0, 0.004, g);
      const punho = chumaco(0.57, 0.17, 0.062, gel);
      punho.position.set(0, 0.125, 0.012); punho.castShadow = punho.receiveShadow = true;
      g.add(punho);
      return;
    }
    add(recorte(contorno(maior(MOUSE_ERGONOMICO, 1.015, 0.36)), 0.02, 0.005), borracha, 0, 0, -0.014, g);
    add(recorte(contorno(MOUSE_ERGONOMICO), 0.016, 0.006), tecido, 0, 0, 0.004, g);
    const punho = chumaco(0.29, 0.2, 0.062, gel);
    punho.position.set(0, 0.13, 0.012); punho.castShadow = punho.receiveShadow = true;
    g.add(punho);
  },
  toalhinha() {
    const felpa = felpudo(), liso = pano("#F6F3ED", 0.1), g = emPe(0.02);
    for (const [m, x, y, z] of [[dobrado(0.56, 0.68, 0.03, felpa), 0.03, 0.36, -0.05], [dobrado(0.56, 0.62, 0.032, felpa), 0, 0.32, 0.012], [dobrado(0.562, 0.26, 0.035, liso), 0, 0.205, 0.0125]]) {
      m.position.set(x, y, z);
      g.add(m);
    }
    for (const y of [0.07, 0.34]) add(caixa(0.55, 0.009, 0.075, 0.003), liso, 0, y, 0.0125, g);
  },
  mascara() {
    const g = emPe(0.02), preto = pano("#1F1D1C", 0.4), branco = ceramica("#F3F1EE", { roughness: 0.7, clearcoat: 0.35, clearcoatRoughness: 0.45, envMapIntensity: 0.4 });
    const de = (x, y, z, giro, capa) => {
      const m = sub(g, x, y, z);
      m.rotation.z = giro;
      add(recorte(contorno(maior(MASCARA, 1.045, 0.165)), 0.04, 0.012), preto, 0, 0, -0.012, m);
      add(recorte(contorno(MASCARA), 0.05, 0.016), capa, 0, 0, 0, m);
      add(caixa(0.05, 0.075, 0.02, 0.006), preto, -0.405, 0.19, -0.01, m);
      add(caixa(0.05, 0.075, 0.02, 0.006), preto, 0.405, 0.19, -0.01, m);
      return m;
    };
    de(0.05, 0.3, -0.09, 0.16, pano("#262322", 0.5));
    de(0, 0.01, 0.03, 0.03, branco);
  },
  polaroid() {
    const g = sub(emPe(0.012), 0, 0, 0, -0.42), w = 0.54, h = 0.68;
    add(caixa(w, h, 0.13, 0.006), pinho(12), 0, h / 2, 0, g);
    add(caixa(w - 0.004, h - 0.004, 0.006, 0.002), papelLiso("#FBFAF7"), 0, h / 2, 0.066, g);
    const tinta = massa("#2A2624", { roughness: 0.6 }), alturas = [2, 4, 3, 6, 8, 5, 9, 7, 4, 8, 10, 6, 3, 7, 9, 5, 8, 4, 6, 3, 5, 2];
    alturas.forEach((a, i) => add(caixa(0.0075, a * 0.0058, 0.002, 0.0008), tinta, (i - 10.5) * 0.0145, 0.075, 0.07, g));
  },
  suporte(tom) {
    if (tom !== "buque") { baseDeMadeira(0.92, -0.42); return; }
    const g = baseDeMadeira(0.96, -0.24), x = 0.33, z = 0.075;
    add(torno([[0, 0.094], [0.045, 0.094], [0.052, 0.1], [0.052, 0.27], [0.04, 0.295], [0.04, 0.315], [0.046, 0.32]]), vidro(0.34), x, 0, z, g).castShadow = false;
    for (const y of [0.302, 0.309, 0.316]) deitado(add(new T.TorusGeometry(0.043, 0.0042, 8, 40), new T.MeshStandardMaterial({ color: "#B98B55", roughness: 1 }), x, y, z, g));
    raminho(g, x, 0.12, z, 0.52, 0.13, ["#D4567F", "#B93A68", "#E9A4B8", "#F3E3C4", "#A8B27A"], 30);
  },
  borlas() {
    const g = emPe(0.02);
    [["#3E8FC4", -0.4], ["#E8B43A", -0.2], ["#D2517C", 0], ["#3F8F6B", 0.2], ["#C4562B", 0.4]].forEach(([cor, x], i) => borla(g, cor, x, 0.6 - Math.abs(i - 2) * 0.025, 0.56, 0.02 * (i % 2)));
  },
  tampa() {
    const g = emPe(0.012), silicone = ceramica("#E9E6E2", { roughness: 0.6, clearcoat: 0.4, transparent: false }), disco = (x, y, z, r, giro) => {
      const d = sub(g, x, y, z, giro);
      const t = deitado(add(doTopo(torno([[0, -0.02], [r - 0.012, -0.02], [r, -0.01], [r, 0.016], [r - 0.01, 0.026], [0, 0.026]])), laminas(), 0, 0, 0, d));
      return [d, t];
    };
    const [atras] = disco(0.2, 0.32, -0.1, 0.265, -0.1);
    deitado(add(torno([[0.2, 0.02], [0.226, 0.02], [0.23, 0.04], [0.224, 0.05], [0.23, 0.062], [0.222, 0.075], [0.196, 0.075], [0.192, 0.02]]), silicone, 0, 0, 0, atras));
    disco(-0.12, 0.29, 0.04, 0.285, 0);
  },
  pires() {
    const g = emPe(0.012), m = pinho(22);
    for (const [x, y, z] of [[-0.21, 0.36, -0.07], [0.23, 0.35, -0.045], [0, 0.265, 0.045]]) deitado(add(doTopo(torno([[0, -0.015], [0.2, -0.015], [0.245, -0.004], [0.262, 0.02], [0.258, 0.034], [0.243, 0.036], [0.228, 0.018], [0.2, 0.006], [0, 0.006]])), m, x, y, z, g));
  },
  coador(tom) {
    const madeiraEscura = pinho(9), preto = plastico("#22201F"), aco = cromo(), x = tom === "metal" ? 0.03 : 0.04;
    madeiraEscura.color.multiplyScalar(0.72);
    const alto = 0.76, pega = tom === "metal" ? aco : preto;
    if (tom === "metal") {
      deitado(add(new T.TorusGeometry(0.2, 0.009, 14, 90), aco, x, 0.012));
      deitado(add(new T.TorusGeometry(0.13, 0.007, 14, 90), aco, x, 0.012));
      for (const s of [-1, 1]) fio([[x + s * 0.07, 0.012, -0.187], [x + s * 0.07, 0.3, -0.19], [x + s * 0.06, alto - 0.05, -0.18], [x + s * 0.045, alto, -0.14]], 0.009, aco);
    } else {
      add(doTopo(torno([[0, 0], [0.19, 0], [0.2, 0.01], [0.2, 0.05], [0.19, 0.062], [0, 0.062]])), madeiraEscura, x);
      fio([[x - 0.155, 0.05, 0], [x - 0.16, 0.3, 0], [x - 0.165, alto - 0.08, 0], [x - 0.16, alto - 0.015, 0], [x - 0.145, alto, 0]], 0.014, preto);
    }
    deitado(add(new T.TorusGeometry(0.146, 0.0095, 14, 90), pega, x, alto));
    const coar = pano("#F6F2EA", 0.5);
    add(torno([[0.15, alto + 0.012], [0.153, alto], [0.143, alto - 0.03], [0.128, alto - 0.13], [0.1, alto - 0.25], [0.06, alto - 0.335], [0.02, alto - 0.36], [0, alto - 0.362]]), coar, x);
    add(torno([[0.148, alto + 0.01], [0.138, alto - 0.03], [0.12, alto - 0.13], [0, alto - 0.3]]), coar, x);
  },
  infusor() {
    const aco = cromo(), t = textura(1024, 512, (u, v) => { const a = Math.abs(((u * 120) % 1) - 0.5), b = Math.abs(((v * 60) % 1) - 0.5), k = a > 0.3 || b > 0.3 ? 205 + (a + b) * 40 : 88; return [k, k + 2, k + 5]; });
    const tela = metal("#FFFFFF", { map: t, roughness: 0.4 }), x = -0.17, y = 0.25, r = 0.225;
    add(new T.SphereGeometry(r, 80, 60), tela, x, y);
    for (const dy of [-0.012, 0.012]) deitado(add(new T.TorusGeometry(r + 0.004, 0.0085, 14, 100), aco, x, y + dy));
    add(torno([[0, 0], [0.05, 0], [0.06, 0.012], [0.05, 0.03], [0, 0.032]]), aco, x, 0);
    add(caixa(0.05, 0.05, 0.03, 0.01), aco, x + r + 0.018, y, 0);
    const elos = [[x + 0.02, y + r + 0.01, 0.02], [x + 0.1, y + r + 0.045, 0.06], [x + 0.2, y + r - 0.02, 0.12], [x + 0.265, y + 0.06, 0.18], [x + 0.29, 0.1, 0.22], [x + 0.32, 0.018, 0.27], [x + 0.42, 0.012, 0.3], [x + 0.5, 0.012, 0.29]];
    const curva = new T.CatmullRomCurve3(elos.map(p => new T.Vector3(...p)));
    for (let i = 0; i <= 46; i++) { const p = curva.getPointAt(i / 46), e = add(new T.TorusGeometry(0.0105, 0.003, 8, 20), aco, p.x, p.y, p.z); e.lookAt(p.clone().add(curva.getTangentAt(i / 46))); e.rotation.x += i % 2 ? 0.8 : 2.3; }
    const algodao = pano("#EFE6D2", 1.3), saco = new T.Group();
    saco.position.set(0.27, 0, -0.03);
    saco.scale.set(1.12, 1.12, 0.62);
    obj.add(saco);
    add(torno([[0, 0.005], [0.13, 0.005], [0.17, 0.03], [0.185, 0.1], [0.175, 0.22], [0.13, 0.33], [0.075, 0.385], [0.07, 0.4], [0.09, 0.43], [0.125, 0.48], [0.118, 0.482], [0.06, 0.42], [0, 0.41]]), algodao, 0, 0, 0, saco);
    const cordao = new T.MeshStandardMaterial({ color: "#FBF6EA", roughness: 0.9 });
    for (const dy of [0.388, 0.4]) deitado(add(new T.TorusGeometry(0.076, 0.007, 10, 60), cordao, 0, dy, 0, saco));
    fio([[0.02, 0.394, 0.08], [0.07, 0.34, 0.15], [0.09, 0.25, 0.19], [0.075, 0.17, 0.2]], 0.006, cordao, 0, 0, 0, false, saco);
    fio([[0.0, 0.394, 0.08], [-0.02, 0.32, 0.16], [0.01, 0.24, 0.195]], 0.006, cordao, 0, 0, 0, false, saco);
  },
  cesta() {
    const g = grupo(-0.24), m = pinho(18), W = 0.84, D = 0.4;
    add(caixa(W, 0.03, D, 0.006), m, 0, 0.016, 0, g);
    add(caixa(W, 0.25, 0.024, 0.006), m, 0, 0.135, D / 2 - 0.012, g);
    add(caixa(W, 0.25, 0.024, 0.006), m, 0, 0.135, -D / 2 + 0.012, g);
    for (const s of [-1, 1]) {
      const lado = new T.Shape();
      lado.moveTo(-D / 2, 0); lado.lineTo(D / 2, 0); lado.lineTo(D / 2, 0.25); lado.lineTo(0.07, 0.46); lado.lineTo(-0.07, 0.46); lado.lineTo(-D / 2, 0.25); lado.closePath();
      add(new T.ExtrudeGeometry(lado, { depth: 0.022, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 }), m, s * (W / 2 - 0.014) - 0.011, 0.012, 0, g).rotation.y = Math.PI / 2;
    }
    add(new T.CylinderGeometry(0.017, 0.017, W - 0.03, 30), m, 0, 0.44, 0, g).rotation.z = Math.PI / 2;
    add(caixa(W - 0.05, 0.19, 0.005, 0.002), papelLiso("#FBFAF7"), 0, 0.135, D / 2 + 0.002, g);
    palha(g, W, D, 0.2, 420);
    raminho(g, -0.25, 0.2, 0.02, 0.2, 0.1, ["#E3BE63", "#C98A3A", "#F0DDA8"], 18);
    raminho(g, 0.27, 0.2, -0.02, 0.18, 0.1, ["#C9788A", "#E9C3C9", "#F4E7D0"], 18);
    lacada(g, 0, 0.47, 0.04, 0.95, "#FFF6E8");
  },
  aberta() {
    const g = grupo(-0.2), fibra = d => new T.MeshStandardMaterial({ map: textura(1024, 1024, (u, v) => { const k = 1 + (fbm(u * 260 + d, v * 260, 3) - 0.5) * 0.22 + (fbm(u * 6 + d, v * 6, 3) - 0.5) * 0.08; return [205 * k, 163 * k, 115 * k]; }), roughness: 0.85 }), m = fibra(71), n = fibra(83), L = 0.5, p = 0.02;
    const c = sub(g, 0.27, 0, 0.02, 0.12), a = 0.27;
    add(caixa(L, p, L, 0.004), m, 0, p / 2, 0, c);
    for (const s of [-1, 1]) {
      add(caixa(L, a, p, 0.004), m, 0, a / 2, s * (L - p) / 2, c);
      add(caixa(p, a, L, 0.004), n, s * (L - p) / 2, a / 2, 0, c);
    }
    palha(c, L * 0.8, L * 0.8, a - 0.06, 360);
    const t = sub(g, -0.255, 0.012, 0.1), w = 0.54;
    t.rotation.x = -0.2;
    add(caixa(w, w, p, 0.004), m, 0, w / 2, 0, t);
    for (const s of [-1, 1]) {
      add(caixa(w, p, 0.075, 0.004), n, 0, w / 2 + s * (w - p) / 2, 0.036, t);
      add(caixa(p, w, 0.075, 0.004), n, s * (w - p) / 2, w / 2, 0.036, t);
    }
  },
  caixinha() {
    const g = grupo(-0.22), papel = new T.MeshStandardMaterial({ color: "#F5F2EC", roughness: 0.7, bumpMap: grao(), bumpScale: 0.12 }), fita = ceramica("#DE9AA8", { roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.2, envMapIntensity: 0.5 }), W = 0.62, D = 0.5;
    add(caixa(W, 0.36, D, 0.006), papel, 0, 0.18, 0, g);
    add(caixa(W + 0.02, 0.1, D + 0.02, 0.006), papel, 0, 0.37, 0, g);
    const x = -0.19;
    add(new T.BoxGeometry(0.06, 0.362, D + 0.006), fita, x, 0.181, 0, g);
    add(new T.BoxGeometry(0.06, 0.104, D + 0.026), fita, x, 0.3705, 0, g);
    lacada(g, x, 0.455, 0.12, 0.72, "#DE9AA8");
  },
});

const chaveiroSimples = FAMILIAS.chaveiro;
FAMILIAS.chaveiro = tom => {
  chaveiroSimples();
  if (tom !== "borla") return;
  const g = emPe(0.02), aco = metal("#C9CCD0");
  borla(g, "#4E9BC9", -0.36, 0.6, 0.52, 0.02);
  fio([[-0.36, 0.66, 0.02], [-0.27, 0.735, 0.02], [-0.14, 0.75, 0.015], [-0.07, 0.715, 0.01]], 0.007, aco, 0, 0, 0, false, g);
};
