/* ============ DADOS DA CUKIIII: TROQUE SÓ AQUI ============
   Tudo que estiver como '[confirmar]' fica escondido ou neutro na página
   até ser preenchido com a informação real da cliente. */
const CONFIG = {
  instagram: 'cukiiiii_cookies',
  ifoodNome: 'Cukiiii_cookies',
  ifoodLink: '[confirmar]',   // link da loja: no app do iFood, abra a loja e toque em Compartilhar
  whatsapp: '[confirmar]',    // só números, com 55 e DDD. Os botões verdes só aparecem quando preencher
  horario: '[confirmar]',     // aparece no rodapé
  precos: {                   // reserva: os preços agora vêm do painel. Estes só aparecem se o catálogo não carregar
    'red-velvet': '[confirmar]',
    'marshmallow-nutella': '[confirmar]',
    'kitkat': '[confirmar]',
    'kinder-bueno': '[confirmar]'
  }
};
/* ========================================================== */

{
  const $ = (s, p = document) => p.querySelector(s);
  const $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const raiz = document.documentElement;
  const temDado = v => Boolean(v) && !v.includes('[confirmar]');

  // ---------- Dados e links ----------
  const abrirFora = (a, url) => { a.href = url; a.target = '_blank'; a.rel = 'noopener'; };
  const conversa = `https://ig.me/m/${CONFIG.instagram}`;

  $$('[data-insta-conversa], [data-orcamento]').forEach(a => abrirFora(a, conversa));
  $$('[data-insta-perfil]').forEach(a => abrirFora(a, `https://www.instagram.com/${CONFIG.instagram}/`));

  $$('[data-preco]').forEach(p => {
    const valor = CONFIG.precos[p.dataset.preco];
    if (temDado(valor)) { p.textContent = valor; p.classList.add('valor'); }
  });

  if (temDado(CONFIG.horario)) {
    const h = $('[data-horario]');
    h.textContent = CONFIG.horario;
    h.hidden = false;
  }

  const zapCom = texto => `https://wa.me/${CONFIG.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(texto)}`;
  if (temDado(CONFIG.whatsapp)) {
    $$('[data-zap]').forEach(a => { abrirFora(a, zapCom('Oi! Vim pelo site e quero encomendar cookies.')); a.hidden = false; });
    $$('[data-orcamento]').forEach(a => abrirFora(a, zapCom('Oi! Quero um orçamento de cookies para lembrancinhas.')));
  }

  // ---------- Janela de pedido ----------
  const janela = $('.pedido');
  const temJanela = typeof janela.showModal === 'function';
  let lenis = null;

  function abrirPedido(sabor, soIfood) {
    const linha = $('.pedido-sabor');
    linha.hidden = !sabor;
    linha.textContent = sabor ? `Sabor escolhido: ${sabor}` : '';
    $('#pedido-titulo').textContent = soIfood ? 'Peça no iFood' : 'Como você quer pedir?';
    $('.via-insta').hidden = Boolean(soIfood);
    if (temDado(CONFIG.whatsapp)) {
      const texto = sabor ? `Oi! Vim pelo site e quero encomendar o cookie de ${sabor}.` : 'Oi! Vim pelo site e quero encomendar cookies.';
      $('[data-zap]', janela).href = zapCom(texto);
    }
    janela.showModal();
    lenis?.stop();
  }

  if (temJanela) {
    document.addEventListener('click', e => {
      const a = e.target.closest('[data-pedir]');
      if (a) { e.preventDefault(); abrirPedido(a.dataset.pedir); }
    });
    $('.fechar').addEventListener('click', () => janela.close());
    janela.addEventListener('click', e => { if (e.target === janela) janela.close(); });
    janela.addEventListener('close', () => lenis?.start());
  }

  // Com o link da loja, o botão vai direto. Sem ele, a janela mostra o nome para procurar no app
  $$('[data-ifood]').forEach(a => {
    if (temDado(CONFIG.ifoodLink)) abrirFora(a, CONFIG.ifoodLink);
    else if (temJanela) a.addEventListener('click', e => { e.preventDefault(); abrirPedido('', true); });
  });
  if (temDado(CONFIG.ifoodLink)) $('[data-ifood-abrir]').href = CONFIG.ifoodLink;

  $('[data-copiar]').addEventListener('click', async e => {
    const b = e.currentTarget;
    try {
      await navigator.clipboard.writeText(CONFIG.ifoodNome);
      b.textContent = 'Copiado';
    } catch {
      b.textContent = CONFIG.ifoodNome;
    }
    setTimeout(() => { b.textContent = 'Copiar nome'; }, 2200);
  });

  // ---------- Topo e botão flutuante ----------
  const filme = $('.filme');
  const topo = $('.topo');
  const flutuante = $('.flutuante');
  const sabores = $('.sabores');
  const final = $('.final');
  function aoRolar() {
    const depois = scrollY - filme.offsetHeight;
    topo.classList.toggle('cheio', scrollY > 20 && (depois > -80 || !raiz.classList.contains('cine')));
    // No celular, o "Pedir agora" fica embaixo da tela entre os sabores e a chamada final, que têm os próprios botões
    const embaixo = sabores.getBoundingClientRect().bottom < innerHeight - 110 && final.getBoundingClientRect().top > innerHeight * 0.6;
    flutuante.classList.toggle('visivel', embaixo);
    topo.classList.toggle('sem-botao', embaixo);
  }
  addEventListener('scroll', aoRolar, { passive: true });
  addEventListener('resize', aoRolar);

  // Sem as bibliotecas, com "reduzir movimento" ou com economia de dados, a página fica estática e completa
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;
  if (window.gsap && window.ScrollTrigger && typeof ANIMACAO !== 'undefined' && !calmo) iniciarCinema();
  aoRolar();

  function iniciarCinema() {
    raiz.classList.add('cine');
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });

    // Rolagem suave
    if (window.Lenis) {
      lenis = new Lenis({ anchors: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }

    const estado = { u: 0 };
    const barra = $('.etapas b');
    const etapa = $('.etapas span');
    const [m1, m2, m3, m4] = $$('.momento');
    const mostrar = montagem();
    const deitada = matchMedia('(min-aspect-ratio: 4/5)');

    // História: 0 = cookie montado, 0.33 a 0.5 = desmontado, 0.66 = montado de novo, 1 = caixa fechada
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    const entra = (el, t) => tl.fromTo(el, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.07 }, t);
    const sai = (el, t) => tl.to(el, { autoAlpha: 0, y: -24, duration: 0.07 }, t);
    tl.to({}, { duration: 1 }, 0);
    sai(m1, 0.075);
    entra(m2, 0.18); sai(m2, 0.49);
    entra(m3, 0.585); sai(m3, 0.7);
    entra(m4, 0.84);

    // Desmontado: a cena abre espaço para o nome das camadas
    tl.to('.cena', { scale: () => deitada.matches ? 0.86 : 0.68, xPercent: () => deitada.matches ? -14 : -20, duration: 0.17, ease: 'power1.inOut' }, 0.13)
      .fromTo('.camadas li', { opacity: 0, x: 24, yPercent: -50 }, { opacity: 1, x: 0, duration: 0.05, stagger: 0.012 }, 0.28)
      .to('.camadas li', { opacity: 0, duration: 0.04 }, 0.49)
      .to('.cena', { scale: 1, xPercent: 0, duration: 0.145, ease: 'power1.inOut' }, 0.52);

    // Ritmo: [ponto da rolagem, ponto da história]. Os trechos de mais movimento ganham mais rolagem.
    const RITMO = [[0, 0], [0.3, 0.33], [0.44, 0.5], [0.58, 0.655], [0.8, 0.84], [0.93, 0.985], [1, 1]];
    const ritmo = p => {
      let k = 1;
      while (k < RITMO.length - 1 && p > RITMO[k][0]) k++;
      const [p0, u0] = RITMO[k - 1], [p1, u1] = RITMO[k];
      return u0 + (u1 - u0) * (p - p0) / (p1 - p0);
    };

    const rolagem = { p: 0 };
    gsap.to(rolagem, {
      p: 1, ease: 'none',
      scrollTrigger: { trigger: filme, start: 'top top', end: 'bottom bottom', scrub: 0.5 },
      onUpdate() {
        const u = estado.u = ritmo(rolagem.p);
        tl.progress(u);
        mostrar(u);
        barra.style.transform = `scaleX(${rolagem.p})`;
        const nome = u < 0.15 ? 'Montado' : u < 0.56 ? 'Por dentro' : u < 0.74 ? 'Montado' : 'Na caixa';
        if (etapa.textContent !== nome) etapa.textContent = nome;
      }
    });
    deitada.addEventListener('change', () => tl.progress(0).invalidate().progress(estado.u));

    // Entrada suave das seções
    // Os cartões entram depois que o catálogo do painel chega (ver catalogo.js)
    Promise.resolve(window.CATALOGO).then(() => {
      if ($('.sabores').children.length) gsap.from('.sabores li', {
        autoAlpha: 0, y: 24, duration: 0.8, ease: 'power2.out', stagger: 0.08,
        scrollTrigger: { trigger: '.sabores', start: 'top 85%', once: true }
      });
      ScrollTrigger.refresh();
    });
    $$('.faixa h2, .passos li, .dupla > *, .selos li, details, .final h2, .final .botoes').forEach(el => {
      gsap.from(el, { autoAlpha: 0, y: 24, duration: 0.8, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
    });

    vapor(estado);
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
  }

  // ---------- Animação 3D ----------
  // assets/quadros guarda a animação em folhas de 5 quadros (imagens com fundo transparente), e
  // animacao.js diz em que ponto da história e em que lugar da folha está cada quadro.
  // Cada posição da rolagem mistura os dois quadros vizinhos, para o movimento ser contínuo.
  function montagem() {
    const { quadros, porFolha, base } = ANIMACAO;
    const total = quadros.length;
    const folhas = Math.ceil(total / porFolha);
    const tela = $('.quadros');
    const c = tela.getContext('2d');
    const arquivos = [];                 // folhas já baixadas (leves)
    const abertas = new Map();           // folhas prontas para desenhar (pesadas): só as vizinhas da posição atual
    const abrindo = new Set();
    const falhas = [];
    let baixando = 0, rascunho = null;   // rascunho: 16 quadros pequenos do filme inteiro, que chegam primeiro
    let alvo = 0, vista = 0, sentido = 1, mexeu = 0, naTela = '', visivel = true;

    const folhaDe = q => Math.floor(q / porFolha);
    const endereco = nome => new URL(`assets/quadros/${nome}.webp`, document.baseURI).href;
    const simples = location.protocol === 'file:' || !window.createImageBitmap;

    // Dois ajudantes abrem as imagens fora da linha principal, para não travar a rolagem
    const ajudantes = [];
    const pedidos = new Map();
    const responder = (n, img) => { const ok = pedidos.get(n); pedidos.delete(n); if (ok) ok(img); };
    if (!simples) try {
      const codigo = 'onmessage=e=>{const{n,arquivo}=e.data;createImageBitmap(arquivo).then(img=>postMessage({n,img},[img]),()=>postMessage({n}))}';
      const url = URL.createObjectURL(new Blob([codigo], { type: 'text/javascript' }));
      for (let i = 0; i < 2; i++) {
        const w = new Worker(url);
        w.onmessage = e => responder(e.data.n, e.data.img);
        w.onerror = () => { ajudantes.length = 0; for (const n of [...pedidos.keys()]) responder(n); };
        ajudantes.push(w);
      }
    } catch { ajudantes.length = 0; }

    const pegar = async nome => {
      if (simples) {
        const img = new Image();
        img.src = endereco(nome);
        await img.decode();
        return img;
      }
      const resposta = await fetch(endereco(nome));
      if (!resposta.ok) throw new Error(`${nome}: ${resposta.status}`);
      return resposta.blob();
    };
    const decodificar = async (n, arquivo) => {
      if (simples) return arquivo;
      const w = ajudantes[n % 2];
      const img = w && await new Promise(ok => { pedidos.set(n, ok); w.postMessage({ n, arquivo }); });
      return img || createImageBitmap(arquivo);
    };

    // Baixa todas as folhas, começando pelas que vêm logo depois de onde a pessoa está
    function baixar() {
      while (baixando < 4) {
        const meio = folhaDe(alvo);
        let n = -1, menor = Infinity;
        for (let i = 0; i < folhas; i++) {
          if (arquivos[i] !== undefined) continue;
          const d = (i - meio) * sentido;
          const custo = d < 0 ? -3 * d : d;
          if (custo < menor) { menor = custo; n = i; }
        }
        if (n < 0) return;
        arquivos[n] = null;
        baixando++;
        pegar(String(n).padStart(2, '0'))
          .then(f => { arquivos[n] = f; }, () => {
            falhas[n] = (falhas[n] || 0) + 1;
            if (falhas[n] < 3) setTimeout(() => { arquivos[n] = undefined; baixar(); }, 2000);
          })
          .then(() => { baixando--; abrir(); baixar(); });
      }
    }

    // Abre as folhas em volta da posição atual e fecha as distantes
    function abrir() {
      const meio = folhaDe(Math.round(alvo));
      for (const [n, img] of abertas) if (Math.abs(n - meio) > 4) { if (img.close) img.close(); abertas.delete(n); }
      for (const d of [0, 1, -1, 2, 3, -2]) {
        const n = meio + d * sentido;
        if (abrindo.size >= 2) return;
        if (!arquivos[n] || abertas.has(n) || abrindo.has(n)) continue;
        abrindo.add(n);
        decodificar(n, arquivos[n])
          .then(img => abertas.set(n, img), () => { arquivos[n] = null; })
          .then(() => { abrindo.delete(n); abrir(); });
      }
    }

    function desenhar(q, forca) {
      const [, x, y, l, a, topo] = quadros[q];
      c.globalAlpha = forca;
      c.drawImage(abertas.get(folhaDe(q)), 0, topo, l, a, x, y, l, a);
    }

    function pintar() {
      const a = Math.floor(vista), b = Math.min(a + 1, total - 1);
      const temA = abertas.has(folhaDe(a)), temB = abertas.has(folhaDe(b));
      let f = vista - a, n = -1;
      if (!temA || !temB) f = temA ? 0 : 1;          // só um dos dois chegou: mostra esse
      if (!temA && !temB) {                          // nenhum chegou: usa o rascunho
        if (!rascunho) return;
        for (let i = 0; i < base.quadros.length; i++) if (n < 0 || Math.abs(base.quadros[i] - vista) < Math.abs(base.quadros[n] - vista)) n = i;
      }
      const chave = n < 0 ? `${a} ${f.toFixed(2)}` : `rascunho ${n}`;
      if (chave === naTela) return;
      naTela = chave;
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
      c.clearRect(0, 0, tela.width, tela.height);
      if (n >= 0) {
        const L = base.lado;
        c.drawImage(rascunho, n % base.colunas * L, Math.floor(n / base.colunas) * L, L, L, 0, 0, tela.width, tela.height);
      } else {
        if (f < 0.995) desenhar(a, 1 - f);
        c.globalCompositeOperation = 'lighter';
        if (f > 0.005) desenhar(b, f);
      }
      raiz.classList.add('com-quadros');
    }

    // Ponto da história → posição na lista de quadros (com fração: 12.5 é o meio entre o 12 e o 13)
    function achar(u) {
      let i = 0;
      while (i < total - 2 && quadros[i + 1][0] <= u) i++;
      return i + Math.min(1, Math.max(0, (u - quadros[i][0]) / (quadros[i + 1][0] - quadros[i][0])));
    }

    new IntersectionObserver(e => { visivel = e[0].isIntersecting; }).observe(tela);
    gsap.ticker.add(() => {
      if (!visivel) return;
      // Rolando, segue a posição exata. Parado, desliza até o quadro inteiro mais próximo, que é o mais nítido.
      const parado = performance.now() - mexeu > 120;
      vista = parado ? vista + (Math.round(alvo) - vista) * 0.2 : alvo;
      if (parado && Math.abs(Math.round(alvo) - vista) < 0.01) vista = Math.round(alvo);
      pintar();
    });

    // O rascunho vem antes das folhas: em internet lenta, já dá para ver o filme inteiro
    pegar('base').then(f => { baixar(); return decodificar(-2, f); }).then(img => { rascunho = img; }, baixar);

    return u => {
      const novo = achar(u);
      if (Math.abs(novo - alvo) < 0.001) return;
      sentido = novo > alvo ? 1 : -1;
      alvo = novo;
      mexeu = performance.now();
      abrir();
    };
  }

  // Vapor: sobe quando o cookie está montado
  function vapor(estado) {
    const tela = $('.vapor');
    const c = tela.getContext('2d');
    const nuvem = document.createElement('canvas');
    nuvem.width = nuvem.height = 128;
    const n = nuvem.getContext('2d');
    const g = n.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,226,190,.5)');
    g.addColorStop(0.5, 'rgba(255,214,170,.16)');
    g.addColorStop(1, 'rgba(255,214,170,0)');
    n.fillStyle = g;
    n.fillRect(0, 0, 128, 128);

    const fios = Array.from({ length: 34 }, (_, i) => ({ t: i / 34, x: Math.random() - 0.5, f: Math.random() * 6.28, v: 0.7 + Math.random() * 0.6 }));
    let L, A, visivel = true, limpo = true, antes = 0;
    const medir = () => { L = tela.width = Math.ceil(tela.clientWidth / 2); A = tela.height = Math.ceil(tela.clientHeight / 2); };
    new ResizeObserver(medir).observe(tela);
    medir();
    new IntersectionObserver(e => { visivel = e[0].isIntersecting; }).observe(tela);

    gsap.ticker.add(tempo => {
      const dt = Math.min(tempo - antes, 0.05);
      antes = tempo;
      if (!visivel) return;
      const forca = Math.min(1, Math.max(0, Math.max((0.15 - estado.u) / 0.085, 0.6 - Math.abs(estado.u - 0.65) / 0.08)));
      if (!forca && limpo) return;
      c.clearRect(0, 0, L, A);
      limpo = !forca;
      if (limpo) return;
      const cx = L * 0.5;
      const base = A * 0.42;
      const larg = L * 0.55;
      for (const f of fios) {
        f.t += dt * 0.11 * f.v;
        if (f.t > 1) { f.t = 0; f.x = Math.random() - 0.5; }
        const r = A * (0.05 + 0.13 * f.t);
        const x = cx + f.x * larg * (1 - 0.3 * f.t) + Math.sin(f.t * 5 + f.f + tempo * 0.3) * r * 0.55;
        const y = base - f.t * A * 0.3;
        c.globalAlpha = Math.sin(Math.PI * f.t) * 0.4 * forca;
        c.drawImage(nuvem, x - r * 0.7, y - r * 1.3, r * 1.4, r * 2.6);
      }
    });
  }
}
