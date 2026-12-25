/* Painel do catálogo. A segurança não depende desta página: o banco só aceita mudanças
   de quem está na tabela "admins", e a chave abaixo é pública por natureza. */
{
  const BANCO = 'https://oaqcitlysaebzdksgugf.supabase.co';
  const banco = supabase.createClient(BANCO, 'sb_publishable_oFGKa2poGGdYH0yKWelzmA_1JszRRd1');
  const $ = id => document.getElementById(id);
  const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const SEM_REDE = 'Não deu para conectar. Confira a internet e tente de novo.';

  const enderecoFoto = foto => foto.startsWith('assets/') ? `../${foto}` : `${BANCO}/storage/v1/object/public/fotos/${foto}`;
  const erroEm = (id, texto) => { const p = $(id); p.textContent = texto || ''; p.hidden = !texto; };
  function ocupado(botao, texto) {
    const antes = botao.textContent;
    botao.disabled = true;
    botao.textContent = texto;
    return () => { botao.disabled = false; botao.textContent = antes; };
  }

  // ---------- Entrar e primeiro acesso ----------
  let convite = new URLSearchParams(location.hash.slice(1)).get('convite');

  function mostrarEntrada(mensagem) {
    $('catalogo').hidden = $('menu').hidden = true;
    $('entrada').hidden = false;
    $('entrada-titulo').textContent = convite ? 'Crie seu acesso' : 'Entrar no catálogo';
    $('entrada-texto').textContent = convite
      ? 'Escolha o e-mail e a senha que você vai usar para cuidar dos seus doces no site.'
      : 'Use o e-mail e a senha que você criou.';
    $('entrada-botao').textContent = convite ? 'Criar acesso' : 'Entrar';
    $('senha').autocomplete = convite ? 'new-password' : 'current-password';
    $('senha-dica').hidden = !convite;
    $('esqueci').hidden = Boolean(convite);
    erroEm('entrada-erro', mensagem);
  }

  async function criarAcesso(email, senha) {
    let r;
    try {
      r = await fetch(`${BANCO}/functions/v1/convite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ codigo: convite, email, senha })
      });
    } catch { return SEM_REDE; }
    if (r.ok) return '';
    const { erro } = await r.json().catch(() => ({}));
    if (erro === 'convite') {
      convite = null;
      history.replaceState(null, '', location.pathname);
      mostrarEntrada();
      return 'Este link já foi usado ou venceu. Se você já criou o acesso, entre com seu e-mail e senha. Se não, peça um link novo.';
    }
    return { email: 'Confira o e-mail digitado.', senha: 'Escolha outra senha, com pelo menos 8 caracteres.' }[erro]
      || 'Não deu para criar o acesso agora. Tente de novo em alguns minutos.';
  }

  $('ver-senha').addEventListener('change', e => { $('senha').type = e.target.checked ? 'text' : 'password'; });

  $('form-entrada').addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('email').value.trim();
    const senha = $('senha').value;
    erroEm('entrada-erro');
    if (convite && senha.length < 8) return erroEm('entrada-erro', 'A senha precisa ter pelo menos 8 caracteres.');
    const livre = ocupado($('entrada-botao'), convite ? 'Criando...' : 'Entrando...');
    if (convite) {
      const problema = await criarAcesso(email, senha);
      if (problema) {
        livre();
        $('entrada-botao').textContent = convite ? 'Criar acesso' : 'Entrar';
        return erroEm('entrada-erro', problema);
      }
      convite = null;
      history.replaceState(null, '', location.pathname);
    }
    const { error } = await banco.auth.signInWithPassword({ email, password: senha });
    livre();
    if (error) {
      return mostrarEntrada(error.code === 'invalid_credentials' ? 'E-mail ou senha não conferem.' : error.status === 429 ? 'Muitas tentativas. Espere alguns minutos e tente de novo.' : SEM_REDE);
    }
    $('senha').value = '';
    abrirCatalogo();
  });

  $('sair').addEventListener('click', async () => {
    await banco.auth.signOut({ scope: 'local' });
    mostrarEntrada();
  });

  // ---------- Lista ----------
  let doces = [];

  function abrirCatalogo() {
    $('entrada').hidden = true;
    $('catalogo').hidden = $('menu').hidden = false;
    carregar();
  }

  async function carregar(aviso = '') {
    if (!doces.length) $('aviso').textContent = 'Carregando...';
    const { data, error } = await banco.from('produtos').select('*').order('ordem').order('criado_em');
    if (error) { $('aviso').textContent = SEM_REDE; return; }
    doces = data;
    $('aviso').textContent = aviso || (doces.length ? 'Toque em um doce para mudar.' : 'Nenhum doce ainda. Comece adicionando o primeiro.');
    $('lista').replaceChildren(...doces.map(d => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = d.visivel ? 'item' : 'item fora';
      const img = new Image(84, 84);
      img.src = enderecoFoto(d.foto);
      img.alt = '';
      img.loading = 'lazy';
      const texto = document.createElement('span');
      const nome = document.createElement('strong');
      nome.textContent = d.titulo;
      const preco = document.createElement('span');
      preco.textContent = d.preco ? reais.format(d.preco) : 'Sem valor';
      texto.append(nome, preco);
      if (!d.visivel) {
        const fora = document.createElement('span');
        fora.className = 'oculto';
        fora.textContent = 'Fora do site';
        texto.append(fora);
      }
      const editar = document.createElement('b');
      editar.textContent = 'Editar';
      b.append(img, texto, editar);
      b.addEventListener('click', () => abrirEditor(d));
      li.append(b);
      return li;
    }));
  }

  // ---------- Editor ----------
  const editor = $('editor');
  let atual = null;        // doce aberto, ou null quando é novo
  let fotoNova = null;     // Blob já reduzido
  let previa = '';
  let inicio = '';
  const retrato = () => JSON.stringify([$('titulo').value, $('preco').value, $('ingredientes').value, $('visivel').checked, Boolean(fotoNova)]);

  function mostrarFoto(src) {
    const img = $('foto-previa');
    img.hidden = !src;
    if (src) img.src = src; else img.removeAttribute('src');
    $('foto-area').classList.toggle('tem', Boolean(src));
    $('foto-texto').textContent = src ? 'Trocar foto' : 'Escolher foto';
  }
  function limparErros() {
    ['erro-foto', 'erro-titulo', 'erro-preco', 'erro-geral'].forEach(id => erroEm(id));
    ['titulo', 'preco'].forEach(id => $(id).removeAttribute('aria-invalid'));
  }

  function abrirEditor(doce) {
    atual = doce;
    fotoNova = null;
    limparErros();
    $('editor-titulo').textContent = doce ? 'Editar doce' : 'Novo doce';
    $('titulo').value = doce?.titulo ?? '';
    $('preco').value = doce?.preco ? Number(doce.preco).toFixed(2).replace('.', ',') : '';
    $('ingredientes').value = doce?.ingredientes ?? '';
    $('dica-ingredientes').textContent = doce?.descricao ? `Vazio, o site mostra: "${doce.descricao}"` : 'Aparecem no cartão do doce, logo abaixo do título.';
    $('visivel').checked = doce?.visivel ?? true;
    $('apagar').hidden = !doce;
    $('foto').value = '';
    mostrarFoto(doce ? enderecoFoto(doce.foto) : '');
    inicio = retrato();
    editor.showModal();
    document.querySelector('.campos').scrollTop = 0;
  }
  function tentarFechar() {
    if ($('salvar').disabled) return;
    if (retrato() === inicio || confirm('Sair sem salvar o que você mudou?')) editor.close();
  }
  ['titulo', 'preco'].forEach(id => $(id).addEventListener('input', () => { erroEm(`erro-${id}`); $(id).removeAttribute('aria-invalid'); }));
  $('novo').addEventListener('click', () => abrirEditor(null));
  $('fechar').addEventListener('click', tentarFechar);
  editor.addEventListener('cancel', e => { e.preventDefault(); tentarFechar(); });

  // Fotos de celular têm vários MB: vão para o site com até 1400 px e já na posição certa
  async function reduzir(arquivo) {
    const url = URL.createObjectURL(arquivo);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const escala = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight));
      const tela = document.createElement('canvas');
      tela.width = Math.round(img.naturalWidth * escala);
      tela.height = Math.round(img.naturalHeight * escala);
      const c = tela.getContext('2d');
      c.fillStyle = '#fff';
      c.fillRect(0, 0, tela.width, tela.height);
      c.drawImage(img, 0, 0, tela.width, tela.height);
      const blob = await new Promise(ok => tela.toBlob(ok, 'image/jpeg', 0.86));
      if (!blob) throw new Error('foto');
      return blob;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  $('foto').addEventListener('change', async e => {
    const arquivo = e.target.files[0];
    if (!arquivo) return;
    erroEm('erro-foto');
    try {
      fotoNova = await reduzir(arquivo);
      URL.revokeObjectURL(previa);
      previa = URL.createObjectURL(fotoNova);
      mostrarFoto(previa);
    } catch {
      erroEm('erro-foto', 'Não deu para abrir essa foto. Tente outra, em JPG ou PNG.');
    }
    e.target.value = '';
  });

  // "12", "12,5", "12.50" e "1.250,00" viram número; vazio vira null; o resto é erro
  function lerPreco(texto) {
    let t = texto.replace(/[R$\s]/gi, '');
    if (!t) return null;
    if (t.includes(',')) t = t.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    const n = Number(t);
    return /^\d+(\.\d{1,2})?$/.test(t) && n > 0 && n < 100000 ? n : NaN;
  }

  const apagarFoto = foto => foto && !foto.startsWith('assets/') ? banco.storage.from('fotos').remove([foto]) : null;
  // Sessão vencida ou acesso retirado: o banco recusa
  async function explicar(error) {
    const { data } = await banco.auth.getSession();
    if (!data.session) return 'Seu acesso expirou. Copie o que escreveu, feche e entre de novo.';
    return error?.code === '42501' ? 'Este acesso não pode mudar o catálogo. Fale com quem cuida do site.' : SEM_REDE;
  }

  $('form-doce').addEventListener('submit', async e => {
    e.preventDefault();
    if ($('salvar').disabled) return;
    limparErros();
    const titulo = $('titulo').value.trim();
    const preco = lerPreco($('preco').value);
    if (!atual && !fotoNova) erroEm('erro-foto', 'Escolha uma foto do doce.');
    if (!titulo) { erroEm('erro-titulo', 'Escreva o nome do doce.'); $('titulo').setAttribute('aria-invalid', 'true'); }
    if (Number.isNaN(preco)) { erroEm('erro-preco', 'Escreva só o valor, como 12,50.'); $('preco').setAttribute('aria-invalid', 'true'); }
    const primeiro = document.querySelector('.campos .erro:not([hidden])');
    if (primeiro) return primeiro.scrollIntoView({ block: 'center' });

    const livre = ocupado($('salvar'), 'Salvando...');
    let enviada = '';
    try {
      const dados = { titulo, preco, ingredientes: $('ingredientes').value.trim().replace(/\s+/g, ' '), visivel: $('visivel').checked };
      if (fotoNova) {
        const nome = `${crypto.randomUUID()}.jpg`;
        const { error } = await banco.storage.from('fotos').upload(nome, fotoNova, { contentType: 'image/jpeg', cacheControl: '31536000' });
        if (error) throw error;
        dados.foto = enviada = nome;
      }
      const tabela = banco.from('produtos');
      const { data, error } = await (atual ? tabela.update(dados).eq('id', atual.id) : tabela.insert(dados)).select('id');
      if (error) throw error;
      if (!data.length) throw { code: '42501' };
      if (enviada && atual) await apagarFoto(atual.foto);
      editor.close();
      await carregar(dados.visivel ? `${titulo} foi salvo e já está no site.` : `${titulo} foi salvo e está fora do site.`);
      scrollTo({ top: 0 });
    } catch (erro) {
      if (enviada) await apagarFoto(enviada);
      erroEm('erro-geral', await explicar(erro));
    } finally {
      livre();
    }
  });

  $('apagar').addEventListener('click', async () => {
    if (!confirm(`Apagar ${atual.titulo} do catálogo? Não dá para desfazer.`)) return;
    const livre = ocupado($('salvar'), 'Apagando...');
    const { data, error } = await banco.from('produtos').delete().eq('id', atual.id).select('id');
    if (error || !data.length) erroEm('erro-geral', await explicar(error || { code: '42501' }));
    else {
      await apagarFoto(atual.foto);
      editor.close();
      await carregar(`${atual.titulo} foi apagado.`);
      scrollTo({ top: 0 });
    }
    livre();
  });

  // ---------- Início ----------
  (async () => {
    const { data } = await banco.auth.getSession();
    if (data.session && !convite) abrirCatalogo(); else mostrarEntrada();
  })();
}
