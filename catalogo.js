/* Catálogo ao vivo: busca os doces que a dona cadastra no painel (pasta admin) e monta os cartões.
   Sem internet ou sem resposta, ficam os cartões que já estão no index.html.
   A chave abaixo é pública por natureza: ela só permite ler os doces visíveis. */
window.CATALOGO = (async () => {
  const BANCO = 'https://oaqcitlysaebzdksgugf.supabase.co';
  const CHAVE = 'sb_publishable_oFGKa2poGGdYH0yKWelzmA_1JszRRd1';
  const lista = document.querySelector('.sabores');
  const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

  let doces;
  const corte = new AbortController();
  const relogio = setTimeout(() => corte.abort(), 5000);
  try {
    const r = await fetch(`${BANCO}/rest/v1/produtos?select=titulo,preco,ingredientes,descricao,foto&visivel=is.true&order=ordem,criado_em`, { headers: { apikey: CHAVE }, signal: corte.signal });
    if (!r.ok) return;
    doces = await r.json();
  } catch {
    return;
  } finally {
    clearTimeout(relogio);
  }

  // O primeiro cartão é o de destaque; os outros copiam o segundo
  const originais = [...lista.children];
  const modelos = [originais[0], originais[1]].map(li => li.cloneNode(true));
  const textoDaFoto = new Map(originais.map(li => { const i = li.querySelector('img'); return [i.getAttribute('src'), i.alt]; }));
  const antes = originais.map(li => li.querySelector('h3').textContent).join();

  lista.replaceChildren(...doces.map((d, n) => {
    const li = modelos[n ? 1 : 0].cloneNode(true);
    const doSite = d.foto.startsWith('assets/');
    const img = li.querySelector('img');
    img.src = doSite ? d.foto : `${BANCO}/storage/v1/object/public/fotos/${d.foto}`;
    img.alt = textoDaFoto.get(d.foto) || d.titulo;
    li.querySelector('h3').textContent = d.titulo;
    const texto = li.querySelector('p:not(.preco)');
    texto.textContent = d.ingredientes ? `Ingredientes: ${d.ingredientes}` : d.descricao;
    texto.hidden = !texto.textContent;
    const preco = li.querySelector('.preco');
    preco.removeAttribute('data-preco');
    preco.textContent = d.preco ? reais.format(d.preco) : 'Consulte o valor no pedido';
    preco.classList.toggle('valor', Boolean(d.preco));
    const pedir = li.querySelector('[data-pedir]');
    pedir.dataset.pedir = d.titulo;
    pedir.setAttribute('aria-label', `Quero esse: ${d.titulo}`);
    return li;
  }));

  document.querySelector('#sabores').hidden = !doces.length;
  document.querySelector('#sabores .miudo').hidden = !doces.some(d => d.foto.startsWith('assets/'));
  const nomes = doces.map(d => d.titulo);
  if (nomes.length && nomes.join() !== antes) {
    document.querySelector('[data-lista-sabores]').textContent = `${new Intl.ListFormat('pt-BR').format(nomes)}.`;
  }
})().catch(() => {});
