// Filme da Cukiiii em 3D, desenhado ao vivo: forno > chuva de chocolate > caixa.
// script.js chama ir(p) com o ponto da rolagem (0 a 1) e a cena se monta naquele instante.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.184.0/build/three.module.min.js';

const PASTA = new URL('assets/cena/', import.meta.url).href;
const PI = Math.PI;
const limita = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mistura = (a, b, t) => a + (b - a) * t;
const suave = (a, b, x) => { const t = limita((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const sorte = (i, k) => { const v = Math.sin(i * 91.7 + k * 47.3) * 43758.5453; return v - Math.floor(v); };

/* ============ ROTEIRO: quando cada coisa acontece na rolagem ============ */
const CENAS = {
  porta: [0.02, 0.15],
  bandeja: [0.09, 0.25],
  sobe: [0.245, 0.40],
  foco: [0.315, 0.385],
  gotas: [0.40, 0.60],
  fios: [0.44, 0.64],
  desce: [0.655, 0.825],
  tampa: [0.85, 0.945]
};
// Câmera em cada ponto: rolagem, posição x y z, para onde olha x y z, abertura
const CAMERA_DEITADA = [
  [0.00, -3.6, 6.5, 20.6, 0, 4.3, 0, 32],
  [0.13, -1.7, 6.7, 15.4, 0, 3.8, 0, 32],
  [0.25, 0.1, 7.6, 11.4, 0, 3.0, 0.6, 33],
  [0.39, 0.8, 14.3, 14.6, 0, 12.05, 7.7, 31],
  [0.50, -0.4, 14.9, 13.1, 0, 12.15, 8.0, 30],
  [0.63, -0.9, 14.7, 13.3, 0, 12.1, 8.0, 30],
  [0.70, -0.4, 12.9, 14.4, 0, 9.6, 8.0, 32],
  [0.76, 0.1, 8.9, 15.2, 0, 3.9, 8.0, 34],
  [0.83, 0.5, 6.6, 14.4, 0, 1.0, 8.0, 34],
  [0.92, 0.6, 5.0, 15.6, 0, 1.0, 8.0, 32],
  [1.00, 0.4, 3.9, 17.0, 0, 1.15, 8.0, 29]
];
const CAMERA_EM_PE = [
  [0.00, -2.4, 6.6, 26.5, 0, 4.3, 0, 38],
  [0.13, -1.3, 7.0, 21.0, 0, 3.9, 0, 38],
  [0.25, 0.1, 8.8, 14.2, 0, 3.0, 0.6, 40],
  [0.39, 0.4, 15.2, 16.0, 0, 12.1, 7.8, 40],
  [0.50, -0.4, 15.5, 14.8, 0, 12.2, 8.0, 39],
  [0.63, -0.6, 15.3, 15.0, 0, 12.15, 8.0, 39],
  [0.70, -0.3, 13.9, 16.2, 0, 9.6, 8.0, 40],
  [0.76, 0.1, 10.2, 16.8, 0, 4.0, 8.0, 41],
  [0.83, 0.4, 7.9, 15.6, 0, 1.0, 8.0, 41],
  [0.92, 0.5, 6.2, 17.0, 0, 0.9, 8.0, 40],
  [1.00, 0.4, 4.7, 21.8, 0, 0.95, 8.0, 37]
];
const NIVEL = 2.62;                                   // altura da assadeira
const NO_FORNO = new THREE.Vector3(0, NIVEL + 0.18, -2.35);
const NO_AR = new THREE.Vector3(0, 12.2, 8);
const NA_CAIXA = new THREE.Vector3(0, 0.27, 8);
// Outros cookies da assadeira: x, z, tamanho, giro
const ASSADEIRA = [[-2.45, -2.15, 0.86, 1], [2.45, -2.2, 0.88, 2.2], [-1.3, -4.15, 0.84, 3.4], [1.15, -4.2, 0.85, 4.4], [-3.35, -4.1, 0.8, 0.4], [3.3, -4.2, 0.82, 5.2], [-2.3, -5.95, 0.8, 2.7], [0, -6, 0.82, 1.7], [2.3, -5.95, 0.8, 3.9]];

// Curva que passa por todos os pontos da câmera sem parar em nenhum
const quadro = new Float64Array(8);
function percorrer(pontos, u) {
  const n = pontos.length;
  let i = 0;
  while (i < n - 2 && u > pontos[i + 1][0]) i++;
  const a = pontos[i], b = pontos[i + 1], antes = pontos[Math.max(0, i - 1)], depois = pontos[Math.min(n - 1, i + 2)];
  const h = b[0] - a[0], t = limita((u - a[0]) / h), t2 = t * t, t3 = t2 * t;
  for (let k = 1; k < 8; k++) {
    const ma = i === 0 ? 0 : (b[k] - antes[k]) / (b[0] - antes[0]) * h;
    const mb = i === n - 2 ? 0 : (depois[k] - a[k]) / (depois[0] - a[0]) * h;
    quadro[k] = (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * ma + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * mb;
  }
  return quadro;
}

/* ============ MODELOS: números em base64 dentro de um JSON ============ */
function ler(b64, Tipo) {
  const s = atob(b64), b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return new Tipo(b.buffer);
}
// A placa de vídeo lê melhor de 4 em 4: x y z vira x y z 0
function alinhar(v) {
  const r = new v.constructor(v.length / 3 * 4);
  for (let i = 0, k = 0; i < v.length; i += 3, k += 4) { r[k] = v[i]; r[k + 1] = v[i + 1]; r[k + 2] = v[i + 2]; }
  return r;
}
// Cookie e papel são grades redondas: o arquivo traz as posições e o resto se calcula aqui
function tecer(p, linhas, colunas, u) {
  const C = colunas + 1, n = new Int8Array(p.length), indices = new Uint16Array((linhas - 1) * colunas * 6);
  const uv = u || new Uint16Array(linhas * C * 2);
  let q = 0;
  for (let l = 0; l < linhas; l++) {
    const cima = Math.max(l - 1, 0) * C, baixo = Math.min(l + 1, linhas - 1) * C;
    for (let c = 0; c < C; c++) {
      const v = l * C + c;
      const a = (cima + c) * 3, b = (baixo + c) * 3, e = (l * C + (c + colunas - 1) % colunas) * 3, d = (l * C + (c + 1) % colunas) * 3;
      const rx = p[b] - p[a], ry = p[b + 1] - p[a + 1], rz = p[b + 2] - p[a + 2], tx = p[d] - p[e], ty = p[d + 1] - p[e + 1], tz = p[d + 2] - p[e + 2];
      const x = ry * tz - rz * ty, y = rz * tx - rx * tz, z = rx * ty - ry * tx, m = 127 / (Math.hypot(x, y, z) || 1);
      n[v * 3] = Math.round(x * m); n[v * 3 + 1] = Math.round(y * m); n[v * 3 + 2] = Math.round(z * m);
      if (!u) {
        const raio = 0.499 * l / (linhas - 1), giro = c / colunas * 2 * PI;
        uv[v * 2] = (0.5 + raio * Math.cos(giro)) * 65535; uv[v * 2 + 1] = (0.5 - raio * Math.sin(giro)) * 65535;
      }
      if (l < linhas - 1 && c < colunas) { indices.set([v, v + C, v + C + 1, v, v + C + 1, v + 1], q); q += 6; }
    }
  }
  // No centro da grade a normal é a média da volta seguinte
  for (const [l, vizinha] of [[0, 1], [linhas - 1, linhas - 2]]) {
    if (n[l * C * 3] || n[l * C * 3 + 1] || n[l * C * 3 + 2]) continue;
    const s = [0, 0, 0];
    for (let c = 0; c < colunas; c++) for (let k = 0; k < 3; k++) s[k] += n[(vizinha * C + c) * 3 + k];
    const m = 127 / Math.hypot(...s);
    for (let c = 0; c < C; c++) for (let k = 0; k < 3; k++) n[(l * C + c) * 3 + k] = Math.round(s[k] * m);
  }
  return [n, uv, indices];
}
function criarMalha(d) {
  const p = ler(d.p, Int16Array), geo = new THREE.BufferGeometry();
  let n = d.n && ler(d.n, Int8Array), u = d.u && ler(d.u, Uint16Array), i = d.i && ler(d.i, Uint16Array);
  if (d.g) [n, u, i] = tecer(p, d.g[0], d.g[1], u);
  geo.setAttribute('position', new THREE.BufferAttribute(alinhar(p), 4, true));
  geo.setAttribute('normal', new THREE.BufferAttribute(alinhar(n), 4, true));
  if (u) geo.setAttribute('uv', new THREE.BufferAttribute(u, 2, true));
  if (d.u1) geo.setAttribute('uv1', new THREE.BufferAttribute(ler(d.u1, Uint16Array), 2, true));
  for (const [nome, [partes, escala, dado]] of Object.entries(d.x || {})) {
    geo.setAttribute(nome, new THREE.BufferAttribute(Float32Array.from(ler(dado, Int16Array), v => v / 32767 * escala), partes));
  }
  geo.setIndex(new THREE.BufferAttribute(i, 1));
  const malha = new THREE.Mesh(geo);
  malha.position.fromArray(d.c);
  malha.scale.setScalar(d.e);
  return malha;
}

/* ============ LUZ DO AMBIENTE: painéis quentes, como um estúdio de comida ============ */
function estudio() {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.06, 0.034, 0.018), side: THREE.BackSide })));
  const painel = (w, h, x, y, z, cor, forca) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(forca), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  painel(6, 4, -5, 6, 4, '#ffe6c4', 7.5);
  painel(5, 3, 6, 4, -6, '#ffb45e', 13);
  painel(1.2, 6, -8, 1, -3, '#ffc27a', 10);
  painel(3, 1, 7, 1, 5, '#ffcf96', 4);
  painel(12, 8, 0, -5.8, 0, '#5a3018', 0.5);
  for (let i = 0; i < 5; i++) painel(0.6, 0.6, -6 + i * 3, 3.6, -9, '#ffca80', 40);
  return s;
}

