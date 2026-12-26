/* Quarto 3D low-poly do portfólio. Precisa do Three.js (CDN); sem ele, index.html mostra a versão em texto. */
(() => {
// Kit comum do quarto. Unidade: metro. Peça: origem no centro da base, +y sobe, +z aponta para quem olha.
function criarKit(THREE) {
  const cores = { movel: '#4d6888', moveis2: '#3a5270', fundo: '#24395c', sol: '#f0bd4a', coral: '#ee7a5f', lilas: '#a285dd', verde: '#83cda0', folha: '#6fb58a', creme: '#f1ebdd', barro: '#c96b4b', cinza: '#8d97a6', grafite: '#39475c', tela: '#a9d3e0', tinta: '#14243f' };
  const cache = {};
  const mat = c => cache[c] ??= new THREE.MeshStandardMaterial({ color: cores[c] ?? c, flatShading: true, roughness: .85 });
  const malha = (geo, cor, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, typeof cor === 'string' ? mat(cor) : cor);
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
  };
  // Caixa com x e z no centro e y na BASE.
  const caixa = (l, a, p, cor, x = 0, y = 0, z = 0) => malha(new THREE.BoxGeometry(l, a, p), cor, x, y + a / 2, z);
  const grupo = (...ms) => { const g = new THREE.Group(); if (ms.length) g.add(...ms); return g; };
  // Polígono [[x,y],...] em metros, extrudado em z com espessura p, centrado em z.
  const placa = (pts, p, cor, x = 0, y = 0, z = 0) => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(q => new THREE.Vector2(...q))), { depth: p, bevelEnabled: false });
    g.translate(0, 0, -p / 2); return malha(g, cor, x, y, z);
  };
  // Material com textura desenhada em canvas: l x a em metros, desenha(ctx, L, A) em pixels.
  const tela = (l, a, desenha) => {
    const c = document.createElement('canvas'), px = 512; c.width = Math.round(l * px); c.height = Math.round(a * px);
    desenha(c.getContext('2d'), c.width, c.height);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: .9 });
  };
  // Texto centrado com quebra de linha; devolve o y da próxima linha.
  const texto = (ctx, s, x, y, larg, tam, peso = 400, cor = '#14243f') => {
    ctx.font = `${peso} ${tam}px Archivo, sans-serif`; ctx.fillStyle = cor; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    const linhas = ['']; for (const p of s.split(' ')) { const t = (linhas.at(-1) + ' ' + p).trim(); if (linhas.at(-1) && ctx.measureText(t).width > larg) linhas.push(p); else linhas[linhas.length - 1] = t; }
    linhas.forEach((l, i) => ctx.fillText(l, x, y + i * tam * 1.15)); return y + linhas.length * tam * 1.15;
  };
  return { THREE, cores, mat, malha, caixa, grupo, placa, tela, texto };
}

// Móveis e objetos do quarto (low-poly). Metro; x centrado, base em y=0; peças de parede com as costas em z=0.

function criarEstante(k) {
  const g = k.grupo(
    k.caixa(1.9, 2.8, .04, 'fundo', 0, 0, .02),
    k.caixa(.1, 2.9, .6, 'movel', -1, 0, .3), k.caixa(.1, 2.9, .6, 'movel', 1, 0, .3),
    k.caixa(1.9, .1, .6, 'movel', 0, 2.8, .3));
  // topo das tábuas: 0.12, 1.05, 1.98
  for (const [y, h] of [[0, .12], [.95, .1], [1.88, .1]]) g.add(k.caixa(1.9, h, .56, 'movel', 0, y, .32));
  return g;
}

function criarMesa(k) {
  return k.grupo(
    k.caixa(2.3, .1, .85, 'verde', 0, .7, .425),
    k.caixa(.1, .7, .76, 'moveis2', -1.02, 0, .41), k.caixa(.1, .7, .76, 'moveis2', 1.02, 0, .41),
    k.caixa(1.94, .46, .05, 'fundo', 0, .24, .09));
}

function criarNotebook(k) {
  const g = k.grupo(
    k.caixa(.55, .03, .38, 'cinza'),
    k.caixa(.46, .006, .18, 'grafite', 0, .03, -.05),
    k.caixa(.16, .005, .09, 'grafite', 0, .03, .11));
  const tampa = k.grupo(k.caixa(.55, .37, .025, 'cinza'), k.caixa(.49, .31, .006, 'tela', 0, .03, .014));
  tampa.position.set(0, .02, -.18); tampa.rotation.x = -.22; g.add(tampa);
  return g;
}

function criarCadeira(k) {
  const T = k.THREE, g = k.grupo();
  for (let i = 0; i < 5; i++) {
    const braco = k.grupo(k.caixa(.06, .045, .34, 'grafite', 0, .09, .17));
    const roda = k.malha(new T.CylinderGeometry(.045, .045, .06, 8), 'grafite', 0, .045, .32);
    roda.rotation.z = Math.PI / 2; braco.add(roda); braco.rotation.y = i * Math.PI * .4 + .3; g.add(braco);
  }
  g.add(k.malha(new T.CylinderGeometry(.08, .1, .08, 8), 'grafite', 0, .14, 0),
    k.malha(new T.CylinderGeometry(.04, .04, .34, 8), 'cinza', 0, .33, 0));
  // assento: octógono visto de cima
  const oct = (l, a, c) => [[-l + c, -a], [l - c, -a], [l, -a + c], [l, a - c], [l - c, a], [-l + c, a], [-l, a - c], [-l, -a + c]];
  const assento = k.placa(oct(.31, .29, .1), .11, 'coral', 0, .535, -.02);
  assento.rotation.x = -Math.PI / 2; g.add(assento);
  g.add(k.caixa(.09, .06, .14, 'grafite', 0, .43, .25), k.caixa(.09, .3, .05, 'grafite', 0, .43, .31),
    k.placa(oct(.27, .25, .13), .1, 'lilas', 0, .9, .33));
  return g;
}

// vaso de barro oitavado; devolve o grupo com a terra em y = h
function _moveisVaso(k, r, h) {
  const C = (a, b, c) => new k.THREE.CylinderGeometry(a, b, c, 8);
  return k.grupo(
    k.malha(C(r * .86, r * .65, h * .8), 'barro', 0, h * .4, 0),
    k.malha(C(r, r * .95, h * .22), 'barro', 0, h * .89, 0),
    k.malha(C(r * .82, r * .82, .01), 'tinta', 0, h + .002, 0));
}

function criarCostela(k) {
  const T = k.THREE, g = _moveisVaso(k, .2, .3);
  // meia folha (lado +x), arredondada e com recortes; a ponta fica em +y
  const meia = [[0, .03], [.07, 0], [.13, .03], [.16, .08], [.06, .11], [.18, .13], [.17, .2], [.06, .18], [.13, .24], [.09, .28], [0, .31]];
  const espelho = meia.map(([x, y]) => [-x, y]).reverse();
  // base da folha [x, y, z], inclinação da ponta para os lados, escala: abertas e viradas para a frente
  [[0, .73, -.04, 0, 1], [-.14, .65, .02, .95, .9], [.15, .67, -.02, -.9, .95], [-.13, .45, .1, 1.75, .85], [.14, .47, .08, -1.7, .85], [.01, .52, .14, .25, .7]].forEach(([x, y, z, rz, esc], i) => {
    const pe = new T.Vector3(0, .28, 0), v = new T.Vector3(x, y, z).sub(pe);
    const haste = k.malha(new T.CylinderGeometry(.01, .015, v.length(), 5), 'folha');
    haste.position.copy(pe).addScaledVector(v, .5);
    haste.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
    const folha = k.grupo(); folha.position.set(x, y, z); folha.rotation.set(-.35, x * 1.5, rz); folha.scale.setScalar(esc);
    for (const [pts, lado] of [[meia, 1], [espelho, -1]]) {
      const dobra = k.grupo(k.placa(pts, .014, i % 2 ? 'folha' : 'verde', 0, -.04, 0));
      dobra.rotation.y = -lado * .25; folha.add(dobra);
    }
    g.add(haste, folha);
  });
  // ajusta à altura pedida (1,0 m)
  g.scale.setScalar(1 / new T.Box3().setFromObject(g, true).max.y);
  return k.grupo(g);
}

function criarEspada(k) {
  const T = k.THREE, g = _moveisVaso(k, .13, .18);
  // [x, z, altura, inclinação x, inclinação z, giro]
  [[0, 0, .42, 0, 0, 0], [-.04, .02, .33, .15, .22, .5], [.045, .015, .36, .1, -.22, -.4], [.01, -.045, .32, -.25, -.05, .2], [-.01, .05, .25, .35, .05, -.2], [-.055, -.025, .27, -.12, .38, -.6], [.055, -.03, .24, -.15, -.4, .7]].forEach(([x, z, h, rx, rz, gy], i) => {
    const geo = new T.ConeGeometry(.038, h, 4); geo.translate(0, h / 2, 0);
    const f = k.malha(geo, i % 2 ? 'folha' : 'verde', x, .17, z);
    f.scale.z = .35; f.rotation.set(rx, gy, rz); g.add(f);
  });
  return g;
}

function criarPrateleira(k, larg = 1.4) {
  const g = k.grupo(k.caixa(larg, .08, .5, 'movel', 0, -.08, .25));
  // mão-francesa: perfil no plano (z, y)
  const perfil = [[0, 0], [.4, 0], [.4, -.05], [.06, -.36], [0, -.36]];
  for (const x of [-larg * .34, larg * .34]) {
    const m = k.placa(perfil, .07, 'moveis2', x, -.08, 0); m.rotation.y = -Math.PI / 2; g.add(m);
  }
  return g;
}

