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
  function aoRolar() {
    topo.classList.toggle('cheio', scrollY > 20);
    // O "Pedir agora" fixo só entra depois dos sabores, para não cobrir os botões "Quero esse"
    flutuante.classList.toggle('visivel', sabores.getBoundingClientRect().bottom < innerHeight - 110);
  }
  addEventListener('scroll', aoRolar, { passive: true });
  addEventListener('resize', aoRolar);
  aoRolar();

  const MOLA = 7;   // maior = o filme acompanha o dedo mais de perto; menor = mais macio

  // Sem as bibliotecas ou com movimento reduzido, a página fica parada e completa
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (window.gsap && window.ScrollTrigger && !calmo) iniciarCinema();

  function iniciarCinema() {
    raiz.classList.add('cine');
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });

    if (window.Lenis) {
      lenis = new Lenis({ anchors: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }

    // ---------- Textos do filme: 0 = início da rolagem, 1 = fim ----------
    const some = { autoAlpha: 0, duration: 0.05 };
    const entra = [{ autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.05 }];
    const textos = gsap.timeline({ paused: true, defaults: { ease: 'none' } })
      .to({}, { duration: 1 }, 0)
      .to('.rolar', { autoAlpha: 0, duration: 0.04 }, 0.02)
      .to('.m1', some, 0.25)
      .fromTo('.m2', ...entra, 0.35)
      .to('.m2', some, 0.60)
      .fromTo('.m3', ...entra, 0.70);

    // ---------- Filme em 3D ----------
    const rolagem = ScrollTrigger.create({ trigger: filme, start: 'top top', end: 'bottom bottom' });
    const tela = $('.cena');
    let cena = null;
    let naTela = true;
    let ponto = 0;
    let impulso = 0;
    let tempo = 0;
    new IntersectionObserver(([e]) => { naTela = e.isIntersecting; }).observe(filme);

    function avancar(ms) {
      // Mola: o filme alcança o dedo sem trancos, acelerando e freando aos poucos
      const s = Math.min(ms, 50) / 1000;
      const falta = ponto - rolagem.progress;
      const amarra = (impulso + MOLA * falta) * s;
      const freio = Math.exp(-MOLA * s);
      impulso = (impulso - MOLA * amarra) * freio;
      ponto = rolagem.progress + (falta + amarra) * freio;
      if (Math.abs(ponto - textos.progress()) > 1e-5) textos.progress(ponto);
      if (!cena) return;
      tempo += s;
      cena.ir(ponto);
      cena.desenhar(tempo);
    }

    // Um passo por quadro da tela, medido pelo relógio da própria tela
    let ultimo = 0;
    gsap.ticker.add(() => {
      const agora = document.timeline.currentTime;
      const ms = agora - ultimo;
      if (!ms) return;                              // este quadro já foi desenhado
      ultimo = agora;
      if (!naTela) return;
      avancar(ms);
      if (cena) vigiar(ms);
    });

    // Quando o site abre dentro de outra página, como na prévia, o Safari do iPhone entrega só metade dos
    // quadros ao código até o primeiro toque. As animações em CSS não têm esse corte: esta avisa a cada quadro
    if (window.self !== window.top) {
      const pulso = document.body.appendChild(document.createElement('i'));
      pulso.className = 'pulso';
      pulso.addEventListener('animationiteration', () => gsap.ticker.tick());
    }

    // Aparelho que não acompanha passa a desenhar menos pixels. "normal" é o ritmo da própria tela
    let normal = 16.7;
    let media = 0;
    let quadros = 0;
    function vigiar(ms) {
      media += (Math.min(ms, 100) - media) / Math.min(++quadros, 40);
      if (quadros < 90) return;
      normal = Math.max(16.7, Math.min(normal, media));
      if (media > normal * 1.2) quadros = cena.aliviar() ? 0 : -Infinity;
    }
    function medirTela() {
      const tempos = [];
      return new Promise(pronto => requestAnimationFrame(function passo(t) {
        tempos.push(t);
        if (tempos.length < 24) return requestAnimationFrame(passo);
        const saltos = tempos.slice(1).map((v, i) => v - tempos[i]).sort((a, b) => a - b);
        pronto(Math.max(16.7, saltos[11]));
      }));
    }

    carregarCena();
    async function carregarCena() {
      if (navigator.connection?.saveData) return;   // economia de dados: fica o poster
      try {
        const ritmo = medirTela();
        const { criarCena } = await import('./cena.js');
        const nova = await criarCena(tela);
        normal = await ritmo;
        cena = nova;
      } catch {
        return;                                     // sem 3D no aparelho ou sem internet: fica o poster
      }
      new ResizeObserver(() => { cena.tamanho(); cena.desenhar(tempo); }).observe(tela);
      const mostrar = ligada => raiz.classList.toggle('tem-cena', ligada);
      requestAnimationFrame(() => mostrar(true));
      // O iPhone pode soltar o 3D com o site em segundo plano: o poster cobre até ele voltar
      tela.addEventListener('webglcontextlost', () => mostrar(false));
      tela.addEventListener('webglcontextrestored', () => mostrar(true));
    }

    // ---------- Entradas suaves ----------
    // Os cartões entram depois que o catálogo do painel chega (ver catalogo.js)
    Promise.resolve(window.CATALOGO).then(() => {
      if ($('.sabores').children.length) gsap.from('.sabores > li', {
        autoAlpha: 0, y: 24, duration: 0.8, ease: 'power2.out', stagger: 0.08,
        scrollTrigger: { trigger: '.sabores', start: 'top 82%', once: true }
      });
      ScrollTrigger.refresh();
    });
    $$('.secao h2, .passos li, .dupla > *, .selos li, .final .miolo').forEach(el => {
      gsap.from(el, { autoAlpha: 0, y: 24, duration: 0.8, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });

    document.fonts?.ready.then(() => ScrollTrigger.refresh());
  }
}