/* ============ CHOCOLATE LÍQUIDO: poças e fios crescem na própria placa de vídeo ============ */
const LIQUIDO = {
  poca: {
    inicio: 'attribute float _r; attribute vec3 _d; attribute float _i; uniform float uPoca[9]; uniform float uImpacto[9];',
    normal: `int id = int(_i + .5); float g = max(uPoca[id], .001); float k = min(_r / g, 1.); float s = sqrt(max(0., 1. - k*k*k*k));
      float T = .038 * min(1., g * 1.6); float bk = k * 3.2; float bump = uImpacto[id] * exp(-bk * bk);
      objectNormal = normalize(objectNormal * (.16 * g * s + 1e-4) + _d * (2. * T * k*k*k + bump * 2. * bk * 3.2 * s));`,
    posicao: 'transformed += normal * (T * s - .010 + bump - (_r > g ? .05 : 0.)) / uEscala;'
  },
  fio: {
    inicio: 'attribute vec3 _d; attribute vec3 _e; attribute vec4 _q; attribute float _w; uniform float uFio[5];',
    normal: `int id = int(_q.z + .5); float sd = (uFio[id] - _q.y) * _q.w; float bb = sqrt(clamp(sd / .055, 0., 1.)); float gs = (sd - .055) / .055;
      float jl = _q.y * _q.w / .05; float bulbo = exp(-gs * gs); float w = _w * bb * (.74 + .46 * bulbo + .5 * exp(-jl * jl));
      float h = .034 * bb * (.8 + .65 * bulbo); float u = sqrt(max(0., 1. - _q.x * _q.x));
      objectNormal = normalize(objectNormal * (w * u + 1e-4) + _d * (_q.x * h) + _e * (clamp(1. - sd / .05, 0., 1.) * .05));`,
    posicao: 'transformed += (_d * (_q.x * w) + normal * (h * u - .008 - (sd <= 0. ? .05 : 0.))) / uEscala;'
  }
};
function liquido(base, tipo, malha, uniforms) {
  const m = base.clone(), codigo = LIQUIDO[tipo];
  m.side = THREE.DoubleSide;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms, { uEscala: { value: malha.scale.x } });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uEscala;\n' + codigo.inicio)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + codigo.normal)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + codigo.posicao);
  };
  m.customProgramCacheKey = () => 'liquido-' + tipo;
  return m;
}

