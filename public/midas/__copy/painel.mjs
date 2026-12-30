/* O painel de propriedades: os controles de um editor de design, em cima de CSS de verdade.
 *
 * Carregado pela barra em segundo plano. Cada controle lê o valor CALCULADO pelo navegador
 * (o que se vê) e escreve uma prévia; nada vai pro arquivo antes do "Aplicar".
 *
 * DESEMPENHO: o painel é montado uma vez por seleção. Durante o arraste só o campo que
 * mudou é repintado, no máximo uma vez por quadro (ver `gesto` e `atualizar`). */

/* Os textos em inglês chegam junto da barra; ver `tx` no barra.js. */
const TEXTOS = (globalThis.__midas || {}).textos || {};
const tx = (s, ...v) => (TEXTOS[s] ?? s.replace(/\|\|.*$/, '')).replace(/\{(\d)\}/g, (m, i) => (i in v ? v[i] : m));

const px = (v) => parseFloat(v) || 0;
const casas = (n, c = 2) => String(Math.round(n * 10 ** c) / 10 ** c);
const PESOS = { 100: 'Thin', 200: 'Extralight', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'Semibold', 700: 'Bold', 800: 'Extrabold', 900: 'Black' };
const LADOS = ['top', 'right', 'bottom', 'left'];
const NOME_LADO = { top: tx('em cima'), right: tx('à direita'), bottom: tx('embaixo'), left: tx('à esquerda') };
const camel = (p) => p.replace(/-(\w)/g, (_, c) => c.toUpperCase());

/* "120", "120px", "+8", "16*2", "50%": quem digita número em editor de design faz conta. */
export function conta(texto, atual) {
  const t = String(texto).replace(/,/g, '.').replace(/px|%|\s/g, '');
  const rel = t.match(/^([*/])(\d*\.?\d+)$/) || t.match(/^(\+)(\d*\.?\d+)$/);
  const partes = rel ? [String(atual), rel[1], rel[2]] : t.match(/^-?\d*\.?\d+|[-+*/]|\d*\.?\d+/g);
  if (!partes || partes.join('') !== (rel ? atual + t : t)) return NaN;
  let v = parseFloat(partes[0]);
  for (let i = 1; i < partes.length; i += 2) {
    const n = parseFloat(partes[i + 1]);
    v = { '+': v + n, '-': v - n, '*': v * n, '/': v / n }[partes[i]];
  }
  return Number.isFinite(v) ? v : NaN;
}

/* ── tokens de medida ────────────────────────────────────────────────────
   O nome diz pra que o token serve; o navegador diz quanto ele vale (rem, clamp, calc, var de
   var). A ordem importa: "letter-spacing" não é espaço. */
const TIPOS = [
  ['entreletra', /(^|-)(tracking|letter-spacing|entreletra)(-|\d|$)/],
  ['entrelinha', /(^|-)(leading|line-height|entrelinha)(-|\d|$)/],
  ['sombra', /(^|-)(shadow|sombra|elevation|elevacao)(-|\d|$)/],
  ['raio', /(^|-)(radius|radii|rounded|raio|cantos?|corner)(-|\d|$)/],
  ['tamanho', /(^|-)(font-size|fs|tamanho)(-|\d|$)|^(text|type|display|heading|body|title|titulo|corpo|h[1-6])(-|\d|$)/],
  ['espaco', /(^|-)(spacing|space|gap|gutter|pad|padding|margin|margem|espaco|respiro|section|secao)(-|\d|$)/],
];
export const tipoDoToken = (nome) => (/^(tw|ce)-|--/.test(nome) ? null : (TIPOS.find(([, re]) => re.test(nome)) || [null])[0]);
/* "space-4" → "4", "text-lg" → "lg"; "section" e "h2" ficam como estão. */
export const rotuloDoToken = (nome) =>
  nome.replace(/^(.*-)?(font-size|letter-spacing|line-height|text|type|spacing|space|gap|radius|rounded|raio|tracking|leading|espaco|tamanho|shadow|sombra|fs)-(?=.)/, '') || nome;