function criarNovelo(k) {
  const T = k.THREE, g = k.grupo(k.caixa(.5, .26, .4, 'coral'), k.caixa(.55, .08, .45, 'coral', 0, .26, 0));
  // bola vazada: aros em várias inclinações
  const bola = k.grupo(), aro = new T.TorusGeometry(.125, .011, 4, 14);
  [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2], [.8, .8], [-.8, .8], [.8, -.8], [-.8, -.8]].forEach(([x, y]) => {
    const m = k.malha(aro, 'sol'); m.rotation.set(x, y, 0); bola.add(m);
  });
  bola.position.y = .34 + .136; g.add(bola);
  return g;
}

function criarCaixas(k) {
  const g = k.grupo(), l = .225, h = .2;
  [3, 2, 1].forEach((n, andar) => {
    for (let i = 0; i < n; i++) {
      const c = k.grupo(k.caixa(l, h, .24, (i + andar) % 2 ? '#e0a93c' : 'sol'), k.caixa(.04, .004, .242, '#f7d37c', 0, h, 0));
      c.position.set((i - (n - 1) / 2) * (l + .012), andar * (h + .004), 0);
      c.rotation.y = ((i + andar * 2) % 3 - 1) * .09; g.add(c);
    }
  });
  return g;
}

function criarBanco(k) {
  const T = k.THREE, g = k.grupo(), C = (a, b, h) => new T.CylinderGeometry(a, b, h, 10);
  for (let i = 0; i < 3; i++) {
    const y = i * .2075;
    g.add(k.malha(C(.225, .195, .035), 'lilas', 0, y + .0175, 0),
      k.malha(C(.225, .225, .115), 'lilas', 0, y + .0925, 0),
      k.malha(C(.195, .225, .035), 'lilas', 0, y + .1675, 0));
    if (i < 2) g.add(k.malha(C(.17, .17, .025), '#7b62b3', 0, y + .196, 0));
  }
  return g;
}

function criarLampada(k) {
  const T = k.THREE, C = (a, b, h) => new T.CylinderGeometry(a, b, h, 8);
  const g = k.grupo(
    k.malha(C(.035, .025, .025), 'grafite', 0, .0125, 0),
    k.malha(C(.065, .065, .035), 'cinza', 0, .0425, 0),
    k.malha(C(.072, .072, .015), 'grafite', 0, .0675, 0),
    k.malha(C(.065, .065, .035), 'cinza', 0, .0925, 0),
    k.malha(C(.078, .06, .105), 'sol', 0, .1625, 0),
    k.malha(new T.IcosahedronGeometry(.115, 1), 'sol', 0, .285, 0));
  for (const a of [-95, -50, 0, 50, 95]) {
    const r = a * Math.PI / 180, raio = k.malha(new T.BoxGeometry(.016, .05, .016), 'sol', Math.sin(r) * .2, .285 + Math.cos(r) * .24, 0);
    raio.rotation.z = -r; g.add(raio);
  }
  return g;
}

