/* O lado de cá do editor, só pra página de demonstração.
 *
 * O editor (em __copy/) é o mesmo que roda na máquina de quem instala. Lá ele conversa com um
 * servidor local que grava nos arquivos. Aqui quem responde é este arquivo: guarda tudo em
 * memória, mostra o código que seria gravado e esquece quando a página recarrega. O agente é
 * ensaiado, e a página diz isso. */
(() => {
  const API = '/copy-edit/__copy/';
  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const $ = (s, d = document) => d.querySelector(s);

  /* ── o "projeto": textos e estilos ─────────────────────────────────────── */
  const textos = {};
  for (const el of document.querySelectorAll('[data-copy]')) textos[el.dataset.copy] = el.innerHTML.replace(/<br\s*\/?>/g, '\n').replace(/\s*\n\s*/g, '\n').replace(/&amp;/g, '&').trim();
  const folha = document.createElement('style');
  folha.id = 'demo-gravado';
  document.head.append(folha);
  const DA_PAGINA = new Set(document.querySelectorAll('style'));
  const gravado = new Map(); /* "seletor|prop" → { seletor, prop, valor } */
  const pintar = () => (folha.textContent = [...gravado.values()].map((g) => `${g.seletor} { ${g.prop}: ${g.valor}; }`).join('\n'));
  /* O valor de antes do ajuste: a prévia do editor sai um instante, senão ela responde por ele. */
  const agora = (seletor, prop) => {
    const e = $(seletor);
    if (!e) return '';
    const previas = [...document.styleSheets].filter((f) => f.ownerNode?.tagName === 'STYLE' && !DA_PAGINA.has(f.ownerNode) && !f.disabled);
    previas.forEach((f) => (f.disabled = true));
    const v = getComputedStyle(e).getPropertyValue(prop);
    previas.forEach((f) => (f.disabled = false));
    return v;
  };
  function gravar(seletor, prop, valor, quem = 'tu') {
    const k = `${seletor}|${prop}`;
    const antes = gravado.get(k);
    const de = antes?.valor ?? agora(seletor, prop);
    gravado.delete(k); /* o último ajuste fica por último na folha, e vence */
    gravado.set(k, { seletor, prop, valor });
    pintar();
    registrar({ tipo: 'css', k, seletor, prop, de, para: valor, quem });
    return { k, antes };
  }
  function devolver({ k, antes }) {
    if (antes) gravado.set(k, antes);
    else gravado.delete(k);
    pintar();
    registro.delete(k);
    desenhar();
  }

  /* ── o código que mudou ────────────────────────────────────────────────── */
  const registro = new Map();
  const caixa = $('#codigo');
  function registrar(r) {
    const velho = registro.get(r.k);
    registro.delete(r.k);
    registro.set(r.k, { ...r, de: velho ? velho.de : r.de });
    desenhar(r.k);
  }
  const linha = (cls, txt) => { const d = document.createElement('div'); d.className = cls; d.textContent = txt; return d; };
  function desenhar(novo) {
    acender();
    const itens = [...registro.values()].reverse().slice(0, 7);
    if (!itens.length) {
      caixa.textContent = '';
      caixa.append(...ARRUMA[peca].flatMap(([sel, r]) => Object.keys(r).slice(0, 3).map((p) => linha('hoje', `${sel} { ${p}: ${agora(sel, p)}; }`))));
      return;
    }
    caixa.textContent = '';
    caixa.append(...itens.map((r) => {
      const b = document.createElement('div');
      b.className = 'mudanca' + (r.k === novo ? ' nova' : '');
      const topo = linha('onde', '');
      topo.append(Object.assign(document.createElement('span'), { textContent: r.tipo === 'css' ? 'styles.css' : 'copy.json' }), Object.assign(document.createElement('em'), { textContent: r.quem === 'agente' ? 'agente' : 'você' }));
      const f = (v) => (r.tipo === 'css' ? `${r.seletor} { ${r.prop}: ${v}; }` : `"${r.k}": ${JSON.stringify(v)}`);
      b.append(topo, linha('sai', '- ' + f(r.de)), linha('entra', '+ ' + f(r.para)));
      return b;
    }));
  }

  /* ── o agente ensaiado ─────────────────────────────────────────────────── */
  /* A luz da mesa: sobe com o quanto a peça já mudou, na cor que ela tem agora. */
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let luz = null;
  let brilho = 0;
  let quadro = 0;
  const rgb = (c) => (c.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map((v) => v / 255);
  let cor = null;
  function acender() {
    cancelAnimationFrame(quadro);
    if (!luz) luz = (window.visantLuz || (() => Object.assign(() => {}, { tingir() {} })))($('.mesa-luz'), () => luz && luz(brilho, true));
    const cheio = ARRUMA[peca].reduce((n, [, r]) => n + Object.keys(r).length, 0);
    const meus = [...gravado.values()].filter((g) => $(g.seletor)?.closest('.' + peca)).length;
    const alvo = Math.min(1, meus / (cheio * 0.8));
    const fundo = getComputedStyle($('.' + peca)).backgroundColor;
    $(`.abas [data-peca="${peca}"]`).style.setProperty('--amostra', fundo);
    const fim = rgb(fundo);
    cor = cor || fim;
    const anda = () => {
      const k = calmo ? 1 : 0.07;
      brilho += (alvo - brilho) * k;
      cor = cor.map((v, i) => v + (fim[i] - v) * k);
      luz.tingir(cor);
      luz(brilho, true);
      if (Math.abs(alvo - brilho) > 0.004 || cor.some((v, i) => Math.abs(v - fim[i]) > 0.01)) quadro = requestAnimationFrame(anda);
    };
    anda();
  }

  let numero = 0;
  for (const k of ['ce-avisados', 'ce-base']) sessionStorage.removeItem(k); /* cada visita começa do zero */
  const fila = [];
  const trabalhos = [];
  const canais = new Set();
  const estado = () => ({ disponivel: true, trabalhos: trabalhos.map(({ feitos, ...t }) => ({ ...t, arquivos: [...t.arquivos] })) });
  const avisar = () => canais.forEach((c) => c.manda('agente', estado()));

  const ARRUMA = {
    cartaz: [
      ['.cartaz', { 'background-color': '#ff5a1f', 'border-width': '0px', 'border-radius': '20px' }],
      ['.cartaz', { padding: 'min(44px, 7vw)', 'row-gap': '18px', 'align-items': 'flex-start' }],
      ['.cartaz-titulo', { 'font-size': 'min(58px, 11vw)', 'font-weight': '800', 'line-height': '0.98', 'letter-spacing': '-0.035em', color: '#0b0b0b', 'text-align': 'left' }],
      ['.cartaz-texto', { 'font-size': '19px', color: '#0b0b0b', 'line-height': '1.4', 'text-align': 'left' }],
      ['.cartaz-preco', { 'font-size': '26px', 'font-weight': '700', color: '#0b0b0b' }],
      ['.cartaz-botao', { 'background-color': '#0b0b0b', color: '#ffffff', padding: '15px 26px', 'border-radius': '999px', 'font-weight': '700', 'border-width': '0px' }],
    ],
    baile: [
      ['.baile', { 'background-color': '#a98bff', 'border-width': '0px', 'border-radius': '0px' }],
      ['.baile', { padding: 'min(36px, 6vw)', 'row-gap': '26px', 'align-items': 'flex-start' }],
      ['.baile-titulo', { 'font-size': 'min(112px, 19vw)', 'font-weight': '900', 'line-height': '0.8', 'letter-spacing': '-0.07em', color: '#0b0b0b', 'text-align': 'left' }],
      ['.baile-data', { 'font-size': '22px', 'font-weight': '700', 'letter-spacing': '-0.02em', color: '#0b0b0b' }],
      ['.baile-texto', { 'font-size': '18px', 'line-height': '1.35', color: '#0b0b0b', 'text-align': 'left' }],
    ],
    pastel: [
      ['.pastel', { 'background-color': '#ffc91f', 'border-width': '0px', 'border-radius': '28px' }],
      ['.pastel', { padding: 'min(40px, 6vw)', 'row-gap': '12px', 'align-items': 'flex-start' }],
      ['.pastel-titulo', { 'font-size': 'min(84px, 15vw)', 'font-weight': '900', 'line-height': '0.84', 'letter-spacing': '-0.06em', color: '#c4161c', 'margin-bottom': '20px' }],
      ['.pastel-item', { 'font-size': '24px', 'font-weight': '700', 'letter-spacing': '-0.02em', color: '#7a0c10' }],
    ],
  };
  let peca = 'cartaz';
  const CORES = { azul: '#1d4ed8', vermelh: '#d92d20', verde: '#15803d', amarel: '#facc15', laranja: '#ff5a1f', rosa: '#ec4899', preto: '#0b0b0b', preta: '#0b0b0b', branc: '#ffffff', cinza: '#6b6b6b' };
  const n = (v) => parseFloat(v) || 0;
  /* Devolve os passos e a frase final. O que ele não sabe, ele diz. */
  function ensaio(seletor, texto) {
    const t = texto.toLowerCase();
    const el = $(seletor);
    const lista = texto.split(/que já fiz na tela[^:]*: /)[1];
    const exatos = (lista ? lista.split('; ') : []).flatMap((item) => {
      const corte = item.indexOf(': ');
      const partes = item.slice(corte + 2).split(/(?:^|, )[^,()]+ \(([\w-]+)\) = /).slice(1);
      return partes.flatMap((v, i) => (i % 2 ? [] : [[item.slice(0, corte), { [v]: partes[i + 1].trim() }]]));
    });
    if (exatos.length) {
      const pedido = texto.split('. Junto, aplica')[0];
      const [mais, frase] = pedido === texto ? [[], ''] : ensaio(seletor, pedido);
      return [[...exatos, ...mais], ('Coloquei do jeito que você ajustou. ' + frase).trim()];
    }
    const cs = getComputedStyle(el);
    const s = classe(el);
    if (el.closest('.peca') && /arrum|melhor|bonit|capricha|conserta/.test(t)) return [ARRUMA[el.closest('.peca').classList[0]], 'Aumentei o título, alinhei tudo na esquerda e dei uma respirada.'];
    if (!s) return [[], 'Nesse pedaço aqui eu não consigo mexer. Tenta num texto ou numa das peças.'];
    const passos = [];
    const diz = [];
    const cor = Object.keys(CORES).find((c) => t.includes(c));
    if (cor) {
      const fundo = /fundo/.test(t) || el.matches('.peca, .cartaz-botao');
      passos.push([s, { [fundo ? 'background-color' : 'color']: CORES[cor] }]);
      diz.push('troquei a cor');
    }
    if (/maior|aument|grande|destac|destaque|impacto|forte|negrito|arrum|melhor|bonit/.test(t)) {
      passos.push([s, { 'font-size': Math.round(n(cs.fontSize) * 1.22) + 'px' }], [s, { 'font-weight': '800', 'letter-spacing': '-0.045em' }]);
      diz.push('deixei maior e mais pesado');
    } else if (/menor|diminu|pequen|discret|leve/.test(t)) {
      passos.push([s, { 'font-size': Math.round(n(cs.fontSize) * 0.82) + 'px' }], [s, { 'font-weight': '400' }]);
      diz.push('deixei menor e mais leve');
    }
    if (/respiro|espa[cç]o|\bar\b|folga|solt/.test(t)) {
      const menos = /menos|tira/.test(t);
      const bloco = el.matches('.peca, .cartaz-botao');
      passos.push([s, bloco ? { padding: Math.max(8, Math.round(n(cs.paddingTop) * (menos ? 0.5 : 2))) + 'px' } : { 'margin-bottom': Math.max(0, Math.round(n(cs.marginBottom) * (menos ? 0.4 : 1.6) + (menos ? 0 : 12))) + 'px' }]);
      diz.push(menos ? 'tirei espaço' : 'dei mais espaço');
    }
    const lado = /centr/.test(t) ? 'center' : /direita/.test(t) ? 'right' : /esquerda/.test(t) ? 'left' : '';
    if (lado) passos.push([s, { 'text-align': lado }]), diz.push('mudei o alinhamento');
    if (/arredond|canto/.test(t)) passos.push([s, { 'border-radius': '24px' }]), diz.push('arredondei os cantos');
    if (!passos.length && /encurt|curto|resum/.test(t) && el.dataset.copy) {
      const cheio = (textos[el.dataset.copy] || el.innerText).replace(/\n/g, ' ');
      const curto = (cheio.match(/^.*?[.!?](?=\s|$)/) || [cheio])[0];
      if (curto.length < cheio.length) return [[[s, { texto: curto }]], 'Fiquei só com a primeira frase.'];
      return [[], 'Esse texto já tá curtinho, e aqui na demonstração eu só sei cortar frase inteira.'];
    }
    if (!passos.length) return [[], 'Essa eu não sei fazer aqui na demonstração, só cor, tamanho, espaço, alinhamento e canto. No teu projeto quem faz é o Claude Code, aí pode pedir o que quiser.'];
    const frase = diz.join(', ').replace(/, ([^,]*)$/, ' e $1');
    return [passos, frase[0].toUpperCase() + frase.slice(1) + '.'];
  }
  const classe = (el) => (el.dataset.copy ? `[data-copy="${el.dataset.copy}"]` : el.classList[0] ? '.' + el.classList[0] : '');

  async function trabalhar(t) {
    const segue = async (ms) => { await espera(ms); return t.estado === 'rodando'; };
    Object.assign(t, { estado: 'rodando', passo: 'Entendendo o pedido' });
    avisar();
    if (!(await segue(700))) return;
    const [passos, frase] = ensaio(t.seletor, t.pedido);
    t.passo = passos.length ? 'Achando esta parte no projeto' : 'Pensando';
    avisar();
    if (!(await segue(800))) return;
    for (const [seletor, regras] of passos) {
      t.passo = 'Fazendo a mudança';
      for (const [prop, valor] of Object.entries(regras)) {
        if (prop === 'texto') {
          const k = $(seletor).dataset.copy;
          t.feitos.push({ texto: k, antes: textos[k] });
          trocarTexto(k, valor, 'agente');
          t.arquivos.add('copy.json');
        } else {
          t.feitos.push(gravar(seletor, prop, valor, 'agente'));
          t.arquivos.add('styles.css');
        }
      }
      t.edicoes++;
      avisar();
      if (!(await segue(850))) return;
    }
    Object.assign(t, { estado: 'pronto', texto: frase });
    avisar();
  }
  function trocarTexto(k, valor, quem) {
    const de = textos[k];
    textos[k] = valor;
    if (quem === 'agente') for (const el of document.querySelectorAll(`[data-copy="${k}"]`)) el.innerText = valor;
    registrar({ tipo: 'texto', k, de, para: valor, quem });
  }

  /* ── as rotas que o editor chama ───────────────────────────────────────── */
  const TOKENS = [['texto', '#f5f5f5'], ['apoio', '#9e9e9e'], ['fundo', '#080808'], ['bloco', '#151515'], ['botao', '#f8f8f8'], ['tinta', '#0b0b0b'], ['brasa', '#ff5a1f']].map(([nome, valor]) => ({ nome, valor }));
  const achar = (id) => [...trabalhos].reverse().find((t) => t.id === Number(id));
  const rotas = {
    chaves: () => ({ chaves: textos, arquivo: 'copy.json' }),
    comentarios: () => ({ itens: fila }),
    tokens: () => ({ tokens: TOKENS }),
    agente: () => estado(),
    salvar: ({ chave, valor }) => (trocarTexto(chave, valor, 'tu'), { ok: true, valor, arquivo: 'copy.json', lint: [] }),
    estilo: ({ seletor, prop, valor }) => (gravar(seletor, prop, valor), { ok: true, arquivo: 'styles.css' }),
    token: ({ nome, valor }) => (gravar(':root', '--' + nome, valor), { ok: true, arquivo: 'styles.css' }),
    comentar: (d) => {
      const id = ++numero;
      fila.push({ ...d, id, estado: 'aberto', feito: false, respostas: [], quando: new Date().toISOString() });
      return { ok: true, id };
    },
    'comentario/apagar': ({ id }) => (fila.splice(fila.findIndex((c) => c.id === id), 1), { ok: true }),
    'comentario/status': ({ id, feito, estado: e }) => { const c = fila.find((x) => x.id === id); if (c) c.feito = feito ?? e === 'feito'; return { ok: true }; },
    'comentario/editar': ({ id, texto }) => { const c = fila.find((x) => x.id === id); if (c) c.texto = texto; return { ok: true }; },
    'comentario/responder': () => ({ ok: true }),
    'agente/fazer': ({ id }) => {
      if (trabalhos.some((t) => t.estado === 'rodando')) return { erro: 'Espera ele terminar o pedido atual.' };
      const c = fila.find((x) => x.id === Number(id));
      if (!c) return { erro: 'Esse pedido não existe mais.' };
      const t = { id: c.id, estado: 'espera', passo: 'Na fila', texto: '', erro: '', arquivos: new Set(), edicoes: 0, seletor: c.seletor, pagina: c.pagina, pedido: c.texto, feitos: [] };
      trabalhos.push(t);
      trabalhar(t);
      return { ok: true };
    },
    'agente/parar': ({ id }) => { const t = achar(id); if (t) t.estado = 'parado'; avisar(); return { ok: true }; },
    'agente/desfazer': ({ id }) => {
      const t = achar(id);
      if (!t) return { erro: 'Não tem o que desfazer.' };
      for (const f of t.feitos.reverse()) f.texto ? (trocarTexto(f.texto, f.antes, 'agente'), registro.delete(f.texto), desenhar()) : devolver(f);
      t.feitos = [];
      t.estado = 'desfeito';
      t.edicoes++;
      avisar();
      return { ok: true };
    },
  };
  const rede = window.fetch.bind(window);
  window.fetch = async (url, op) => {
    const u = new URL(typeof url === 'string' ? url : url.url, location.href);
    if (!u.pathname.startsWith(API)) return rede(url, op);
    const rota = rotas[u.pathname.slice(API.length)];
    if (!rota) return new Response('{"erro":"Isso só dá no teu projeto."}', { status: 404 });
    return new Response(JSON.stringify(rota(op?.body ? JSON.parse(op.body) : {})), { headers: { 'content-type': 'application/json' } });
  };
  window.EventSource = class extends EventTarget {
    constructor() {
      super();
      canais.add(this);
      setTimeout(() => (this.onopen?.(), this.manda('agente', estado())), 0);
    }
    manda(tipo, dados) { this.dispatchEvent(new MessageEvent(tipo, { data: JSON.stringify(dados) })); }
    close() { canais.delete(this); }
  };
  /* Sair de uma demonstração não pede confirmação. */
  const ouvir = window.addEventListener;
  window.addEventListener = function (tipo, ...r) { if (tipo !== 'beforeunload') return ouvir.call(this, tipo, ...r); };

  /* ── o que continua sendo botão e link com o editor ligado ─────────────── */
  let ocupado = false;
  const acoes = {
    async copiar(b) {
      const txt = b.dataset.texto;
      try { await navigator.clipboard.writeText(txt); } catch { return; }
      const r = $('.copiar-diz', b) || b;
      if (r.dataset.antes) return;
      const antes = (r.dataset.antes = r.textContent);
      r.textContent = b.dataset.copiado || 'Copiado';
      setTimeout(() => ((r.textContent = antes), delete r.dataset.antes), 2200);
    },
    /* Usa o painel como uma pessoa usaria: seleciona, escreve e pede. */
    trocar(b) {
      if (ocupado || trabalhos.some((t) => t.estado === 'rodando')) return;
      peca = b.dataset.peca;
      for (const p of document.querySelectorAll('.peca')) p.hidden = !p.classList.contains(peca);
      for (const a of document.querySelectorAll('.abas button')) a.setAttribute('aria-pressed', a === b);
      desenhar();
      if (comEditor()) clicar($('.' + peca));
      else diz();
    },
    async arrumar(b) {
      if (!comEditor()) return sozinho(b);
      const c = $('.' + peca);
      c.scrollIntoView({ block: 'center', behavior: calmo ? 'auto' : 'smooth' });
      if (ocupado || trabalhos.some((t) => t.estado === 'rodando')) return;
      ocupado = true;
      try {
        await espera(calmo ? 100 : 600);
        clicar(c);
        await espera(400);
        const campo = $('.ce-pedir textarea');
        if (!campo) return;
        const pedido = 'Dá uma arrumada nessa peça pra mim';
        for (let i = 1; i <= pedido.length; i++) {
          campo.value = pedido.slice(0, i);
          campo.dispatchEvent(new Event('input', { bubbles: true }));
          if (!calmo) await espera(38);
        }
        await espera(300);
        $('.ce-pedir .ce-acao').click();
      } finally {
        ocupado = false;
      }
    },
  };
  const comEditor = () => document.documentElement.classList.contains('com-editor');
  /* No celular não tem painel: o agente arruma direto, passo a passo, e o botão volta. */
  const pronta = () => [...gravado.values()].some((g) => $(g.seletor)?.closest('.' + peca));
  const diz = () => ($('.pedir').textContent = pronta() ? 'Voltar como tava' : 'Pedir pro agente arrumar');
  async function sozinho(b) {
    if (ocupado) return;
    if (pronta()) {
      for (const [k, g] of [...gravado]) if ($(g.seletor)?.closest('.' + peca)) gravado.delete(k), registro.delete(k);
      pintar();
      desenhar();
      return diz();
    }
    ocupado = b.disabled = true;
    const nomes = { 'background-color': 'Trocando a cor', padding: 'Dando uma respirada', 'font-size': 'Mexendo no texto' };
    for (const [sel, regras] of ARRUMA[peca]) {
      b.textContent = nomes[Object.keys(regras)[0]];
      for (const [p, v] of Object.entries(regras)) gravar(sel, p, v, 'agente');
      await espera(calmo ? 60 : 650);
    }
    ocupado = b.disabled = false;
    diz();
  }
  for (const tipo of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'])
    ouvir.call(window, tipo, (e) => {
      const b = e.target.closest?.('[data-livre]');
      if (!b) return;
      e.stopImmediatePropagation();
      if (tipo === 'click' && b.dataset.acao) acoes[b.dataset.acao](b);
    }, true);

  function clicar(el) {
    const r = el.getBoundingClientRect();
    for (const tipo of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) el.dispatchEvent(new MouseEvent(tipo, { bubbles: true, cancelable: true, clientX: r.left + 20, clientY: r.top + 20 }));
  }

  /* ── ligar o editor ────────────────────────────────────────────────────── */
  desenhar();
  if (!matchMedia('(min-width: 1000px) and (pointer: fine)').matches) {
    $('.mesa').classList.add('solo');
    return;
  }
  document.documentElement.classList.add('com-editor');
  const css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: API + 'editor.css' });
  const js = Object.assign(document.createElement('script'), { src: API + 'editor.js' });
  css.onload = () => document.body.append(js);
  /* O painel abre sozinho no título: a primeira coisa que se vê é o produto funcionando. */
  js.onload = () => setTimeout(() => scrollY < 200 && clicar($('.titulo')), 500);
  document.head.append(css);
  /* Longe da mesa, o resultado e os pinos dela não acompanham a rolagem. */
  ouvir.call(window, 'scroll', () => document.documentElement.classList.toggle('longe', $('.mesa').getBoundingClientRect().bottom < 160), { passive: true });
})();