/* ============ VAPOR ============ */
function texturaRuido() {
  const N = 128, dado = new Uint8Array(N * N * 4);
  const oitavas = [[4, 0.5], [8, 0.27], [16, 0.15], [32, 0.08]];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = 0;
    for (const [cel, peso] of oitavas) {
      const fx = x / N * cel, fy = y / N * cel, i = Math.floor(fx), j = Math.floor(fy), sx = suave(0, 1, fx - i), sy = suave(0, 1, fy - j);
      const p = (a, b) => sorte((b % cel) * cel + a % cel + 1, cel);
      v += peso * mistura(mistura(p(i, j), p(i + 1, j), sx), mistura(p(i, j + 1), p(i + 1, j + 1), sx), sy);
    }
    dado.fill(v * 255, (y * N + x) * 4, (y * N + x) * 4 + 4);
  }
  const t = new THREE.DataTexture(dado, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
function criarVapor(ruido, tempo, semente) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uRuido: { value: ruido }, uTempo: tempo, uForca: { value: 0 }, uSemente: { value: semente } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D uRuido; uniform float uTempo, uForca, uSemente;
      void main(){
        vec2 p = vUv; float t = uTempo;
        float a = texture2D(uRuido, vec2(p.x * .55 + uSemente, p.y * .45 - t * .035)).r;
        p.x += (a - .5) * .62 * (p.y + .15);
        float b = texture2D(uRuido, vec2(p.x * .9 + uSemente * 1.7, p.y * .38 - t * .055)).r;
        float c = texture2D(uRuido, vec2(p.x * 1.9 - uSemente, p.y * .8 - t * .085 + b * .25)).r;
        float fio = clamp(1. - abs(2. * b - 1.) * 2.4, 0., 1.);
        float forma = smoothstep(.02, .36, vUv.x) * smoothstep(.98, .64, vUv.x) * smoothstep(0., .22, vUv.y) * smoothstep(1., .30, vUv.y);
        gl_FragColor = vec4(1., .90, .77, (fio * fio * .75 + .25) * smoothstep(.30, .78, c) * forma * uForca);
      }`
  }));
  m.renderOrder = 5;
  return m;
}

const VERTICE_UV = 'varying vec2 v; void main(){ v = vec2(uv.x, 1. - uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';

export async function criarCena(tela) {
  const renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  /* ---------- Arquivos ---------- */
  const carregador = new THREE.TextureLoader();
  const foto = async (nome, cor) => {
    const t = await carregador.loadAsync(PASTA + nome + '.webp');
    t.flipY = false;
    if (cor) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const [dados, corMassa, relevoMassa, sombraMassa, kraft, madeira, luzForno, fundo, sombraBandeja, sombraCaixa, manteiga, sombraTampa, chaoForno, chaoCaixa] = await Promise.all([
    fetch(PASTA + 'modelos.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }),
    foto('massa-cor', true), foto('massa-normal'), foto('massa-orm'), foto('kraft', true), foto('madeira', true), foto('luz-forno', true), foto('fundo', true),
    foto('sombra-bandeja'), foto('sombra-caixa'), foto('papel', true), foto('sombra-tampa'), foto('sombra-chaoforno'), foto('sombra-chaocaixa')
  ]);
  for (const t of [corMassa, relevoMassa, kraft, madeira]) t.anisotropy = 4;
  for (const t of [kraft, madeira]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  kraft.repeat.set(1.6, 1.6);
  madeira.repeat.set(6.4, 3.2);
  sombraCaixa.channel = sombraTampa.channel = 1;
  const malhas = {};
  for (const nome in dados) if (nome !== 'gotas') malhas[nome] = criarMalha(dados[nome]);

  const cena = new THREE.Scene();
  const iluminar = () => {
    const pmrem = new THREE.PMREMGenerator(renderer);
    cena.environment = pmrem.fromScene(estudio(), 0.02).texture;
    pmrem.dispose();
  };
  iluminar();
  tela.addEventListener('webglcontextrestored', iluminar);   // o iPhone pode soltar a cena em segundo plano

  /* ---------- Materiais ---------- */
  const massa = new THREE.MeshStandardMaterial({ map: corMassa, normalMap: relevoMassa, normalScale: new THREE.Vector2(1, -1), roughnessMap: sombraMassa, aoMap: sombraMassa, aoMapIntensity: 1.1 });
  const chocolate = new THREE.MeshPhysicalMaterial({ color: '#4a1f10', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.1 });
  const pedaco = new THREE.MeshPhysicalMaterial({ color: '#451d0f', roughness: 0.46, specularIntensity: 0.75, clearcoat: 0.3, clearcoatRoughness: 0.18 });
  const esmalte = new THREE.MeshPhysicalMaterial({ color: '#2a160c', roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.18 });
  const latao = new THREE.MeshStandardMaterial({ color: '#e0a94c', metalness: 1, roughness: 0.24 });
  const paredes = new THREE.MeshStandardMaterial({ color: '#000000', roughness: 0.5, emissive: '#ffbe86', emissiveMap: luzForno, emissiveIntensity: 1.35, envMapIntensity: 0.25 });
  const brasa = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff9a3c').multiplyScalar(2.6) });
  const metal = new THREE.MeshStandardMaterial({ color: '#5a4030', metalness: 0.65, roughness: 0.42, aoMap: sombraBandeja });
  const vidro = new THREE.MeshPhysicalMaterial({ color: '#1a0a04', roughness: 0.04, transparent: true, opacity: 0.3, envMapIntensity: 1.3, depthWrite: false });
  const papelao = new THREE.MeshStandardMaterial({ map: kraft, roughness: 0.82, aoMap: sombraCaixa });
  const papelaoTampa = new THREE.MeshStandardMaterial({ map: kraft, roughness: 0.82, aoMap: sombraTampa });
  const papelManteiga = new THREE.MeshStandardMaterial({ map: manteiga, roughness: 0.62, side: THREE.DoubleSide });
  const tampo = new THREE.MeshStandardMaterial({ map: madeira, color: '#cfccbe', roughness: 0.6, envMapIntensity: 0.5 });
  const soSombra = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });

  // Cookie, gotas e caixa são desenhados depois do desfoque
  const massaHeroi = massa.clone();
  const frente = [massaHeroi, chocolate, pedaco, papelao, papelaoTampa, papelManteiga];
  const pedacoForno = pedaco.clone();
  for (const m of frente) { m.transparent = true; m.blending = THREE.NoBlending; }   // só a ordem de desenho muda: nada aqui é translúcido
  const naFrente = objeto => { objeto.traverse(o => { o.renderOrder = 1; }); return objeto; };

  const vestir = (malha, material, recebe = true) => { malha.material = material; malha.receiveShadow = recebe; return malha; };
  const copia = (malha, material) => { const m = new THREE.Mesh(malha.geometry, material); m.position.copy(malha.position); m.scale.copy(malha.scale); m.castShadow = true; return m; };
  const grupo = (...filhos) => { const g = new THREE.Group(); g.add(...filhos); return g; };

  /* ---------- Cookie principal ---------- */
  const uPoca = { value: new Float32Array(9) }, uImpacto = { value: new Float32Array(9) }, uFio = { value: new Float32Array(5) };
  const corpo = grupo(
    vestir(malhas.cookie, massaHeroi), vestir(malhas.pedacos, pedaco),
    vestir(malhas.pocas, liquido(chocolate, 'poca', malhas.pocas, { uPoca, uImpacto })),
    vestir(malhas.fios, liquido(chocolate, 'fio', malhas.fios, { uFio })),
    copia(malhas.cookieLonge, soSombra), copia(malhas.pedacosLonge, soSombra)   // versão leve, só para a sombra
  );
  corpo.rotation.x = -PI / 2;
  malhas.pocas.frustumCulled = malhas.fios.frustumCulled = false;
  const heroi = grupo(corpo);
  cena.add(naFrente(heroi));

  /* ---------- Forno ---------- */
  const DOBRADICA = new THREE.Vector3(0, 1.22, 0.12);
  const porta = grupo(vestir(malhas.porta, esmalte, false), vestir(malhas.portaVidro, vidro, false), vestir(malhas.portaLatao, latao, false));
  porta.children.forEach(m => m.position.sub(DOBRADICA));
  porta.position.copy(DOBRADICA);
  const bandeja = grupo(vestir(malhas.assadeira, metal));
  const deitado = new THREE.Matrix4().makeRotationX(-PI / 2);
  for (const [nome, material] of [['cookieLonge', massa], ['pedacosLonge', pedacoForno]]) {
    const modelo = malhas[nome], varios = new THREE.InstancedMesh(modelo.geometry, material, ASSADEIRA.length);
    modelo.updateMatrix();
    ASSADEIRA.forEach(([x, z, s, giro], i) => {
      const lugar = new THREE.Matrix4().compose(new THREE.Vector3(x, NIVEL + 0.18 * s, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), giro), new THREE.Vector3(s, s, s));
      varios.setMatrixAt(i, lugar.multiply(deitado).multiply(modelo.matrix));
    });
    varios.frustumCulled = false;
    bandeja.add(varios);
  }
  const contato = (mapa, lado, z, forca) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(lado, lado), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { m: { value: mapa }, f: { value: forca } }, vertexShader: VERTICE_UV,
      fragmentShader: 'varying vec2 v; uniform sampler2D m; uniform float f; void main(){ gl_FragColor = vec4(.04, .018, .008, (1. - texture2D(m, v).r) * f); }'
    }));
    m.rotation.x = -PI / 2;
    m.position.set(0, 0.012, z);
    return m;
  };
  const forno = grupo(vestir(malhas.forno, esmalte, false), vestir(malhas.latao, latao, false), vestir(malhas.dentro, paredes, false), vestir(malhas.resistencia, brasa, false), porta, bandeja, contato(chaoForno, 22, -3.8, 0.95));
  cena.add(forno);

  /* ---------- Mesa e fundo desfocado ---------- */
  const mesa = vestir(new THREE.Mesh(new THREE.PlaneGeometry(64, 32)), tampo);
  mesa.rotation.x = -PI / 2;
  mesa.position.z = 7;
  cena.add(mesa);
  // O mesmo desfoque aparece duas vezes: atrás de tudo e, depois do forno, por cima dele (nunca por cima do cookie)
  const uCentro = { value: new THREE.Vector2(0.5, 0.5) }, uFaixa = { value: new THREE.Vector2(1, 1) }, uAssunto = { value: new THREE.Vector3() };
  const criarFundo = (ordem, transparent) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent, depthTest: false, depthWrite: false, uniforms: { m: { value: fundo }, centro: uCentro, faixa: uFaixa, assunto: uAssunto, o: { value: 1 }, linha: { value: -3 } },
      vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 v; uniform sampler2D m; uniform vec2 centro, faixa; uniform vec3 assunto; uniform float o, linha;
        void main(){
          vec3 c = texture2D(m, centro + vec2(v.x, -v.y) * faixa * .5).rgb;
          vec2 d = (v - assunto.xy) * vec2(assunto.z, 1.);
          c *= mix(.38, 1.25, exp(-dot(d, d) * 1.1));     // clarão atrás do assunto, sombra do lado do texto
          c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .003;
          gl_FragColor = vec4(c, o * smoothstep(linha, linha + .34, v.y));
          #include <colorspace_fragment>
        }`
    }));
    m.frustumCulled = false;
    m.renderOrder = ordem;
    cena.add(m);
    return m;
  };
  const fundoLonge = criarFundo(-9, false);
  const fundoPerto = criarFundo(-1, true);

  /* ---------- Caixa ---------- */
  const EIXO_TAMPA = new THREE.Vector3(0, 1.14, -1.45);
  const tampa = grupo(vestir(malhas.tampa, papelaoTampa));
  malhas.tampa.position.sub(EIXO_TAMPA);
  tampa.position.copy(EIXO_TAMPA);
  malhas.tampa.castShadow = malhas.caixa.castShadow = true;
  const papel = grupo(vestir(malhas.papel, papelManteiga));
  const caixa = grupo(vestir(malhas.caixa, papelao), tampa, papel, contato(chaoCaixa, 5.2, 0, 0.9));
  caixa.position.z = NA_CAIXA.z;
  caixa.rotation.y = 0.42;
  cena.add(naFrente(caixa));

  /* ---------- Gotas ---------- */
  const perfil = [];
  for (let i = 0; i <= 26; i++) {
    const y = mistura(-1, 2.5, i / 26);
    perfil.push(new THREE.Vector2(Math.max(y < 0 ? Math.sqrt(1 - y * y) : Math.pow(1 - Math.pow(y / 2.5, 1.15), 1.35), 0.0001), y));
  }
  const formaGota = new THREE.LatheGeometry(perfil, 20);
  const ordem = [0, 4, 1, 7, 2, 5, 8, 3, 6];
  const gotas = dados.gotas.map((p, i) => {
    const m = new THREE.Mesh(formaGota, chocolate);
    m.castShadow = true;
    cena.add(naFrente(m));
    return { malha: m, local: new THREE.Vector3(...p), bate: mistura(...CENAS.gotas, ordem[i] / 8) };
  });
  const pingos = Array.from({ length: 22 }, (_, i) => ({ x: mistura(-5.5, 5.5, sorte(i, 1)), z: mistura(5.2, 7.4, sorte(i, 2)), fase: sorte(i, 3), pressa: mistura(2.2, 4.2, sorte(i, 4)), raio: mistura(0.035, 0.08, sorte(i, 5)) }));
  const chuva = new THREE.InstancedMesh(formaGota, chocolate, pingos.length);
  chuva.frustumCulled = false;
  cena.add(naFrente(chuva));

  /* ---------- Vapor e pontinhos de luz no ar ---------- */
  const tempo = { value: 0 }, ruido = texturaRuido();
  const vapores = [0.13, 0.57, 0.81].map(s => criarVapor(ruido, tempo, s));
  cena.add(...vapores);
  const NP = 70, pos = new Float32Array(NP * 3), fase = new Float32Array(NP);
  for (let i = 0; i < NP; i++) { pos.set([mistura(-6, 6, sorte(i, 6)), mistura(0.5, 12, sorte(i, 7)), mistura(5, 13, sorte(i, 8))], i * 3); fase[i] = sorte(i, 9) * 6.28; }
  const ar = new THREE.BufferGeometry();
  ar.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  ar.setAttribute('fase', new THREE.BufferAttribute(fase, 1));
  const uPixel = { value: 1 };
  const poeira = new THREE.Points(ar, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: tempo, px: uPixel },
    vertexShader: 'attribute float fase; uniform float t, px; varying float a; void main(){ vec3 p = position; p.x += sin(t * .22 + fase) * .5; p.y += sin(t * .17 + fase * 2.) * .5; vec4 m = modelViewMatrix * vec4(p, 1.); a = .16 + .16 * sin(t * .9 + fase * 3.); gl_PointSize = px * 34. / -m.z * (.6 + .5 * sin(fase * 5.)); gl_Position = projectionMatrix * m; }',
    fragmentShader: 'varying float a; void main(){ gl_FragColor = vec4(1., .82, .55, a * smoothstep(.5, .1, length(gl_PointCoord - .5))); }'
  }));
  poeira.frustumCulled = false;
  poeira.renderOrder = 6;
  cena.add(poeira);

  /* ---------- Luzes ---------- */
  const sol = new THREE.DirectionalLight('#ffdcb0', 2.4);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 1, far: 22 });
  sol.shadow.bias = -0.0006;
  sol.shadow.normalBias = 0.03;
  sol.shadow.radius = 4;
  const contraluz = new THREE.DirectionalLight('#ff9d45', 2.4);
  const calor = new THREE.PointLight('#ffa458', 0, 16, 1.6);
  calor.position.set(0, 4.6, 0.6);
  cena.add(sol, sol.target, contraluz, contraluz.target, calor);

  /* ---------- Enquadramento ---------- */
  const camera = new THREE.PerspectiveCamera(35, 1, 0.5, 80);
  let emPe = false, densidade = 2;
  function tamanho() {
    const L = tela.clientWidth || 1, A = tela.clientHeight || 1;
    emPe = L / A < 0.8;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, densidade));
    renderer.setSize(L, A, false);
    uPixel.value = renderer.getPixelRatio() * A / 800;
    camera.aspect = L / A;
    uAssunto.value.set(emPe ? 0 : 0.34, emPe ? 0.31 : 0, Math.max(camera.aspect, 0.8));
    uFaixa.value.set(0.78 * camera.aspect * 9 / 16, 0.78);
    if (uFaixa.value.x > 0.96) uFaixa.value.multiplyScalar(0.96 / uFaixa.value.x);
    // O assunto fica em cima no celular e à direita no computador; o resto da tela é do texto
    if (emPe) camera.setViewOffset(L, A, 0, A * 0.155, L, A); else camera.setViewOffset(L, A, -L * 0.17, 0, L, A);
  }

  /* ---------- Um instante do filme ---------- */
  const v = new THREE.Vector3(), escala = new THREE.Vector3(), matriz = new THREE.Matrix4(), semGiro = new THREE.Quaternion();
  function montar(u) {
    const t = tempo.value;
    // Forno
    porta.rotation.x = suave(...CENAS.porta, u) * PI * 0.5;
    const puxa = suave(...CENAS.bandeja, u) * 3.1;
    bandeja.position.z = puxa;

    // Cookie: assadeira > ar > caixa
    const sobe = suave(...CENAS.sobe, u), desce = suave(...CENAS.desce, u), voa = sobe * (1 - desce);
    heroi.position.copy(NO_FORNO);
    heroi.position.z += puxa;
    heroi.position.lerp(NO_AR, sobe).lerp(NA_CAIXA, desce);
    heroi.position.y += Math.sin(t * 1.1) * 0.045 * voa;
    heroi.rotation.set(0.62 * voa + Math.sin(t * 0.8) * 0.02 * voa, 0.75 * suave(0.25, 0.7, u) + 0.35 * desce + Math.sin(t * 0.32) * 0.16 * voa, Math.sin(t * 0.7) * 0.025 * voa);
    heroi.updateMatrixWorld(true);
    const p = heroi.position;

    // Gotas caem, afundam na massa e viram poça
    gotas.forEach((g, i) => {
      const d = u - g.bate, queda = 1 + d / 0.05;
      uPoca.value[i] = d <= 0 ? 0 : 0.22 + 0.78 * (1 - Math.pow(1 - limita(d / 0.075), 3));
      uImpacto.value[i] = d <= 0 ? 0 : 0.17 * Math.exp(-d / 0.014);
      g.malha.visible = queda > 0 && queda < 1.12;
      if (!g.malha.visible) return;
      v.copy(g.local).applyMatrix4(corpo.matrixWorld);
      g.malha.position.set(v.x, v.y + (1 - Math.pow(queda, 1.7)) * 5 + 0.08, v.z);
      g.malha.scale.set(0.115, 0.115 * (1 + 0.25 * limita(queda)), 0.115);
    });
    for (let i = 0; i < 5; i++) uFio.value[i] = suave(CENAS.fios[0] + i * 0.022, CENAS.fios[1] - 0.03 + i * 0.012, u);
    const chove = suave(0.37, 0.43, u) * (1 - suave(0.60, 0.67, u));
    chuva.visible = chove > 0.01;
    if (chuva.visible) {
      pingos.forEach((g, i) => {
        const y = 14 - (u * g.pressa * 2.4 + t * 0.035 + g.fase) % 1 * 9.5;
        chuva.setMatrixAt(i, matriz.compose(v.set(g.x, y, g.z), semGiro, escala.set(g.raio, g.raio * 1.3, g.raio).multiplyScalar(chove)));
      });
      chuva.instanceMatrix.needsUpdate = true;
    }

    // O foco passa do forno para o cookie
    const foco = suave(...CENAS.foco, u);
    fundoPerto.material.uniforms.o.value = foco;
    fundoPerto.visible = foco > 0;
    forno.visible = fundoLonge.visible = foco < 1;
    // A mesa só volta a aparecer quando o cookie desce
    v.set(0, 0, 4.4).project(camera);
    const linha = mistura(-2, v.y, suave(0.64, 0.76, u));
    fundoPerto.material.uniforms.linha.value = linha;
    mesa.visible = foco < 1 || linha > -1.34;        // encoberta pelo desfoque, não precisa ser desenhada
    camera.getWorldDirection(v);
    uCentro.value.set(0.5 + camera.position.x * 0.012, 0.47 - 0.3 * (v.y + 0.35));

    // Caixa
    const fecha = suave(...CENAS.tampa, u);
    caixa.visible = u > 0.6;
    tampa.rotation.x = -1.95 * (1 - fecha);
    papel.scale.y = mistura(1, 0.82, suave(0.35, 0.95, fecha));
    papelManteiga.color.setScalar(mistura(0.95, 0.35, suave(0.3, 0.95, fecha)));

    // Vapor sobe do forno, depois do cookie, depois da caixa
    const doForno = suave(0.05, 0.2, u) * (1 - suave(0.30, 0.38, u)), doCookie = suave(0.32, 0.42, u), alto = mistura(p.y, 1.0, fecha);
    const soltar = (m, x, y, z, largura, altura, forca) => {
      m.visible = forca > 0.01;
      m.position.set(x, y + altura * 0.5, z);
      m.scale.set(largura, altura, 1);
      m.quaternion.copy(camera.quaternion);
      m.material.uniforms.uForca.value = forca;
    };
    soltar(vapores[0], mistura(-1.2, p.x - 0.4, sobe), mistura(3.2, alto + 0.05, sobe), mistura(puxa - 1.4, p.z - 1.3, sobe), mistura(5.5, 3.2, sobe), mistura(5.5, 3.6, sobe), Math.max(doForno * 0.75, 0.48 * doCookie));
    soltar(vapores[1], mistura(1.6, p.x + 0.5, sobe), mistura(3.0, alto, sobe), mistura(puxa - 2.4, p.z - 1.6, sobe), mistura(5, 3.4, sobe), mistura(6, 4, sobe), Math.max(doForno * 0.6, 0.4 * doCookie));
    soltar(vapores[2], -1.25, 0.75, 7.2, 2.6, 3, 0.55 * suave(0.88, 0.95, u));

    // A luz acompanha o cookie
    calor.intensity = 17 * suave(0.03, 0.2, u) * (1 - suave(0.3, 0.38, u));
    sol.intensity = mistura(2.4, 3.1, desce);
    sol.target.position.copy(p);
    sol.position.set(p.x - 4.2, p.y + 8, p.z + 5);
    contraluz.target.position.copy(p);
    contraluz.position.set(p.x + 5, p.y + 3.5, p.z - 6);
    contraluz.intensity = mistura(1.2, 2.6, sobe);
  }

  let ponto = 0;
  function desenhar(segundos) {
    tempo.value = segundos;
    const c = percorrer(emPe ? CAMERA_EM_PE : CAMERA_DEITADA, ponto);
    camera.position.set(c[1] + Math.sin(segundos * 0.23) * 0.07, c[2] + Math.sin(segundos * 0.31) * 0.05, c[3]);
    camera.lookAt(c[4], c[5], c[6]);
    camera.fov = c[7];
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    montar(ponto);
    renderer.render(cena, camera);
  }

  tamanho();
  // Desenha cada ato uma vez antes de aparecer, para a primeira rolagem não engasgar
  await renderer.compileAsync(cena, camera).catch(() => {});
  for (const p of [0.2, 0.35, 0.5, 0.9, 0]) {
    ponto = p;
    desenhar(0);
    await new Promise(requestAnimationFrame);
  }

  return {
    ir(p) { ponto = limita(p); },
    desenhar,
    tamanho,
    // Aparelho mais simples: menos pixels, a mesma cena
    aliviar() {
      if (densidade > 1.6) densidade = 1.6;
      else if (densidade > 1.25) densidade = 1.25;
      else if (sol.castShadow) sol.castShadow = false;
      else if (densidade > 1) densidade = 1;
      else return false;
      tamanho();
      return true;
    }
  };
}