// Troféus low-poly das stacks. Script clássico: criarTrofeu(k, chave, nome) -> THREE.Group.
// Origem no centro da base, +y sobe, frente em +z, unidade em metros.
function criarTrofeu(k, chave, nome) {
  const T = k.THREE, g = new T.Group();
  const add = (m, pai = g) => (pai.add(m), m);
  const V = p => new T.Vector3(p[0], p[1], p[2]);

  const ico = (rx, ry, rz, cor, x, y, z, d = 1, pai = g) => {
    const m = add(k.malha(new T.IcosahedronGeometry(1, d), cor, x, y, z), pai);
    m.scale.set(rx, ry, rz); return m;
  };
  // Cilindro facetado entre dois pontos.
  const haste = (a, b, r0, r1, cor, lados = 6, pai = g) => {
    const va = V(a), d = V(b).sub(va), m = add(k.malha(new T.CylinderGeometry(r1, r0, d.length(), lados), cor), pai);
    m.position.copy(va).addScaledVector(d, .5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m;
  };
  // Tubo afinando de r0 para r1 ao longo dos pontos, com as pontas tampadas.
  const tubo = (pts, r0, r1, cor, n = 12, pai = g) => {
    const curva = new T.CatmullRomCurve3(pts.map(V)), geo = new T.TubeGeometry(curva, n, 1, 6), p = geo.attributes.position;
    for (let i = 0; i <= n; i++) {
      const c = curva.getPointAt(i / n), r = r0 + (r1 - r0) * i / n;
      for (let j = 0; j <= 6; j++) {
        const q = i * 7 + j, v = new T.Vector3().fromBufferAttribute(p, q).sub(c).multiplyScalar(r).add(c);
        p.setXYZ(q, v.x, v.y, v.z);
      }
    }
    geo.computeVertexNormals();
    ico(r0, r0, r0, cor, ...pts[0], 0, pai); ico(r1, r1, r1, cor, ...pts.at(-1), 0, pai);
    return add(k.malha(geo, cor), pai);
  };
  // Volume facetado: contorno [x,y] no plano z=0, fechando num vértice à frente e outro atrás.
  const gema = (pts, c, t, cor) => {
    const v = [], n = pts.length, area = pts.reduce((s, [x, y], i) => s + x * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * y, 0);
    const o = area > 0 ? pts : [...pts].reverse();
    o.forEach((a, i) => {
      const b = o[(i + 1) % n];
      v.push(c[0], c[1], t, a[0], a[1], 0, b[0], b[1], 0, c[0], c[1], -t, b[0], b[1], 0, a[0], a[1], 0);
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(v, 3)); geo.computeVertexNormals();
    return add(k.malha(geo, cor));
  };
  // Relevo: pontos [x,y] em unidades de `u` metros, a partir de (x0,y0).
  const relevo = (pts, u, x0, y0, z, cor, p = .045, pai = g) =>
    add(k.placa(pts.map(([x, y]) => [x0 + x * u, y0 + y * u]), p, cor, 0, 0, z), pai);

  // ---- base comum com plaquinha ----
  const B = .14;
  add(k.caixa(.85, B, .46, 'fundo'));
  add(k.caixa(.77, .108, .012, 'creme', 0, .016, .232));
  const rotulo = k.tela(.74 * 4, .096 * 4, (ctx, L, A) => {
    ctx.fillStyle = k.cores.creme; ctx.fillRect(0, 0, L, A);
    let tam = Math.round(A * .8);
    ctx.font = `800 ${tam}px Archivo, sans-serif`;
    tam = Math.floor(tam * Math.min(1, L * .95 / ctx.measureText(nome).width));
    k.texto(ctx, String(nome), L / 2, (A - tam) / 2, 1e6, tam, 800, k.cores.tinta);
  });
  add(k.malha(new T.PlaneGeometry(.74, .096), rotulo, 0, .07, .2395));

  const pecas = {
    javascript() {
      add(k.caixa(.34, .06, .28, 'movel', 0, B));
      add(k.caixa(.24, .18, .2, 'moveis2', 0, .2));
      add(k.caixa(.6, .6, .6, 'sol', 0, .38));
      const u = .0125, x0 = -.24, y0 = .42, z = .31;
      relevo([[12, 30], [19, 30], [19, 9], [15, 5], [8, 5], [4, 9], [4, 14], [10, 14], [10, 11], [12, 11]], u, x0, y0, z, 'tinta');
      relevo([[24, 30], [40, 30], [40, 24], [30, 24], [30, 20], [40, 20], [40, 5], [24, 5], [24, 11], [34, 11], [34, 15], [24, 15]], u, x0 - .01, y0, z, 'tinta');
    },
    react() {
      add(k.malha(new T.CylinderGeometry(.14, .19, .07, 6), 'movel', 0, B + .035));
      haste([0, .2, 0], [0, .62, 0], .035, .028, 'cinza');
      for (const giro of [0, 60, -60]) {
        const anel = add(k.malha(new T.TorusGeometry(.385, .028, 5, 24), 'tela', 0, .67, 0));
        anel.rotation.set(-70 * Math.PI / 180, 0, giro * Math.PI / 180, 'ZYX');
        anel.scale.set(1, .48, 1);
      }
      ico(.11, .11, .11, 'sol', 0, .67, 0);
    },
    node() {
      add(k.caixa(.36, .07, .28, 'movel', 0, B));
      add(k.caixa(.16, .1, .14, 'moveis2', 0, .2));
      const hexa = r => [0, 1, 2, 3, 4, 5].map(i => [r * Math.sin(i * Math.PI / 3), .64 + r * Math.cos(i * Math.PI / 3)]);
      add(k.placa(hexa(.39), .24, 'folha'));
      add(k.placa(hexa(.32), .03, 'verde', 0, 0, .128));
      add(k.placa(hexa(.32), .03, 'verde', 0, 0, -.128));
      relevo([[0, 0], [7, 0], [7, 17], [17, 0], [24, 0], [24, 28], [17, 28], [17, 11], [7, 28], [0, 28]], .012, -.144, .472, .157, 'tinta');
    },
    python() {
      const cor = 'verde', barriga = 'sol';
      // espiral contínua de três voltas, afinando para cima
      const pts = [];
      for (let i = 0; i <= 36; i++) {
        const t = i / 36, a = -Math.PI / 2 + t * Math.PI * 5.5;
        pts.push([(.3 - .14 * t) * Math.cos(a), .215 + .25 * t, -(.145 - .06 * t) * Math.sin(a)]);
      }
      const pescoco = [[-.1, .52, .07], [.03, .6, .04], [.05, .72, -.02], [.02, .83, 0], [0, .88, .03]];
      tubo([...pts, ...pescoco], .065, .075, cor, 80);
      tubo([pts[0], [-.2, .19, .16], [-.38, .18, .07]], .065, .006, cor, 10);
      const cab = add(new T.Group());
      cab.position.set(0, .9, .04); cab.rotation.y = -.65;
      ico(.13, .095, .15, cor, 0, 0, .04, 1, cab);
      ico(.1, .06, .11, cor, 0, -.012, .15, 1, cab);
      ico(.085, .03, .12, barriga, 0, -.06, .09, 1, cab);
      for (const s of [-1, 1]) {
        ico(.038, .042, .038, 'creme', s * .095, .045, .1, 1, cab);
        ico(.022, .026, .022, 'tinta', s * .108, .047, .122, 0, cab);
        haste([0, -.032, .31], [s * .05, -.045, .37], .011, .003, 'coral', 4, cab);
      }
      haste([0, -.028, .22], [0, -.032, .315], .012, .012, 'coral', 4, cab);
    },
    postgresql() {
      const cor = 'lilas';
      // perfil com a cabeça em +x, girado para a frente para aparecer dos dois lados
      const corpo = add(new T.Group()), cab = add(new T.Group(), corpo);
      corpo.rotation.y = -.26; corpo.position.z = .027;
      cab.rotation.y = -.5; cab.position.set(.01, 0, -.04);
      for (const x of [-.27, .06]) for (const z of [-.11, .11]) {
        haste([x, B, z], [x, .46, z], .072, .085, cor, 7, corpo);
        ico(.095, .095, .095, cor, x, .46, z, 1, corpo);
        for (const d of [-.035, .035]) ico(.022, .022, .022, 'creme', x + .062, B + .022, z + d, 0, corpo);
      }
      ico(.29, .24, .19, cor, -.1, .56, 0, 1, corpo);
      ico(.19, .2, .17, cor, .17, .73, 0, 1, cab);
      tubo([[.29, .73, 0], [.39, .59, 0], [.37, .4, 0], [.39, .28, 0], [.44, .28, 0], [.445, .35, 0]], .085, .026, cor, 20, cab);
      tubo([[-.37, .57, 0], [-.43, .48, 0], [-.41, .34, 0]], .022, .014, cor, 8, corpo);
      ico(.03, .05, .03, 'tinta', -.41, .31, 0, 0, corpo);
      for (const s of [-1, 1]) {
        const orelha = add(new T.Group(), cab);
        orelha.position.set(.1, .775, s * .16); orelha.rotation.y = s * .45;
        add(k.placa([[.07, .15], [-.07, .2], [-.18, .1], [-.19, -.08], [-.08, -.2], [.03, -.11], [.08, .02]], .045, cor), orelha);
        add(k.placa([[.04, .11], [-.06, .15], [-.135, .075], [-.14, -.06], [-.07, -.14], [.01, -.07], [.045, .02]], .015, 'coral', 0, 0, s * .027), orelha);
        ico(.026, .032, .022, 'tinta', .265, .785, s * .137, 0, cab);
        tubo([[.26, .63, s * .1], [.33, .52, s * .14], [.41, .5, s * .16]], .03, .005, 'creme', 8, cab);
      }
    },
    mongodb() {
      add(k.malha(new T.CylinderGeometry(.13, .18, .07, 6), 'movel', 0, B + .035));
      haste([0, .2, 0], [0, .36, 0], .035, .025, 'barro');
      const lado = [[.1, .36], [.2, .47], [.25, .6], [.23, .73], [.16, .85], [.075, .95], [0, 1.06]];
      // metades em dois tons, como a folha do logotipo
      gema([[0, .29], ...lado], [.04, .63], .13, 'verde');
      gema([[0, .29], ...lado.map(([x, y]) => [-x, y])], [-.04, .63], .13, 'folha');
      for (const s of [-1, 1]) tubo([[0, .3, s * .02], [0, .45, s * .11], [0, .63, s * .135], [0, .84, s * .085], [0, 1.03, s * .012]], .022, .006, 'creme', 14);
    },
    'html-css'() {
      const forma = [[-18, 68], [18, 68], [14, 16], [0, 8], [-14, 16]], u = .0128;
      const escudo = (cor, x, y, z, ry, letra) => {
        const e = add(new T.Group());
        e.position.set(x, y, z); e.rotation.y = ry;
        relevo(forma, u, 0, -8 * u, 0, cor, .13, e);
        relevo(forma.map(([a, h]) => [a * .8, 38 + (h - 38) * .84]), u, 0, -8 * u, .07, 'fundo', .015, e);
        relevo(letra, u * 1.25, 0, 11 * u, .09, 'creme', .04, e);
      };
      add(k.caixa(.72, .09, .3, 'movel', 0, B));
      escudo('coral', -.233, .22, .035, .12, [[-7, 33], [8, 33], [8, 27], [-1, 27], [-1, 22], [8, 22], [8, 7], [0, 4], [-7, 7], [-7, 14], [-1, 14], [-1, 11], [2, 12], [2, 16], [-7, 16]]); // 5
      escudo('lilas', .233, .22, -.035, -.12, [[-7, 33], [8, 33], [8, 7], [0, 4], [-7, 7], [-7, 14], [-1, 14], [-1, 11], [2, 12], [2, 17], [-5, 17], [-5, 22], [2, 22], [2, 27], [-7, 27]]); // 3
    },
    git() {
      add(k.malha(new T.CylinderGeometry(.14, .2, .07, 6), 'movel', 0, B + .035));
      haste([0, .2, 0], [0, .92, 0], .048, .038, 'sol');
      tubo([[0, .34, 0], [-.12, .46, .02], [-.29, .52, .01], [-.3, .66, 0]], .036, .034, 'sol', 14);
      tubo([[0, .52, 0], [.13, .62, -.02], [.29, .65, -.01], [.3, .75, 0]], .036, .034, 'sol', 14);
      for (const [x, y, z, r] of [[0, .34, 0, .085], [-.3, .68, 0, .115], [.3, .76, 0, .115], [0, .93, 0, .12]])
        ico(r, r, r, 'coral', x, y, z, 0);
    },
    estrela() {
      add(k.caixa(.34, .06, .28, 'movel', 0, B));
      haste([0, .2, 0], [0, .56, 0], .06, .045, 'moveis2');
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const a = i * Math.PI / 5, r = i % 2 ? .17 : .39;
        pts.push([r * Math.sin(a), .675 + r * Math.cos(a)]);
      }
      gema(pts, [0, .675], .17, 'sol');
    },
  };
  (Object.hasOwn(pecas, chave) ? pecas[chave] : pecas.estrela)();
  return g;
}


// Peças de parede com texto: mural de post-its, crachás e certificados.
// Unidade: metro. Base em y=0, costas em z=0, frente em +z.
const TEXTO_COR = '#14243f';

// Quebra s em linhas que cabem em larg px (mesma regra de k.texto).
function quebrarLinhas(ctx, s, larg) {
  const linhas = [''];
  for (const p of s.split(' ')) {
    const t = (linhas.at(-1) + ' ' + p).trim();
    if (linhas.at(-1) && ctx.measureText(t).width > larg) linhas.push(p);
    else linhas[linhas.length - 1] = t;
  }
  return linhas;
}

// Maior tamanho (px, até tamMax) em que s cabe em larg x alt.
// shortcut: piso de 6 px se nada couber, o que só acontece com texto absurdamente longo.
function tamanhoQueCabe(ctx, s, larg, alt, peso, tamMax) {
  for (let tam = tamMax; tam > 6; tam -= 2) {
    ctx.font = `${peso} ${tam}px Archivo, sans-serif`;
    const linhas = quebrarLinhas(ctx, s, larg);
    if (linhas.length * tam * 1.15 <= alt && linhas.every(l => ctx.measureText(l).width <= larg)) return tam;
  }
  return 6;
}

// Escreve s centralizado em x=cx, dentro da faixa y..y+alt, no maior tamanho que cabe.
function escreverCaber(k, ctx, s, cx, y, larg, alt, peso, tamMax, cor = TEXTO_COR) {
  const tam = tamanhoQueCabe(ctx, s, larg, alt, peso, tamMax);
  ctx.font = `${peso} ${tam}px Archivo, sans-serif`;
  const altura = quebrarLinhas(ctx, s, larg).length * tam * 1.15;
  k.texto(ctx, s, cx, y + (alt - altura) / 2, larg, tam, peso, cor);
  return tam;
}

// Caixa cuja face da frente (+z, índice 4) é a tela desenhada; as outras faces usam a cor.
function caixaComTela(k, l, a, p, cor, desenha, x = 0, y = 0, z = 0) {
  const lado = k.mat(cor);
  return k.malha(new k.THREE.BoxGeometry(l, a, p), [lado, lado, lado, lado, k.tela(l, a, desenha), lado], x, y, z);
}

// Cilindro/caixa fina ligando dois pontos (cordão).
function barra(k, a, b, espessura, cor) {
  const T = k.THREE, d = new T.Vector3().subVectors(b, a), m = k.malha(new T.BoxGeometry(espessura, d.length(), espessura), cor);
  m.position.addVectors(a, b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
  return m;
}

function criarMural(k, textos) {
  const cores = ['sol', 'coral', 'lilas', 'creme', 'verde'];
  const giros = [-0.04, 0.03, 0.035, -0.025, 0.02];
  // A grade acompanha a quantidade; todos usam o tamanho de letra do post-it mais apertado.
  const linhas = Math.ceil(textos.length / 2), passoY = 1.56 / linhas, W = 0.92, H = passoY - 0.10, m = 0.07;
  const medida = document.createElement('canvas').getContext('2d');
  const tam = Math.min(...textos.map(s => tamanhoQueCabe(medida, s, (W - 2 * m) * 512, (H - 2 * m) * 512, 700, 72)));
  const g = k.grupo(
    k.caixa(2.30, 1.80, 0.08, 'movel', 0, 0, 0.04),
    k.caixa(2.06, 1.56, 0.02, 'fundo', 0, 0.12, 0.09));
  textos.forEach((s, i) => {
    const cor = cores[i % 5];
    const post = caixaComTela(k, W, H, 0.02, cor, (c, L, A) => {
      c.fillStyle = k.cores[cor]; c.fillRect(0, 0, L, A);
      escreverCaber(k, c, s, L / 2, m * 512, L - 2 * m * 512, A - 2 * m * 512, 700, tam);
    }, i % 2 ? 0.51 : -0.51, 1.68 - passoY * (Math.floor(i / 2) + 0.5), 0.11);
    post.rotation.z = giros[i % 5];
    g.add(post);
  });
  return g;
}

function criarCracha(k, dados, i) {
  const T = k.THREE, W = 0.95, H = 1.45, P = 0.04, c = 0.07;
  const faixa = ['sol', 'verde', 'coral', 'lilas'][i % 4];
  const forma = new T.Shape([[-W / 2 + c, -H / 2], [W / 2 - c, -H / 2], [W / 2, -H / 2 + c], [W / 2, H / 2 - c],
    [W / 2 - c, H / 2], [-W / 2 + c, H / 2], [-W / 2, H / 2 - c], [-W / 2, -H / 2 + c]].map(([x, y]) => new T.Vector2(x, y)));
  const geo = new T.ExtrudeGeometry(forma, { depth: P, bevelEnabled: false });
  // UV da tampa: normaliza x,y do contorno para 0..1 (o ExtrudeGeometry usa coordenadas cruas).
  const pos = geo.attributes.position, uv = new Float32Array(pos.count * 2);
  for (let v = 0; v < pos.count; v++) { uv[2 * v] = (pos.getX(v) + W / 2) / W; uv[2 * v + 1] = (pos.getY(v) + H / 2) / H; }
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.translate(0, H / 2, 0);

  const frente = k.tela(W, H, (ctx, L, A) => {
    const pm = L / W;
    ctx.fillStyle = k.cores.creme; ctx.fillRect(0, 0, L, A);
    ctx.fillStyle = k.cores[faixa]; ctx.fillRect(0, 0, L, 0.27 * pm);
    ctx.fillStyle = k.cores.grafite; ctx.beginPath(); ctx.arc(L / 2, 0.07 * pm, 0.026 * pm, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = TEXTO_COR;
    ctx.beginPath(); ctx.arc(L / 2, 0.37 * pm, 0.07 * pm, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(L / 2, 0.57 * pm, 0.13 * pm, 0.13 * pm, 0, Math.PI, 2 * Math.PI); ctx.fill();
    const larg = 0.85 * pm;
    escreverCaber(k, ctx, dados.pessoa, L / 2, 0.11 * pm, larg, 0.14 * pm, 800, 0.12 * pm);
    escreverCaber(k, ctx, dados.empresa, L / 2, 0.60 * pm, larg, 0.20 * pm, 800, 0.11 * pm);
    escreverCaber(k, ctx, dados.cargo, L / 2, 0.82 * pm, larg, 0.36 * pm, 600, 0.105 * pm);
    escreverCaber(k, ctx, dados.periodo, L / 2, 1.19 * pm, larg, 0.22 * pm, 600, 0.092 * pm);
  });

  const g = k.grupo(k.malha(geo, [frente, k.mat('creme')]));
  // Cordão em V do furo até dois pinos; o topo dos pinos fica em 1,85 m.
  const cordao = k.mat('#d8c3a0'), furo = new T.Vector3(0, H - 0.07, P + 0.005);
  const pinos = [-0.18, 0.18].map(x => new T.Vector3(x, 1.825, 0.03));
  pinos.forEach(p => g.add(barra(k, furo, p, 0.012, cordao), k.malha(new T.SphereGeometry(0.025, 8, 6), 'sol', p.x, p.y, p.z)));
  return g;
}

function criarCertificado(k, dados, i) {
  const T = k.THREE, W = 1.60, H = 1.12, PW = 1.40, PH = 0.92;
  const moldura = ['lilas', 'verde', 'coral', 'sol'][i % 4];
  const papel = caixaComTela(k, PW, PH, 0.02, 'creme', (ctx, L, A) => {
    const pm = L / PW, X = x => (x + PW / 2) * pm, Y = y => (PH / 2 - y) * pm;
    ctx.fillStyle = k.cores.creme; ctx.fillRect(0, 0, L, A);
    // Nome e linhas ficam acima do selo (canto inferior direito, y < -0.13 m).
    escreverCaber(k, ctx, dados.nome, L / 2, Y(0.40), 1.24 * pm, 0.28 * pm, 800, 0.16 * pm);
    const larg = 1.24 * pm, alt = 0.26 * pm, tam = Math.min(...dados.linhas.map(s => tamanhoQueCabe(ctx, s, larg, alt / dados.linhas.length, 600, 0.105 * pm)));
    let y = Y(0.10);
    for (const s of dados.linhas) y = k.texto(ctx, s, L / 2, y, larg, tam, 600, TEXTO_COR);
  });
  papel.position.y = H / 2;  // papel centrado na moldura
  papel.position.z = 0.07;
  const g = k.grupo(k.caixa(W, H, 0.06, moldura, 0, 0, 0.03), papel);
  // Selo facetado amarelo com fita coral, no canto inferior direito do papel.
  const sx = 0.52, sy = H / 2 - 0.25;
  const selo = k.malha(new T.CylinderGeometry(0.12, 0.12, 0.03, 12), 'sol', sx, sy, 0.095);
  const miolo = k.malha(new T.CylinderGeometry(0.075, 0.075, 0.012, 12), '#f7d983', sx, sy, 0.116);
  selo.rotation.x = miolo.rotation.x = Math.PI / 2;
  const fitas = [-0.06, 0.06].map(dx => {
    const f = k.malha(new T.BoxGeometry(0.05, 0.14, 0.012), 'coral', sx + dx, sy - 0.13, 0.085);
    f.rotation.z = -dx * 2; return f;
  });
  // Prego amarelo no topo da moldura.
  const prego = k.malha(new T.SphereGeometry(0.035, 8, 6), 'sol', 0, H, 0.03);
  g.add(selo, miolo, ...fitas, prego);
  return g;
}


// Boneco colecionável do Samuel: cabeção facetado, corpo pequeno e braços cruzados. Altura de 1,3 m.
function criarBoneco(k) {
  const T = k.THREE, g = k.grupo(), V = (x, y, z) => new T.Vector3(x, y, z);
  const pele = '#b9805a', sombra = '#a26c49', cabelo = '#28242a', pelo = '#33272a', camisa = '#2b3039', faixa = '#c3cbd6', prata = '#d5dbe4';
  // Bloco de cantos chanfrados, centrado em (x, y, z); b é o chanfro das bordas e c o dos cantos.
  const bloco = (l, a, p, cor, x, y, z, b = .03, c = b) => {
    const X = l / 2 - b, Y = a / 2 - b;
    const geo = new T.ExtrudeGeometry(new T.Shape([[-X + c, -Y], [X - c, -Y], [X, -Y + c], [X, Y - c], [X - c, Y], [-X + c, Y], [-X, Y - c], [-X, -Y + c]].map(q => new T.Vector2(...q))),
      { depth: p - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: 1 });
    geo.translate(0, 0, b - p / 2); return k.malha(geo, cor, x, y, z);
  };
  // Tronco de cone facetado do ponto a ao ponto b.
  const membro = (a, b, ra, rb, cor, lados = 6) => {
    const d = b.clone().sub(a), m = k.malha(new T.CylinderGeometry(rb, ra, d.length(), lados), cor);
    m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m;
  };
  const gira = (m, x, y, z) => { m.rotation.set(x, y, z); return m; };
  // Grupo que gira em torno de (x, y, z); as peças continuam nas medidas do corpo.
  const junta = (x, y, z, ...ms) => { const j = k.grupo(...ms); ms.forEach(m => m.position.sub(V(x, y, z))); j.position.set(x, y, z); return j; };
  const cruzados = k.grupo(), cabeca = junta(0, .62, 0), miolo = k.grupo(), pernas = [], bracos = [];
  miolo.position.y = -.62; cabeca.add(miolo);
  g.add(cruzados, cabeca);

  // Corpo; o lado 0 é o esquerdo dele (+x)
  g.add(bloco(.35, .32, .22, camisa, 0, .43, 0, .04), bloco(.31, .1, .2, '#343b48', 0, .275, 0),
    membro(V(0, .55, 0), V(0, .66, 0), .08, .08, pele),
    bloco(.012, .1, .012, prata, 0, .525, .112, .004));
  for (const s of [1, -1]) {
    pernas.push(junta(s * .082, .27, 0, membro(V(s * .085, .06, 0), V(s * .08, .27, 0), .062, .082, '#343b48'),
      bloco(.125, .09, .23, '#e6e9ee', s * .09, .055, .035, .025, .012), bloco(.135, .025, .24, 'cinza', s * .09, .0125, .035, .004)));
    g.add(pernas.at(-1), gira(bloco(.11, .05, .03, '#3a414d', s * .055, .578, .11, .01), -.3, 0, s * .45),
      membro(V(s * .06, .592, 0), V(s * .175, .59, 0), .03, .036, faixa, 4));
    // Manga com a faixa clara por fora: uma para os braços cruzados, outra para o braço solto.
    cruzados.add(membro(V(s * .15, .55, 0), V(s * .235, .41, .06), .066, .078, camisa), membro(V(s * .175, .59, 0), V(s * .292, .415, .06), .036, .042, faixa, 4),
      membro(V(s * .235, .42, .06), V(s * .235, .355, .12), .058, .052, pele), k.malha(new T.IcosahedronGeometry(.055, 0), pele, s * .235, .35, .125));
    const cotovelo = junta(s * .22, .38, 0, k.malha(new T.IcosahedronGeometry(.052, 0), pele, s * .22, .38, 0), membro(V(s * .22, .38, 0), V(s * .222, .24, 0), .05, .04, pele), bloco(.06, .09, .08, pele, s * .222, .21, 0, .015));
    if (s > 0) cotovelo.add(k.malha(new T.CylinderGeometry(.05, .05, .035, 8), 'tinta', .002, -.115, 0));
    const ombro = junta(s * .17, .55, 0, membro(V(s * .16, .56, 0), V(s * .22, .4, 0), .066, .074, camisa), membro(V(s * .175, .59, 0), V(s * .275, .4, 0), .036, .042, faixa, 4), cotovelo);
    ombro.visible = false; bracos.push([ombro, cotovelo]); g.add(ombro);
  }
  // Antebraços cruzados: o direito dele por cima, com a mão no outro braço; relógio no esquerdo.
  cruzados.add(membro(V(-.235, .35, .125), V(.12, .425, .2), .052, .04, pele), gira(bloco(.11, .07, .05, pele, .165, .44, .175, .015), 0, .6, .2),
    membro(V(.235, .35, .125), V(-.1, .38, .135), .052, .04, sombra), gira(bloco(.1, .075, .05, pele, -.2, .45, .15, .015), 0, -.5, -.5),
    membro(V(.07, .364, .16), V(.035, .367, .16), .052, .052, 'tinta', 8));

  // Cabeça
  miolo.add(bloco(.7, .56, .48, pele, 0, .89, 0, .05, .07));
  for (const s of [-1, 1]) {
    const olho = k.malha(new T.SphereGeometry(.062, 12, 8), '#17171b', s * .165, .865, .232); olho.scale.z = .5;
    miolo.add(olho,
      k.placa([[-.085, -.008], [-.075, .02], [.03, .04], [.09, .012], [.03, .008]].map(([x, y]) => [x * s, y]), .02, pelo, s * .175, .965, .245),
      k.placa([[0, 0], [.012, .022], [.07, .008], [.105, -.03], [.06, -.018]].map(([x, y]) => [x * s, y]), .02, pelo, s * .008, .742, .245),
      bloco(.05, .13, .1, sombra, s * .365, .85, 0, .015));
  }
  const nariz = k.malha(new T.ConeGeometry(.045, .09, 4), sombra, 0, .81, .243); nariz.scale.z = .8;
  miolo.add(nariz, bloco(.1, .018, .02, '#94564a', 0, .7, .243, .004),
    k.placa([[-.1, .055], [-.05, .035], [0, .045], [.05, .035], [.1, .055], [.085, -.02], [.04, -.05], [-.04, -.05], [-.085, -.02]], .05, pelo, 0, .645, .225));
  // Argolas: uma na orelha direita dele, duas na esquerda.
  for (const [x, y] of [[-.385, .78], [.385, .78], [.397, .82]]) miolo.add(gira(k.malha(new T.TorusGeometry(.02, .006, 4, 8), prata, x, y, .035), 0, .5, 0));

  // Cabelo crespo: base lisa e tufos facetados, com a testa e as orelhas livres.
  miolo.add(bloco(.75, .18, .54, cabelo, 0, 1.14, -.005, .04), bloco(.73, .42, .2, cabelo, 0, .97, -.17, .05));
  const tufo = (x, y, z, r, n) => miolo.add(gira(k.malha(new T.IcosahedronGeometry(r, 0), cabelo, x, y, z), n, n * 1.7, n * .6));
  let n = 0;
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 1; z++) tufo(x * .145, 1.225 - x * x * .018 - (z + .5) ** 2 * .012, z * .135 + .05, .098, ++n);
  for (let x = -3; x <= 3; x++) { tufo(x * .108, 1.115 + (x % 2 ? .022 : 0) - (x * x > 4 ? .03 : 0), .225, x % 2 ? .078 : .066, ++n); for (const y of [.82, .96, 1.1]) tufo(x * .108, y, -.25, .08, ++n); }
  for (const s of [-1, 1]) for (const [y, z] of [[1.12, .12], [1.12, -.02], [1.12, -.16], [1.03, .13], [1.01, .03], [1, -.07], [.99, -.17], [.9, -.11], [.86, -.18]]) tufo(s * .36, y, z, y > 1.1 ? .085 : .07, ++n);
  g.userData = { cabeca, cruzados, pernas, bracos };
  return g;
}


// Tapete listrado com franjas, em cores quentes para contrastar com o chão azul.
function criarTapete(k) {
  const g = k.grupo(k.caixa(2.9, .006, 2, 'creme'), k.caixa(2.74, .009, 1.84, 'coral'));
  for (const s of [-1, 1]) {
    g.add(k.caixa(.3, .012, 1.84, 'sol', s * .98), k.caixa(.07, .012, 1.84, 'creme', s * .72), k.caixa(.07, .012, 1.84, 'creme', s * 1.24));
    for (let i = 0; i < 12; i++) g.add(k.caixa(.1, .005, .07, 'creme', s * 1.49, 0, (i - 5.5) * .17));
  }
  g.add(k.placa([[-.4, 0], [0, -.55], [.4, 0], [0, .55]], .004, 'creme'), k.placa([[-.27, 0], [0, -.37], [.27, 0], [0, .37]], .004, 'lilas'));
  g.children.slice(-2).forEach((m, i) => { m.rotation.x = -Math.PI / 2; m.position.y = .01 + i * .003; });
  g.children.forEach(m => { m.castShadow = false; });
  return g;
}

// Mascote do Claude Code: bloco laranja com dois olhos, dois bracinhos e quatro pernas. Altura de 0,32 m.
function criarClaude(k) {
  const cor = '#d97757', junta = (m, x, y, z) => { const j = k.grupo(m); j.position.set(x, y, z); return j; };
  const olhos = [-1, 1].map(s => k.malha(new k.THREE.BoxGeometry(.034, .062, .012), '#1d1a19', s * .09, .225, .108));
  const bracos = [-1, 1].map(s => junta(k.caixa(.07, .065, .1, cor, s * .035, -.032, 0), s * .19, .17, 0));
  const pernas = [-.155, -.075, .075, .155].map(x => junta(k.caixa(.045, .09, .08, cor, 0, -.08, 0), x, .08, 0));
  const corpo = k.grupo(k.caixa(.4, .24, .2, cor, 0, .08, 0), ...olhos, ...bracos, ...pernas), g = k.grupo(corpo);
  g.userData = { corpo, olhos, bracos, pernas }; return g;
}

// Vida do Claude na prateleira: gestos sozinho, e festa quando alguém fala com ele.
function criarRotinaClaude(claude, balao) {
  const { corpo, olhos, bracos, pernas } = claude.userData, giro = -.35; // de frente para a vista inicial
  let gesto, chamado = false;
  function* dura(seg, fn = () => {}) { for (let t = 0; t < seg;) { t += yield; fn(Math.min(1, t / seg)); } }
  function neutro() {
    corpo.position.set(0, 0, 0); corpo.rotation.set(0, giro, 0); balao.visible = false;
    olhos.forEach(o => { o.scale.y = 1; }); bracos.forEach(b => { b.rotation.z = 0; }); pernas.forEach(p => { p.rotation.x = 0; });
  }
  const abre = (i, a) => { bracos[i].rotation.z = i ? a : -a; }, vaiVolta = t => Math.sin(t * Math.PI);
  const gestos = [
    () => dura(.2, t => olhos.forEach(o => { o.scale.y = 1 - .9 * vaiVolta(t); })),
    () => dura(2.2, t => { corpo.rotation.y = giro + Math.sin(t * Math.PI * 2) * .6; }),
    () => dura(1.6, t => abre(0, vaiVolta(t) * (.8 + Math.sin(t * 25) * .4))),
    () => dura(2.4, t => { // passinhos para os lados
      corpo.position.x = Math.sin(t * Math.PI * 2) * .05; corpo.position.y = Math.abs(Math.sin(t * 25)) * .012;
      pernas.forEach((p, i) => { p.rotation.x = Math.sin(t * 25 + i * Math.PI) * .4 * vaiVolta(t); });
    })
  ];
  function* viver() { for (;;) { neutro(); yield* dura(1 + Math.random() * 2); yield* gestos[Math.floor(Math.random() * gestos.length)](); } }
  function* festa(fala, parado) {
    neutro(); balao.visible = fala;
    if (!parado) yield* dura(1.3, t => {
      const pulo = Math.abs(Math.sin(t * Math.PI * 2)); corpo.position.y = pulo * .14;
      if (fala) corpo.rotation.y = giro + t * t * (3 - 2 * t) * Math.PI * 2;
      abre(0, pulo * 1.1); abre(1, pulo * 1.1);
    });
    if (fala) yield* dura(2, t => { if (!parado) abre(0, vaiVolta(t) * (.8 + Math.sin(t * 30) * .4)); });
    chamado = false; gesto = viver(); gesto.next();
  }
  gesto = viver(); gesto.next();
  return {
    // Com fala, mostra o balão. Parado, para quem prefere menos movimento, só o balão aparece.
    festejar(fala = false, parado = false) { if (chamado && !fala) return; chamado = true; gesto = festa(fala, parado); gesto.next(); },
    // Pausado, só termina o que alguém pediu. O texto só muda quando há algo novo para desenhar.
    passo(dt, solto) {
      if (solto || chamado) gesto.next(dt / 1000);
      return [corpo.position.x, corpo.position.y, corpo.rotation.y, olhos[0].scale.y, bracos[0].rotation.z, bracos[1].rotation.z, pernas[0].rotation.x, +balao.visible].map(n => n.toFixed(3)).join();
    }
  };
}

// Rotina do boneco: escolhe uma parada, anda até ela, usa o objeto e olha para a câmera.
// Parada: { x, z, olha: [x, z], usar }, em metros do quarto. O meio (LIVRE) não tem móveis, então todo caminho passa por ele.
function criarRotina(boneco, paradas, { visivel, camera }) {
  const LIVRE = 1.1, { cabeca, cruzados, pernas, bracos } = boneco.userData, pos = boneco.position, casa = [pos.clone(), boneco.rotation.y];
  const prende = v => Math.max(-LIVRE, Math.min(LIVRE, v)), volta = a => Math.atan2(Math.sin(a), Math.cos(a));
  // Pose em radianos: pernas [e, d]; bracos [[frente, lado, cotovelo], ...]; null deixa os braços cruzados.
  const base = { pernas: [0, 0], bracos: null, cabeca: 0 };
  let pose = base, rumo = casa[1], usando = null, ultima, vida, contagem = 0;
  const b = {
    pos, pose: p => pose = { ...base, ...p },
    vira: (x, z) => { rumo = Math.atan2(x - pos.x, z - pos.z); },
    *dura(seg, fn = () => {}) { for (let t = 0; t < seg;) { t += yield; fn(Math.min(1, t / seg)); } },
    *anda(x, z) {
      const de = pos.clone(), d = Math.hypot(x - de.x, z - de.z); if (d < .01) return;
      b.vira(x, z);
      for (let m = 0; m < d;) {
        m = Math.min(d, m + .8 * (yield)); const f = Math.sin(m * 12);
        pos.set(de.x + (x - de.x) * m / d, Math.abs(f) * .015, de.z + (z - de.z) * m / d);
        b.pose({ pernas: [f * .5, -f * .5], bracos: [[-f * .5, .08, -.3], [f * .5, .08, -.3]] });
      }
      pos.y = 0; b.pose();
    },
    *pula(x, y, z, alto = .25) {
      const de = pos.clone();
      yield* b.dura(.5, t => pos.set(de.x + (x - de.x) * t, de.y + (y - de.y) * t + 4 * alto * t * (1 - t), de.z + (z - de.z) * t));
    }
  };
  function* viver() {
    yield* b.dura(1.5);
    for (;;) {
      const opcoes = paradas.filter(p => p !== ultima && visivel(p)), p = opcoes[Math.floor(Math.random() * opcoes.length)];
      if (!p) { yield* b.dura(1); continue; }
      yield* b.anda(prende(pos.x), prende(pos.z)); yield* b.anda(prende(p.x), prende(p.z)); yield* b.anda(p.x, p.z);
      ultima = p; b.vira(...p.olha); yield* b.dura(.4);
      usando = p; try { yield* p.usar(b); } finally { usando = null; }
      b.pose(); rumo = camera(); yield* b.dura(.5);
      yield* b.dura(1.4, t => b.pose({ bracos: [[0, .1, -.2], [0, 1.9 + Math.sin(t * 20) * .25, 0]] })); // aceno
      b.pose(); yield* b.dura(2);
    }
  }
  function mover(seg) {
    const k = seg ? 1 - Math.exp(-seg * 14) : 1, vai = (o, eixo, v) => { o.rotation[eixo] += (v - o.rotation[eixo]) * k; };
    boneco.rotation.y += volta(rumo - boneco.rotation.y) * (seg ? 1 - Math.exp(-seg * 8) : 1);
    vai(cabeca, 'x', pose.cabeca); pernas.forEach((p, i) => vai(p, 'x', pose.pernas[i]));
    cruzados.visible = !pose.bracos;
    bracos.forEach(([ombro, cotovelo], i) => {
      ombro.visible = !!pose.bracos; const [x, z, c] = pose.bracos?.[i] ?? [-.4, 0, -1.4]; // solto, parte de perto dos braços cruzados
      vai(ombro, 'x', x); vai(ombro, 'z', i ? -z : z); vai(cotovelo, 'x', c);
    });
  }
  const rotina = {
    // Avança dt ms e devolve um texto que só muda quando há algo novo para desenhar.
    passo(dt) {
      const seg = dt / 1000 * (usando && !visivel(usando) ? 4 : 1); // o objeto sumiu com a parede: termina logo
      vida.next(seg); mover(seg); if (usando) contagem++;
      return [contagem, ...pos, boneco.rotation.y, cabeca.rotation.x, pernas[0].rotation.x, ...bracos.flatMap(([o, c]) => [o.rotation.x, o.rotation.z, c.rotation.x])].map(n => n.toFixed(3)).join();
    },
    reiniciar() { vida?.return(); vida = viver(); vida.next(); pos.copy(casa[0]); rumo = casa[1]; pose = base; ultima = null; mover(0); }
  };
  rotina.reiniciar(); return rotina;
}

/* Quarto: quatro paredes, cada uma com seu grupo de peças. Os textos vêm do HTML ("Ver tudo em texto"). */
async function montarQuarto() {
  const caixaQuarto = document.querySelector('.quarto'), detalhes = document.getElementById('em-texto');
  const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js');
  // As texturas são desenhadas uma vez só: a fonte precisa estar pronta antes.
  await Promise.race([Promise.all([400, 600, 700, 800].map(p => document.fonts.load(`${p} 20px Archivo`))), new Promise(r => setTimeout(r, 2000))]);
  const r3 = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  const k = criarKit(THREE), raiz = document.documentElement, semMovimento = matchMedia('(prefers-reduced-motion: reduce)');
  const L = 5.8, graus = Math.PI / 180;

  const cena = new THREE.Scene();
  cena.add(new THREE.HemisphereLight('#dfe9ff', '#4a6496', 2.3));
  const sol = new THREE.DirectionalLight('#fff3df', 2.6);
  sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0005; sol.shadow.normalBias = .02;
  Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
  cena.add(sol, sol.target);
  const chao = k.malha(new THREE.BoxGeometry(L + .24, .12, L + .24), '#2a4a7a', 0, -.06); chao.castShadow = false; cena.add(chao);

  // Parede i: x para a direita, y para cima, z para dentro do quarto.
  const paredes = [...document.querySelectorAll('.parede')].map((el, i) => {
    const g = new THREE.Group(), angulo = 90 - 90 * i;
    g.rotation.y = angulo * graus; g.position.set(-Math.sin(angulo * graus) * L / 2, 0, -Math.cos(angulo * graus) * L / 2);
    const muro = k.caixa(L + .24, 4, .12, '#223a63', 0, 0, -.06); muro.castShadow = false; g.add(muro);
    cena.add(g); return { el, g, angulo };
  });

  const pecas = [], cinza = new THREE.MeshStandardMaterial({ color: '#94a0b5', flatShading: true });
  function por(i, obj, x, y, z, { onda = 1, abre, clique, nome } = {}) {
    obj.position.set(x, y, z); paredes[i].g.add(obj);
    const el = document.createElement(nome ? 'button' : 'div');
    if (nome) { el.type = 'button'; el.setAttribute('aria-label', nome); }
    if (abre) { el.dataset.abre = abre; el.setAttribute('aria-haspopup', 'dialog'); }
    if (clique) el.onclick = clique;
    el.dataset.b = '3d'; el.dataset.onda = onda;
    if (paredes[i].el.dataset.feita) el.classList.add('on');
    paredes[i].el.append(el);
    obj.updateWorldMatrix(true, true);
    const b = new THREE.Box3().setFromObject(obj), cantos = [];
    for (const a of [b.min.x, b.max.x]) for (const c of [b.min.y, b.max.y]) for (const d of [b.min.z, b.max.z]) cantos.push(new THREE.Vector3(a, c, d));
    const malhas = []; obj.traverse(m => { if (m.isMesh) malhas.push([m, m.material]); });
    const p = { i, obj, el, cantos, malhas, colorida: true };
    pecas.push(p); return p;
  }
  // Texto solto não recebe luz, para ficar legível até dentro da estante.
  const aceso = m => new THREE.MeshBasicMaterial({ map: m.map, transparent: true });
  const letreiro = (s, l, a, cor = '#f1ebdd', alinha = 'center') => {
    const m = k.tela(l, a, (c, W, H) => {
      let t = H * .72; const fonte = () => c.font = `800 ${t}px Archivo, sans-serif`;
      fonte(); if (c.measureText(s).width > W) { t *= W / c.measureText(s).width; fonte(); }
      c.fillStyle = cor; c.textBaseline = 'middle'; c.textAlign = alinha; c.fillText(s, alinha === 'left' ? 0 : W / 2, H / 2);
    });
    const p = k.malha(new THREE.PlaneGeometry(l, a), aceso(m), 0, a / 2); p.castShadow = false; return k.grupo(p);
  };
  const tocaveis = {}; // objetos que o boneco usa
  const itens = s => [...detalhes.querySelectorAll(s)], linhas = li => [...li.children].map(e => e.textContent.trim());

  // Parede 0: projetos e ideias
  por(0, criarEstante(k), -1.2, 0, 0);
  const objetos = { 'd-mini': criarNovelo, 'd-stock': criarCaixas, 'd-techfix': criarBanco };
  itens('.t-projetos button').forEach((b, n) => {
    const o = objetos[b.dataset.abre](k), t = letreiro(b.textContent, .78, .24, undefined, 'left');
    tocaveis[b.dataset.abre] = o; o.position.set(-.32, 0, 0); t.position.set(.5, .22, .02);
    por(0, k.grupo(o, t), -1.2, 1.98 - .93 * n, .32, { onda: 3, abre: b.dataset.abre, nome: `Abrir projeto ${b.textContent}` });
  });
  const lampada = criarLampada(k), ideia = letreiro('Ideias', .8, .24, '#f0bd4a');
  ideia.position.set(.32, .18, .12); lampada.position.x = -.45;
  const bulbo = lampada.children[5]; bulbo.material = bulbo.material.clone(); bulbo.material.emissive.set('#ffcf5a'); bulbo.material.emissiveIntensity = 0;
  por(0, criarPrateleira(k, 2.4), 1.5, 1.5, 0, { onda: 2 });
  por(0, k.grupo(lampada, ideia), 1.08, 1.5, .25, { onda: 3 });
  const claude = criarClaude(k), balao = k.malha(new THREE.PlaneGeometry(.84, .4), aceso(k.tela(.84, .4, (c, W, H) => {
    c.fillStyle = k.cores.creme; c.beginPath();
    for (const [x, y] of [[.06, 0], [.94, 0], [1, .12], [1, .7], [.94, .82], [.56, .82], [.5, 1], [.44, .82], [.06, .82], [0, .7], [0, .12]]) c.lineTo(x * W, y * H);
    c.fill(); k.texto(c, 'Oi! Eu sou o Claude.', W / 2, H * .12, W * .9, H * .28, 800);
  })), 0, .6, .15);
  balao.castShadow = false; balao.visible = false;
  const rotinaClaude = criarRotinaClaude(claude, balao);
  const pecaClaude = por(0, claude, 2.45, 1.5, .28, { onda: 3, nome: 'Cumprimentar o Claude', clique: () => rotinaClaude.festejar(true, semMovimento.matches) });
  claude.add(balao); // depois do por, para não aumentar a área de clique
  por(0, criarEspada(k), -1.5, 2.9, .3, { onda: 3 });
  const costela = criarCostela(k); por(0, costela, -2.72, 0, .55);

  // Parede 1: mural, mesa e carreira
  por(1, criarMural(k, itens('.t-notas li').map(li => li.textContent.trim())), -1.4, 1.4, 0);
  por(1, criarMesa(k), -1.0, 0, 0);
  const notebook = criarNotebook(k), visor = notebook.children.at(-1).children[1];
  visor.material = visor.material.clone(); visor.material.emissive.set('#a9d3e0'); visor.material.emissiveIntensity = 0;
  por(1, notebook, -.6, .8, .42, { onda: 2 });
  por(1, criarCadeira(k), -.7, 0, 1.0);
  const empresas = itens('.t-carreira li'), passo = Math.min(.82, 2.4 / empresas.length);
  por(1, letreiro('Carreira', 1.1, .32, '#f0bd4a'), 1.62, 2.8, .03);
  empresas.forEach((li, n) => {
    const [empresa, cargo, periodo] = linhas(li), c = criarCracha(k, { pessoa: 'Samuel Lacerda', empresa, cargo, periodo }, n);
    c.scale.setScalar(passo / 1.12); por(1, c, 1.62 + (n - (empresas.length - 1) / 2) * passo, 1.35, .02, { onda: 2 });
  });

  const tapete = criarTapete(k); por(1, tapete, 0, 0, L / 2);
  chao.attach(tapete); // some junto com o chão quando visto por baixo
  const boneco = criarBoneco(k); boneco.rotation.y = .6;
  const pecaBoneco = por(1, boneco, 1.65, 0, .7, { onda: 2 });
  cena.attach(boneco); // nasce com a parede 1, mas anda pelo quarto todo

  // Parede 2: stacks em troféus, em duas prateleiras
  const trofeus = [], stacks = itens('.t-stacks li'), porLinha = Math.ceil(stacks.length / 2), vao = Math.min(1.32, 5.3 / porLinha);
  por(2, letreiro('Stacks', 1.2, .36, '#f0bd4a'), 0, 3.32, .03);
  for (const [n, y] of [[0, 2.2], [1, .75]]) {
    por(2, criarPrateleira(k, 5.4), 0, y, 0);
    stacks.slice(n * porLinha, (n + 1) * porLinha).forEach((li, j, a) => {
      const t = criarTrofeu(k, li.dataset.trofeu, li.textContent.trim()); t.scale.setScalar(Math.min(1, vao / 1.05));
      if (n) trofeus.push(t);
      por(2, t, (j - (a.length - 1) / 2) * vao, y, .32, { onda: 2 });
    });
  }

  // Parede 3: certificados; com mais de seis, a grade ganha colunas e encolhe para caber
  const certs = itens('.t-certificados li'), colunas = Math.max(3, Math.ceil(certs.length / 2)), larg = 4 / colunas;
  por(3, letreiro('Certificados', 1.9, .36, '#f0bd4a'), 0, 3.32, .03);
  const quadros = [];
  certs.forEach((li, n) => {
    const [nome, ...resto] = linhas(li), c = criarCertificado(k, { nome, linhas: resto }, n); c.scale.setScalar(larg / 1.78);
    if (n >= colunas) quadros.push(c);
    por(3, c, (n % colunas - (colunas - 1) / 2) * larg, n < colunas ? 2.1 : 1.08, 0, { onda: 2 });
  });
  por(3, criarEspada(k), -2.6, 0, .5);

  // Paradas do boneco: parede, onde ele fica e para onde olha (x e z na parede) e o que faz lá.
  const luz = new THREE.PointLight('#ffcf5a', 0, 3.5); cena.add(luz); paredes[0].g.localToWorld(luz.position.set(.63, 1.8, .6));
  const noQuarto = (i, x, z) => { const q = paredes[i].g.localToWorld(new THREE.Vector3(x, 0, z)); return [q.x, q.z]; };
  const parada = (i, x, z, ox, oz, usar) => { const [a, b] = noQuarto(i, x, z); return { i, x: a, z: b, olha: noQuarto(i, ox, oz), usar }; };
  // Estica o braço direito e mexe no objeto; fn recebe t de 0 a 1 e termina sempre em 1, mesmo se a rotina for interrompida.
  const tocar = (alto, seg, fn) => function* (b) {
    try { b.pose({ bracos: [[0, .1, -.2], [alto, 0, 0]] }); yield* b.dura(.4); yield* b.dura(seg, fn); } finally { fn(1); }
  };
  const balanco = t => Math.sin(t * 22) * (1 - t);
  const paradas = [
    parada(0, .63, 1, .63, .25, function* (b) { // pula e acende ou apaga a ideia
      b.pose({ cabeca: -.25 }); yield* b.dura(.5);
      b.pose({ cabeca: -.25, bracos: [[0, .3, -.2], [-2.4, .25, 0]] });
      yield* b.pula(b.pos.x, 0, b.pos.z, .3);
      const acesa = !luz.intensity; luz.intensity = acesa ? 4 : 0; bulbo.material.emissiveIntensity = acesa ? .8 : 0;
      yield* b.dura(1);
    }),
    parada(0, -1.9, 1.35, -2.72, .55, tocar(-1.1, 1.6, t => { costela.rotation.z = balanco(t) * .09; })),
    parada(1, .05, 1.3, -.7, 1, function* (b) { // senta e programa
      const [x, z] = noQuarto(1, -.7, .98), volta = [b.pos.x, b.pos.z], mesa = noQuarto(1, -.7, 0);
      try {
        b.pose({ pernas: [-.6, -.6], bracos: [[-.5, .3, -.5], [-.5, .3, -.5]] }); yield* b.pula(x, .39, z);
        b.vira(...mesa); visor.material.emissiveIntensity = .5;
        yield* b.dura(6, t => { const d = Math.sin(t * 90) * .12; b.pose({ cabeca: .12, pernas: [-1.25, -1.25], bracos: [[-1, 0, -.6 + d], [-1, 0, -.6 - d]] }); });
      } finally { visor.material.emissiveIntensity = 0; }
      b.vira(...volta); b.pose({ bracos: [[-.5, .3, -.5], [-.5, .3, -.5]] }); yield* b.pula(volta[0], 0, volta[1]);
    })
  ];
  paradas.push(parada(0, 1.7, 1, 2.45, .28, function* (b) { // acena para o Claude e os dois pulam
    b.pose({ cabeca: -.3 }); yield* b.dura(.4);
    yield* b.dura(1.2, t => b.pose({ cabeca: -.3, bracos: [[0, .1, -.2], [0, 1.9 + Math.sin(t * 20) * .25, 0]] }));
    rotinaClaude.festejar(); b.pose({ cabeca: -.3, bracos: [[0, 1.9, 0], [0, 1.9, 0]] });
    for (let i = 0; i < 2; i++) yield* b.pula(b.pos.x, 0, b.pos.z, .16);
    yield* b.dura(.5);
  }));
  const caixas = tocaveis['d-stock'];
  if (caixas) paradas.push(parada(0, -1.1, 1.05, -1.52, .32, tocar(-1.5, 1.4, t => { caixas.position.y = Math.abs(Math.sin(t * 9.42)) * .12 * (1 - t); caixas.rotation.z = balanco(t) * .1; })));
  trofeus.forEach(t => { const { x } = t.position; paradas.push(parada(2, x + (x > 0 ? -.35 : .35), 1.05, x, .32, tocar(-1.35, 1.8, p => { t.rotation.y = p * p * (3 - 2 * p) * Math.PI * 2; }))); });
  quadros.forEach(q => { const { x } = q.position, reto = q.rotation.z; paradas.push(parada(3, x + (x > 0 ? -.35 : .35), .62, x, 0, tocar(-1.6, 1.6, t => { q.rotation.z = reto + balanco(t) * .08; }))); });

  /* Câmera ortográfica, no mesmo ângulo da referência; a luz gira junto com ela. */
  const cam = new THREE.OrthographicCamera(); cam.near = .1; cam.far = 60;
  const v = new THREE.Vector3(), prende = THREE.MathUtils.clamp;
  // vis é o que a câmera mostra; alvo é para onde ela vai. x, y, z: ponto do quarto no centro da tela; el: inclinação em graus.
  const vis = { yaw: 52.6, el: 20, zoom: 1, x: 0, y: 1.95, z: 0 }, alvo = { ...vis };
  let gesto = null, W = 0, H = 0, estreito = false, assinatura = '', antes = 0, assentado = false, naTela = false, pedido = 0;
  const vistas = () => estreito ? [75, 15, -105, -165] : [52.6, 30, -120, -150];
  // Parede vista por trás some para não tapar o quarto; quase na vertical nenhuma tapa, então aparecem todas.
  const deFrente = p => Math.cos((vis.yaw - p.angulo) * graus) * Math.cos(vis.el * graus) > (Math.abs(vis.el) > 70 ? -.35 : .03);
  const botoes = [...document.querySelectorAll('.vistas button')];
  const rotina = criarRotina(boneco, paradas, { visivel: p => paredes[p.i].g.visible, camera: () => vis.yaw * graus });
  const pausa = document.getElementById('pausa'); let solto = !semMovimento.matches, passos = '', gestos = '';
  const rotular = () => { pausa.textContent = solto ? 'Pausar animação' : 'Continuar animação'; }; rotular();
  pausa.onclick = () => { solto = !solto; rotular(); };

  function medir() {
    W = caixaQuarto.clientWidth; H = caixaQuarto.clientHeight; if (!W) return;
    const mudou = estreito !== (W < 700); estreito = W < 700;
    if (mudou && !gesto) irPara(0, true);
    r3.setPixelRatio(Math.min(2, devicePixelRatio)); r3.setSize(W, H, false);
    const alto = Math.max(estreito ? 0 : 6.8, (estreito ? 6 : 8.3) * H / W);
    Object.assign(cam, { left: -alto * W / H / 2, right: alto * W / H / 2, top: alto / 2, bottom: -alto / 2 }); cam.updateProjectionMatrix();
    girou();
  }
  function girou() {
    if (assentado) dispatchEvent(new Event('quarto-gira')); // as caixas em construção usam posições fixas da página
    assentado = false; acordar();
  }
  function irPara(n, ja) {
    const t = vistas()[n], a = t * graus, lado = estreito ? .87 * Math.sin(4 * a) : 0; // no celular só cabe uma parede: centra nela
    Object.assign(alvo, { yaw: t + 360 * Math.round((vis.yaw - t) / 360), el: 20, zoom: 1, x: Math.cos(a) * lado, y: 1.95, z: -Math.sin(a) * lado });
    if (ja || semMovimento.matches) Object.assign(vis, alvo);
    girou();
  }
  function posicionar() {
    const a = vis.yaw * graus, e = vis.el * graus, { x, y, z } = vis;
    cam.position.set(x + Math.sin(a) * Math.cos(e) * 20, y + Math.sin(e) * 20, z + Math.cos(a) * Math.cos(e) * 20); cam.lookAt(x, y, z);
    cam.zoom = vis.zoom; cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    sol.position.set(Math.sin(a - .15) * 9, 11, Math.cos(a - .15) * 9);
    chao.visible = vis.el >= 0; // visto por baixo, o chão sai da frente
    paredes.forEach(p => {
      p.g.visible = deFrente(p);
      if (!p.g.visible && p.el.contains(document.activeElement)) caixaQuarto.focus({ preventScroll: true }); // o foco não some com a parede
      p.el.hidden = !p.g.visible || (!assentado && !p.el.dataset.feita);
    });
    for (const p of pecas) if (paredes[p.i].g.visible) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const c of p.cantos) { v.copy(c).project(cam); const x = (v.x + 1) * W / 2, y = (1 - v.y) * H / 2; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      p.el.style.cssText = `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`;
    }
    const perto = vistas().map(t => Math.cos((vis.yaw - t) * graus)), melhor = perto.indexOf(Math.max(...perto));
    botoes.forEach((b, n) => b.setAttribute('aria-pressed', n === melhor));
  }
  function quadro(agora) {
    pedido = 0; if (!naTela || !W) return;
    const dt = Math.min(50, agora - antes); antes = agora;
    for (const c in vis) { vis[c] += (alvo[c] - vis[c]) * (1 - Math.exp(-dt / 160)); if (Math.abs(alvo[c] - vis[c]) < .002) vis[c] = alvo[c]; }
    const parou = !gesto?.valendo && Object.keys(vis).every(c => vis[c] === alvo[c]), livre = !raiz.classList.contains('js');
    let s = `${Object.values(vis)}|${W}|${H}|${parou}`;
    for (const p of pecas) {
      const on = livre || p.el.classList.contains('on'), e = on ? 1 : p.el.p ?? 0, cor = on || p.el.cor > .5;
      s += `|${e.toFixed(3)}${cor ? 'c' : ''}`; p.e = e; p.cor = cor;
    }
    if (!pecaBoneco.cor || pecaBoneco.e < 1) { if (passos) { rotina.reiniciar(); passos = ''; } } // a parede está sendo montada
    else if (solto) passos = rotina.passo(dt);
    if (pecaClaude.cor && paredes[0].g.visible) gestos = rotinaClaude.passo(dt, solto);
    balao.rotation.y = (vis.yaw - paredes[0].angulo) * graus; // de frente para a câmera
    s += passos + '|' + gestos;
    if (s !== assinatura) {
      assinatura = s; assentado = parou; posicionar();
      for (const p of pecas) {
        p.obj.visible = p.e > 0;
        p.escala ??= p.obj.scale.y; p.obj.scale.y = p.escala * Math.max(.001, p.e);
        if (p.cor !== p.colorida) { p.colorida = p.cor; p.malhas.forEach(([m, mat]) => m.material = p.cor ? mat : cinza); }
      }
      r3.render(cena, cam);
    }
    acordar();
  }
  const acordar = () => { if (!pedido) pedido = requestAnimationFrame(quadro); };

  /* Mexer na câmera. Cada movimento muda o alvo; com ja, a imagem acompanha a mão sem atraso. */
  function mexer(ja) {
    alvo.el = prende(alvo.el, -89, 89);
    alvo.x = prende(alvo.x, -3, 3); alvo.y = prende(alvo.y, 0, 4); alvo.z = prende(alvo.z, -3, 3);
    if (ja || semMovimento.matches) Object.assign(vis, alvo);
    girou();
  }
  const metros = () => (cam.right - cam.left) / W; // por pixel, com zoom 1
  function deslocar(dx, dy) { // pixels na tela
    const m = metros() / alvo.zoom;
    for (const [coluna, d] of [[0, -dx * m], [1, dy * m]]) { v.setFromMatrixColumn(cam.matrixWorld, coluna); alvo.x += v.x * d; alvo.y += v.y * d; alvo.z += v.z * d; }
  }
  // Aproxima mantendo parado o ponto que está em (x, y) na tela. Devolve false se já está no limite.
  function aproximar(fator, x, y) {
    const antigo = alvo.zoom, novo = prende(antigo * fator, .6, 6); if (novo === antigo) return false;
    const r = caixaQuarto.getBoundingClientRect(), f = 1 - novo / antigo;
    alvo.zoom = novo; deslocar((x - r.left - W / 2) * f, (y - r.top - H / 2) * f); return true;
  }

  /* Mouse e toque. Um dedo que começa na vertical continua rolando a página (touch-action: pan-y). */
  let arrastou = false;
  const dedos = new Map();
  function comecar(mover, valendo) {
    const [a, b] = dedos.values();
    gesto = a ? { mover, valendo, x: b ? (a.x + b.x) / 2 : a.x, y: b ? (a.y + b.y) / 2 : a.y, d: b ? Math.hypot(a.x - b.x, a.y - b.y) : 0 } : null;
  }
  caixaQuarto.addEventListener('pointerdown', e => {
    if (e.button === 1 || e.button > 2 || dedos.size > 1) return;
    if (!dedos.size) arrastou = false;
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    comecar(e.button === 2 || e.shiftKey, false);
  });
  caixaQuarto.addEventListener('pointermove', e => {
    if (!dedos.has(e.pointerId)) return;
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const antes = gesto, dois = dedos.size > 1;
    comecar(antes.mover, true);
    const dx = gesto.x - antes.x, dy = gesto.y - antes.y;
    if (!antes.valendo) {
      if (!dois && (e.pointerType === 'touch' ? Math.abs(dx) : Math.hypot(dx, dy)) < 6) { gesto = antes; return; }
      arrastou = true; for (const id of dedos.keys()) caixaQuarto.setPointerCapture(id);
    }
    if (dois) { deslocar(dx, dy); if (antes.d && gesto.d) aproximar(gesto.d / antes.d, gesto.x, gesto.y); }
    else if (gesto.mover) deslocar(dx, dy);
    else { const g = estreito ? .45 : .22; alvo.yaw += dx * g; alvo.el += dy * g; }
    mexer(true);
  });
  const soltar = e => { if (dedos.delete(e.pointerId)) { comecar(false, dedos.size > 0); acordar(); } };
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, soltar);
  caixaQuarto.addEventListener('lostpointercapture', soltar);
  caixaQuarto.addEventListener('contextmenu', e => e.preventDefault());
  caixaQuarto.addEventListener('touchmove', e => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });
  caixaQuarto.addEventListener('click', e => { if (arrastou && e.detail) { e.stopPropagation(); e.preventDefault(); arrastou = false; } }, true);
  // A roda só aproxima com Ctrl ou depois de clicar no quarto; senão ele prenderia a rolagem da página.
  caixaQuarto.addEventListener('wheel', e => {
    if (!e.ctrlKey && !caixaQuarto.contains(document.activeElement)) return;
    const passo = prende(e.deltaY * (e.deltaMode ? 33 : 1) * (e.ctrlKey && Math.abs(e.deltaY) < 50 ? 6 : 1), -240, 240); // pinça do trackpad chega como Ctrl + passos pequenos
    const mudou = aproximar(Math.exp(-passo * .0016), e.clientX, e.clientY);
    if (mudou || e.ctrlKey) e.preventDefault();
    if (mudou) mexer();
  }, { passive: false });
  caixaQuarto.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const atual = botoes.findIndex(b => b.getAttribute('aria-pressed') === 'true'), r = caixaQuarto.getBoundingClientRect();
    const [x, y] = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key] ?? [0, 0];
    const zoom = { '+': 1.25, '=': 1.25, '-': .8 }[e.key];
    if (zoom) aproximar(zoom, r.left + W / 2, r.top + H / 2);
    else if (e.key === '0') irPara(atual);
    else if (!x && !y) return;
    else if (e.shiftKey) deslocar(-x * 60, -y * 60);
    else if (x) irPara((atual + x + 4) % 4);
    else alvo.el -= y * 10;
    e.preventDefault(); mexer();
  });
  botoes.forEach((b, n) => b.onclick = () => irPara(n));

  caixaQuarto.prepend(r3.domElement); r3.domElement.setAttribute('aria-hidden', 'true');
  r3.shadowMap.enabled = true; r3.shadowMap.type = THREE.PCFSoftShadowMap;
  r3.domElement.addEventListener('webglcontextlost', () => { document.querySelector('.espaco').hidden = true; detalhes.open = true; });
  document.querySelector('.espaco').hidden = false;
  // No celular o texto das peças fica pequeno, então a versão em texto continua aberta.
  if (innerWidth >= 760) detalhes.open = false;
  new ResizeObserver(medir).observe(caixaQuarto); medir();
  new IntersectionObserver(([x]) => { naTela = x.isIntersecting; if (naTela) acordar(); }).observe(caixaQuarto);
}
// Sem internet ou sem WebGL, fica a versão em texto.
montarQuarto().catch(e => { console.warn('Quarto 3D indisponível:', e); document.querySelector('.espaco').hidden = true; document.getElementById('em-texto').open = true; });
})();