const TITULO = { espaco: tx('Espaços do projeto'), tamanho: tx('Tamanhos do projeto'), raio: tx('Cantos do projeto'), entrelinha: tx('Alturas de linha do projeto'), entreletra: tx('Espaços entre letras do projeto') };
/* No Tailwind o espaço é um passo só (`--spacing`), multiplicado. */
const PASSOS = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 20, 24, 28, 32, 40, 48, 64, 80, 96];
const ehToken = (v) => /^(var|calc)\(/.test(v);

export function criarPainel(api) {
  const { ICONES, pendentes, pilha, mudar, pintar, cor, realce } = api;
  let campos = []; // { props, mostra, no }
  let el = null;
  let cs = null;

  const no = (tag, classe, texto) => {
    const n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto) n.textContent = texto;
    return n;
  };
  /* Os tokens que a página declara em :root, além dos que a config lista. */
  function daPagina() {
    const nomes = new Set();
    const ler = (regras) => {
      for (const x of regras) {
        if (x.selectorText && /(^|,)\s*(:root|html|:host)\s*(,|$)/.test(x.selectorText)) for (const p of x.style) p.startsWith('--') && nomes.add(p.slice(2));
        else if (x.cssRules && !x.selectorText && !x.media) ler(x.cssRules);
      }
    };
    for (const f of document.styleSheets) {
      if (/\/__copy\//.test(f.href || '')) continue;
      try {
        ler(f.cssRules);
      } catch {
        /* folha de outro endereço: o navegador não deixa ler */
      }
    }
    return nomes;
  }
  let guardados = { de: '' };
  /* { nome, rotulo, valor: 'var(--x)', n } por tipo, com `n` na unidade do campo. */
  function tokensDe(tipo) {
    if (!el) return [];
    const letra = px(getComputedStyle(el).fontSize);
    const de = [innerWidth, api.tokens().length, document.styleSheets.length, letra].join('|');
    if (guardados.de !== de || Date.now() - guardados.quando > 4000) {
      const nomes = new Set(api.tokens().map((k) => k.nome));
      if (api.daPagina()) for (const n of daPagina()) nomes.add(n);
      const raiz = getComputedStyle(document.documentElement);
      const lista = [];
      for (const nome of nomes) {
        const t = tipoDoToken(nome);
        const cru = t && raiz.getPropertyValue('--' + nome).trim();
        if (!cru || /^[\d.]+%$/.test(cru)) continue;
        if (nome === 'spacing') for (const x of PASSOS) lista.push({ tipo: t, nome: String(x), rotulo: String(x), valor: `calc(var(--spacing) * ${x})`, cru: '1' });
        else lista.push({ tipo: t, nome, rotulo: rotuloDoToken(nome), valor: `var(--${nome})`, cru });
      }
      /* Uma régua invisível por token, lidas todas de uma vez: um cálculo de layout só. */
      const banca = no('div', 'ce-banca');
      banca.style.fontSize = letra + 'px';
      for (const k of lista) {
        k.regua = no('i');
        k.regua.style[k.tipo === 'sombra' ? 'boxShadow' : 'marginLeft'] = k.valor;
        banca.append(k.regua);
      }
      document.body.append(banca);
      for (const k of lista) {
        const c = getComputedStyle(k.regua);
        const solto = /^-?[\d.]+$/.test(k.cru) && k.cru !== '0';
        const v = px(c.marginLeft);
        if (k.tipo === 'sombra') k.n = c.boxShadow === 'none' ? NaN : c.boxShadow;
        else if (k.tipo === 'entrelinha') k.n = solto ? +k.cru : v / letra || NaN;
        else if (solto && !k.valor.startsWith('calc')) k.n = NaN;
        else if (!v && !/^[-+]?0/.test(k.cru)) k.n = NaN;
        else k.n = k.tipo === 'entreletra' ? (v / letra) * 100 : v;
        delete k.regua;
      }
      banca.remove();
      guardados = { de, quando: Date.now(), lista: lista.filter((k) => k.n === k.n).sort((a, b) => a.n - b.n) };
    }
    return guardados.lista.filter((k) => k.tipo === tipo);
  }
  const quantoVale = (v) => (guardados.lista || []).find((k) => k.valor === v)?.n || 0;

  const chaveDe = (prop) => 'estilo:' + api.seletor(el) + ':' + prop;

  /* ── gesto: prévia contínua, uma pintura por quadro, um passo de desfazer ── */
  function gesto(props) {
    const alvo = el;
    const itens = props.map((p) => ({ chave: chaveDe(p), anterior: pendentes.get(chaveDe(p)) }));
    const velha = pendentes.get(chaveDe('font-size'));
    const base = px(cs.fontSize) / ((velha && velha.escala) || 1);
    let mexeu = false;
    let quadro = 0;
    let fila = null;
    const pinta = () => {
      quadro = 0;
      if (!fila) return;
      for (const [p, v] of fila) pendentes.set('estilo:' + api.seletor(alvo) + ':' + p, mudar(alvo, p, v, p === 'font-size' ? { escala: (ehToken(v) ? quantoVale(v) : px(v)) / base } : undefined));
      fila = null;
      pintar();
      atualizar();
    };
    return {
      vai(pares) {
        mexeu = true;
        fila = pares;
        if (!quadro) quadro = requestAnimationFrame(pinta);
      },
      fim() {
        cancelAnimationFrame(quadro);
        pinta();
        if (!mexeu) return;
        pilha.push({ tipo: 'visual', itens });
        pintar();
        api.mudou(alvo);
      },
    };
  }
  const deUmaVez = (pares) => {
    const g = gesto(pares.map(([p]) => p));
    g.vai(pares);
    g.fim();
  };
  function limparProps(props) {
    const itens = props.map((p) => ({ chave: chaveDe(p), anterior: pendentes.get(chaveDe(p)) })).filter((i) => i.anterior);
    if (!itens.length) return;
    pilha.push({ tipo: 'visual', itens });
    for (const i of itens) pendentes.delete(i.chave);
    pintar();
    api.mudou(el);
    atualizar();
  }

  /* ── atualizar: o painel é o espelho do elemento, mude quem mudar ───────── */
  function registrar(n, props, mostra) {
    campos.push({ no: n, props, mostra, valor: undefined });
    n.dataset.prop = n.dataset.prop || props[0];
    return n;
  }
  function atualizar({ pulsa = false } = {}) {
    if (!el || !el.isConnected) return;
    for (const c of campos) {
      const v = c.mostra(cs);
      const mudado = c.props.some((p) => pendentes.has(chaveDe(p))) ? '1' : '';
      if (c.no.dataset.mudou !== mudado) c.no.dataset.mudou = mudado;
      if (pulsa && c.valor !== undefined && v !== c.valor) {
        c.no.dataset.pulsa = '0';
        void c.no.offsetWidth;
        c.no.dataset.pulsa = '1';
      }
      c.valor = v;
    }
  }

  /* ── campo de número ─────────────────────────────────────────────────────
     Arrasta o nome (ou o próprio número, quando não tem nome), setas, conta digitada,
     duplo clique no nome volta ao original. */
  function numero({ props, nome, dica, le, para, min = 0, max = 4000, passo = 1, un = '', icone, token, cru = le }) {
    const rot = no('label', 'ce-num');
    const i = no('input');
    i.type = 'text';
    i.inputMode = 'decimal';
    i.spellcheck = false;
    i.setAttribute('aria-label', dica || nome);
    rot.title = dica || nome;
    if (nome || icone) {
      const s = no('span', icone ? 'ce-num-icone' : '', icone ? '' : nome);
      if (icone) s.innerHTML = ICONES[icone];
      rot.append(s);
    }
    rot.append(i);
    const pega = rot.querySelector('span') || i;
    const casasDe = passo >= 1 ? 0 : passo >= 0.1 ? 1 : 2;
    const mostra = () => {
      const v = le(cs, el);
      const t = v === null ? '' : casas(v, casasDe) + un;
      if (document.activeElement !== i && i.value !== t) i.value = t;
      if (token) marcar();
      return t;
    };
    const prende = (n) => Math.min(max, Math.max(min, n));
    const pares = (n, e) => para(prende(n), e || {});
    /* ── o token deste campo: o nome na etiqueta, e a lista ao lado quando ele tem foco ── */
    let etiqueta = null;
    const situacao = () => {
      const lista = tokensDe(token);
      const n = cru(cs, el);
      if (!lista.length || n === null) return { lista };
      const p = pendentes.get(chaveDe(props[0]));
      const folga = passo < 1 ? passo / 5 : 0.3;
      const certo = (p && lista.find((k) => k.valor === p.valor)) || lista.find((k) => Math.abs(k.n - n) <= folga);
      if (certo || lista.length < 2 || n <= 0) return { lista, certo };
      return { lista, perto: lista.reduce((a, b) => (Math.abs(b.n - n) < Math.abs(a.n - n) ? b : a)) };
    };
    const valeQuanto = (k) => casas(k.n, casasDe) + (un || (token === 'entrelinha' ? '' : 'px'));
    function marcar() {
      const s = situacao();
      const jeito = !s.lista.length ? '' : s.certo ? 'certo' : s.perto ? 'fora' : 'livre';
      if (rot.dataset.token !== jeito) rot.dataset.token = jeito;
      const base = dica || nome;
      const aviso = s.certo ? `${base}: ${s.certo.nome}` : s.perto ? tx('{0}: fora do sistema. O mais perto é {1} ({2})', base, s.perto.nome, valeQuanto(s.perto)) : base;
      if (rot.title !== aviso) rot.title = aviso;
      /* As setas mudam o número com a lista aberta: ela acompanha. */
      const marca = (s.certo || s.perto || {}).valor + jeito;
      if (document.activeElement === i && popCor.dataset.aberto === '1' && popCor.dataset.de === 'token' && popCor.dataset.marca !== marca) abrirTokens();
      if (!etiqueta) return;
      const t = s.certo ? s.certo.rotulo : s.perto ? '≈ ' + s.perto.rotulo : '';
      if (etiqueta.textContent !== t) etiqueta.textContent = t;
    }
    function usar(k) {
      deUmaVez(pares(0).map(([p]) => [p, k.valor]));
      i.value = mostra();
      fecharCor();
      i.blur();
    }
    function abrirTokens() {
      const s = situacao();
      if (!s.lista.length) return;
      popCor.dataset.de = 'token';
      popCor.dataset.marca = (s.certo || s.perto || {}).valor + (s.certo ? 'certo' : s.perto ? 'fora' : 'livre');
      popCor.setAttribute('aria-label', TITULO[token]);
      const l = no('div', 'ce-toks');
      for (const k of s.lista) {
        const b = no('button');
        b.type = 'button';
        b.setAttribute('aria-pressed', String(k === s.certo));
        if (k === s.perto) b.dataset.perto = '1';
        b.append(no('span', '', k.nome), no('i', '', k === s.perto ? tx('mais perto') : ''), no('b', '', valeQuanto(k)));
        /* O foco fica no número: clicar na lista não pode valer como sair do campo. */
        b.onpointerdown = (e) => e.preventDefault();
        b.onclick = () => usar(k);
        l.append(b);
      }
      popCor.replaceChildren(no('b', '', TITULO[token]), l);
      porAoLado(rot);
      const alvo = l.querySelector('[aria-pressed="true"], [data-perto]');
      if (alvo) l.scrollTop = alvo.offsetTop - l.clientHeight / 2;
    }
    if (token) {
      if (rot.firstChild !== i) {
        etiqueta = no('em', 'ce-tok');
        rot.append(etiqueta);
      }
      i.addEventListener('focus', abrirTokens);
      i.addEventListener('blur', () => popCor.dataset.de === 'token' && fecharCor());
    }
    let g = null;
    let x0 = 0;
    let v0 = 0;
    let andou = false;
    pega.addEventListener('pointerdown', (e) => {
      if (e.button || (pega === i && document.activeElement === i)) return;
      e.preventDefault();
      andou = false;
      pega.setPointerCapture(e.pointerId);
      const todas = pares(le(cs, el) || 0, { altKey: true, shiftKey: true }).map(([p]) => p);
      g = gesto([...new Set([...props, ...todas])]);
      x0 = e.clientX;
      v0 = le(cs, el) || 0;
    });
    pega.addEventListener('pointermove', (e) => {
      if (!g) return;
      const d = e.clientX - x0;
      if (!andou && Math.abs(d) < 3) return;
      andou = true;
      g.vai(pares(v0 + Math.round(d / (passo < 1 ? 4 : 2)) * passo * (e.shiftKey && !e.altKey ? 10 : 1), e));
    });
    const solta = () => {
      if (g && andou) g.fim();
      else if (g && pega === i) (i.focus(), i.select());
      g = null;
    };
    pega.addEventListener('pointerup', solta);
    pega.addEventListener('pointercancel', solta);
    pega.addEventListener('click', (e) => andou && e.preventDefault());
    pega.addEventListener('dblclick', () => limparProps(props));
    const grava = (n) => {
      if (Number.isFinite(n) && Math.abs(prende(n) - (le(cs, el) ?? Infinity)) > passo / 100) deUmaVez(pares(n));
    };
    i.addEventListener('focus', () => i.select());
    i.addEventListener('change', () => {
      const escrito = i.value.trim().toLowerCase();
      if (escrito === casas(le(cs, el) || 0, casasDe) + un) return;
      const k = token && /[a-z]/.test(escrito.replace(/px$/, '')) && tokensDe(token).find((x) => [x.nome, x.rotulo, '--' + x.nome].includes(escrito));
      if (k) return usar(k);
      grava(conta(i.value, le(cs, el) || 0));
      i.value = casas(le(cs, el) || 0, casasDe) + un;
    });
    i.addEventListener('keydown', (e) => {
      const d = { ArrowUp: 1, ArrowDown: -1 }[e.key];
      if (d) {
        e.preventDefault();
        grava((le(cs, el) || 0) + d * passo * (e.shiftKey ? 10 : 1));
        i.value = casas(le(cs, el) || 0, casasDe) + un;
        i.select();
      } else if (e.key === 'Enter') i.blur();
      else if (e.key === 'Escape') {
        i.value = casas(le(cs, el) || 0, casasDe) + un;
        i.blur();
      }
    });
    return registrar(rot, props, mostra);
  }
  const emPx = (prop, extra = {}) =>
    numero({ props: [prop], le: (c) => px(c[camel(prop)]), para: (n) => [[prop, Math.round(n) + 'px']], ...extra });

  /* ── botões de escolha ───────────────────────────────────────────────── */
  function escolha({ props, nome, opcoes, atual, escolher, livre }) {
    const linha = no('div', 'ce-seg');
    linha.setAttribute('role', 'group');
    linha.setAttribute('aria-label', nome);
    const bts = opcoes.map(([valor, dica, monta]) => {
      const b = no('button');
      b.type = 'button';
      b.title = dica;
      b.setAttribute('aria-label', dica);
      if (ICONES[monta]) b.innerHTML = ICONES[monta];
      else if (typeof monta === 'function') monta(b);
      else b.textContent = monta;
      b.onclick = () => {
        const ligado = b.getAttribute('aria-pressed') === 'true';
        if (ligado && livre === undefined) return;
        deUmaVez(escolher(ligado ? livre : valor));
        api.remontar();
      };
      linha.append(b);
      return [valor, b];
    });
    return registrar(linha, props, (c) => {
      const v = atual(c, el);
      for (const [x, b] of bts) b.setAttribute('aria-pressed', String(x === v));
      return String(v);
    });
  }
  function lista({ props, nome, opcoes, atual, escolher }) {
    const s = no('select');
    s.setAttribute('aria-label', nome);
    s.title = nome;
    for (const [v, r] of opcoes) s.append(new Option(r, v));
    s.onchange = () => {
      deUmaVez(escolher(s.value));
      api.remontar();
    };
    return registrar(s, props, (c) => {
      const v = String(atual(c, el));
      if (s.value !== v) s.value = v;
      return v;
    });
  }

  /* ── cor: amostra, nome, e um seletor que abre ao lado ───────────────── */
  const popCor = no('div', 'ce-popcor');
  popCor.setAttribute('role', 'dialog');
  popCor.setAttribute('aria-label', tx('cor'));
  document.body.append(popCor);
  const fecharCor = () => {
    if (popCor.dataset.aberto !== '1') return;
    popCor.dataset.aberto = '0';
    popCor.replaceChildren();
  };
  document.addEventListener('pointerdown', (e) => !e.target.closest('.ce-popcor, .ce-campo-cor, .ce-num') && fecharCor(), true);
  /* Na window, antes de todo mundo: Esc fecha só o seletor, e a seleção fica. */
  addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' || popCor.dataset.aberto !== '1') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      fecharCor();
    },
    true
  );
  const paleta = () => api.tokens().filter((k) => /^#[0-9a-f]{3,8}$/i.test(k.valor) || /^(rgb|hsl|oklch|oklab|lab|lch|color)\(/i.test(k.valor));
  const nomeDaCor = (h) => {
    const t = paleta().find((k) => cor(k.valor) === h);
    return t ? t.nome.replace(/^color-/, '') : null;
  };
  function porAoLado(bt) {
    popCor.dataset.aberto = '1';
    const r = bt.getBoundingClientRect();
    const painel = api.caixa.getBoundingClientRect();
    const w = popCor.offsetWidth;
    const esq = painel.left - w - 8 > 8 ? painel.left - w - 8 : Math.min(painel.right + 8, innerWidth - w - 8);
    popCor.style.left = Math.max(8, esq) + 'px';
    popCor.style.top = Math.max(8, Math.min(r.top - 8, innerHeight - popCor.offsetHeight - 8)) + 'px';
  }
  async function abrirCor(bt, { prop, valor, poe }) {
    if (popCor.dataset.aberto === '1' && popCor.dataset.de === prop) return fecharCor();
    popCor.dataset.de = prop;
    popCor.setAttribute('aria-label', tx('cor'));
    popCor.replaceChildren();
    const toks = paleta();
    if (toks.length) {
      const g = no('div', 'ce-popcor-tokens');
      for (const k of toks) {
        const b = no('button', 'ce-cor');
        b.type = 'button';
        b.title = k.nome.replace(/^color-/, '');
        b.setAttribute('aria-label', b.title);
        b.setAttribute('aria-pressed', String(cor(k.valor) === valor()));
        b.style.background = `var(--${k.nome}, ${k.valor})`;
        b.onclick = () => {
          deUmaVez(poe(`var(--${k.nome})`));
          for (const x of g.children) x.setAttribute('aria-pressed', String(x === b));
          roda.color = valor();
          campo.value = valor();
        };
        g.append(b);
      }
      popCor.append(no('b', '', tx('Do projeto')), g, no('b', '', tx('Livre')));
    }
    const roda = document.createElement('hex-alpha-color-picker');
    const base = no('div', 'ce-popcor-base');
    const campo = no('input');
    campo.setAttribute('aria-label', tx('cor em hexadecimal'));
    campo.spellcheck = false;
    campo.value = valor();
    let g = null;
    const vai = (h) => {
      g = g || gesto(poe('#000000').map(([p]) => p));
      g.vai(poe(h));
      if (document.activeElement !== campo) campo.value = h;
    };
    const fecha = () => {
      if (g) g.fim();
      g = null;
    };
    roda.color = valor();
    /* O componente avisa a cor nova a cada passo; o desfazer só quer o fim do gesto. */
    let mexendo = false;
    roda.addEventListener('pointerdown', () => (mexendo = true), true);
    roda.addEventListener('keydown', () => (mexendo = true), true);
    roda.addEventListener('color-changed', (e) => mexendo && vai(e.detail.value));
    for (const n of ['pointerup', 'touchend', 'keyup']) popCor.addEventListener(n, () => ((mexendo = false), fecha()));
    popCor.onpointerleave = (e) => !e.buttons && fecha();
    campo.onchange = () => {
      const h = campo.value.trim().replace(/^#?([0-9a-f]{3})$/i, (_, x) => [...x].map((c) => c + c).join('')).replace(/^#?/, '#').toLowerCase();
      if (!/^#[0-9a-f]{6}([0-9a-f]{2})?$/.test(h)) return void (campo.value = valor());
      vai(h);
      fecha();
      roda.color = h;
    };
    campo.onkeydown = (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') campo.blur();
    };
    base.append(campo);
    if (window.EyeDropper) {
      const gota = no('button', 'ce-bt');
      gota.type = 'button';
      gota.innerHTML = ICONES.gota;
      gota.title = tx('Pegar uma cor da tela');
      gota.setAttribute('aria-label', gota.title);
      gota.onclick = () =>
        new EyeDropper().open().then((r) => {
          vai(r.sRGBHex);
          fecha();
          roda.color = r.sRGBHex;
        }, () => {});
      base.append(gota);
    }
    popCor.append(roda, base);
    porAoLado(bt);
    await import('/midas/__copy/cor/hex-alpha-color-picker.js');
    porAoLado(bt);
  }
  function campoCor({ prop, dica, le, poe, props = [prop] }) {
    const l = no('div', 'ce-campo-cor');
    const b = no('button');
    b.type = 'button';
    b.innerHTML = '<i></i><span></span>';
    b.title = dica;
    b.setAttribute('aria-label', dica);
    const valor = () => cor(le(cs));
    b.onclick = () => abrirCor(b, { prop, valor, poe: poe || ((v) => [[prop, v]]) });
    l.append(b);
    return registrar(l, props, () => {
      const h = valor();
      b.firstChild.style.setProperty('--ce-amostra', h);
      const n = nomeDaCor(h) || (h.length === 9 && h.endsWith('00') ? tx('Sem cor') : h.length === 9 ? `${h.slice(0, 7)} ${Math.round((parseInt(h.slice(7), 16) / 255) * 100)}%` : h);
      if (b.lastChild.textContent !== n) b.lastChild.textContent = n;
      return h;
    });
  }

  /* ── montagem ────────────────────────────────────────────────────────── */
  function secao(titulo, filhos, acao) {
    const d = no('section');
    const h = no('header', 'ce-sec');
    h.append(no('h3', '', titulo));
    if (acao) h.append(acao);
    d.append(h, ...filhos.filter(Boolean));
    return d;
  }
  const grade = (...f) => {
    const d = no('div', 'ce-grade');
    d.append(...f.filter(Boolean));
    return d;
  };
  const botaoMini = (icone, dica, fn) => {
    const b = no('button', 'ce-bt');
    b.type = 'button';
    b.innerHTML = ICONES[icone];
    b.title = dica;
    b.setAttribute('aria-label', dica);
    b.onclick = fn;
    return b;
  };

  /* Largura e altura: o número, e de onde ele vem. */
  function tamanho(prop, nome) {
    const ler = () => {
      const v = el.computedStyleMap ? String(el.computedStyleMap().get(prop)) : 'auto';
      return v === 'fit-content' || v === 'max-content' ? 'fit-content' : v === '100%' ? '100%' : v === 'auto' ? 'auto' : 'fixo';
    };
    const medida = () => el.getBoundingClientRect()[prop];
    return [
      numero({ props: [prop], nome: nome[0], dica: nome, le: medida, min: 1, para: (n) => [[prop, Math.round(n) + 'px'], ...(prop === 'width' && cs.maxWidth !== 'none' && px(cs.maxWidth) < n ? [['max-width', Math.round(n) + 'px']] : [])] }),
      lista({
        props: [prop], nome: tx('{0}: de onde vem', nome),
        opcoes: [['auto', tx('Automática')], ['fit-content', tx('Do conteúdo')], ['100%', tx('Preenche')], ['fixo', tx('Fixa')]],
        atual: ler,
        escolher: (v) => [[prop, v === 'fixo' ? Math.round(medida()) + 'px' : v]],
      }),
    ];
  }

  /* A caixa de espaço: por fora a margem, por dentro o respiro. É o desenho do que se vê. */
  function caixaEspaco() {
    const d = no('div', 'ce-caixa-esp');
    const dentro = no('div', 'ce-caixa-dentro');
    const lado = (tipo, l) => {
      const prop = `${tipo}-${l}`;
      const oposto = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }[l];
      const n = numero({
        props: [prop],
        dica: tx('{0}, {1}. Alt muda os dois lados, Alt+Shift os quatro', tipo === 'margin' ? tx('Espaço por fora') : tx('Respiro por dentro'), NOME_LADO[l]),
        min: tipo === 'margin' ? -400 : 0, max: 600, token: 'espaco',
        /* Centralizado (`auto`) não tem número pra comparar com o sistema. */
        cru: (c, e) => (tipo === 'margin' && e.computedStyleMap && String(e.computedStyleMap().get(prop)) === 'auto' ? null : px(c[camel(prop)])),
        le: (c) => px(c[camel(prop)]),
        para: (v, e) => (e.altKey ? (e.shiftKey ? LADOS : [l, oposto]) : [l]).map((x) => [`${tipo}-${x}`, Math.round(v) + 'px']),
      });
      n.classList.add('ce-lado');
      n.dataset.lado = l;
      n.addEventListener('pointerenter', () => realce(el, tipo));
      n.addEventListener('pointerleave', () => realce(null));
      return n;
    };
    d.append(no('small', '', tx('Fora')), ...LADOS.map((l) => lado('margin', l)), dentro);
    dentro.append(no('small', '', tx('Dentro')), ...LADOS.map((l) => lado('padding', l)), no('em'));
    return d;
  }

  function secaoOrganizacao() {
    const flex = /flex/.test(cs.display);
    const jeito = (c) => (/flex/.test(c.display) ? (c.flexDirection.startsWith('column') ? 'coluna' : 'linha') : /grid/.test(c.display) ? 'grade' : 'livre');
    const itens = [
      escolha({
        props: ['display', 'flex-direction'], nome: tx('Como os itens se organizam'),
        opcoes: [['livre', tx('Livre||itens'), 'livre'], ['linha', tx('Lado a lado'), 'linha'], ['coluna', tx('Um embaixo do outro'), 'coluna'], ...(jeito(cs) === 'grade' ? [['grade', tx('Grade'), 'grade']] : [])],
        atual: jeito,
        escolher: (v) => (v === 'livre' ? [['display', 'block']] : v === 'grade' ? [['display', 'grid']] : [['display', 'flex'], ['flex-direction', v === 'linha' ? 'row' : 'column']]),
      }),
    ];
    if (flex) {
      const col = cs.flexDirection.startsWith('column');
      const POS = ['flex-start', 'center', 'flex-end'];
      const norma = (v) => ({ normal: 'flex-start', start: 'flex-start', end: 'flex-end', left: 'flex-start', right: 'flex-end', stretch: 'flex-start' })[v] || v;
      const mat = no('div', 'ce-matriz');
      mat.setAttribute('role', 'group');
      mat.setAttribute('aria-label', tx('Alinhar os itens'));
      const pontos = [];
      for (let y = 0; y < 3; y++)
        for (let x = 0; x < 3; x++) {
          const b = no('button');
          b.type = 'button';
          b.title = `${[tx('Em cima'), tx('No meio'), tx('Embaixo')][y]}, ${[tx('à esquerda'), tx('no centro'), tx('à direita')][x]}`;
          b.setAttribute('aria-label', b.title);
          const [j, a] = col ? [POS[y], POS[x]] : [POS[x], POS[y]];
          b.onclick = () => deUmaVez([['justify-content', cs.justifyContent === 'space-between' ? 'space-between' : j], ['align-items', a]]);
          pontos.push([b, j, a]);
          mat.append(b);
        }
      registrar(mat, ['justify-content', 'align-items'], (c) => {
        const j = norma(c.justifyContent);
        const a = norma(c.alignItems);
        for (const [b, bj, ba] of pontos) b.setAttribute('aria-pressed', String((j === 'space-between' || bj === j) && ba === a));
        return j + a;
      });
      const lado = no('div', 'ce-pilha');
      lado.append(
        emPx('gap', { nome: tx('Entre'), dica: tx('Espaço entre os itens'), le: (c) => px(col ? c.rowGap : c.columnGap), max: 400, token: 'espaco' }),
        escolha({ props: ['justify-content'], nome: tx('Distribuir'), livre: 'flex-start', opcoes: [['space-between', tx('Espalhar de ponta a ponta'), 'espalhar']], atual: (c) => c.justifyContent, escolher: (v) => [['justify-content', v]] })
      );
      if (!col) lado.lastChild.append(...escolha({ props: ['flex-wrap'], nome: tx('Quebra'), livre: 'nowrap', opcoes: [['wrap', tx('Quebrar linha quando não cabe'), 'quebrar']], atual: (c) => c.flexWrap, escolher: (v) => [['flex-wrap', v]] }).children);
      const l = no('div', 'ce-organiza');
      l.append(mat, lado);
      itens.push(l);
    } else if (/grid/.test(cs.display)) itens.push(grade(emPx('gap', { nome: tx('Entre'), dica: tx('Espaço entre os itens'), le: (c) => px(c.columnGap), max: 400, token: 'espaco' })));
    return secao(tx('Itens'), itens);
  }

  function secaoTexto(inline) {
    const fontes = api.tokens().filter((k) => /^font-/.test(k.nome) && /[a-z]/i.test(k.valor) && !/^[\d.]/.test(k.valor));
    const limpa = (f) => (f || '').split(',')[0].replace(/['"]/g, '').trim();
    const raiz = getComputedStyle(document.documentElement);
    const familias = fontes.map((k) => [`var(--${k.nome})`, limpa(raiz.getPropertyValue('--' + k.nome)) || k.nome.replace(/^font-/, '')]);
    const atualF = limpa(cs.fontFamily);
    const p0 = cs.fontWeight;
    return secao(tx('Texto'), [
      familias.length > 0 &&
        lista({
          props: ['font-family'], nome: tx('Fonte'),
          opcoes: [...(familias.some(([, n]) => n === atualF) ? [] : [['', atualF]]), ...familias],
          atual: (c) => (familias.find(([, n]) => n === limpa(c.fontFamily)) || [''])[0],
          escolher: (v) => (v ? [['font-family', v]] : []),
        }),
      grade(
        lista({ props: ['font-weight'], nome: tx('Peso'), opcoes: Object.entries({ ...PESOS, [p0]: PESOS[p0] || p0 }), atual: (c) => (c.fontWeight % 100 ? Math.round(c.fontWeight / 100) * 100 : c.fontWeight), escolher: (v) => [['font-weight', v]] }),
        emPx('font-size', { icone: 'tamanho', dica: tx('Tamanho'), min: 6, max: 400, token: 'tamanho' }),
        numero({ props: ['line-height'], icone: 'linhas', dica: tx('Altura da linha'), token: 'entrelinha', min: 0.7, max: 3, passo: 0.05, le: (c) => (c.lineHeight === 'normal' ? 1.2 : px(c.lineHeight) / px(c.fontSize)), para: (n) => [['line-height', casas(n)]] }),
        numero({ props: ['letter-spacing'], icone: 'letras', dica: tx('Espaço entre letras'), token: 'entreletra', un: '%', min: -20, max: 50, passo: 0.5, le: (c) => (px(c.letterSpacing) / px(c.fontSize)) * 100, para: (n) => [['letter-spacing', casas(n / 100, 3).replace(/^(-?)0\./, '$1.') + (n ? 'em' : '')]] })
      ),
      grade(
        !inline &&
          escolha({ props: ['text-align'], nome: tx('Alinhamento'), opcoes: [['left', tx('À esquerda'), 'esquerda'], ['center', tx('No centro'), 'centro'], ['right', tx('À direita'), 'direita']], atual: (c) => ({ start: 'left', end: 'right' })[c.textAlign] || c.textAlign, escolher: (v) => [['text-align', v]] }),
        escolha({ props: ['text-transform'], nome: tx('Maiúsculas'), livre: 'none', opcoes: [['uppercase', tx('Tudo em maiúscula'), 'AA'], ['capitalize', tx('Primeira letra maiúscula'), 'Aa'], ['lowercase', tx('Tudo em minúscula'), 'aa']], atual: (c) => c.textTransform, escolher: (v) => [['text-transform', v]] })
      ),
    ]);
  }

  function secaoCantos() {
    const CANTOS = ['top-left', 'top-right', 'bottom-right', 'bottom-left'];
    const p = (c) => `border-${c}-radius`;
    const iguais = CANTOS.every((c) => cs[camel(p(c))] === cs.borderTopLeftRadius);
    const NOMES = { 'top-left': tx('em cima, à esquerda'), 'top-right': tx('em cima, à direita'), 'bottom-right': tx('embaixo, à direita'), 'bottom-left': tx('embaixo, à esquerda') };
    const teto = () => Math.round(Math.min(el.offsetWidth, el.offsetHeight) / 2) || 999;
    /* "999px" é pílula: na tela vale metade da altura, e é isso que o número diz. */
    const le = (c) => (s) => Math.min(px(s[camel(p(c))]), teto());
    /* Pílula não está fora do sistema: só compara com token que também é pílula. */
    const cru = (c) => (s) => (px(s[camel(p(c))]) >= teto() ? (tokensDe('raio').some((k) => k.n >= teto()) ? tokensDe('raio').find((k) => k.n >= teto()).n : null) : px(s[camel(p(c))]));
    if (iguais && !abertos.has('cantos')) return [numero({ props: CANTOS.map(p), icone: 'cantos', dica: tx('Cantos'), max: 999, token: 'raio', cru: cru('top-left'), le: le('top-left'), para: (n) => CANTOS.map((c) => [p(c), Math.round(n) + 'px']) })];
    return CANTOS.map((c) => numero({ props: [p(c)], icone: 'canto-' + c, dica: tx('Canto {0}', NOMES[c]), max: 999, token: 'raio', cru: cru(c), le: le(c), para: (n) => [[p(c), Math.round(n) + 'px']] }));
  }

  /* box-shadow calculado: "rgba(0, 0, 0, 0.2) 0px 8px 24px 0px". Mais de uma: a primeira. */
  function sombra(c) {
    const m = c.boxShadow.match(/^((?:\w+\([^)]*\)|#\w+))\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+(-?[\d.]+)px/);
    return m ? { cor: m[1], x: +m[2], y: +m[3], b: +m[4], e: +m[5] } : null;
  }
  function secaoSombra() {
    const s0 = sombra(cs);
    const escreve = (n) => {
      const s = { ...(sombra(cs) || { cor: '#00000033', x: 0, y: 0, b: 0, e: 0 }), ...n };
      const c = /^var\(/.test(s.cor) ? s.cor : cor(s.cor);
      return [['box-shadow', `${s.x}px ${s.y}px ${s.b}px ${s.e}px ${c}`]];
    };
    const toks = tokensDe('sombra');
    const doProjeto =
      toks.length > 0 &&
      lista({
        props: ['box-shadow'], nome: tx('Sombra do projeto'),
        opcoes: [['', s0 ? tx('Fora do sistema') : tx('Sem sombra')], ...toks.map((k) => [k.valor, k.nome])],
        atual: (c) => (toks.find((k) => k.n === c.boxShadow) || { valor: '' }).valor,
        escolher: (v) => [['box-shadow', v || 'none']],
      });
    if (!s0) return secao(tx('Sombra'), [doProjeto], botaoMini('mais', tx('Pôr sombra'), () => (deUmaVez([['box-shadow', '0px 8px 24px 0px #00000033']]), api.remontar())));
    const f = (k, nome, dica, min) => numero({ props: ['box-shadow'], nome, dica, min, max: 200, le: (c) => (sombra(c) || {})[k] ?? 0, para: (n) => escreve({ [k]: Math.round(n) }) });
    return secao(
      tx('Sombra'),
      [doProjeto, grade(f('x', 'X', tx('Desloca pro lado'), -200), f('y', 'Y', tx('Desloca pra baixo'), -200), f('b', tx('Desfoque'), tx('Desfoque'), 0), f('e', tx('Expande'), tx('Expande'), -200)), campoCor({ prop: 'box-shadow', dica: tx('Cor da sombra'), le: (c) => (sombra(c) || {}).cor || 'transparent', poe: (v) => escreve({ cor: v }) })],
      botaoMini('menos', tx('Tirar a sombra'), () => (deUmaVez([['box-shadow', 'none']]), api.remontar()))
    );
  }

  function secaoBorda() {
    const tem = px(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none';
    if (!tem)
      return secao(tx('Borda'), [], botaoMini('mais', tx('Pôr borda'), () => (deUmaVez([['border-width', '1px'], ['border-style', 'solid'], ['border-color', 'currentcolor']]), api.remontar())));
    return secao(
      tx('Borda'),
      [
        campoCor({ prop: 'border-color', dica: tx('Cor da borda'), le: (c) => c.borderTopColor }),
        grade(
          emPx('border-width', { nome: tx('Grossura'), max: 60, le: (c) => px(c.borderTopWidth) }),
          lista({ props: ['border-style'], nome: tx('Traço'), opcoes: [['solid', tx('Contínuo')], ['dashed', tx('Tracejado')], ['dotted', tx('Pontilhado')]], atual: (c) => c.borderTopStyle, escolher: (v) => [['border-style', v]] })
        ),
      ],
      botaoMini('menos', tx('Tirar a borda'), () => (deUmaVez([['border-width', '0'], ['border-style', 'none']]), api.remontar()))
    );
  }

  const abertos = new Set();
  function montar(novo) {
    fecharCor();
    campos = [];
    el = novo;
    if (!el) return [];
    cs = getComputedStyle(el);
    const texto = el.matches(api.ALVO) || [...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim());
    const inline = cs.display === 'inline';
    const icone = /^svg$/i.test(el.tagName);
    const midia = icone || /^(IMG|VIDEO|PICTURE|CANVAS)$/.test(el.tagName);
    const partes = [];
    if (texto) partes.push(secaoTexto(inline));
    if (!texto && !midia && el.children.length) partes.push(secaoOrganizacao());
    const cores = [];
    if (!midia) cores.push(campoCor({ prop: 'color', dica: tx('Cor do texto'), le: (c) => c.color }), campoCor({ prop: 'background-color', dica: tx('Cor do fundo'), le: (c) => c.backgroundColor }));
    if (icone) partes.push(secao(tx('Cor'), [campoCor({ prop: 'color', dica: tx('Cor do ícone'), le: (c) => c.color })]));
    if (cores.length) {
      const l = no('div', 'ce-duas-cores');
      l.append(no('small', '', tx('Texto')), cores[0], no('small', '', tx('Fundo')), cores[1]);
      partes.push(secao(tx('Cor'), [l]));
    }
    if (!inline) partes.push(secao(tx('Tamanho'), [grade(...tamanho('width', tx('Largura'))), grade(...tamanho('height', tx('Altura'))), midia && !icone && lista({ props: ['object-fit'], nome: tx('Encaixe'), opcoes: [['cover', 'Preenche, cortando'], ['contain', tx('Cabe inteira')], ['fill', tx('Estica')]], atual: (c) => c.objectFit, escolher: (v) => [['object-fit', v]] })]), secao(tx('Espaço'), [caixaEspaco()]));
    partes.push(
      secao(
        tx('Aparência'),
        [grade(numero({ props: ['opacity'], icone: 'opacidade', dica: tx('Opacidade'), un: '%', max: 100, le: (c) => c.opacity * 100, para: (n) => [['opacity', casas(n / 100)]] }), ...secaoCantos())],
        botaoMini('cantos', tx('Um valor por canto'), () => (abertos.has('cantos') ? abertos.delete('cantos') : abertos.add('cantos'), api.remontar()))
      ),
      secaoBorda(),
      secaoSombra()
    );
    atualizar();
    return partes;
  }

  return { montar, atualizar, fecharCor };
}
