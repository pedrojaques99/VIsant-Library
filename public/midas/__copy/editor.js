/* Editor inline de copy — cliente. Servido em /__copy/editor.js pelo servidor
 * do visant-midas (server/nucleo.mjs), e só por ele.
 *
 * O contrato: NADA aqui escreve no DOM final do site. O que este arquivo faz é
 * abrir o nó pra edição, mandar o valor pro servidor e mostrar o que o
 * copy-lint respondeu. Quem reescreve o HTML continua sendo o copy:build, e é
 * por isso que o editor não precisa saber nada sobre markup.
 */
(() => {
  /* O texto do editor é escrito em português no código; em inglês o servidor manda o dicionário
     (idiomas/en.mjs) na frente deste arquivo. O que vem depois de `||` é só contexto. */
  const TEXTOS = (window.__midas || {}).textos || {};
  const tx = (s, ...v) => (TEXTOS[s] ?? s.replace(/\|\|.*$/, '')).replace(/\{(\d)\}/g, (m, i) => (i in v ? v[i] : m));

  /* Muda quando o app troca de rota sem recarregar (ver `sincronizarPagina`). */
  let PAGINA = location.pathname;
  /* O idioma que a página está mostrando, quando o repo tem um arquivo por
     idioma (i18n-objeto). Quem sabe é a ponte, pelo stega; o save leva junto
     pra o servidor gravar no arquivo certo. Vazio nos outros formatos. */
  const idioma = () => (window.__copyEdit && window.__copyEdit.locale) || '';
  const ALVO = '[data-copy]:not([data-copy-attr])';
  /* Consulta viva, nunca uma lista guardada: aba, modal e troca de rota põem texto novo na
     tela depois que a barra subiu, e lista guardada deixava esses textos sem edição. */
  const editaveis = () => [...document.querySelectorAll(ALVO)];
  const daChave = (k) => editaveis().filter((el) => el.dataset.copy === k);

  /* ── ler e escrever o texto de um elemento ───────────────────────────────
     `innerText` devolve o texto como o CSS mostra: num rótulo com `text-transform:
     uppercase` ele vem em MAIÚSCULA, e o save era recusado (ou gravava em maiúscula). Aqui
     a leitura é do nó: <br> vira quebra, espaço de formatação do HTML vira um espaço só. */
  const limpar = (t) => (window.__copyLimpar ? window.__copyLimpar(String(t ?? '')) : String(t ?? ''));
  const plano = (t) =>
    limpar(t)
      .replace(/\r/g, '')
      .replace(/\u00a0/g, ' ')
      .replace(/[ \t]*\n[ \t]*/g, '\n')
      .trim();
  const guardaQuebra = (el) => /^(pre|break-spaces)/.test(getComputedStyle(el).whiteSpace);
  function ler(el) {
    const pre = guardaQuebra(el);
    let t = '';
    const anda = (no) => {
      for (const f of no.childNodes) {
        if (f.nodeType === 3) t += pre ? limpar(f.nodeValue) : limpar(f.nodeValue).replace(/[ \t\n\r\f]+/g, ' ');
        else if (f.nodeName === 'BR') t += '\n';
        else if (f.nodeType === 1 && !(f instanceof SVGElement)) anda(f);
      }
    };
    anda(el);
    return plano(t);
  }
  const ehReact = (el) => Object.keys(el).some((k) => k.startsWith('__reactFiber$'));
  function nosDeTexto(el) {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nos = [];
    while (w.nextNode())
      if (limpar(w.currentNode.nodeValue).trim() && !(w.currentNode.parentElement instanceof SVGElement)) nos.push(w.currentNode);
    return nos;
  }
  /* Troca o VALOR do nó de texto em vez do nó: o React guarda referência dele, e trocar o nó
     fazia a próxima atualização da página se perder ou quebrar com "removeChild". A chave
     invisível (stega) que vem depois do texto é preservada, senão a ponte perde o elemento. */
  function porTexto(el, valor) {
    /* A ponte precisa saber que este texto sem chave é nosso, e não o React trocando a frase. */
    window.__copyEdit?.escrito?.set(el, valor);
    const nos = nosDeTexto(el);
    if (nos.length === 1 && (!valor.includes('\n') || ehReact(el) || guardaQuebra(el))) {
      const velho = nos[0].nodeValue;
      const visivel = limpar(velho);
      nos[0].nodeValue = valor + (velho.startsWith(visivel) ? velho.slice(visivel.length) : '');
    } else if (!ehReact(el) && [...el.children].every((c) => c.nodeName === 'BR')) el.innerText = valor;
  }

  /* O que está no ARQUIVO, por chave. Quando difere da tela, a frase tem variável, plural ou
     marcação ("Oi, {nome}"): editar o que se vê apagaria a variável, então ela abre no
     campo flutuante com o texto do arquivo. */
  let fonte = {};
  /* Página sem texto no editor: o formulário dela funciona como no ar. */
  let temCopy = true;
  async function carregarFonte() {
    const pagina = PAGINA;
    const r = await fetch('/midas/__copy/chaves?pagina=' + encodeURIComponent(pagina) + '&locale=' + encodeURIComponent(idioma()))
      .then((x) => x.json())
      .catch(() => null);
    if (r && pagina === PAGINA) {
      fonte = r.chaves || {};
      temCopy = Object.keys(fonte).length > 0;
    }
    return r;
  }
  const ehModelo = (el) => {
    const f = fonte[el.dataset.copy];
    return f !== undefined && plano(f) !== ler(el);
  };

  /* `plaintext-only` é o que impede o editor de virar um gerador de markup:
     colar do Notion num contenteditable comum traz <span style>, e aí o SSoT
     recebe estilo em vez de texto. Firefox antigo não conhece o valor e cai no
     contenteditable normal, então o innerText continua sendo a leitura. */
  const MODO = 'plaintext-only';

/* ICONES:INICIO (gerado por npm run vendor:icones, @phosphor-icons/core 2.1.1; não edite) */
  const ICONES = {
    "editar": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M227.31,73.37,182.63,28.68a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H92.69A15.86,15.86,0,0,0,104,219.31L227.31,96a16,16,0,0,0,0-22.63ZM92.69,208H48V163.31l88-88L180.69,120ZM192,108.68,147.31,64l24-24L216,84.68Z\"/></svg>",
    "pausar": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M200,32H160a16,16,0,0,0-16,16V208a16,16,0,0,0,16,16h40a16,16,0,0,0,16-16V48A16,16,0,0,0,200,32Zm0,176H160V48h40ZM96,32H56A16,16,0,0,0,40,48V208a16,16,0,0,0,16,16H96a16,16,0,0,0,16-16V48A16,16,0,0,0,96,32Zm0,176H56V48H96Z\"/></svg>",
    "comentar": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M128,24A104,104,0,0,0,36.18,176.88L24.83,210.93a16,16,0,0,0,20.24,20.24l34.05-11.35A104,104,0,1,0,128,24Zm0,192a87.87,87.87,0,0,1-44.06-11.81,8,8,0,0,0-6.54-.67L40,216,52.47,178.6a8,8,0,0,0-.66-6.54A88,88,0,1,1,128,216Z\"/></svg>",
    "textos": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M32,64a8,8,0,0,1,8-8H216a8,8,0,0,1,0,16H40A8,8,0,0,1,32,64Zm8,72h72a8,8,0,0,0,0-16H40a8,8,0,0,0,0,16Zm88,48H40a8,8,0,0,0,0,16h88a8,8,0,0,0,0-16Zm109.66,13.66a8,8,0,0,1-11.32,0L206,177.36A40,40,0,1,1,217.36,166l20.3,20.3A8,8,0,0,1,237.66,197.66ZM184,168a24,24,0,1,0-24-24A24,24,0,0,0,184,168Z\"/></svg>",
    "celular": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M176,16H80A24,24,0,0,0,56,40V216a24,24,0,0,0,24,24h96a24,24,0,0,0,24-24V40A24,24,0,0,0,176,16ZM72,64H184V192H72Zm8-32h96a8,8,0,0,1,8,8v8H72V40A8,8,0,0,1,80,32Zm96,192H80a8,8,0,0,1-8-8v-8H184v8A8,8,0,0,1,176,224Z\"/></svg>",
    "desfazer": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M224,128a96,96,0,0,1-94.71,96H128A95.38,95.38,0,0,1,62.1,197.8a8,8,0,0,1,11-11.63A80,80,0,1,0,71.43,71.39a3.07,3.07,0,0,1-.26.25L44.59,96H72a8,8,0,0,1,0,16H24a8,8,0,0,1-8-8V56a8,8,0,0,1,16,0V85.8L60.25,60A96,96,0,0,1,224,128Z\"/></svg>",
    "atalhos": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M224,48H32A16,16,0,0,0,16,64V192a16,16,0,0,0,16,16H224a16,16,0,0,0,16-16V64A16,16,0,0,0,224,48Zm0,144H32V64H224V192Zm-16-64a8,8,0,0,1-8,8H56a8,8,0,0,1,0-16H200A8,8,0,0,1,208,128Zm0-32a8,8,0,0,1-8,8H56a8,8,0,0,1,0-16H200A8,8,0,0,1,208,96ZM72,160a8,8,0,0,1-8,8H56a8,8,0,0,1,0-16h8A8,8,0,0,1,72,160Zm96,0a8,8,0,0,1-8,8H96a8,8,0,0,1,0-16h64A8,8,0,0,1,168,160Zm40,0a8,8,0,0,1-8,8h-8a8,8,0,0,1,0-16h8A8,8,0,0,1,208,160Z\"/></svg>",
    "menu": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M224,128a8,8,0,0,1-8,8H40a8,8,0,0,1,0-16H216A8,8,0,0,1,224,128ZM40,72H216a8,8,0,0,0,0-16H40a8,8,0,0,0,0,16ZM216,184H40a8,8,0,0,0,0,16H216a8,8,0,0,0,0-16Z\"/></svg>",
    "fechar": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z\"/></svg>",
    "alca": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M104,60A12,12,0,1,1,92,48,12,12,0,0,1,104,60Zm60,12a12,12,0,1,0-12-12A12,12,0,0,0,164,72ZM92,116a12,12,0,1,0,12,12A12,12,0,0,0,92,116Zm72,0a12,12,0,1,0,12,12A12,12,0,0,0,164,116ZM92,184a12,12,0,1,0,12,12A12,12,0,0,0,92,184Zm72,0a12,12,0,1,0,12,12A12,12,0,0,0,164,184Z\"/></svg>",
    "fila": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M232.07,186.76a80,80,0,0,0-62.5-114.17A80,80,0,1,0,23.93,138.76l-7.27,24.71a16,16,0,0,0,19.87,19.87l24.71-7.27a80.39,80.39,0,0,0,25.18,7.35,80,80,0,0,0,108.34,40.65l24.71,7.27a16,16,0,0,0,19.87-19.86ZM62,159.5a8.28,8.28,0,0,0-2.26.32L32,168l8.17-27.76a8,8,0,0,0-.63-6,64,64,0,1,1,26.26,26.26A8,8,0,0,0,62,159.5Zm153.79,28.73L224,216l-27.76-8.17a8,8,0,0,0-6,.63,64.05,64.05,0,0,1-85.87-24.88A79.93,79.93,0,0,0,174.7,89.71a64,64,0,0,1,41.75,92.48A8,8,0,0,0,215.82,188.23Z\"/></svg>",
    "busca": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z\"/></svg>",
    "check": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z\"/></svg>",
    "reabrir": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M232,144a64.07,64.07,0,0,1-64,64H80a8,8,0,0,1,0-16h88a48,48,0,0,0,0-96H51.31l34.35,34.34a8,8,0,0,1-11.32,11.32l-48-48a8,8,0,0,1,0-11.32l48-48A8,8,0,0,1,85.66,45.66L51.31,80H168A64.07,64.07,0,0,1,232,144Z\"/></svg>",
    "enviar": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M231.87,114l-168-95.89A16,16,0,0,0,40.92,37.34L71.55,128,40.92,218.67A16,16,0,0,0,56,240a16.15,16.15,0,0,0,7.93-2.1l167.92-96.05a16,16,0,0,0,.05-27.89ZM56,224a.56.56,0,0,0,0-.12L85.74,136H144a8,8,0,0,0,0-16H85.74L56.06,32.16A.46.46,0,0,0,56,32l168,95.83Z\"/></svg>",
    "apagar": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z\"/></svg>",
    "rabiscar": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M205.67,189.66a14.61,14.61,0,0,0,0,20.68,8,8,0,0,1-11.32,11.32,30.64,30.64,0,0,1,0-43.32l9.38-9.37A14.63,14.63,0,0,0,183,148.28L116.28,215A30.63,30.63,0,0,1,73,171.72L171.72,73A14.63,14.63,0,0,0,151,52.28L84.28,119A30.63,30.63,0,0,1,41,75.72L82.34,34.34A8,8,0,0,1,93.65,45.66L52.27,87A14.63,14.63,0,0,0,73,107.72L139.72,41A30.63,30.63,0,0,1,183,84.28L84.28,183A14.63,14.63,0,0,0,105,203.72L171.72,137A30.63,30.63,0,0,1,215,180.28Z\"/></svg>",
    "microfone": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M128,176a48.05,48.05,0,0,0,48-48V64a48,48,0,0,0-96,0v64A48.05,48.05,0,0,0,128,176ZM96,64a32,32,0,0,1,64,0v64a32,32,0,0,1-64,0Zm40,143.6V240a8,8,0,0,1-16,0V207.6A80.11,80.11,0,0,1,48,128a8,8,0,0,1,16,0,64,64,0,0,0,128,0,8,8,0,0,1,16,0A80.11,80.11,0,0,1,136,207.6Z\"/></svg>",
    "esquerda": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M32,64a8,8,0,0,1,8-8H216a8,8,0,0,1,0,16H40A8,8,0,0,1,32,64Zm8,48H168a8,8,0,0,0,0-16H40a8,8,0,0,0,0,16Zm176,24H40a8,8,0,0,0,0,16H216a8,8,0,0,0,0-16Zm-48,40H40a8,8,0,0,0,0,16H168a8,8,0,0,0,0-16Z\"/></svg>",
    "centro": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M32,64a8,8,0,0,1,8-8H216a8,8,0,0,1,0,16H40A8,8,0,0,1,32,64ZM64,96a8,8,0,0,0,0,16H192a8,8,0,0,0,0-16Zm152,40H40a8,8,0,0,0,0,16H216a8,8,0,0,0,0-16Zm-24,40H64a8,8,0,0,0,0,16H192a8,8,0,0,0,0-16Z\"/></svg>",
    "direita": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M32,64a8,8,0,0,1,8-8H216a8,8,0,0,1,0,16H40A8,8,0,0,1,32,64ZM216,96H88a8,8,0,0,0,0,16H216a8,8,0,0,0,0-16Zm0,40H40a8,8,0,0,0,0,16H216a8,8,0,0,0,0-16Zm0,40H88a8,8,0,0,0,0,16H216a8,8,0,0,0,0-16Z\"/></svg>",
    "olho": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M247.31,124.76c-.35-.79-8.82-19.58-27.65-38.41C194.57,61.26,162.88,48,128,48S61.43,61.26,36.34,86.35C17.51,105.18,9,124,8.69,124.76a8,8,0,0,0,0,6.5c.35.79,8.82,19.57,27.65,38.4C61.43,194.74,93.12,208,128,208s66.57-13.26,91.66-38.34c18.83-18.83,27.3-37.61,27.65-38.4A8,8,0,0,0,247.31,124.76ZM128,192c-30.78,0-57.67-11.19-79.93-33.25A133.47,133.47,0,0,1,25,128,133.33,133.33,0,0,1,48.07,97.25C70.33,75.19,97.22,64,128,64s57.67,11.19,79.93,33.25A133.46,133.46,0,0,1,231.05,128C223.84,141.46,192.43,192,128,192Zm0-112a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,80Zm0,80a32,32,0,1,1,32-32A32,32,0,0,1,128,160Z\"/></svg>",
    "tamanho": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M87.24,52.59a8,8,0,0,0-14.48,0l-64,136a8,8,0,1,0,14.48,6.81L39.9,160h80.2l16.66,35.4a8,8,0,1,0,14.48-6.81ZM47.43,144,80,74.79,112.57,144ZM200,96c-12.76,0-22.73,3.47-29.63,10.32a8,8,0,0,0,11.26,11.36c3.8-3.77,10-5.68,18.37-5.68,13.23,0,24,9,24,20v3.22A42.76,42.76,0,0,0,200,128c-22.06,0-40,16.15-40,36s17.94,36,40,36a42.73,42.73,0,0,0,24-7.25,8,8,0,0,0,16-.75V132C240,112.15,222.06,96,200,96Zm0,88c-13.23,0-24-9-24-20s10.77-20,24-20,24,9,24,20S213.23,184,200,184Z\"/></svg>",
    "linhas": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M165.66,194.34a8,8,0,0,1,0,11.32l-32,32a8,8,0,0,1-11.32,0l-32-32a8,8,0,0,1,11.32-11.32L120,212.69V43.31L101.66,61.66A8,8,0,0,1,90.34,50.34l32-32a8,8,0,0,1,11.32,0l32,32a8,8,0,0,1-11.32,11.32L136,43.31V212.69l18.34-18.35A8,8,0,0,1,165.66,194.34Z\"/></svg>",
    "letras": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M237.66,133.66l-32,32a8,8,0,0,1-11.32-11.32L212.69,136H43.31l18.35,18.34a8,8,0,0,1-11.32,11.32l-32-32a8,8,0,0,1,0-11.32l32-32a8,8,0,0,1,11.32,11.32L43.31,120H212.69l-18.35-18.34a8,8,0,0,1,11.32-11.32l32,32A8,8,0,0,1,237.66,133.66Z\"/></svg>",
    "livre": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M208,32H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32Zm0,176H48V48H208V208Z\"/></svg>",
    "linha": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M104,32H64A16,16,0,0,0,48,48V208a16,16,0,0,0,16,16h40a16,16,0,0,0,16-16V48A16,16,0,0,0,104,32Zm0,176H64V48h40ZM192,32H152a16,16,0,0,0-16,16V208a16,16,0,0,0,16,16h40a16,16,0,0,0,16-16V48A16,16,0,0,0,192,32Zm0,176H152V48h40Z\"/></svg>",
    "coluna": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M208,136H48a16,16,0,0,0-16,16v40a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V152A16,16,0,0,0,208,136Zm0,56H48V152H208v40Zm0-144H48A16,16,0,0,0,32,64v40a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V64A16,16,0,0,0,208,48Zm0,56H48V64H208v40Z\"/></svg>",
    "grade": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M200,40H56A16,16,0,0,0,40,56V200a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V56A16,16,0,0,0,200,40Zm0,80H136V56h64ZM120,56v64H56V56ZM56,136h64v64H56Zm144,64H136V136h64v64Z\"/></svg>",
    "espalhar": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M208,80H136V48a8,8,0,0,0-16,0V80H48A16,16,0,0,0,32,96v64a16,16,0,0,0,16,16h72v32a8,8,0,0,0,16,0V176h72a16,16,0,0,0,16-16V96A16,16,0,0,0,208,80Zm0,80H48V96H208v64Z\"/></svg>",
    "quebrar": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M200,32V176a8,8,0,0,1-8,8H67.31l34.35,34.34a8,8,0,0,1-11.32,11.32l-48-48a8,8,0,0,1,0-11.32l48-48a8,8,0,0,1,11.32,11.32L67.31,168H184V32a8,8,0,0,1,16,0Z\"/></svg>",
    "gota": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M224,67.3a35.79,35.79,0,0,0-11.26-25.66c-14-13.28-36.72-12.78-50.62,1.13L142.8,62.2a24,24,0,0,0-33.14.77l-9,9a16,16,0,0,0,0,22.64l2,2.06-51,51a39.75,39.75,0,0,0-10.53,38l-8,18.41A13.68,13.68,0,0,0,36,219.3a15.92,15.92,0,0,0,17.71,3.35L71.23,215a39.89,39.89,0,0,0,37.06-10.75l51-51,2.06,2.06a16,16,0,0,0,22.62,0l9-9a24,24,0,0,0,.74-33.18l19.75-19.87A35.75,35.75,0,0,0,224,67.3ZM97,193a24,24,0,0,1-24,6,8,8,0,0,0-5.55.31l-18.1,7.91L57,189.41a8,8,0,0,0,.25-5.75A23.88,23.88,0,0,1,63,159l51-51,33.94,34ZM202.13,82l-25.37,25.52a8,8,0,0,0,0,11.3l4.89,4.89a8,8,0,0,1,0,11.32l-9,9L112,83.26l9-9a8,8,0,0,1,11.31,0l4.89,4.89a8,8,0,0,0,11.33,0l24.94-25.09c7.81-7.82,20.5-8.18,28.29-.81a20,20,0,0,1,.39,28.7Z\"/></svg>",
    "mais": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M224,128a8,8,0,0,1-8,8H136v80a8,8,0,0,1-16,0V136H40a8,8,0,0,1,0-16h80V40a8,8,0,0,1,16,0v80h80A8,8,0,0,1,224,128Z\"/></svg>",
    "menos": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M224,128a8,8,0,0,1-8,8H40a8,8,0,0,1,0-16H216A8,8,0,0,1,224,128Z\"/></svg>",
    "opacidade": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M174,47.75a254.19,254.19,0,0,0-41.45-38.3,8,8,0,0,0-9.18,0A254.19,254.19,0,0,0,82,47.75C54.51,79.32,40,112.6,40,144a88,88,0,0,0,176,0C216,112.6,201.49,79.32,174,47.75ZM200,144a70.57,70.57,0,0,1-.46,8H136V136h63.64Q200,140,200,144ZM183.39,88H136V72h36.89A175.85,175.85,0,0,1,183.39,88ZM136,200h37.19A71.67,71.67,0,0,1,136,215.54Zm0-16V168h59.87a72,72,0,0,1-8,16Zm0-64V104h55.39a116.84,116.84,0,0,1,5.45,16Zm23.89-64H136V32.6A257.22,257.22,0,0,1,159.89,56ZM56,144c0-50,42.26-92.71,64-111.4V215.54A72.08,72.08,0,0,1,56,144Z\"/></svg>",
    "cantos": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M216,48V88a8,8,0,0,1-16,0V56H168a8,8,0,0,1,0-16h40A8,8,0,0,1,216,48ZM88,200H56V168a8,8,0,0,0-16,0v40a8,8,0,0,0,8,8H88a8,8,0,0,0,0-16Zm120-40a8,8,0,0,0-8,8v32H168a8,8,0,0,0,0,16h40a8,8,0,0,0,8-8V168A8,8,0,0,0,208,160ZM88,40H48a8,8,0,0,0-8,8V88a8,8,0,0,0,16,0V56H88a8,8,0,0,0,0-16Z\"/></svg>",
    "canto-top-left": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M197.66,197.66a8,8,0,0,1-11.32,0L72,83.31V168a8,8,0,0,1-16,0V64a8,8,0,0,1,8-8H168a8,8,0,0,1,0,16H83.31L197.66,186.34A8,8,0,0,1,197.66,197.66Z\"/></svg>",
    "canto-top-right": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M200,64V168a8,8,0,0,1-16,0V83.31L69.66,197.66a8,8,0,0,1-11.32-11.32L172.69,72H88a8,8,0,0,1,0-16H192A8,8,0,0,1,200,64Z\"/></svg>",
    "canto-bottom-right": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M200,88V192a8,8,0,0,1-8,8H88a8,8,0,0,1,0-16h84.69L58.34,69.66A8,8,0,0,1,69.66,58.34L184,172.69V88a8,8,0,0,1,16,0Z\"/></svg>",
    "canto-bottom-left": "<svg aria-hidden=\"true\" focusable=\"false\" width=\"18\" height=\"18\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M197.66,69.66,83.31,184H168a8,8,0,0,1,0,16H64a8,8,0,0,1-8-8V88a8,8,0,0,1,16,0v84.69L186.34,58.34a8,8,0,0,1,11.32,11.32Z\"/></svg>"
  };
  /* ICONES:FIM */

  /* ── barra v2 (PLAN-BARRA-V2.md): pílula vertical de ícones, cada botão com tooltip e a
     tecla dele. As classes antigas (.ce-toggle, .ce-chaves, .ce-regua, .ce-desfazer, .ce-n)
     continuam: o resto do arquivo pendura a lógica nelas. */
  /* O losango do olho da Visant. A marca só aparece onde não atrapalha: primeiros passos e atalhos. */
  const MARCA = '<span class="ce-marca"><svg viewBox="0 0 34 52" width="9" height="14" aria-hidden="true"><path d="M17 0 34 26 17 52 0 26Z" fill="#52ddeb"/><path d="M17 0 34 26 17 52Z" fill="#1f8f9c"/></svg>Visant Midas</span>';
  const botao = (cls, icone, rotulo, tecla, extra = '') =>
    `<button type="button" class="ce-bt ${cls}" data-dica="${rotulo}" data-tecla="${tecla}" aria-label="${rotulo}" aria-keyshortcuts="${tecla}" ${extra}>${ICONES[icone] || ''}</button>`;
  const barra = document.createElement('div');
  barra.className = 'ce-barra';
  barra.setAttribute('role', 'toolbar');
  barra.setAttribute('aria-label', 'Visant Midas');
  barra.innerHTML =
    '<div class="ce-grupo">' +
    botao('ce-toggle', 'pausar', tx('Pausar edição'), 'E', 'aria-pressed="false"') +
    botao('ce-comentar', 'comentar', tx('Comentar'), 'C', 'aria-pressed="false"') +
    botao('ce-chaves', 'textos', tx('Todos os textos'), 'K') +
    botao('ce-regua', 'celular', tx('Ver no celular'), 'M') +
    botao('ce-desfazer', 'desfazer', tx('Desfazer'), '⌘Z', 'disabled') +
    '<span class="ce-sep" aria-hidden="true"></span>' +
    botao('ce-atalhos', 'atalhos', tx('Atalhos'), '?') +
    '</div>' +
    botao('ce-menu', 'menu', tx('Recolher'), '', 'aria-expanded="true"') +
    '<b class="ce-n" hidden></b>';
  const dica = document.createElement('div');
  dica.className = 'ce-dica';
  dica.setAttribute('role', 'tooltip');
  const recado = document.createElement('div');
  recado.className = 'ce-recado';

  const painel = document.createElement('aside');
  painel.className = 'ce-painel';
  painel.innerHTML =
    '<header><input type="search" placeholder="' + tx('filtrar chave ou texto') + '"><button class="ce-fechar">' + tx('fechar') + '</button></header>' +
    '<div class="ce-idioma" hidden></div>' +
    '<div class="ce-lista"></div>';

  document.body.append(barra, recado, painel, dica);

  /* Modo só comentário (adapter so-comentario): o servidor não grava texto, então a barra
     nasce sem editar (E), textos (K) e desfazer. Ficam comentar, rabiscar, fila, celular. */
  const SO_COMENTARIO = window.__copyEditModo === 'comentario';
  const SEM_TEXTO = ['.ce-toggle', '.ce-chaves', '.ce-desfazer'];
  if (SO_COMENTARIO) for (const s of SEM_TEXTO) barra.querySelector(s).hidden = true;

  const nEl = barra.querySelector('.ce-n');
  /* Pausado continua pausado depois do F5: quem pausou estava usando o site. */
  let ligado = true;

  function diz(texto, tipo) {
    recado.textContent = texto || '';
    recado.dataset.tipo = tipo || '';
    barra.dataset.alerta = texto && tipo === 'erro' ? '1' : '';
    clearTimeout(diz.t);
    /* Aviso do agente fica mais tempo: chega sozinho, e o designer pode estar olhando a página. */
    if (texto && tipo !== 'erro')
      diz.t = setTimeout(() => (recado.textContent = ''), tipo === 'agente' ? 9000 : 4000);
  }

  /* ── a régua de celular ──────────────────────────────────────────────────
     Um iframe da MESMA rota com 375px de largura, que é o piso realista do
     mercado brasileiro e a largura que o `overflow:check` mede. Iframe e não
     um wrapper estreito porque media query responde à largura do VIEWPORT: um
     `div` de 375px continuaria renderizando o layout de desktop, e a régua
     mentiria exatamente onde ela precisa ser exata.

     Ela existe porque copy é escrita no desktop e quebra no celular. Sem isso
     o editor deixa você burilar uma headline que cabe lindamente em 1280 e
     estoura na tela onde a maior parte do funil lê. */
  const regua = document.createElement('aside');
  regua.className = 'ce-regua-painel';
  regua.innerHTML =
    '<header><b>375</b><span class="ce-medida"></span><button data-w="375">375</button>' +
    '<button data-w="390">390</button><button class="ce-regua-fechar">' + tx('fechar') + '</button></header>' +
    '<div class="ce-moldura"><iframe title="' + tx('prévia em 375px') + '"></iframe></div>';
  document.body.append(regua);
  const ifr = regua.querySelector('iframe');
  const medida = regua.querySelector('.ce-medida');

  function reguaAberta() {
    return regua.dataset.aberto === '1';
  }

  /* O estouro medido DENTRO da régua quando ela está aberta, e no documento
     quando não está. É o mesmo cálculo do `npm run overflow:check`
     (`scrollWidth - clientWidth`) e no DOCUMENTO, não no elemento: um
     decorativo dentro de um `overflow:hidden` dá falso positivo, e o que dói
     no dedo do usuário é a página inteira arrastar. */
  function estouro() {
    if (reguaAberta() && ifr.contentDocument) {
      const d = ifr.contentDocument.documentElement;
      return { px: d.scrollWidth - d.clientWidth, onde: regua.dataset.w + 'px' };
    }
    const d = document.documentElement;
    return { px: d.scrollWidth - d.clientWidth, onde: tx('nesta largura') };
  }

  function largura(w) {
    regua.dataset.w = w;
    regua.querySelector('header b').textContent = w;
    ifr.style.width = w + 'px';
    regua.querySelectorAll('header button[data-w]').forEach((b) => {
      b.dataset.ativo = b.dataset.w === String(w) ? '1' : '0';
    });
    recarregarRegua();
  }

  /* Mirar é diferente de recarregar: enquanto o iframe já está na página
     certa, mudar de linha é rolar, não recarregar. Recarregar a cada clique
     daria um flash de página inteira a cada frase, e a régua vira desconforto
     em vez de instrumento. */
  function mirarRegua(chave) {
    if (!reguaAberta()) return;
    regua.dataset.chave = chave;
    const doc = ifr.contentDocument;
    const el = doc && doc.querySelector(`[data-copy="${CSS.escape(chave)}"]`);
    if (el) el.scrollIntoView({ block: 'center' });
    /* Frase que não existe na prévia (só no desktop) não é motivo pra recarregar. */
    else if (ifr.dataset.pagina !== PAGINA) recarregarRegua(chave);
  }

  function recarregarRegua(chave) {
    if (!reguaAberta()) return;
    const alvo = chave || regua.dataset.chave || '';
    regua.dataset.chave = alvo;
    /* O `t=` não é cache: é o que garante que a URL MUDE. Trocar só o hash faz
       o browser navegar sem recarregar, o `onload` não dispara e a régua ficaria
       mostrando a frase velha depois de um save. */
    ifr.dataset.pagina = PAGINA;
    ifr.src = `${PAGINA}?ce=preview&t=${Date.now()}`;
    ifr.onload = () => {
      const doc = ifr.contentDocument;
      if (!doc) return;
      /* O reveal do site depende de IntersectionObserver, e num iframe curto
         metade das dobras nunca entraria em vista. Sem isto a régua mostraria
         a página com o conteúdo invisível, que não é o que o visitante vê. */
      doc.querySelectorAll('.reveal').forEach((e) => e.classList.add('in', 'is-in', 'visible'));
      doc.querySelectorAll('[data-isca]').forEach((e) => e.classList.add('is-aberta'));
      const el = alvo && doc.querySelector(`[data-copy="${CSS.escape(alvo)}"]`);
      if (el) el.scrollIntoView({ block: 'center' });
      const x = estouro();
      medida.textContent = x.px > 0 ? tx('estoura {0}px', x.px) : tx('sem estouro');
      medida.dataset.ruim = x.px > 0 ? '1' : '0';
    };
  }

  /* Pilha de desfazer. O Esc só alcança o que ainda não foi salvo; depois do
     save o valor velho só existiria no git, e "dá um git checkout" no meio de
     uma sessão de burilamento é caro demais pra ser usado. Guardar o anterior
     aqui torna o experimento barato, que é a condição pra alguém experimentar
     de verdade. */
  const pilha = [];
  const botaoDesfazer = () => barra.querySelector('.ce-desfazer');

  /* `antes` viaja junto com o save: é o valor que ESTA aba tinha na tela. O
     servidor recusa a escrita se o disco não bater com ele, e é isso que impede
     uma aba velha de sobrescrever com texto antigo o que outra acabou de
     escrever. Sem esse par, o último Enter sempre ganha, mesmo estando errado. */
  async function salvar(chave, valor, el, { desfazendo = false, antes, locale } = {}) {
    /* O idioma do ELEMENTO vence o da página; o desfazer leva o do save que ele
       desfaz, mesmo que a página tenha trocado de idioma no meio. */
    locale = locale || (el && el.dataset.copyL) || idioma() || undefined;
    diz('salvando…');
    let r;
    try {
      r = await fetch('/midas/__copy/salvar', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ pagina: PAGINA, chave, valor, antes: desfazendo ? undefined : antes, locale }),
      }).then((x) => x.json());
    } catch {
      r = { erro: tx('O editor caiu. Sobe de novo (npm run dev) e aperta Enter aqui.') };
    }
    if (r.erro) {
      diz(r.erro, 'erro');
      return r;
    }
    /* Só entra no desfazer o que chegou no disco. */
    if (!desfazendo && antes !== undefined) {
      pilha.push({ chave, valor: antes, locale });
      botaoDesfazer().disabled = false;
    }
    fonte[chave] = r.valor ?? valor;
    const meu = (r.lint || []).filter((l) => l.chave === chave);
    const outros = (r.lint || []).length - meu.length;

    recarregarRegua(chave);

    if (meu.length) {
      diz(
        meu.map((l) => `${l.regra} · ${chave}\n${l.conserto}`).join('\n\n') +
          (outros ? tx('\n\n(+{0} em outras chaves do {1})', outros, r.arquivo) : ''),
        'erro'
      );
      return r;
    }
    if (r.vocab && r.vocab.length) {
      diz(tx('vocabulário fora do glossário:\n') + r.vocab.join('\n'), 'erro');
      return r;
    }
    /* Com a régua fechada o iframe não recarregou ainda, então a medida sai do
       documento; com ela aberta o número vem de 375 ou 390, que é onde o
       estouro de copy acontece de verdade. */
    setTimeout(
      () => {
        const x = estouro();
        if (x.px > 0) {
          diz(
            tx('salvo em {0}, mas passou a estourar {1}px de lado ({2}).', r.arquivo, x.px, x.onde),
            'erro'
          );
        } else {
          diz(tx('Salvo em {0}', r.arquivo));
        }
      },
      reguaAberta() ? 400 : 0
    );
    return r;
  }

  /* Grava e põe na tela, em TODO lugar que mostra a mesma chave. Se o servidor recusar, a
     tela volta ao que está no arquivo e o texto digitado reaparece no campo, com o motivo:
     o que a pessoa escreveu nunca se perde. */
  async function gravarTexto(el, valor, antes) {
    const chave = el.dataset.copy;
    const iguais = daChave(chave).filter((e) => ler(e) === plano(antes));
    iguais.forEach((e) => porTexto(e, valor));
    const r = await salvar(chave, valor, el, { antes });
    if (r && r.erro) {
      iguais.forEach((e) => porTexto(e, antes));
      abrirCampo(el.isConnected ? el : daChave(chave)[0] || el, { valor, erro: r.erro });
    }
  }

  /* Controle nativo não aceita caret: o Chrome não põe cursor dentro de
     <button>, e o clique dispara o que o elemento faz no ar (submit, abrir o
     <details>, navegar). Aqui o texto vira um campo flutuante por cima dele,
     que é o mesmo gesto dos editores visuais de CMS pra botão e link. */
  const CONTROLE = 'button, a, summary, label, [role="button"]';
  const ehControle = (el) => !!el.closest(CONTROLE);

  const campo = document.createElement('div');
  campo.className = 'ce-campo';
  campo.innerHTML = '<textarea rows="1" spellcheck="true" aria-label="' + tx('texto') + '"></textarea><p class="ce-campo-dica"></p>';
  document.body.append(campo);
  const campoTxt = campo.querySelector('textarea');
  const campoDica = campo.querySelector('p');
  /* { el, antes, inicial, erro } enquanto está aberto. */
  let noCampo = null;

  const variaveis = (t) => [...new Set([...String(t).matchAll(/\{\s*([\w.]+)/g)].map((m) => '{' + m[1] + '}'))];
  const crescer = () => {
    campoTxt.style.height = 'auto';
    campoTxt.style.height = Math.min(campoTxt.scrollHeight, 240) + 'px';
  };
  campoTxt.addEventListener('input', crescer);

  function posicionarCampo() {
    if (!noCampo) return;
    const r = noCampo.el.getBoundingClientRect();
    const h = campo.offsetHeight;
    const abaixo = r.bottom + 8 + h < innerHeight;
    campo.style.left = Math.max(8, Math.min(r.left, innerWidth - campo.offsetWidth - 8)) + 'px';
    campo.style.top = Math.max(8, Math.min(innerHeight - h - 8, abaixo ? r.bottom + 8 : r.top - h - 8)) + 'px';
  }

  async function abrirCampo(el, { valor, erro } = {}) {
    if (travado(el)) return;
    if (noCampo) fecharCampo(true);
    esconderCaixa();
    const chave = el.dataset.copy;
    /* Abre na hora com o que já se sabe: esperar a rede aqui comia as primeiras teclas. */
    if (erro || fonte[chave] === undefined) await carregarFonte();
    const antes = fonte[chave] !== undefined ? limpar(fonte[chave]) : ler(el);
    noCampo = { el, chave, antes, inicial: valor ?? antes, erro };
    campoTxt.value = valor ?? antes;
    const vars = variaveis(antes);
    campoDica.textContent = erro || (vars.length ? tx('Mantém {0}: o site preenche. ', vars.join(' ')) : '') + tx('Enter salva, Esc cancela');
    campo.dataset.erro = erro ? '1' : '';
    campo.style.width = Math.max(280, Math.min(520, el.getBoundingClientRect().width + 24)) + 'px';
    campo.dataset.aberto = '1';
    crescer();
    posicionarCampo();
    campoTxt.focus();
    if (!erro) campoTxt.select();
    mirarRegua(chave);
  }

  function fecharCampo(gravar) {
    const c = noCampo;
    if (!c) return;
    const valor = plano(campoTxt.value);
    noCampo = null;
    campo.dataset.aberto = '0';
    campoTxt.blur();
    if (!gravar || valor === plano(c.antes)) return diz('');
    if (!valor) return diz(tx('Texto vazio não grava. Pra tirar a linha, comenta (C) e pede pro agente.'), 'erro');
    gravarTexto(c.el, valor, c.antes);
  }

  campoTxt.addEventListener('keydown', (e) => {
    if (!((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) e.stopPropagation();
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      fecharCampo(true);
    }
    if (e.key === 'Escape') fecharCampo(false);
  });
  campoTxt.addEventListener('blur', () => {
    /* Trocar de janela (copiar do Notion, por exemplo) não é sair do campo. Com erro na tela
       ele também fica: reenviar sozinho o que já foi recusado não ajuda ninguém. */
    if (!document.hasFocus() || !noCampo || noCampo.erro) return;
    fecharCampo(true);
  });

  /* ── texto comum: edita na própria tela ──────────────────────────────────
     Só o elemento clicado fica editável, e só enquanto se edita. Antes a página inteira
     vivia com contenteditable, e cada re-render do app brigava com isso. */
  let editando = null;
  const travado = (el) => {
    if (!trabalhoEm(el)) return false;
    diz(tx('O agente está mexendo aqui. Espera ele terminar, ou aperta Parar.'));
    return true;
  };
  function abrirTexto(el) {
    if (travado(el)) return;
    if (editando && editando.el === el) return;
    if (editando) fecharTexto(true);
    if (noCampo) fecharCampo(true);
    const antes = ler(el);
    const nos = [...el.childNodes];
    const textos = nosDeTexto(el).map((n) => [n, n.nodeValue]);
    /* Sem a chave invisível no meio do texto: com ela, Backspace no fim da frase apagava
       caractere que não se vê, e parecia que o editor tinha travado. */
    for (const [n, v] of textos) n.nodeValue = limpar(v);
    editando = { el, antes, nos, textos, attr: el.getAttribute('contenteditable'), spell: el.getAttribute('spellcheck') };
    try {
      el.contentEditable = MODO;
    } catch {
      el.contentEditable = 'true';
    }
    el.spellcheck = true;
    el.dataset.ceEditando = '1';
    esconderCaixa();
    seguir();
    mirarRegua(el.dataset.copy);
  }
  function fecharTexto(gravar) {
    const x = editando;
    if (!x) return;
    editando = null;
    const { el } = x;
    const valor = ler(el);
    /* Devolve os nós originais ANTES de escrever: são os que o React conhece. */
    el.replaceChildren(...x.nos);
    for (const [n, v] of x.textos) n.nodeValue = v;
    delete el.dataset.ceEditando;
    for (const [nome, v] of [['contenteditable', x.attr], ['spellcheck', x.spell]])
      v === null ? el.removeAttribute(nome) : el.setAttribute(nome, v);
    if (document.activeElement === el) el.blur();
    seguir();
    if (!gravar || valor === x.antes) return;
    if (!valor) return diz(tx('Texto vazio não grava. Pra tirar a linha, comenta (C) e pede pro agente.'), 'erro');
    /* `antes` é o do arquivo quando ele bate com a tela: espaço e quebra vêm de lá. */
    const f = fonte[el.dataset.copy];
    gravarTexto(el, valor, f !== undefined && plano(f) === x.antes ? limpar(f) : x.antes);
  }
  document.addEventListener('focusout', (e) => {
    if (editando && e.target === editando.el && document.hasFocus()) fecharTexto(true);
  });
  document.addEventListener(
    'keydown',
    (e) => {
      if (!editando || e.target !== editando.el) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') return fecharTexto(true);
      /* As teclas são do texto: atalho do site ou do editor não pode disparar no meio. */
      e.stopImmediatePropagation();
      if (e.key === 'Escape') {
        e.preventDefault();
        fecharTexto(false);
      } else if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        fecharTexto(true);
      }
    },
    true
  );

  /* Teclado e busca: abre a edição do jeito certo pra cada elemento. */
  function editar(el) {
    if (travado(el)) return;
    if (sel !== el) selecionar(el);
    if (ehControle(el) || ehModelo(el)) return abrirCampo(el);
    abrirTexto(el);
    el.focus();
    getSelection().selectAllChildren(el);
  }

  /* ── a caixa de hover ────────────────────────────────────────────────────
     Uma caixa só, por cima da página, que mostra o texto debaixo do mouse e a chave dele. A
     versão antiga punha contorno, classe e ::after em CADA texto: a página ficava toda
     tracejada, e o ::after apagava o do próprio site. */
  const caixa = document.createElement('div');
  caixa.className = 'ce-caixa';
  document.body.append(caixa);
  let naCaixa = null;
  let caixaT = null;
  function mostrarCaixa(el) {
    clearTimeout(caixaT);
    caixaT = null;
    naCaixa = el;
    const r = el.getBoundingClientRect();
    caixa.style.cssText = `left:${r.left - 4}px;top:${r.top - 3}px;width:${r.width + 8}px;height:${r.height + 6}px;color:${getComputedStyle(el).color}`;
    caixa.dataset.aberto = '1';
  }
  function esconderAlcas() {
    if (arrastando || espacando) return;
    alca.dataset.aberto = alcaEspaco.dataset.aberto = '0';
    alvoAlca = alvoEspaco = null;
  }
  function esconderCaixa() {
    clearTimeout(caixaT);
    caixaT = null;
    naCaixa = null;
    caixa.dataset.aberto = '0';
  }

  /* ── comentário pra IA ───────────────────────────────────────────────────
     Alt+clique em QUALQUER elemento, copy ou não. O que não é texto (largura,
     foto, motion, token) não tem SSoT pra este editor escrever, então vira
     pedido: uma linha em docs/COMENTARIOS-IA.md com rota e seletor, que o
     Claude executa depois com o `npm run check` como juiz. */
  const UI =
    '.ce-barra, .ce-aplicar, .ce-popcor, .ce-caixa, .ce-sel, .ce-medidas, .ce-props, .ce-obra, .ce-pronto, .ce-comeco, .ce-foto, .ce-dica, .ce-painel, .ce-regua-painel, .ce-recado, .ce-campo, .ce-nota, .ce-fila, .ce-pinos, .ce-paleta, .ce-ajuda, .ce-alca, .ce-tela, .ce-previa';

  /* Seletor curto e estável: para no primeiro id ou data-copy, e usa
     nth-of-type só quando há irmão do mesmo tipo. */
  function seletorDe(el) {
    const partes = [];
    let n = el;
    while (n && n.nodeType === 1 && n !== document.body && partes.length < 6) {
      if (n.id) {
        partes.unshift('#' + CSS.escape(n.id));
        break;
      }
      if (n.dataset.copy) {
        partes.unshift(`[data-copy="${n.dataset.copy}"]`);
        break;
      }
      let p = n.tagName.toLowerCase();
      const cls = [...n.classList].filter((c) => !c.startsWith('ce-')).slice(0, 2);
      if (cls.length) p += '.' + cls.map((c) => CSS.escape(c)).join('.');
      const irmaos = n.parentElement
        ? [...n.parentElement.children].filter((x) => x.tagName === n.tagName)
        : [];
      if (irmaos.length > 1) p += `:nth-of-type(${irmaos.indexOf(n) + 1})`;
      partes.unshift(p);
      n = n.parentElement;
    }
    return partes.join(' > ');
  }

  const nota = document.createElement('div');
  nota.className = 'ce-nota';
  nota.innerHTML =
    '<textarea rows="1" placeholder="' + tx('pedir pra IA…') + '"></textarea>' +
    '<button class="ce-nota-fechar" aria-label="' + tx('fechar') + '">×</button>' +
    `<button type="button" class="ce-nota-mic" aria-label="${tx('Ditar (Alt+M)')}" title="${tx('Ditar (Alt+M)')}" aria-keyshortcuts="Alt+M" aria-pressed="false">${ICONES.microfone || ''}</button>`;
  document.body.append(nota);
  const notaTxt = nota.querySelector('textarea');
  let alvoNota = null;
  /* O ditado (microfone) nasce no 1º uso; fechar a nota no meio descarta a gravação. */
  let ditado = null;
  const fecharNota = () => {
    if (ditado) ditado.cancelar();
    nota.dataset.aberto = '0';
    alvoNota = null;
    pinoNovo.dataset.aberto = '0';
  };
  nota.querySelector('.ce-nota-fechar').onclick = fecharNota;

  let todosTokens = null;

  /* ONDE o estilo grava. No HTML estático (visantismo) a classe é nome de
     componente (`.hero-title`) e mora numa regra de topo do styles.css, então a
     primeira classe é o alvo certo, com `[data-copy]` de reserva pro texto sem
     classe.

     Num app com Tailwind (Club) a primeira classe é utilitário (`text-sm`,
     `max-w-prose`): o servidor recusa, e com razão, porque escrever ali mudaria
     todo elemento da casa que usa o mesmo utilitário. Lá a ponte do stega liga
     `window.__copyEdit = { seletor: 'data-copy' }` e a chave da copy vira o
     seletor: é o único nome que aquele texto tem sozinho. Sem a flag, nada
     muda pro visantismo. */
  const porChave = () => (window.__copyEdit || {}).seletor === 'data-copy';

  /* { seletor, rotulo } ou null. `rotulo` é o que aparece no recado e na chave
     da pendência (sem escape), `seletor` é o que vai pro CSS. */
  const seletorEstilo = (el) => {
    const c = !porChave() && classeDe(el);
    if (c) return '.' + CSS.escape(c);
    if (el.dataset.copy) return `[data-copy="${el.dataset.copy}"]`;
    /* Bloco sem nome próprio: dá pra mexer quando tem agente pra achar ele no código. */
    return agente.disponivel ? seletorDe(el) || null : null;
  };
  const alvoEstilo = (el) => {
    const s = seletorEstilo(el);
    return s ? { seletor: s, rotulo: s } : null;
  };
  /* O que o servidor sabe gravar sozinho na folha. O resto é com o agente. */
  const gravaDireto = (p) => p.tipo === 'token' || (!porChave() && /^(\.[a-z][a-z0-9-]*|\[data-copy="[^"]+"\])$/i.test(p.seletor));

  const postar = (url, corpo) =>
    fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(corpo),
    })
      .then((x) => x.json())
      .catch((e) => ({ erro: e.message }));

  /* ── alterações pendentes ────────────────────────────────────────────────
     Largura e token não gravam no gesto: viram pendência, com preview ao vivo
     numa <style> só do editor. A barra mostra "N alterações · aplicar", e só
     o aplicar escreve no styles.css e no tokens.json. Ctrl+Z anda pra trás nas
     pendências sem tocar no disco. A copy continua gravando na hora, porque o
     lint de voz precisa responder no segundo seguinte. */
  const pendentes = new Map();
  const preview = document.createElement('style');
  preview.id = 'ce-preview';
  document.head.append(preview);
  const aplicarBox = document.createElement('div');
  aplicarBox.className = 'ce-aplicar';
  aplicarBox.innerHTML =
    '<b></b><button class="ce-ap-antes">' + tx('Segura pra ver o antes') + '</button><button class="ce-ap-nao">' + tx('Descartar') + '</button><button class="ce-ap-sim">' + tx('Aplicar') + '</button>';
  /* Fora da barra: dentro dela, que é uma pílula vertical estreita, os botões a esticavam
     até virar um balão por cima da página. */
  document.body.append(aplicarBox);

  /* Uma regra por pendência, mexida no lugar: reescrever a folha inteira a cada passo do
     arraste obrigava o navegador a recalcular o estilo da página toda. */
  const regras = new Map();
  let assinatura = '';
  const cssDe = (p) => `${p.seletor} { ${p.prop}: ${p.valor} !important; }`;
  function pintar() {
    const lista = [...pendentes.values()];
    const nova = lista.map((p) => p.chave).join('|');
    const folha = preview.sheet;
    if (nova !== assinatura) {
      while (folha.cssRules.length) folha.deleteRule(0);
      regras.clear();
      for (const p of lista) {
        try {
          folha.insertRule(p.tipo === 'token' ? ':root {}' : cssDe(p), folha.cssRules.length);
          regras.set(p.chave, folha.cssRules[folha.cssRules.length - 1]);
        } catch {
          /* seletor que o navegador não aceita: fica sem prévia */
        }
      }
      assinatura = nova;
      const n = lista.length;
      aplicarBox.dataset.aberto = n ? '1' : '0';
      if (n) document.body.dataset.cePend = '1';
      else delete document.body.dataset.cePend;
      aplicarBox.querySelector('b').textContent = n === 1 ? tx('1 ajuste') : tx('{0} ajustes', n);
    }
    for (const p of lista) {
      const r = regras.get(p.chave);
      const prop = p.tipo === 'token' ? '--' + p.nome : p.prop;
      if (r && r.ceValor !== p.valor) r.style.setProperty(prop, (r.ceValor = p.valor), p.tipo === 'token' ? '' : 'important');
    }
    seguir();
    botaoDesfazer().disabled = pilha.length === 0;
  }
  /* Tira pendências da lista, e do desfazer junto. */
  function soltarPendentes(itens) {
    const chaves = new Set(itens.map((p) => p.chave));
    for (const k of chaves) pendentes.delete(k);
    for (let i = pilha.length - 1; i >= 0; i--) {
      if (pilha[i].tipo !== 'visual') continue;
      pilha[i].itens = pilha[i].itens.filter((x) => !chaves.has(x.chave));
      if (!pilha[i].itens.length) pilha.splice(i, 1);
    }
    pintar();
  }

  /* Cada gesto guarda o estado ANTERIOR da pendência, e o desfazer devolve
     esse estado. Sem pendência anterior, desfazer é apagar a pendência. */
  /* Um gesto pode mexer em mais de uma regra (filho + pai que cresce junto),
     e continua sendo UM passo de desfazer. */
  function pender(...novos) {
    const itens = novos
      .filter((v) => (pendentes.get(v.chave) || {}).valor !== v.valor)
      .map((v) => ({ chave: v.chave, anterior: pendentes.get(v.chave) }));
    if (!itens.length) return;
    pilha.push({ tipo: 'visual', itens });
    for (const v of novos) pendentes.set(v.chave, v);
    pintar();
    passo('ajustar');
  }

  let aplicando = false;
  async function aplicar() {
    if (aplicando) return;
    aplicando = true;
    const todos = [...pendentes.values()];
    const itens = agente.disponivel ? todos.filter(gravaDireto) : todos;
    const doAgente = todos.filter((p) => !itens.includes(p));
    if (doAgente.length) await aplicarComAgente(doAgente);
    if (!itens.length) return void (aplicando = false);
    const erros = [];
    let naFila = 0;
    for (const p of itens) {
      const r =
        p.tipo === 'token'
          ? await postar('/midas/__copy/token', { nome: p.nome, valor: p.valor })
          : await postar('/midas/__copy/estilo', { seletor: p.seletor, prop: p.prop, valor: p.valor, escala: p.escala });
      if (r.erro) erros.push(r.erro);
      else {
        if (/COMENTARIOS-IA/.test(r.arquivo || '')) naFila++;
        pendentes.delete(p.chave);
        if (p.tipo === 'token') {
          const t = todosTokens && todosTokens.find((k) => k.nome === p.nome);
          if (t) t.valor = p.valor;
        }
      }
    }
    /* O styles.css da aba ainda é o velho: recarrega a folha antes de tirar o
       preview, senão a página pisca pro valor antigo no meio. */
    if (!porChave()) await trocarFolhas();
    pintar();
    soltarPendentes(itens.filter((p) => !pendentes.has(p.chave)));
    diz(
      erros.length
        ? tx('não aplicou: ') + erros.join(' · ')
        : naFila
          ? tx('Virou pedido pro agente: neste projeto o estilo mora no componente (F mostra a fila)')
          : itens.length === 1 ? tx('Ajuste gravado') : `${itens.length} ajustes gravados`,
      erros.length ? 'erro' : ''
    );
    aplicando = false;
  }

  /* Baixa de novo as folhas do site e troca sem piscar: a velha só sai com a nova pronta. */
  const trocarFolhas = () =>
    Promise.all(
      [...document.querySelectorAll('link[rel="stylesheet"]')]
        .filter((l) => new URL(l.href, location.href).origin === location.origin && !/\/__copy\//.test(l.href))
        .map((link) => {
          const novo = link.cloneNode();
          novo.href = link.href.split('?')[0] + '?t=' + Date.now();
          return new Promise((ok) => {
            novo.onload = () => (link.remove(), ok());
            novo.onerror = () => (novo.remove(), ok());
            link.after(novo);
          });
        })
    );

  function descartar() {
    pendentes.clear();
    for (let i = pilha.length - 1; i >= 0; i--) if (pilha[i].tipo === 'visual') pilha.splice(i, 1);
    pintar();
    montarProps();
    diz(tx('Ajustes descartados'));
  }
  aplicarBox.querySelector('.ce-ap-sim').onclick = aplicar;
  aplicarBox.querySelector('.ce-ap-nao').onclick = descartar;
  segurar(aplicarBox.querySelector('.ce-ap-antes'), (antes) => {
    preview.disabled = antes;
    seguir();
    props$?.atualizar();
  });
  addEventListener('beforeunload', (e) => {
    if (pendentes.size || noCampo) e.preventDefault();
  });

  /* ── amostras de cor ─────────────────────────────────────────────────────
     Igual à paleta de estilos do Figma: as cores da marca (os tokens com hex)
     em bolinha, a atual com anel. Clicar troca a cor DESTE elemento pelo token,
     como pendência. O valor do token não muda, só quem o elemento usa. */
  const pincel = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  /* Qualquer cor do CSS vira #rrggbb ou #rrggbbaa. Pelo canvas quando não é rgb(): o Chrome
     devolve lab()/oklch() quando o CSS usa. O resultado fica guardado: a conta é cara. */
  const cores = new Map();
  const cor = (v) => {
    if (cores.has(v)) return cores.get(v);
    const m = /^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)$/.exec(v);
    let c;
    if (m) c = [+m[1], +m[2], +m[3], m[4] === undefined ? 255 : m[4] * 255];
    else if (/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(v)) return v.toLowerCase();
    else {
      pincel.clearRect(0, 0, 1, 1);
      pincel.fillStyle = v;
      pincel.fillRect(0, 0, 1, 1);
      c = [...pincel.getImageData(0, 0, 1, 1).data];
    }
    const h = '#' + (c[3] >= 254.5 ? c.slice(0, 3) : c).map((n) => Math.round(n).toString(16).padStart(2, '0')).join('');
    if (cores.size > 500) cores.clear();
    cores.set(v, h);
    return h;
  };

  /* ══ seleção e propriedades, com os gestos do Figma ═══════════════════════════════════
     Clique seleciona, clique de novo edita o texto, Enter também edita, Esc solta,
     Shift+Enter sobe pro elemento de fora, Tab anda entre os textos, Alt mede a distância. */
  let sel = null;
  let selChave = null;
  let mouse = { x: 0, y: 0 };
  const caixaSel = document.createElement('div');
  caixaSel.className = 'ce-sel';
  caixaSel.innerHTML = '<span></span>';
  const medidas = document.createElement('div');
  medidas.className = 'ce-medidas';
  const props = document.createElement('aside');
  props.className = 'ce-props';
  props.setAttribute('aria-label', tx('propriedades'));
  document.body.append(caixaSel, medidas, props);

  /* O que o mouse aponta: o texto, se houver; senão o próprio elemento. Fundo que ocupa a
     tela inteira não conta: clicar nele solta a seleção. */
  function alvoDe(no) {
    if (!no || !no.closest || no.closest(UI) || no.closest('input, textarea, select')) return null;
    const texto = no.closest(ALVO);
    if (texto) return texto;
    const svg = no.closest('svg');
    const el = svg || no;
    const r = el.getBoundingClientRect();
    if (el === document.body || el === document.documentElement || (r.width >= innerWidth * 0.9 && r.height >= innerHeight * 0.6)) return null;
    return el;
  }
  const emLinha = (el) => getComputedStyle(el).display === 'inline';

  function selecionar(el) {
    if (props.contains(document.activeElement)) document.activeElement.blur();
    sel = el;
    selChave = el && el.matches(ALVO) ? el.dataset.copy : null;
    esconderCaixa();
    limparMedidas();
    seguir();
    montarProps();
    if (el) {
      passo('selecionar');
      if (pronto.dataset.aberto === '1') naMao = null;
      pronto.dataset.aberto = '0';
    } else desenharPronto();
    if (selChave) mirarRegua(selChave);
  }
  /* A caixa acompanha o elemento: rolagem, texto novo, ou o React trocando o nó por outro. */
  function seguir() {
    if (sel && !sel.isConnected) {
      sel = (selChave && daChave(selChave)[0]) || null;
      montarProps();
    }
    const livre = sel && !editando && !comentando && ligado && !trabalhoEm(sel);
    caixaSel.dataset.aberto = livre ? '1' : '0';
    if (!livre) return esconderAlcas();
    const r = sel.getBoundingClientRect();
    caixaSel.style.cssText = `left:${r.left - 4}px;top:${r.top - 3}px;width:${r.width + 8}px;height:${r.height + 6}px;color:${getComputedStyle(sel).color}`;
    caixaSel.firstChild.textContent = Math.round(r.width) + ' × ' + Math.round(r.height);
    if (arrastando || espacando) return;
    if (!noCampo && nota.dataset.aberto !== '1' && !emLinha(sel) && alvoEstilo(sel)) (porAlca(sel), porAlcaEspaco(sel));
    else esconderAlcas();
  }
  setInterval(() => sel && seguir(), 250);

  /* ── Alt: distância entre o selecionado e o que está sob o mouse ───────── */
  const limparMedidas = () => medidas.childElementCount && medidas.replaceChildren();
  function medir(no) {
    limparMedidas();
    const outro = alvoDe(no) || document.body;
    if (!sel || outro === sel) return;
    const a = sel.getBoundingClientRect();
    const b = outro.getBoundingClientRect();
    const risca = (x, y, w, h) => {
      const px = Math.round(Math.max(w, h));
      if (px < 1) return;
      const d = document.createElement('i');
      d.style.cssText = `left:${x}px;top:${y}px;width:${w || 1}px;height:${h || 1}px`;
      const n = document.createElement('b');
      n.textContent = px;
      d.append(n);
      medidas.append(d);
    };
    const contorno = document.createElement('u');
    contorno.style.cssText = `left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px`;
    medidas.append(contorno);
    const meio = (i, f, i2, f2) => (Math.max(i, i2) < Math.min(f, f2) ? (Math.max(i, i2) + Math.min(f, f2)) / 2 : (i + f) / 2);
    const cx = meio(a.left, a.right, b.left, b.right);
    const cy = meio(a.top, a.bottom, b.top, b.bottom);
    const dentro = (p, q) => p.left >= q.left - 1 && p.right <= q.right + 1 && p.top >= q.top - 1 && p.bottom <= q.bottom + 1;
    if (dentro(a, b) || dentro(b, a)) {
      const [m, M] = dentro(a, b) ? [a, b] : [b, a];
      const mx = (m.left + m.right) / 2;
      const my = (m.top + m.bottom) / 2;
      risca(mx, M.top, 0, m.top - M.top);
      risca(mx, m.bottom, 0, M.bottom - m.bottom);
      risca(M.left, my, m.left - M.left, 0);
      risca(m.right, my, M.right - m.right, 0);
      return;
    }
    if (b.top >= a.bottom) risca(cx, a.bottom, 0, b.top - a.bottom);
    else if (a.top >= b.bottom) risca(cx, b.bottom, 0, a.top - b.bottom);
    if (b.left >= a.right) risca(a.right, cy, b.left - a.right, 0);
    else if (a.left >= b.right) risca(b.right, cy, a.left - b.right, 0);
  }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Alt' || !sel || editando) return;
    e.preventDefault(); /* no Windows, Alt sozinho abre o menu do navegador */
    esconderCaixa();
    medir(document.elementFromPoint(mouse.x, mouse.y));
  });
  document.addEventListener('keyup', (e) => {
    if (e.key !== 'Alt') return;
    if (sel) e.preventDefault();
    limparMedidas();
  });

  document.addEventListener(
    'keydown',
    (e) => {
      if (!sel || !ligado || comentando || e.ctrlKey || e.metaKey || e.altKey || emCampo()) return;
      const a = document.activeElement;
      if (a && a !== document.body && a.closest(UI)) return;
      const textos = () => editaveis().filter((el) => el.checkVisibility() && el.getBoundingClientRect().width);
      let feito = true;
      if (e.key === 'Enter' && e.shiftKey) {
        const pai = sel.parentElement;
        if (pai && alvoDe(pai) && pai !== document.body) selecionar(pai);
      } else if (e.key === 'Enter' && sel.matches(ALVO)) editar(sel);
      else if (e.key === 'Tab') {
        const t = textos();
        const i = t.indexOf(sel);
        const prox = t[(i + (e.shiftKey ? -1 : 1) + t.length) % t.length];
        if (prox) {
          prox.scrollIntoView({ block: 'nearest' });
          selecionar(prox);
        }
      } else feito = false;
      if (feito) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true
  );

  /* ── painel de propriedades ──────────────────────────────────────────────
     Tudo é prévia até o "aplicar". Arrastar o nome do campo muda o valor, como no Figma;
     seta pra cima e pra baixo também (Shift anda de 10 em 10). */
  function mudar(el, prop, valor, extra) {
    const alvo = seletorEstilo(el);
    return { tipo: 'estilo', chave: 'estilo:' + alvo + ':' + prop, seletor: alvo, prop, valor, ...extra };
  }
  const px = (v) => parseFloat(v) || 0;
  /* Acende a margem ou o respiro do elemento na página, enquanto o mouse está no campo. */
  function realce(el, tipo) {
    limparMedidas();
    if (!el) return;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const l = ['Top', 'Right', 'Bottom', 'Left'].map((x) => Math.max(0, px(cs[tipo + x])));
    const b = tipo === 'padding' ? ['Top', 'Right', 'Bottom', 'Left'].map((x) => px(cs[`border${x}Width`])) : l.map((n) => -n);
    const d = document.createElement('s');
    d.style.cssText = `left:${r.left + b[3]}px;top:${r.top + b[0]}px;width:${r.width - b[1] - b[3]}px;height:${r.height - b[0] - b[2]}px;border-width:${l.map((n) => n + 'px').join(' ')}`;
    medidas.append(d);
  }
  let props$ = null;
  import('/midas/__copy/painel.mjs').then((m) => {
    props$ = m.criarPainel({
      ICONES, ALVO, pendentes, pilha, mudar, pintar, cor, realce, caixa: props,
      seletor: seletorEstilo,
      tokens: () => todosTokens || [],
      /* Token que só a página conhece vale onde dá pra escrever `var()`: na folha, ou pelo agente. */
      daPagina: () => !porChave() || agente.disponivel,
      remontar: () => montarProps(),
      mudou: (el) => (atualizarRepetir(el), passo('ajustar')),
    });
    if (sel) montarProps();
  });
  props.addEventListener('keydown', (e) => {
    const comando = e.ctrlKey || e.metaKey;
    if (comando && e.key.toLowerCase() === 'z' && e.target.matches('.ce-num input')) {
      e.preventDefault();
      e.stopPropagation();
      return void desfazer();
    }
    if (!(comando && e.key.toLowerCase() === 'k')) e.stopPropagation();
  });

  /* Segurar o botão mostra o antes; soltar volta. Barra de espaço também. */
  function segurar(bt, fn) {
    const liga = (e) => {
      if (e.type === 'keydown' && (e.key !== ' ' || e.repeat)) return;
      e.preventDefault();
      fn(true);
      const solta = () => {
        fn(false);
        for (const n of ['pointerup', 'pointercancel', 'keyup', 'blur']) removeEventListener(n, solta, true);
      };
      for (const n of ['pointerup', 'pointercancel', 'keyup', 'blur']) addEventListener(n, solta, true);
    };
    bt.addEventListener('pointerdown', liga);
    bt.addEventListener('keydown', liga);
  }

  /* ── ensinar pelo exemplo ────────────────────────────────────────────────
     Ajustou um na mão: os parecidos na página ganham o mesmo ajuste de uma vez. Parecido é
     o mesmo tipo de elemento, com o mesmo estilo de texto antes do ajuste. */
  function parecidos(el) {
    const meu = seletorEstilo(el);
    if (!meu) return [];
    preview.disabled = true;
    /* Pela folha do site, sem a prévia. */
    const jeito = (x) => {
      const c = getComputedStyle(x);
      return [x.tagName, c.fontSize, c.fontWeight, c.fontFamily, c.color, c.display].join('|');
    };
    const ref = jeito(el);
    const vistos = new Set([meu]);
    const achados = [];
    for (const x of el.matches(ALVO) ? editaveis() : document.querySelectorAll(el.tagName)) {
      if (x === el || x.closest(UI) || !x.getBoundingClientRect().width || jeito(x) !== ref) continue;
      const s = seletorEstilo(x);
      if (!s || vistos.has(s)) continue;
      vistos.add(s);
      achados.push(x);
    }
    preview.disabled = false;
    return achados;
  }
  const meusPendentes = (el) => [...pendentes.values()].filter((p) => p.tipo === 'estilo' && p.seletor === seletorEstilo(el));
  function secaoRepetir(el) {
    const meus = meusPendentes(el);
    if (!meus.length) return null;
    const outros = parecidos(el).filter((x) => {
      const s = seletorEstilo(x);
      return meus.some((m) => (pendentes.get('estilo:' + s + ':' + m.prop) || {}).valor !== m.valor);
    });
    if (!outros.length) return null;
    const d = document.createElement('section');
    d.className = 'ce-repetir';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ce-acao';
    b.textContent = outros.length === 1 ? tx('Repetir em 1 parecido') : tx('Repetir em {0} parecidos', outros.length);
    const marcar = (sim) => medidas.replaceChildren(...(sim ? outros : []).map((x) => {
      const r = x.getBoundingClientRect();
      const u = document.createElement('u');
      u.className = 'ce-parecido';
      u.style.cssText = `left:${r.left - 4}px;top:${r.top - 3}px;width:${r.width + 8}px;height:${r.height + 6}px;color:${getComputedStyle(x).color}`;
      return u;
    }));
    b.onpointerenter = b.onfocus = () => marcar(true);
    b.onpointerleave = b.onblur = () => marcar(false);
    b.onclick = () => {
      marcar(false);
      pender(...outros.flatMap((x) => meus.map((m) => mudar(x, m.prop, m.valor, m.escala ? { escala: m.escala } : undefined))));
      montarProps();
      diz(tx('Repetido em {0}. Ctrl+Z volta.', outros.length));
    };
    d.append(b);
    return d;
  }
  function atualizarRepetir(el) {
    if (sel !== el) return;
    const velho = props.querySelector('.ce-repetir');
    const novo = secaoRepetir(el);
    if (velho) novo ? velho.replaceWith(novo) : velho.remove();
    else if (novo) props.querySelector('.ce-pedir')?.after(novo);
  }

  /* ── pedir com as próprias palavras ──────────────────────────────────────
     As sugestões só preenchem o campo: mostram como se pede, e a pessoa completa. */
  const IDEIAS = {
    texto: [[tx('Encurtar'), tx('Deixa este texto mais curto')], [tx('Destacar'), tx('Dá mais destaque pra este texto')], [tx('Respiro'), tx('Deixa mais respiro em volta deste texto')]],
    bloco: [[tx('Respiro'), tx('Deixa mais respiro entre os itens')], [tx('Alinhar'), tx('Alinha tudo pela esquerda')], [tx('Simplificar'), tx('Simplifica este bloco, tirando o que sobra')]],
  };
  const rascunhos = new WeakMap();
  function secaoPedir(el) {
    const d = document.createElement('section');
    d.className = 'ce-pedir';
    const campoP = document.createElement('textarea');
    campoP.rows = 2;
    campoP.placeholder = tx('Diz o que tu quer mudar aqui');
    campoP.setAttribute('aria-label', tx('Pedir uma mudança'));
    campoP.value = rascunhos.get(el) || '';
    const envia = document.createElement('button');
    envia.type = 'button';
    envia.className = 'ce-acao';
    envia.textContent = agente.disponivel ? tx('Pedir pro agente') : tx('Guardar pedido');
    const estadoEnvia = () => {
      rascunhos.set(el, campoP.value);
      envia.disabled = !campoP.value.trim();
    };
    const ideias = document.createElement('div');
    ideias.className = 'ce-ideias';
    for (const [curto, txt] of IDEIAS[el.matches(ALVO) ? 'texto' : 'bloco']) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = curto;
      b.title = txt;
      b.onclick = () => {
        campoP.value = txt;
        estadoEnvia();
        campoP.focus();
      };
      ideias.append(b);
    }
    const manda = async () => {
      const texto = campoP.value.trim();
      if (!texto) return;
      campoP.value = '';
      estadoEnvia();
      await pedir(el, texto);
    };
    campoP.oninput = estadoEnvia;
    campoP.onkeydown = (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        manda();
      }
      if (e.key === 'Escape') campoP.blur();
    };
    envia.onclick = manda;
    estadoEnvia();
    d.append(campoP, ideias, envia);
    return d;
  }

  /* ── o agente trabalhando, no próprio elemento ───────────────────────── */
  const agente = { disponivel: false, trabalhos: [], vistos: new Map() };
  const obras = document.createElement('div');
  obras.className = 'ce-obra';
  const pronto = document.createElement('div');
  pronto.className = 'ce-pronto';
  pronto.setAttribute('role', 'status');
  const foto = document.createElement('div');
  foto.className = 'ce-foto';
  document.body.append(obras, pronto, foto);

  /* A tela de antes, guardada na hora do pedido. Fica na aba: a página pode recarregar. */
  const fotos = {
    chave: (id) => 'ce-foto-' + id,
    async tirar(id) {
      try {
        const cv = await fotoDaTela();
        const dados = JSON.stringify({ src: cv.toDataURL('image/jpeg', 0.82), y: scrollY, w: innerWidth, pagina: PAGINA });
        for (const k of Object.keys(sessionStorage)) if (k.startsWith('ce-foto-')) sessionStorage.removeItem(k);
        sessionStorage.setItem(fotos.chave(id), dados);
      } catch {
        /* sem foto, o cartão só não oferece o antes */
      }
      desenharObras();
    },
    ler(id) {
      try {
        const f = JSON.parse(sessionStorage.getItem(fotos.chave(id)));
        return f && f.w === innerWidth && f.pagina === PAGINA ? f : null;
      } catch {
        return null;
      }
    },
  };

  function medidasDe(el) {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return [
      tx('largura da tela {0}px, elemento {1} x {2}px', innerWidth, Math.round(r.width), Math.round(r.height)),
      tx('tamanho do texto {0}, peso {1}, linha {2}, cor {3}', cs.fontSize, cs.fontWeight, cs.lineHeight, cs.color),
      tx('margem acima {0}, abaixo {1}, espaço interno {2}', cs.marginTop, cs.marginBottom, cs.padding),
    ].join('\n');
  }

  /* Ajustes que a pessoa já fez na mão e ainda não gravou: vão junto, com os valores exatos,
     e a prévia fica na tela até o agente escrever. Ninguém passa por cima de ninguém. */
  const NOME_PROP = { 'max-width': tx('largura máxima'), width: tx('largura'), height: tx('altura'), color: tx('cor'), 'background-color': tx('cor do fundo'), 'font-family': tx('fonte'), 'font-size': tx('tamanho'), 'font-weight': tx('peso'), 'line-height': tx('altura da linha'), 'letter-spacing': tx('espaço entre letras'), 'text-align': tx('alinhamento'), 'margin-top': tx('espaço acima'), 'margin-bottom': tx('espaço abaixo'), gap: tx('espaço entre os itens'), opacity: tx('opacidade'), 'box-shadow': tx('sombra') };
  function levar(itens) {
    if (!itens.length) return { linhas: '', emObra: null };
    const porAlvo = new Map();
    for (const p of itens) porAlvo.set(p.seletor, [...(porAlvo.get(p.seletor) || []), p]);
    const linhas = [...porAlvo].map(([s, ps]) => `${s}: ` + ps.map((p) => `${NOME_PROP[p.prop] || p.prop} (${p.prop}) = ${p.valor}`).join(', ')).join('; ');
    const emObra = document.createElement('style');
    emObra.textContent = itens.map(cssDe).join('');
    emObra.ceItens = itens;
    document.head.append(emObra);
    soltarPendentes(itens);
    return { linhas, emObra };
  }
  const devolver = (emObra) => {
    if (!emObra) return;
    pender(...emObra.ceItens);
    emObra.remove();
  };

  async function pedir(el, texto, { levando } = {}) {
    const l = levando || levar([...pendentes.values()].filter((p) => p.tipo === 'estilo' && (p.seletor === seletorEstilo(el) || el.querySelector(p.seletor))));
    const r = await postar('/midas/__copy/comentar', {
      pagina: PAGINA, seletor: seletorDe(el), trecho: limpar(el.innerText || el.getAttribute('alt') || '').trim(),
      texto: levando || !l.linhas ? texto : tx('{0}. Junto, aplica exatamente estes ajustes, que já fiz na tela: {1}', texto, l.linhas),
      pos: { x: 100, y: 0 },
    });
    if (r.erro) return devolver(l.emObra), void diz(tx('O pedido não foi: ') + r.erro, 'erro');
    passo('pedir');
    recarregarFila();
    if (!agente.disponivel) return void diz(tx('Pedido guardado. Pra ele ser feito daqui, instala o Claude Code ou o Codex nesta máquina.'));
    return fazer(r.id, medidasDe(el), l.emObra, el);
  }
  async function fazer(id, detalhes, emObra, el) {
    fotos.tirar(id);
    const base = el && retrato(el);
    if (base) sessionStorage.setItem('ce-base', JSON.stringify({ id, base }));
    agente.vistos.set(id, { emObra, base });
    if (!porChave() && !paginaBase) paginaBase = await lerPagina();
    const f = await postar('/midas/__copy/agente/fazer', { id, detalhes });
    if (f.erro) return devolver(emObra), void diz(f.erro, 'erro');
    pronto.dataset.aberto = '0';
    await olharAgente();
    return true;
  }

  /* Num app React o estilo mora no componente: os ajustes viram UM pedido com valores exatos. */
  async function aplicarComAgente(itens) {
    const el = itens.map((p) => document.querySelector(p.seletor)).find(Boolean);
    if (!el) return void diz(tx('Esse elemento saiu da tela. Volta nele e aplica de novo.'), 'erro');
    const levando = levar(itens);
    await pedir(el, tx('Aplica exatamente estes ajustes, que já fiz na tela, em cada elemento: ') + levando.linhas, { levando });
  }

  /* ── ver o agente mexer ──────────────────────────────────────────────────
     Um retrato dos valores na hora do pedido, comparado com a tela enquanto ele trabalha. É a
     tela que diz o que mudou, na língua de quem desenha, e não o código. */
  const pct = (n) => Math.round(n * 1000) / 10;
  const VIVOS = [
    [tx('Texto'), (cs, el) => (el.matches(ALVO) ? ler(el).slice(0, 60) : '')],
    [tx('Fonte'), (cs) => cs.fontFamily.split(',')[0].replace(/['"]/g, '')],
    [tx('Tamanho'), (cs) => Math.round(px(cs.fontSize))],
    [tx('Peso'), (cs) => Math.round(cs.fontWeight / 10) * 10],
    [tx('Linha||texto'), (cs) => (cs.lineHeight === 'normal' ? 'auto' : Math.round((px(cs.lineHeight) / px(cs.fontSize)) * 100) / 100)],
    [tx('Letras'), (cs) => pct(px(cs.letterSpacing) / px(cs.fontSize)) + '%'],
    [tx('Alinhamento'), (cs) => ({ start: tx('esquerda'), left: tx('esquerda'), center: tx('centro'), end: tx('direita'), right: tx('direita') })[cs.textAlign] || cs.textAlign],
    [tx('Cor'), (cs) => cor(cs.color)],
    [tx('Fundo'), (cs) => cor(cs.backgroundColor)],
    [tx('Espaço acima'), (cs) => Math.round(px(cs.marginTop))],
    [tx('Espaço abaixo'), (cs) => Math.round(px(cs.marginBottom))],
    [tx('Respiro||lados'), (cs) => ['Top', 'Right', 'Bottom', 'Left'].map((l) => Math.round(px(cs['padding' + l]))).join(' ')],
    [tx('Entre itens'), (cs) => (cs.rowGap === 'normal' ? 0 : Math.round(px(cs.rowGap)))],
    [tx('Cantos'), (cs) => Math.round(px(cs.borderTopLeftRadius))],
    [tx('Borda'), (cs) => Math.round(px(cs.borderTopWidth))],
    [tx('Opacidade'), (cs) => Math.round(cs.opacity * 100) + '%'],
    [tx('Sombra'), (cs) => (cs.boxShadow === 'none' ? tx('sem') : tx('com'))],
  ];
  function retrato(el) {
    const cs = getComputedStyle(el);
    return VIVOS.map(([, f]) => f(cs, el));
  }
  const diferencas = (base, el) => {
    if (!base) return [];
    const agora = retrato(el);
    return VIVOS.flatMap(([nome], i) => (base[i] === agora[i] ? [] : [{ nome, de: base[i], para: agora[i] }]));
  };

  /* Elemento em obra é de um só: enquanto o agente está nele, a mão não mexe, e vice-versa. */
  const emAndamento = (x) => x.estado === 'rodando' || x.estado === 'espera';
  function trabalhoEm(el) {
    return el && agente.trabalhos.find((x) => {
      if (!emAndamento(x) || x.pagina !== PAGINA) return false;
      const a = elDoTrabalho(x);
      return a && a.contains(el);
    });
  }

  /* Enquanto ele trabalha (e até a tela assentar), olha o elemento 6 vezes por segundo. Fora
     disso não roda nada. */
  let olhoT = null;
  function acompanhar() {
    if (olhoT) return;
    olhoT = setInterval(() => {
      let vivo = false;
      for (const x of agente.trabalhos) {
        const v = agente.vistos.get(x.id);
        if (!v || x.pagina !== PAGINA) continue;
        const rodando = emAndamento(x);
        if (!rodando && !(v.ate > Date.now())) continue;
        vivo = true;
        const el = elDoTrabalho(x);
        if (!el) continue;
        if (!('ceVivo' in el.dataset)) el.dataset.ceVivo = '';
        v.mudou = diferencas(v.base, el);
        if (!rodando && v.emObra) soltarObra(v);
        if (el === sel) props$?.atualizar({ pulsa: true });
      }
      desenharObras();
      if (vivo) return;
      clearInterval(olhoT);
      olhoT = null;
      for (const el of document.querySelectorAll('[data-ce-vivo]')) delete el.dataset.ceVivo;
      for (const v of agente.vistos.values()) if (v.emObra) (v.emObra.remove(), (v.emObra = null));
    }, 160);
  }
  /* A prévia só sai quando o arquivo já diz a mesma coisa: antes disso a tela piscaria. */
  function soltarObra(v) {
    const ler = () => v.emObra.ceItens.map((p) => { const e = document.querySelector(p.seletor); return e ? getComputedStyle(e).getPropertyValue(p.prop) : ''; }).join('|');
    const vivos = [...document.querySelectorAll('[data-ce-vivo]')];
    for (const e of vivos) delete e.dataset.ceVivo;
    const com = ler();
    v.emObra.disabled = true;
    const sem = ler();
    if (com === sem) (v.emObra.remove(), (v.emObra = null));
    else v.emObra.disabled = false;
    for (const e of vivos) e.dataset.ceVivo = '';
  }

  /* HTML estático não troca sozinho. Compara a página de antes com a de agora: folha e texto
     entram na hora, sem recarregar; só mudança de estrutura pede a página de novo. */
  let paginaBase = null;
  const lerPagina = () =>
    fetch(location.href, { cache: 'no-store' }).then((r) => r.text()).then((h) => new DOMParser().parseFromString(h, 'text/html')).catch(() => null);
  let precisaRecarregar = false;
  async function atualizarEstatico() {
    const [nova] = await Promise.all([lerPagina(), trocarFolhas()]);
    if (!nova || !paginaBase) return void (precisaRecarregar = true);
    const textos = (d) => [...d.querySelectorAll('[data-copy]:not([data-copy-attr])')];
    const a = textos(paginaBase);
    const b = textos(nova);
    const guardada = nova.cloneNode(true);
    if (a.length === b.length)
      b.forEach((n, i) => {
        if (n.innerHTML === a[i].innerHTML || n.dataset.copy !== a[i].dataset.copy) return;
        for (const el of daChave(n.dataset.copy)) if (!('ceEditando' in el.dataset)) el.innerHTML = n.innerHTML;
        n.innerHTML = a[i].innerHTML = '';
      });
    if (nova.body.innerHTML !== paginaBase.body.innerHTML) precisaRecarregar = true;
    paginaBase = guardada;
  }

  async function olharAgente() {
    const r = await fetch('/midas/__copy/agente').then((x) => x.json()).catch(() => null);
    if (r) await receberAgente(r);
  }
  async function receberAgente(r) {
    if (!Array.isArray(r.trabalhos)) return;
    const mudouTem = agente.disponivel !== r.disponivel;
    const travava = sel && !!trabalhoEm(sel);
    const antes = new Map(agente.trabalhos.map((x) => [x.id, x]));
    agente.disponivel = r.disponivel;
    agente.trabalhos = r.trabalhos;
    agente.outros = r.outros;
    /* Aba nova: o que terminou antes dela abrir já é passado, menos o que ela mesma pediu. */
    if (!agente.olhou) for (const x of r.trabalhos) if (x.id !== naMao && !emAndamento(x)) avisados.add(marca(x));
    agente.olhou = true;
    if (mudouTem || (sel && !!trabalhoEm(sel) !== travava)) montarProps(), seguir();
    if (r.trabalhos.some(emAndamento)) acompanhar();
    if (!porChave() && r.trabalhos.some((x) => x.edicoes > (antes.get(x.id)?.edicoes || 0) && agente.vistos.has(x.id))) await atualizarEstatico();
    for (const x of r.trabalhos) await seguirTrabalho(x);
    desenharObras();
  }

  /* O servidor avisa; a barra não fica perguntando. Aba escondida solta a conexão, que o
     navegador só dá seis por endereço. */
  let aoVivo = false;
  let canal = null;
  function ouvir() {
    if (canal || !window.EventSource || document.hidden) return;
    canal = new EventSource('/midas/__copy/ao-vivo');
    canal.onopen = () => (aoVivo = true);
    canal.onerror = () => (aoVivo = false);
    canal.addEventListener('agente', (e) => !SO_COMENTARIO && receberAgente(JSON.parse(e.data)));
    canal.addEventListener('fila', () => recarregarFila());
    canal.addEventListener('fonte', () => carregarFonte());
  }
  addEventListener('visibilitychange', () => {
    if (document.hidden) {
      canal?.close();
      canal = null;
      aoVivo = false;
    } else {
      ouvir();
      recarregarFila();
      carregarFonte();
    }
  });
  const avisados = (() => {
    try {
      return new Set(JSON.parse(sessionStorage.getItem('ce-avisados') || '[]'));
    } catch {
      return new Set();
    }
  })();
  const marca = (x) => `${x.id}:${x.estado}:${x.texto.length}`;
  let naMao = null;
  async function seguirTrabalho(x) {
    if (emAndamento(x)) return void (agente.vistos.has(x.id) || agente.vistos.set(x.id, {}));
    const v = agente.vistos.get(x.id) || {};
    if (avisados.has(marca(x))) return;
    avisados.add(marca(x));
    sessionStorage.setItem('ce-avisados', JSON.stringify([...avisados].slice(-40)));
    /* HTML estático não troca sozinho: recarrega, e o cartão abre na volta. */
    if (x.estado !== 'desfeito' && x.pagina !== PAGINA) return void diz(tx('O agente terminou um pedido em {0}', x.pagina), 'agente');
    agente.vistos.set(x.id, v);
    if (x.arquivos.length && !porChave()) {
      if (x.estado === 'desfeito') await atualizarEstatico();
      if (precisaRecarregar) {
        sessionStorage.setItem('ce-pronto', String(x.id));
        return recarregarQuandoDer();
      }
    }
    /* O app React ainda leva um instante pra trocar a tela: segue olhando. */
    v.ate = Date.now() + (porChave() ? 6000 : 1200);
    if (x.estado !== 'pronto' && x.estado !== 'desfeito' && v.emObra) (devolver(v.emObra), (v.emObra = null));
    acompanhar();
    if (sel === elDoTrabalho(x)) selecionar(null);
    else if (sel) diz(tx('O agente terminou o outro pedido. Solta a seleção (Esc) pra ver.'), 'agente');
    naMao = x.id;
    recarregarFila();
  }
  {
    const id = Number(sessionStorage.getItem('ce-pronto'));
    if (id) naMao = id;
    const b = JSON.parse(sessionStorage.getItem('ce-base') || 'null');
    if (id && b && b.id === id) agente.vistos.set(id, { base: b.base, ate: Date.now() + 1500 });
    if (id) setTimeout(acompanhar, 0);
    sessionStorage.removeItem('ce-pronto');
  }

  /* Nunca no meio de uma frase ou de um ajuste que ainda não foi gravado. */
  function recarregarQuandoDer() {
    if (!editando && !noCampo && !pendentes.size) return location.reload();
    diz(tx('O agente terminou. Atualizo a página quando tu gravar ou descartar o que está aberto.'), 'agente');
    const t = setInterval(() => {
      if (editando || noCampo || pendentes.size) return;
      clearInterval(t);
      location.reload();
    }, 500);
  }

  const elDoTrabalho = (x) => {
    try {
      return document.querySelector(x.seletor);
    } catch {
      return null;
    }
  };
  /* O shader do agente (luz.mjs) só baixa quando o primeiro pedido começa. */
  const luzes = new Map();
  let luz$ = null;
  /* Elemento maior que a tela (a página inteira): a luz só pinta o que dá pra ver. */
  const caixaDaObra = (r) => {
    const left = Math.max(r.left - 6, -40);
    const top = Math.max(r.top - 6, -40);
    return { left, top, width: Math.max(1, Math.min(r.right + 6, innerWidth + 40) - left), height: Math.max(1, Math.min(r.bottom + 6, innerHeight + 40) - top) };
  };
  function iluminar(vivos) {
    for (const [id, l] of luzes) if (!vivos.some((x) => x.id === id)) (l.luz?.apagar(), luzes.delete(id));
    for (const x of vivos) {
      const el = elDoTrabalho(x);
      if (!el) continue;
      let l = luzes.get(x.id);
      if (!l) {
        luzes.set(x.id, (l = { edicoes: x.edicoes || 0 }));
        luz$ ||= import('/midas/__copy/luz.mjs').catch(() => null);
        luz$.then((m) => {
          if (!m || luzes.get(x.id) !== l) return;
          l.luz = m.acender(obras, el, tx('Agente'));
          l.luz?.em(caixaDaObra(el.getBoundingClientRect()));
        });
      }
      l.luz?.em(caixaDaObra(el.getBoundingClientRect()));
      if ((x.edicoes || 0) > l.edicoes) (l.edicoes = x.edicoes), l.luz?.mudou();
    }
  }

  function desenharObras() {
    const vivos = agente.trabalhos.filter((x) => (x.estado === 'rodando' || x.estado === 'espera') && x.pagina === PAGINA);
    iluminar(vivos);
    for (const f of [...obras.querySelectorAll('div')]) if (!vivos.some((x) => String(x.id) === f.dataset.id)) f.remove();
    for (const x of vivos) {
      const el = elDoTrabalho(x);
      const r = el ? el.getBoundingClientRect() : { left: innerWidth / 2 - 100, top: innerHeight - 90, width: 200, height: 0 };
      let c = obras.querySelector(`[data-id="${x.id}"]`);
      if (!c) {
        c = document.createElement('div');
        c.dataset.id = x.id;
        c.innerHTML = '<p><span></span><button type="button">' + tx('Parar') + '</button></p>';
        c.querySelector('button').onclick = () => postar('/midas/__copy/agente/parar', { id: x.id }).then(olharAgente);
        obras.append(c);
      }
      c.style.cssText = `left:${r.left - 6}px;top:${r.top - 6}px;width:${r.width + 12}px;height:${r.height + 12}px;color:${el ? getComputedStyle(el).color : '#fff'}`;
      c.dataset.baixo = r.top < 60 ? '1' : '';
      /* Sem lugar em cima nem embaixo, o aviso entra no elemento, colado no topo da tela. */
      c.dataset.dentro = r.top < 60 && r.bottom > innerHeight - 50 ? '1' : '';
      if (c.dataset.dentro) c.style.setProperty('--ce-y', Math.max(14, 14 - r.top) + 'px');
      /* O que já mudou vale mais do que o que ele está fazendo. */
      const m = (agente.vistos.get(x.id)?.mudou || [])[0];
      const diz1 = m ? (m.nome === tx('Texto') ? tx('Mudou o texto') : `${m.nome} ${m.de} → ${m.para}`) : x.passo;
      const sp = c.querySelector('span');
      if (sp.textContent !== diz1) sp.textContent = diz1;
    }
    desenharPronto();
  }

  /* Onde o texto termina de verdade: a caixa do título costuma ir até a borda da coluna. */
  function tintaDe(el) {
    const g = document.createRange();
    g.selectNodeContents(el);
    const r = g.getBoundingClientRect();
    return r.width ? r : el.getBoundingClientRect();
  }

  function desenharPronto() {
    const x = naMao && agente.trabalhos.findLast((k) => k.id === naMao);
    if (!x || sel || x.pagina !== PAGINA || !['pronto', 'erro', 'parado', 'desfeito'].includes(x.estado)) return void (pronto.dataset.aberto = '0');
    const mudou = x.estado === 'pronto' ? (agente.vistos.get(x.id)?.mudou || []).filter((m) => m.nome !== 'Texto').slice(0, 5) : [];
    const chips = mudou.map((m) => `${m.nome}|${m.de}|${m.para}`).join(';');
    if (pronto.dataset.chips !== chips && pronto.dataset.de) pintarChips(mudou, chips);
    const esta = marca(x) + (fotos.ler(x.id) ? 'f' : '');
    if (pronto.dataset.de !== esta) {
      pronto.dataset.de = esta;
      const nada = x.estado === 'pronto' && !x.arquivos.length;
      const titulo = { erro: tx('Não deu certo'), parado: tx('Parei'), desfeito: tx('Desfeito') }[x.estado] || (nada ? tx('O agente respondeu') : tx('Pronto'));
      pronto.innerHTML = '<b></b><p></p><ul></ul><div></div>';
      pintarChips(mudou, chips);
      pronto.querySelector('b').textContent = titulo;
      pronto.querySelector('p').textContent = x.estado === 'erro' ? x.erro : x.estado === 'desfeito' ? tx('Voltou a ser como era.') : x.estado === 'parado' ? tx('Nada mais vai mudar por esse pedido.') : x.texto;
      const acoes = pronto.querySelector('div');
      const bt = (txt, cls, fn) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = txt;
        b.className = cls;
        if (fn) b.onclick = fn;
        acoes.append(b);
        return b;
      };
      if (x.arquivos.length && x.estado !== 'desfeito') {
        if (fotos.ler(x.id)) segurar(bt(tx('Segura pra ver o antes'), 'ce-antes'), (sim) => mostrarFoto(x.id, sim));
        bt(tx('Desfazer'), '', async () => {
          const r = await postar('/midas/__copy/agente/desfazer', { id: x.id });
          if (r.erro) return diz(r.erro, 'erro');
          olharAgente();
        });
      }
      if (x.estado === 'pronto') {
        const de = document.createElement('input');
        de.placeholder = nada ? tx('Responder') : tx('Quase? Diz o que falta');
        de.setAttribute('aria-label', de.placeholder);
        de.onkeydown = (e) => {
          e.stopPropagation();
          if (e.key === 'Escape') de.blur();
          if (e.key !== 'Enter' || !de.value.trim()) return;
          const el = elDoTrabalho(x);
          if (!el) return diz(tx('Esse elemento saiu da tela. Seleciona ele e pede de novo.'), 'erro');
          const texto = de.value.trim();
          naMao = null;
          pedir(el, tx('{0} (continuação: antes pedi "{1}" e tu respondeu "{2}")', texto, x.pedido.slice(0, 300), x.texto.slice(0, 300)));
        };
        pronto.insertBefore(de, acoes);
      }
      bt(x.estado === 'pronto' && !nada ? tx('Ficou bom') : tx('Fechar'), 'ce-sim', () => {
        naMao = null;
        desenharPronto();
      });
    }
    pronto.dataset.aberto = '1';
    const el = elDoTrabalho(x);
    const r = el ? el.getBoundingClientRect() : { left: innerWidth / 2 - 160, bottom: innerHeight - 220, top: 0 };
    const h = pronto.offsetHeight;
    const w = pronto.offsetWidth;
    /* De preferência ao lado, pra não tapar o que mudou nem o que vem logo abaixo. */
    const tinta = el ? tintaDe(el) : r;
    const aoLado = el && tinta.right + 28 + w < innerWidth - 72;
    const topo = aoLado ? r.top : r.bottom + 14 + h < innerHeight ? r.bottom + 14 : r.top - h - 14;
    /* Pedido na página inteira: ao lado não existe. O cartão fica no canto de cima, onde estava o painel. */
    const toma = r.width > innerWidth * 0.8 && r.top < 60 && r.bottom > innerHeight - 50;
    if (toma) return void ((pronto.style.left = innerWidth - w - Math.min(72, innerWidth * 0.03 + 12) + 'px'), (pronto.style.top = '12px'));
    pronto.style.left = (aoLado ? tinta.right + 28 : Math.max(12, Math.min(r.left - 6, innerWidth - w - 80))) + 'px';
    pronto.style.top = Math.max(12, Math.min(topo, innerHeight - h - 12)) + 'px';
  }
  /* O que mudou, em número. Cor aparece como cor. */
  function pintarChips(mudou, chips) {
    pronto.dataset.chips = chips;
    const ul = pronto.querySelector('ul');
    if (!ul) return;
    ul.replaceChildren(
      ...mudou.map((m) => {
        const li = document.createElement('li');
        const valor = (v) => {
          if (!/^#[0-9a-f]{6,8}$/.test(v)) return String(v);
          const i = document.createElement('i');
          i.style.background = v;
          i.title = v;
          return i;
        };
        const para = document.createElement('strong');
        para.append(valor(m.para));
        li.append(m.nome + ' ', valor(m.de), ' → ', para);
        return li;
      })
    );
  }
  function mostrarFoto(id, sim) {
    const f = sim && fotos.ler(id);
    foto.dataset.aberto = f ? '1' : '0';
    if (!f) return;
    scrollTo({ top: f.y, behavior: 'instant' });
    foto.style.backgroundImage = `url(${f.src})`;
  }
  addEventListener('scroll', () => (obras.childElementCount || pronto.dataset.aberto === '1') && desenharObras(), { passive: true, capture: true });

  /* ── primeiros passos: aprende fazendo ───────────────────────────────── */
  const PASSOS = [
    ['selecionar', tx('Clica num texto da página')],
    ['ajustar', tx('Arrasta um número no painel')],
    ['pedir', tx('Pede uma mudança com as tuas palavras')],
  ];
  const comeco = document.createElement('div');
  comeco.className = 'ce-comeco';
  document.body.append(comeco);
  /* O selo do Next mora no mesmo canto. */
  if (document.querySelector('nextjs-portal')) comeco.style.marginLeft = '52px';
  function desenharComeco() {
    const feitos = estado.passos || [];
    const abre = !estado.viu && ligado && !SO_COMENTARIO;
    comeco.dataset.aberto = abre ? '1' : '0';
    if (!abre) return;
    comeco.innerHTML = MARCA + '<b>' + tx('Mexe na página de verdade') + '</b><ol></ol><button type="button">' + tx('Já sei usar') + '</button>';
    comeco.querySelector('ol').append(
      ...PASSOS.map(([k, txt]) => {
        const li = document.createElement('li');
        li.dataset.feito = feitos.includes(k) ? '1' : '';
        li.innerHTML = '<i></i>';
        li.firstChild.innerHTML = feitos.includes(k) ? ICONES.check : '';
        li.append(txt);
        return li;
      })
    );
    comeco.querySelector('button').onclick = () => {
      estado.viu = true;
      guardar();
      desenharComeco();
    };
  }
  function passo(k) {
    if (estado.viu || (estado.passos || []).includes(k)) return;
    estado.passos = [...(estado.passos || []), k];
    guardar();
    desenharComeco();
    if (estado.passos.length === PASSOS.length) {
      estado.viu = true;
      guardar();
      setTimeout(desenharComeco, 1500);
    }
  }

  let montagem = 0;
  async function montarProps() {
    const vez = ++montagem;
    const el = sel;
    props.dataset.aberto = el ? '1' : '0';
    if (!el) return props.replaceChildren();
    if (!todosTokens) {
      todosTokens = await fetch('/midas/__copy/tokens').then((x) => x.json()).then((r) => r.tokens || []).catch(() => []);
      if (vez !== montagem) return;
    }
    const texto = el.matches(ALVO);
    const seletor = seletorEstilo(el);
    const NOMES = { IMG: tx('Imagem'), SVG: tx('Ícone'), A: tx('Link'), BUTTON: tx('Botão'), SECTION: tx('Seção'), VIDEO: tx('Vídeo') };
    const cab = document.createElement('header');
    const nome = document.createElement('b');
    nome.textContent = texto ? ler(el).replace(/\s+/g, ' ') : NOMES[el.tagName.toUpperCase()] || tx('Bloco');
    cab.append(nome);
    if (texto) {
      const bt = document.createElement('button');
      bt.type = 'button';
      bt.className = 'ce-bt ce-props-editar';
      bt.innerHTML = ICONES.editar;
      bt.title = tx('Editar texto (Enter)');
      bt.setAttribute('aria-label', bt.title);
      bt.onclick = () => editar(el);
      cab.append(bt);
    }
    const com = document.createElement('button');
    com.type = 'button';
    com.className = 'ce-bt ce-props-comentar';
    com.innerHTML = ICONES.comentar;
    com.title = tx('Comentar');
    com.setAttribute('aria-label', com.title);
    com.onclick = () => {
      const r = el.getBoundingClientRect();
      abrirNota(el, Math.min(r.right, innerWidth - 40), Math.max(30, r.top));
    };
    cab.append(com);
    const partes = [cab];
    /* De fora pra dentro: clicar sobe pro bloco que contém. */
    const trilha = document.createElement('nav');
    trilha.className = 'ce-trilha';
    trilha.setAttribute('aria-label', tx('Blocos de fora'));
    const nomeDe = (x) => ({ MAIN: tx('Página'), SECTION: tx('Seção'), HEADER: tx('Topo'), FOOTER: tx('Rodapé'), NAV: tx('Menu'), UL: tx('Lista'), OL: tx('Lista'), LI: tx('Item'), A: tx('Link'), BUTTON: tx('Botão'), FORM: tx('Formulário'), ARTICLE: tx('Card') })[x.tagName] || (/flex/.test(getComputedStyle(x).display) ? (getComputedStyle(x).flexDirection.startsWith('column') ? tx('Coluna') : tx('Linha')) : /grid/.test(getComputedStyle(x).display) ? tx('Grade') : tx('Bloco'));
    for (let x = el.parentElement, n = 0; x && x !== document.body && n < 3; x = x.parentElement, n++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = nomeDe(x);
      b.onclick = () => selecionar(x);
      b.onpointerenter = () => mostrarCaixa(x);
      b.onpointerleave = esconderCaixa;
      trilha.prepend(b);
    }
    if (trilha.childElementCount) partes.push(trilha);
    const iguais = seletor ? document.querySelectorAll(seletor).length : 0;
    const avisos = [
      texto && ehModelo(el) ? tx('Tem variável: o editor abre o texto original.') : '',
      iguais > 1 ? tx('Muda os {0} iguais nesta página.', iguais) : '',
      seletor ? '' : tx('Pra mudar este bloco, deixa um comentário.'),
    ].filter(Boolean);
    if (avisos.length) {
      const p = document.createElement('p');
      p.textContent = avisos.join(' ');
      partes.push(p);
    }
    if (!SO_COMENTARIO) partes.push(secaoPedir(el));
    const rep = secaoRepetir(el);
    if (rep) partes.push(rep);
    const mexe = document.createElement('div');
    mexe.className = 'ce-mexe';
    if (seletor && props$) mexe.append(...props$.montar(el));
    partes.push(mexe);
    const trab = trabalhoEm(el);
    props.dataset.travado = trab ? '1' : '';
    for (const p of partes.slice(1)) p.inert = !!trab;
    if (trab) {
      const f = document.createElement('div');
      f.className = 'ce-travado';
      f.innerHTML = '<span></span><button type="button">' + tx('Parar') + '</button>';
      f.firstChild.textContent = tx('O agente está mexendo aqui');
      f.lastChild.onclick = () => postar('/midas/__copy/agente/parar', { id: trab.id });
      partes.splice(1, 0, f);
    }
    const rolado = props.dataset.de === (seletor || '') ? props.scrollTop : 0;
    props.dataset.de = seletor || '';
    props.replaceChildren(...partes);
    props.scrollTop = rolado;
    /* Não tapa o que está selecionado: se ele mora desse lado, o painel vai pro outro. */
    const r = tintaDe(el);
    const daDireita = estado.lado !== 'esquerda';
    const tapa = daDireita ? r.right > innerWidth - 72 - 240 && r.left > 270 : r.left < 72 + 240 && r.right < innerWidth - 270;
    props.dataset.lado = tapa === daDireita ? 'esquerda' : 'direita';
  }

  /* Ponto do clique em % do elemento: é ali que o pin fica, mesmo com a página rolando ou
     o layout mudando de largura. */
  let posNota = null;
  const pinoNovo = document.createElement('span');
  pinoNovo.className = 'ce-pino ce-pino-novo';
  pinoNovo.setAttribute('aria-hidden', 'true');
  document.body.append(pinoNovo);

  function abrirNota(el, x, y) {
    esconderCaixa();
    alvoNota = el;
    const r = el.getBoundingClientRect();
    posNota =
      r.width && r.height
        ? {
            x: Math.round(((x - r.left) / r.width) * 100),
            y: Math.round(((y - r.top) / r.height) * 100),
          }
        : null;
    /* O pin provisório mostra o número que o comentário vai ganhar. */
    const proximo = (window.__ceProximoId && window.__ceProximoId()) || '';
    pinoNovo.textContent = proximo;
    pinoNovo.style.left = x - 4 + 'px';
    pinoNovo.style.top = y - 22 + 'px';
    pinoNovo.dataset.aberto = '1';
    /* O balão nasce ao lado do pin; perto da borda, vira pro outro lado. */
    const w = 340;
    const esq = x + 26 + w > innerWidth ? x - w - 14 : x + 26;
    nota.style.left = Math.max(8, esq) + 'px';
    nota.style.top = Math.max(8, Math.min(y - 22, innerHeight - 160)) + 'px';
    nota.dataset.aberto = '1';
    notaTxt.value = '';
    notaTxt.placeholder = tx('Pedir pro agente… (Enter envia, Shift+Enter quebra linha)');
    notaTxt.focus();
  }

  /* ── alça de largura ─────────────────────────────────────────────────────
     Passar o mouse num texto editável (ou Shift+passar em qualquer elemento)
     mostra uma alça na borda direita. Arrastar muda a largura ao vivo; soltar
     grava `max-width` na regra da primeira classe do elemento no styles.css.
     Elemento centrado cresce pros dois lados, então a alça anda 2× pra ficar
     colada no dedo. */
  const alca = document.createElement('div');
  alca.className = 'ce-alca';
  alca.title = tx('arraste pra mudar a largura');
  document.body.append(alca);
  let alvoAlca = null;
  let arrastando = null;

  const classeDe = (el) => [...el.classList].find((c) => !c.startsWith('ce-') && c !== 'reveal');

  function porAlca(el) {
    alvoAlca = el;
    const r = el.getBoundingClientRect();
    alca.style.left = r.right + 2 + 'px';
    alca.style.top = r.top + r.height / 2 - 10 + 'px';
    alca.dataset.aberto = '1';
  }

  document.addEventListener('mousemove', (e) => {
    mouse = { x: e.clientX, y: e.clientY };
    if (e.altKey && sel) medir(e.target);
    else if (!e.target.closest || !e.target.closest('.ce-repetir, .ce-lado')) limparMedidas();
    if (!ligado || arrastando || espacando || editando || noCampo || comentando || rabisco.ligado || e.altKey || e.buttons || nota.dataset.aberto === '1')
      return void (naCaixa && esconderCaixa());
    const el = alvoDe(e.target);
    if (el && el !== sel) return void (el !== naCaixa && mostrarCaixa(el));
    if (naCaixa) esconderCaixa();
  });
  /* Em captura: rolagem de um painel interno também tira o elemento do lugar. */
  addEventListener(
    'scroll',
    () => {
      esconderCaixa();
      limparMedidas();
      seguir();
      posicionarCampo();
    },
    { passive: true, capture: true }
  );
  addEventListener('resize', () => (esconderCaixa(), limparMedidas(), seguir(), posicionarCampo()));

  alca.addEventListener('pointerdown', (e) => {
    if (!alvoAlca) return;
    e.preventDefault();
    try {
      alca.setPointerCapture(e.pointerId);
    } catch {
      /* evento sintético não tem ponteiro de verdade */
    }
    const el = alvoAlca;
    const r = el.getBoundingClientRect();
    const pai = el.parentElement.getBoundingClientRect();
    const centrado = Math.abs(r.left - pai.left - (pai.right - r.right)) < 3;
    const p = el.parentElement;
    const cs = getComputedStyle(p);
    const paiConteudo = p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    arrastando = {
      el,
      x0: e.clientX,
      w0: r.width,
      k: centrado ? 2 : 1,
      pai: alvoEstilo(p) && cs.maxWidth !== 'none' ? p : null,
      paiW0: p.getBoundingClientRect().width,
      paiConteudo,
    };
  });

  alca.addEventListener('pointermove', (e) => {
    if (!arrastando) return;
    const { el, x0, w0, k } = arrastando;
    const w = Math.max(40, Math.round(w0 + (e.clientX - x0) * k));
    el.style.maxWidth = w + 'px';
    el.style.width = w + 'px';
    arrastando.w = w;
    /* Pai mais estreito que o filho segura a largura, e o arraste pareceria
       quebrado. Aí o pai cresce junto, como frame com hug no Figma. */
    const pai = arrastando.pai;
    if (pai) {
      const sobra = w - arrastando.paiConteudo;
      pai.style.maxWidth = sobra > 0 ? arrastando.paiW0 + sobra + 'px' : '';
      arrastando.paiW = sobra > 0 ? arrastando.paiW0 + sobra : 0;
    }
    porAlca(el);
    diz(tx('Largura {0}px', w));
  });

  /* Arraste interrompido (Esc do sistema, toque cancelado) devolve o elemento como estava. */
  alca.addEventListener('pointercancel', () => {
    if (!arrastando) return;
    const { el, pai } = arrastando;
    arrastando = null;
    el.style.width = el.style.maxWidth = '';
    if (pai) pai.style.maxWidth = '';
    seguir();
  });
  alca.addEventListener('pointerup', () => {
    if (!arrastando) return;
    const { el, w, pai, paiW } = arrastando;
    arrastando = null;
    el.style.width = '';
    el.style.maxWidth = '';
    if (pai) pai.style.maxWidth = '';
    if (!w) return;
    const alvo = alvoEstilo(el);
    if (!alvo) {
      return diz(
        porChave()
          ? tx('esse elemento não tem chave de copy. Alt+clique e peça pra IA.')
          : tx('esse elemento não tem classe. Alt+clique e peça pra IA.'),
        'erro'
      );
    }
    const mudancas = [
      {
        tipo: 'estilo',
        chave: 'estilo:' + alvo.rotulo + ':max-width',
        seletor: alvo.seletor,
        rotulo: alvo.rotulo,
        prop: 'max-width',
        valor: w + 'px',
      },
    ];
    if (pai && paiW) {
      const ap = alvoEstilo(pai);
      mudancas.push({
        tipo: 'estilo',
        chave: 'estilo:' + ap.rotulo + ':max-width',
        seletor: ap.seletor,
        rotulo: ap.rotulo,
        prop: 'max-width',
        valor: Math.round(paiW) + 'px',
      });
    }
    pender(...mudancas);
    montarProps();
    diz(tx('Largura {0}px. Aplica pra gravar.', w));
  });

  /* ── alça de espaço (barra v3) ───────────────────────────────────────────
     A mesma ideia da alça de largura, na borda de BAIXO: arrastar pra cima ou pra baixo
     muda o espaço até o próximo bloco (margin-bottom), na grade de 4px, ao vivo. Soltar
     vira pendência como a largura, e só o "aplicar" grava (styles.css, ou pedido na fila
     num app com Tailwind). */
  const alcaEspaco = document.createElement('div');
  alcaEspaco.className = 'ce-alca ce-alca-espaco';
  alcaEspaco.title = tx('arraste pra mudar o espaço até o próximo bloco');
  document.body.append(alcaEspaco);
  let alvoEspaco = null;
  let espacando = null;

  function porAlcaEspaco(el) {
    alvoEspaco = el;
    const r = el.getBoundingClientRect();
    const mb = parseFloat(getComputedStyle(el).marginBottom) || 0;
    alcaEspaco.style.left = r.left + r.width / 2 - 10 + 'px';
    alcaEspaco.style.top = Math.max(r.bottom + 2, r.bottom + mb / 2 - 3) + 'px';
    alcaEspaco.dataset.aberto = '1';
  }
  alcaEspaco.addEventListener('pointerdown', (e) => {
    if (!alvoEspaco) return;
    e.preventDefault();
    try {
      alcaEspaco.setPointerCapture(e.pointerId);
    } catch {
      /* evento sintético */
    }
    const el = alvoEspaco;
    espacando = { el, y0: e.clientY, m0: parseFloat(getComputedStyle(el).marginBottom) || 0 };
  });
  alcaEspaco.addEventListener('pointermove', (e) => {
    if (!espacando) return;
    const { el, y0, m0 } = espacando;
    const m = Math.max(0, Math.min(400, Math.round((m0 + e.clientY - y0) / 4) * 4));
    el.style.setProperty('margin-bottom', m + 'px', 'important');
    espacando.m = m;
    porAlcaEspaco(el);
    diz(tx('Espaço abaixo {0}px', m));
  });
  alcaEspaco.addEventListener('pointercancel', () => {
    if (!espacando) return;
    espacando.el.style.removeProperty('margin-bottom');
    espacando = null;
    seguir();
  });
  alcaEspaco.addEventListener('pointerup', () => {
    if (!espacando) return;
    const { el, m, m0 } = espacando;
    espacando = null;
    el.style.removeProperty('margin-bottom');
    if (m === undefined || m === Math.round(m0)) return;
    const alvo = alvoEstilo(el);
    if (!alvo) {
      return diz(
        porChave()
          ? tx('esse elemento não tem chave de copy. Comente (C) e peça pra IA.')
          : tx('esse elemento não tem classe. Comente (C) e peça pra IA.'),
        'erro'
      );
    }
    pender({
      tipo: 'estilo',
      chave: 'estilo:' + alvo.rotulo + ':margin-bottom',
      seletor: alvo.seletor,
      rotulo: alvo.rotulo,
      prop: 'margin-bottom',
      valor: m + 'px',
    });
    montarProps();
    diz(tx('Espaço abaixo {0}px. Aplica pra gravar.', m));
  });

  async function enviarNota() {
    const el = alvoNota;
    const texto = notaTxt.value.trim();
    const pos = posNota;
    const comRabisco = rabisco.ligado && rabisco.tracos.length > 0;
    if (ditado) ditado.cancelar();
    nota.dataset.aberto = '0';
    pinoNovo.dataset.aberto = '0';
    alvoNota = null;
    notaTxt.blur();
    if (!el || (!texto && !comRabisco)) return;
    let png = '';
    if (comRabisco) {
      diz(tx('tirando a foto da tela…'));
      png = await fotoRabisco();
      modoRabisco(false);
    }
    const r = await fetch('/midas/__copy/comentar', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        pagina: PAGINA,
        seletor: seletorDe(el),
        trecho: limpar(el.innerText || el.getAttribute('alt') || '').trim(),
        texto,
        pos,
        png,
      }),
    })
      .then((x) => x.json())
      .catch((e) => ({ erro: e.message }));
    if (r.erro) return diz(tx('comentário não salvou: ') + r.erro, 'erro');
    el.classList.add('ce-comentado');
    diz(`#${r.id} enviado · o pin fica laranja quando o agente ler`);
    recarregarFila();
  }

  notaTxt.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      enviarNota();
    }
    if (e.key === 'Escape') {
      fecharNota();
      if (rabisco.ligado) modoRabisco(false);
      /* Sem o blur o foco ficava no campo escondido e as teclas (E, C, K) viravam texto. */
      notaTxt.blur();
    }
  });

  /* ── microfone: ditar o pedido em vez de digitar ──────────────────────────
     O áudio vai pro Gravador do jaques-os (o mesmo backend do Estúdio) pelo relay
     /__copy/gravador do servidor, e o texto cai no campo pra revisar antes do Enter.
     Vale no comentário (C) e no rabisco (R): os dois usam esta nota. O cliente é o
     ditado.mjs do jaques-os, copiado pelo npm run vendor:ditado. */
  const micBt = nota.querySelector('.ce-nota-mic');
  /* O foco fica no campo: Enter continua enviando depois do ditado. */
  micBt.addEventListener('mousedown', (e) => e.preventDefault());
  micBt.onclick = () => ditar();
  async function ditar() {
    try {
      if (!ditado) {
        const { criarDitado } = await import('/midas/__copy/ditado.mjs');
        ditado ||= criarDitado({
          base: '/midas/__copy/gravador',
          onEstado: (estado) => {
            micBt.dataset.estado = estado;
            micBt.setAttribute('aria-pressed', estado === 'gravando' ? 'true' : 'false');
            micBt.disabled = estado === 'mandando';
            if (estado === 'gravando') diz(tx('gravando… aperte o microfone (ou Alt+M) pra parar'));
            if (estado === 'mandando') diz('transcrevendo…');
          },
        });
      }
      /* A 2ª chamada só para a gravação; quem escreve o texto é a chamada que começou. */
      if (ditado.estado === 'gravando' || ditado.estado === 'mandando') return void ditado.alternar();
      const alvo = alvoNota;
      const texto = await ditado.alternar();
      if (nota.dataset.aberto !== '1' || alvoNota !== alvo) return;
      if (!texto) return diz(tx('não ouvi nada'));
      const antes = notaTxt.value;
      notaTxt.value = antes + (antes && !/\s$/.test(antes) ? ' ' : '') + texto;
      notaTxt.focus();
      notaTxt.setSelectionRange(notaTxt.value.length, notaTxt.value.length);
      diz('');
    } catch (e) {
      diz(tx('ditado: ') + e.message, 'erro');
    }
  }
  /* Alt+M com a nota aberta. e.code e não e.key: no Mac, Alt+M digita "µ". */
  document.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || e.code !== 'KeyM' || nota.dataset.aberto !== '1') return;
    e.preventDefault();
    ditar();
  });

  /* Com Alt apertado a mira mostra qual elemento vai receber o comentário. */
  let mira = null;
  const tirarMira = () => {
    if (mira) mira.classList.remove('ce-mira');
    mira = null;
  };
  document.addEventListener('mouseover', (e) => {
    if (!e.altKey || !ligado || e.target.closest(UI)) return tirarMira();
    tirarMira();
    mira = e.target;
    mira.classList.add('ce-mira');
  });
  document.addEventListener('keyup', (e) => {
    if (e.key === 'Alt') tirarMira();
  });

  document.addEventListener(
    'click',
    (e) => {
      if (!e.altKey || !ligado || e.target.closest(UI)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      tirarMira();
      abrirNota(e.target, e.clientX, e.clientY);
    },
    true
  );

  /* O que já está na fila aparece como pin numerado: ver barra v3 (recarregarFila). */

  /* Captura, e não bolha: o handler do site (submit, toggle do details) não
     pode nem saber que o clique aconteceu.

     Ctrl/⌘+clique é a exceção (08/10/2026, pedido do dono): o clique PASSA e o
     botão faz o que faz no ar. Com o app inteiro editável, sem isto não dava
     nem pra entrar na conta com o editor ligado. `passaProSite` segura o
     submit que esse mesmo clique dispara logo em seguida. */
  let passaProSite = false;
  document.addEventListener(
    'click',
    (e) => {
      if (ligado && (e.ctrlKey || e.metaKey) && !e.altKey) {
        passaProSite = true;
        setTimeout(() => (passaProSite = false), 0);
        return;
      }
      if (!doEditor(e)) return;
      /* O clique é da edição, nunca do site: texto dentro de card ou link não navega. */
      e.preventDefault();
      e.stopImmediatePropagation();
      if (abrirNoClique) abrirCampo(abrirNoClique);
      abrirNoClique = null;
    },
    true
  );
  /* Campo de formulário fica fora: continua dando pra digitar no site. */
  const doEditor = (e) =>
    ligado && !comentando && !e.altKey && !e.ctrlKey && !e.metaKey && !e.button &&
    !!e.target.closest && !e.target.closest(UI) && !e.target.closest('input, textarea, select');
  let abrirNoClique = null;
  /* Como no Figma: o primeiro clique seleciona, clicar de novo no selecionado edita. No
     apertar, antes do clique: menu que abre no pointerdown (Radix) não pode abrir, e o texto
     precisa ficar editável aqui pra o cursor cair onde a pessoa clicou. */
  for (const tipo of ['pointerdown', 'mousedown'])
    document.addEventListener(
      tipo,
      (e) => {
        if (!doEditor(e)) return;
        const el = alvoDe(e.target);
        if (editando && el === editando.el) return void e.stopImmediatePropagation();
        e.stopImmediatePropagation();
        if (tipo === 'pointerdown') return;
        const deNovo = el && el === sel && el.matches(ALVO);
        if (deNovo && travado(el)) return e.preventDefault();
        if (deNovo && !ehControle(el) && !ehModelo(el)) {
          abrirTexto(el);
          /* O navegador põe o cursor onde a pessoa clicou; se não pôs, a tecla não ia pra lugar nenhum. */
          return void setTimeout(() => {
            if (editando?.el !== el || el.contains(getSelection().anchorNode)) return;
            el.focus();
            getSelection().selectAllChildren(el);
          }, 0);
        }
        e.preventDefault();
        fecharTexto(true);
        if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
        if (deNovo) abrirNoClique = el;
        else selecionar(el);
      },
      true
    );
  document.addEventListener(
    'submit',
    (e) => {
      if (ligado && temCopy && !passaProSite) e.preventDefault();
    },
    true
  );

  setTimeout(() => {
    desenharComeco();
    if (!SO_COMENTARIO) olharAgente();
  }, 0);

  /* A dobra que o site esconde até o clique (`[data-isca]`, a amostra da
     /ebook) fica aberta no editor: texto fechado não se clica, e o atalho do
     painel rolaria até um nó sem caixa. */
  document.querySelectorAll('[data-isca]').forEach((e) => e.classList.add('is-aberta'));

  /* ── desfazer ─────────────────────────────────────────────────────────── */
  async function desfazer() {
    const ultimo = pilha.pop();
    botaoDesfazer().disabled = pilha.length === 0;
    if (!ultimo) return;
    /* Visual desfaz só a pendência, sem disco. Copy desfaz gravando o valor
       anterior, porque copy já foi gravada no gesto. */
    if (ultimo.tipo === 'visual') {
      for (const i of ultimo.itens) {
        if (i.anterior) pendentes.set(i.chave, i.anterior);
        else pendentes.delete(i.chave);
      }
      pintar();
      montarProps();
      return diz(tx('Desfeito'));
    }
    const agora = fonte[ultimo.chave];
    const els = daChave(ultimo.chave).filter((e) => agora === undefined || ler(e) === plano(agora));
    const r = await salvar(ultimo.chave, ultimo.valor, els[0], { desfazendo: true, locale: ultimo.locale });
    if (r && r.erro) {
      pilha.push(ultimo);
      botaoDesfazer().disabled = false;
      return;
    }
    els.forEach((e) => porTexto(e, ultimo.valor));
    montarProps();
    diz(tx('Desfeito'));
  }
  botaoDesfazer().onclick = desfazer;
  /* Ctrl+Z fora de um campo. Dentro do texto quem manda é o desfazer nativo do
     contenteditable, que é o certo enquanto a frase não foi salva. */
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !emCampo()) {
      e.preventDefault();
      desfazer();
    }
  });

  /* ── régua ────────────────────────────────────────────────────────────── */
  barra.querySelector('.ce-regua').onclick = () => {
    const abrir = !reguaAberta();
    regua.dataset.aberto = abrir ? '1' : '0';
    document.body.classList.toggle('ce-com-regua', abrir);
    if (abrir) {
      painel.dataset.aberto = '0';
      abrirFila(false);
      largura(Number(regua.dataset.w) || 375);
    }
  };
  regua.querySelector('.ce-regua-fechar').onclick = () => {
    regua.dataset.aberto = '0';
    document.body.classList.remove('ce-com-regua');
  };
  regua.querySelectorAll('header button[data-w]').forEach((b) => {
    b.onclick = () => largura(Number(b.dataset.w));
  });

  /* Tecla E pausa e retoma, fora de campo de texto (08/10/2026). Pausado, a
     página volta a se comportar como no ar: clique é clique. Dentro de um texto
     em edição o E é só uma letra, por isso a guarda. */
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'e' && e.key !== 'E') return;
    if (SO_COMENTARIO || e.ctrlKey || e.metaKey || e.altKey) return;
    const a = document.activeElement;
    if (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
    e.preventDefault();
    barra.querySelector('.ce-toggle').click();
  });

  barra.querySelector('.ce-toggle').onclick = () => ligar(!ligado);
  function ligar(sim, mudo) {
    if (!sim) (fecharTexto(true), fecharCampo(true), selecionar(null));
    ligado = sim;
    document.body.classList.toggle('ce-off', !ligado);
    const bt = barra.querySelector('.ce-toggle');
    bt.innerHTML = ICONES[ligado ? 'pausar' : 'editar'] || '';
    bt.dataset.dica = ligado ? tx('Pausar edição') : tx('Retomar edição');
    bt.setAttribute('aria-label', bt.dataset.dica);
    bt.setAttribute('aria-pressed', String(!ligado));
    if (!ligado) modoComentar(false);
    estado.pausado = !ligado;
    guardar();
    desenharComeco();
    if (!mudo) diz(ligado ? tx('Clica pra selecionar, clica de novo pra editar') : tx('Pausado: o site funciona normal. E retoma.'));
  }

  /* ── painel ────────────────────────────────────────────────────────────
     As chaves sem representação visível (alt, <title>, og:) são ~15% do SSoT e
     nenhum editor inline alcança elas. Aqui elas viram campo, e as que estão na
     tela viram atalho de rolagem em vez de campo duplicado. */
  const lista = painel.querySelector('.ce-lista');
  const busca = painel.querySelector('input');
  let carregado = false;

  async function carregar() {
    const r = await carregarFonte();
    if (!r) return diz(tx('O editor não respondeu. Sobe de novo com npm run dev.'), 'erro');
    /* Em repo com um arquivo por idioma, o painel diz de qual idioma são os
       textos: editar aqui grava nesse arquivo. */
    const id$ = painel.querySelector('.ce-idioma');
    id$.hidden = !r.locale;
    if (r.locale) id$.textContent = tx('idioma da página: ') + r.locale + tx(' · grava em ') + r.arquivo;
    const naTela = new Set(editaveis().map((el) => el.dataset.copy));
    lista.innerHTML = '';
    for (const [k, v] of Object.entries(r.chaves || {})) {
      const item = document.createElement('div');
      item.className = 'ce-item';
      item.dataset.tela = naTela.has(k) ? '1' : '0';
      item.dataset.busca = (k + ' ' + v).toLowerCase();
      const k$ = document.createElement('span');
      k$.className = 'k';
      k$.textContent = k;
      const v$ = document.createElement('div');
      v$.className = 'v';
      v$.textContent = v;
      const t$ = document.createElement('textarea');
      t$.rows = Math.min(5, Math.ceil(String(v).length / 52));
      t$.value = v;
      /* Duas chaves têm limite DURO e nenhuma delas aparece na tela, que é
         justamente por que elas apodrecem: o Google corta o título em ~60
         caracteres e a description em ~155, e ninguém nota porque o defeito
         mora no resultado de busca. O contador é a única forma de o limite
         existir na hora da escrita. */
      const teto = { 'meta.title': 60, 'meta.description': 155 }[k] || 0;
      const c$ = document.createElement('span');
      c$.className = 'ce-conta';
      const conta = () => {
        const n = t$.value.length;
        c$.textContent = teto ? `${n}/${teto}` : `${n}`;
        c$.dataset.ruim = teto && n > teto ? '1' : '0';
      };
      conta();
      t$.addEventListener('input', conta);
      t$.addEventListener('blur', () => {
        /* Compara com o arquivo de AGORA: com o valor de quando o painel abriu, a segunda
           edição da mesma linha era recusada. */
        const antes = fonte[k];
        const valor = t$.value.trim();
        if (valor && valor !== antes) gravarDoPainel(k, valor, antes);
      });
      k$.onclick = () => {
        const el = daChave(k)[0];
        if (!el) return;
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        if (ligado) setTimeout(() => editar(el), 350);
      };
      k$.append(c$);
      item.append(k$, v$, t$);
      lista.append(item);
    }
    carregado = true;
  }

  async function gravarDoPainel(k, valor, antes) {
    const els = daChave(k).filter((e) => ler(e) === plano(antes));
    const r = await salvar(k, valor, null, { antes });
    if (r && !r.erro) els.forEach((e) => porTexto(e, valor));
  }

  busca.oninput = () => {
    const q = busca.value.toLowerCase();
    lista.querySelectorAll('.ce-item').forEach((i) => {
      i.style.display = !q || i.dataset.busca.includes(q) ? '' : 'none';
    });
  };
  painel.querySelector('.ce-fechar').onclick = () => (painel.dataset.aberto = '0');
  /* A página trocou de idioma: a lista do painel é do idioma velho. */
  window.addEventListener('copy-edit:locale', () => {
    carregado = false;
    if (painel.dataset.aberto === '1') carregar();
    diz(tx('idioma da página: ') + idioma() + tx(' (os saves vão pro arquivo dele)'));
  });
  /* Painel e régua dividem a mesma borda da tela, então um fecha o outro. Dois
     painéis empilhados à direita deixariam menos página visível do que os dois
     juntos entregam, e a página é o que se está julgando. */
  barra.querySelector('.ce-chaves').onclick = async () => {
    if (!carregado) await carregar();
    const abrir = painel.dataset.aberto !== '1';
    painel.dataset.aberto = abrir ? '1' : '0';
    if (abrir) {
      regua.dataset.aberto = '0';
      abrirFila(false);
      document.body.classList.remove('ce-com-regua');
    }
  };

  /* ══ barra v2: comportamento da casca (PLAN-BARRA-V2.md) ══════════════════════════════ */

  /* Contagem vai pro tooltip do pausar, não pra um rótulo solto na barra. */
  const contar = () => {
    barra.querySelector('.ce-toggle').dataset.extra = editaveis().length + tx(' textos na tela');
  };

  /* Tooltip: nome + tecla, do lado de dentro da tela. Abre no hover e no foco do teclado. */
  function mostrarDica(bt) {
    const tecla = bt.dataset.tecla;
    dica.innerHTML = '';
    const t = document.createElement('span');
    t.textContent = bt.dataset.dica + (bt.dataset.extra ? ' · ' + bt.dataset.extra : '');
    dica.append(t);
    if (tecla) {
      const k = document.createElement('kbd');
      k.textContent = tecla;
      dica.append(k);
    }
    const r = bt.getBoundingClientRect();
    dica.dataset.aberto = '1';
    const w = dica.offsetWidth;
    const h = dica.offsetHeight;
    const praEsquerda = barra.dataset.lado !== 'esquerda';
    dica.style.left = (praEsquerda ? r.left - w - 10 : r.right + 10) + 'px';
    dica.style.top = r.top + r.height / 2 - h / 2 + 'px';
  }
  const esconderDica = () => (dica.dataset.aberto = '0');
  barra.addEventListener('pointerover', (e) => {
    const bt = e.target.closest('.ce-bt');
    contar();
    if (bt && !arrasto) mostrarDica(bt);
  });
  barra.addEventListener('pointerleave', esconderDica);
  barra.addEventListener('focusin', (e) => {
    const bt = e.target.closest('.ce-bt');
    if (bt && bt.matches(':focus-visible')) mostrarDica(bt);
  });
  barra.addEventListener('focusout', esconderDica);
  barra.addEventListener('click', esconderDica);

  /* ── modo comentário (C) ─────────────────────────────────────────────────
     O mesmo comentário do Alt+clique, sem precisar segurar tecla: liga, a mira segue o
     ponteiro, um clique abre a nota e o modo desliga. Escuta no window em captura, que roda
     antes dos handlers de document: o clique não chega no site nem no campo de edição. */
  let comentando = false;
  const comentarBt = barra.querySelector('.ce-comentar');
  function modoComentar(liga) {
    comentando = liga === undefined ? !comentando : liga;
    comentarBt.setAttribute('aria-pressed', String(comentando));
    document.body.classList.toggle('ce-comentando', comentando);
    if (!comentando) tirarMira();
    else diz(tx('clique no elemento pra comentar (Esc cancela)'));
  }
  comentarBt.onclick = () => {
    if (!ligado) barra.querySelector('.ce-toggle').click();
    modoComentar();
  };
  window.addEventListener(
    'mouseover',
    (e) => {
      if (!comentando || e.target.closest(UI)) return;
      tirarMira();
      mira = e.target;
      mira.classList.add('ce-mira');
    },
    true
  );
  for (const tipo of ['pointerdown', 'mousedown']) {
    window.addEventListener(
      tipo,
      (e) => {
        if (comentando && !e.target.closest(UI)) e.preventDefault();
      },
      true
    );
  }
  window.addEventListener(
    'click',
    (e) => {
      if (!comentando || e.target.closest(UI)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const alvo = e.target;
      modoComentar(false);
      abrirNota(alvo, e.clientX, e.clientY);
      setTimeout(() => notaTxt.focus(), 0);
    },
    true
  );

  /* ── lista de atalhos (?) ───────────────────────────────────────────── */
  const ajuda = document.createElement('div');
  ajuda.className = 'ce-ajuda';
  ajuda.setAttribute('role', 'dialog');
  ajuda.setAttribute('aria-label', tx('atalhos do editor'));
  const ATALHOS = [
    [tx('Clique'), tx('selecionar')],
    [tx('Clique de novo'), tx('editar o texto (ou Enter)')],
    ['Enter', tx('salvar o texto')],
    ['Alt', tx('medir até o que está no mouse')],
    ['Tab', tx('ir pro próximo texto')],
    ['⇧ Enter', tx('selecionar o bloco de fora')],
    [tx('Esc'), tx('cancelar ou fechar')],
    ['Shift+Enter', tx('quebrar linha')],
    ['E', tx('pausar ou retomar')],
    ['C', tx('comentar (ou Alt+clique)')],
    ['K', tx('textos sem cara (alt, title, og)')],
    ['M', tx('ver no celular')],
    ['⌘/Ctrl+Z', tx('desfazer o último save')],
    [tx('⌘/Ctrl+clique'), tx('clicar como no site')],
    ['?', tx('esta lista')],
  ];
  if (SO_COMENTARIO) {
    const DE_TEXTO = [tx('Clique'), tx('Clique de novo'), 'Enter', 'Alt', 'Tab', '⇧ Enter', 'Shift+Enter', 'E', 'K', '⌘/Ctrl+Z'];
    for (let i = ATALHOS.length - 1; i >= 0; i--) if (DE_TEXTO.includes(ATALHOS[i][0])) ATALHOS.splice(i, 1);
    ATALHOS[0] = [tx('Esc'), tx('fechar')];
  }
  ajuda.innerHTML =
    '<header>' + MARCA + '<b>' + tx('Atalhos') + '</b><button type="button" class="ce-ajuda-fechar" aria-label="' + tx('fechar') + '">' +
    (ICONES.fechar || '×') +
    '</button></header><dl></dl>';
  const dl = ajuda.querySelector('dl');
  for (const [k, v] of ATALHOS) {
    const dt = document.createElement('dt');
    const kbd = document.createElement('kbd');
    kbd.textContent = k;
    dt.append(kbd);
    const dd = document.createElement('dd');
    dd.textContent = v;
    dl.append(dt, dd);
  }
  document.body.append(ajuda);
  const ajudaAberta = (abre) => (ajuda.dataset.aberto = abre ? '1' : '0');
  barra.querySelector('.ce-atalhos').onclick = () => ajudaAberta(ajuda.dataset.aberto !== '1');
  ajuda.querySelector('.ce-ajuda-fechar').onclick = () => ajudaAberta(false);

  /* ── teclado da casca ────────────────────────────────────────────────── */
  const emCampo = () => {
    const a = document.activeElement;
    return a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
  };
  const TECLAS = { c: '.ce-comentar', k: '.ce-chaves', m: '.ce-regua', '?': '.ce-atalhos' };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (comentando) return modoComentar(false);
      if (ajuda.dataset.aberto === '1') return ajudaAberta(false);
      if (painel.dataset.aberto === '1') return (painel.dataset.aberto = '0');
      if (reguaAberta()) return regua.querySelector('.ce-regua-fechar').click();
      if (sel && !emCampo()) selecionar(null);
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || emCampo()) return;
    const acao = TECLAS[e.key === '?' ? '?' : e.key.toLowerCase()];
    const bt = acao && barra.querySelector(acao);
    if (!bt || bt.hidden) return;
    e.preventDefault();
    bt.click();
  });

  /* ── recolher e arrastar ────────────────────────────────────────────────
     Recolhida, a barra vira só o botão de menu. Arrastada pelo menu, ela gruda no canto
     mais perto (quatro cantos, como a toolbar da Vercel) e lembra onde ficou. */
  const GUARDA = 'ce-barra-v2';
  const estado = (() => {
    try {
      return JSON.parse(localStorage.getItem(GUARDA)) || {};
    } catch {
      return {};
    }
  })();
  const guardar = () => {
    try {
      localStorage.setItem(GUARDA, JSON.stringify(estado));
    } catch {
      /* modo privado: a posição só não persiste */
    }
  };
  /* Nome próprio: `aplicar` já é o que grava as alterações pendentes. Com o mesmo nome, esta
     declaração (que vem depois) tomava o lugar dela e o botão "aplicar" não gravava nada. */
  function aplicarPosicao() {
    barra.dataset.lado = estado.lado || 'direita';
    barra.dataset.altura = estado.altura || 'baixo';
    barra.dataset.recolhida = estado.recolhida ? '1' : '0';
    const menu = barra.querySelector('.ce-menu');
    menu.setAttribute('aria-expanded', String(!estado.recolhida));
    menu.dataset.dica = estado.recolhida ? tx('Abrir editor') : tx('Recolher (arraste pra mover)');
    menu.setAttribute('aria-label', menu.dataset.dica);
    document.body.dataset.ceLado = barra.dataset.lado;
  }
  aplicarPosicao();
  if (estado.pausado && !SO_COMENTARIO) ligar(false, true);
  let arrasto = null;
  const menuBt = barra.querySelector('.ce-menu');
  menuBt.addEventListener('pointerdown', (e) => {
    arrasto = { x: e.clientX, y: e.clientY, moveu: false };
    menuBt.setPointerCapture(e.pointerId);
  });
  menuBt.addEventListener('pointermove', (e) => {
    if (!arrasto) return;
    if (!arrasto.moveu && Math.hypot(e.clientX - arrasto.x, e.clientY - arrasto.y) < 6) return;
    arrasto.moveu = true;
    esconderDica();
    barra.classList.add('ce-arrastando');
    barra.style.left = e.clientX - barra.offsetWidth / 2 + 'px';
    barra.style.top = e.clientY - barra.offsetHeight + 18 + 'px';
    barra.style.right = barra.style.bottom = 'auto';
  });
  menuBt.addEventListener('pointerup', (e) => {
    const a = arrasto;
    arrasto = null;
    if (!a) return;
    barra.classList.remove('ce-arrastando');
    barra.style.left = barra.style.top = barra.style.right = barra.style.bottom = '';
    if (a.moveu) {
      estado.lado = e.clientX < innerWidth / 2 ? 'esquerda' : 'direita';
      estado.altura = e.clientY < innerHeight / 2 ? 'cima' : 'baixo';
    } else {
      estado.recolhida = !estado.recolhida;
    }
    guardar();
    aplicarPosicao();
  });
  /* Teclado: Enter/Espaço no menu recolhe, como o clique. */
  menuBt.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    estado.recolhida = !estado.recolhida;
    guardar();
    aplicarPosicao();
  });

  /* ══ barra v3: o ciclo designer ↔ agente (PLAN-BARRA-V3.md) ═══════════════════════════
     Cada comentário vira um pin numerado no elemento e um card no painel de comentários
     (F). O agente lê a mesma fila (GET /__copy/comentarios?todas=1), responde na thread e
     marca feito; a barra busca de novo a cada 5s e mostra a resposta sem recarregar. */

  const fila = { itens: [], filtro: 'abertos', foco: null };
  const pinos = document.createElement('div');
  pinos.className = 'ce-pinos';
  document.body.append(pinos);

  const filaPainel = document.createElement('aside');
  filaPainel.className = 'ce-fila';
  filaPainel.setAttribute('aria-label', tx('comentários'));
  filaPainel.innerHTML =
    '<header><b>' + tx('Comentários') + '</b>' +
    '<div class="ce-abas" role="tablist">' +
    '<button type="button" data-filtro="abertos" aria-selected="true">' + tx('Abertos') + '</button>' +
    '<button type="button" data-filtro="feitos" aria-selected="false">' + tx('Feitos') + '</button>' +
    '<button type="button" data-filtro="todos" aria-selected="false">' + tx('Todos') + '</button>' +
    '</div>' +
    '<button type="button" class="ce-fila-fechar" aria-label="' + tx('fechar') + '">' +
    (ICONES.fechar || '×') +
    '</button></header>' +
    '<div class="ce-fila-lista"></div>' +
    '<footer>' + tx('Tecla {0} num elemento pra comentar. O agente responde aqui.', '<kbd>C</kbd>') + '</footer>';
  document.body.append(filaPainel);
  const filaLista = filaPainel.querySelector('.ce-fila-lista');

  const filaAberta = () => filaPainel.dataset.aberto === '1';
  function abrirFila(abre, foco) {
    filaPainel.dataset.aberto = abre ? '1' : '0';
    filaBt.setAttribute('aria-pressed', String(abre));
    if (foco !== undefined) fila.foco = foco;
    if (abre) desenharFila();
    /* Fechou com o foco num campo do painel: sem o blur, as próximas teclas (C, F, E)
       viravam texto da resposta escondida. */
    else if (filaPainel.contains(document.activeElement)) document.activeElement.blur();
  }

  /* Elemento de um comentário. Seletor que não parseia mais devolve null: o card
     continua no painel (sem pin), e o .md segue sendo a verdade. */
  function elDe(c) {
    try {
      return document.querySelector(c.seletor);
    } catch {
      return null;
    }
  }

  async function recarregarFila() {
    const pagina = PAGINA;
    const r = await fetch('/midas/__copy/comentarios?pagina=' + encodeURIComponent(pagina))
      .then((x) => x.json())
      .catch(() => null);
    if (!r || pagina !== PAGINA) return;
    const antes = JSON.stringify(fila.itens);
    /* Servidor de versão anterior (editor já no ar quando a barra mudou no disco)
       manda o item sem id e sem thread: completa aqui em vez de quebrar a página. */
    const velhos = new Map(fila.itens.map((c) => [c.id, c]));
    fila.itens = (r.itens || []).map((c, i) => ({
      ...c,
      estado: c.estado || (c.feito ? 'feito' : 'aberto'),
      id: c.id ?? i + 1,
      trecho: c.trecho || '',
      respostas: Array.isArray(c.respostas) ? c.respostas : [],
      semThread: c.id == null,
    }));
    if (JSON.stringify(fila.itens) === antes) return posicionarPinos();
    /* O designer fica sabendo, sem abrir nada, quando o agente pega, responde ou termina. */
    if (velhos.size) {
      const feitos = [];
      const respondidos = [];
      const lidos = [];
      for (const c of fila.itens) {
        const v = velhos.get(c.id);
        if (!v) continue;
        const iaAntes = v.respostas.filter((x) => x.autor === 'ia').length;
        const iaAgora = c.respostas.filter((x) => x.autor === 'ia').length;
        if (v.estado !== 'feito' && c.estado === 'feito') feitos.push('#' + c.id);
        else if (iaAgora > iaAntes) respondidos.push('#' + c.id);
        else if (v.estado === 'aberto' && c.estado === 'lido') lidos.push('#' + c.id);
      }
      /* Uma frase só por rodada, a mais importante primeiro. */
      const lista = (xs) => xs.join(', ');
      const partes = [];
      if (feitos.length) partes.push(tx('{0} feito pelo agente', lista(feitos)));
      if (respondidos.length) partes.push(tx('o agente respondeu {0}', lista(respondidos)));
      if (lidos.length) partes.push(tx('o agente leu {0}', lista(lidos)));
      if (partes.length) diz(partes.join(' · '), 'agente');
    }
    const abertos = fila.itens.filter((c) => !c.feito).length;
    filaBt.dataset.extra = abertos ? (abertos === 1 ? tx('1 aberto') : tx('{0} abertos', abertos)) : tx('nenhum aberto');
    filaBt.dataset.n = abertos || '';
    desenharPinos();
    if (filaAberta()) desenharFila();
  }

  const ROTULO_ESTADO = { aberto: tx('aguardando o agente'), lido: tx('o agente leu'), feito: tx('feito') };
  window.__ceProximoId = () => fila.itens.reduce((n, c) => Math.max(n, c.id), 0) + 1;

  /* Passar o mouse no pin mostra o pedido e a última resposta, sem abrir o painel. */
  const previa = document.createElement('div');
  previa.className = 'ce-previa';
  previa.setAttribute('role', 'tooltip');
  document.body.append(previa);
  function mostrarPrevia(p, c) {
    previa.innerHTML = '';
    const est = document.createElement('span');
    est.className = 'ce-estado';
    est.dataset.estado = c.estado;
    est.textContent = ROTULO_ESTADO[c.estado];
    const t = document.createElement('p');
    t.textContent = c.texto;
    previa.append(est, t);
    if (c.rabisco) previa.append(miniRabisco(c));
    const ultima = c.respostas[c.respostas.length - 1];
    if (ultima) {
      const u = document.createElement('p');
      u.className = 'ce-previa-resp';
      u.textContent = (ultima.autor === 'ia' ? tx('Agente: ') : tx('Você: ')) + ultima.texto;
      previa.append(u);
    }
    const r = p.getBoundingClientRect();
    previa.dataset.aberto = '1';
    const w = previa.offsetWidth;
    previa.style.left = Math.min(innerWidth - w - 8, r.right + 8) + 'px';
    previa.style.top = Math.max(8, r.top - 4) + 'px';
  }

  /* ── pins ─────────────────────────────────────────────────────────────── */
  function desenharPinos() {
    pinos.innerHTML = '';
    document.querySelectorAll('.ce-comentado').forEach((el) => el.classList.remove('ce-comentado'));
    for (const c of fila.itens) {
      if (c.feito && fila.filtro === 'abertos') continue;
      const el = elDe(c);
      if (!el) continue;
      const p = document.createElement('button');
      p.type = 'button';
      p.className = 'ce-pino';
      p.dataset.id = c.id;
      p.dataset.feito = c.feito ? '1' : '';
      p.dataset.estado = c.estado;
      const ultima = c.respostas[c.respostas.length - 1];
      p.dataset.ia = ultima && ultima.autor === 'ia' && !c.feito ? '1' : '';
      p.textContent = c.id;
      p.setAttribute('aria-label', tx('comentário {0} ({1}): {2}', c.id, ROTULO_ESTADO[c.estado], c.texto));
      p.onclick = () => abrirFila(true, c.id);
      p.onmouseenter = () => {
        el.classList.add('ce-mira');
        mostrarPrevia(p, c);
      };
      p.onmouseleave = () => {
        el.classList.remove('ce-mira');
        previa.dataset.aberto = '0';
      };
      pinos.append(p);
      if (!c.feito) el.classList.add('ce-comentado');
    }
    posicionarPinos();
  }
  function posicionarPinos() {
    for (const p of pinos.children) {
      const c = fila.itens.find((x) => x.id === Number(p.dataset.id));
      const el = c && elDe(c);
      const r = el && el.getBoundingClientRect();
      if (!r || (!r.width && !r.height)) {
        p.hidden = true;
        continue;
      }
      p.hidden = false;
      /* Com ponto salvo, o pin fica onde o designer clicou (a ponta do balão no ponto);
         comentário antigo, sem ponto, fica no canto de cima do elemento. */
      const x = c.pos ? r.left + (r.width * c.pos.x) / 100 : r.right - 6;
      const y = c.pos ? r.top + (r.height * c.pos.y) / 100 : r.top;
      p.style.left = Math.min(innerWidth - 26, Math.max(4, x - 4)) + 'px';
      p.style.top = Math.max(4, y - 22) + 'px';
    }
  }
  let rafPinos = 0;
  const agendarPinos = () => {
    cancelAnimationFrame(rafPinos);
    rafPinos = requestAnimationFrame(posicionarPinos);
  };
  addEventListener('scroll', agendarPinos, { passive: true, capture: true });
  addEventListener('resize', agendarPinos);

  /* ── painel de comentários ───────────────────────────────────────────── */
  async function postarFila(rota, corpo) {
    const r = await fetch(rota, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(corpo),
    })
      .then((x) => x.json())
      .catch((e) => ({ erro: e.message }));
    if (r.erro) diz(r.erro, 'erro');
    else await recarregarFila();
    return r;
  }

  function desenharFila() {
    const lista = fila.itens.filter((c) =>
      fila.filtro === 'abertos' ? !c.feito : fila.filtro === 'feitos' ? c.feito : true
    );
    filaLista.innerHTML = '';
    if (!lista.length) {
      const v = document.createElement('p');
      v.className = 'ce-vazio';
      v.textContent =
        fila.filtro === 'abertos' ? tx('Nada aberto nesta página.') : tx('Nenhum comentário aqui.');
      filaLista.append(v);
      return;
    }
    for (const c of lista) filaLista.append(card(c));
    /* O foco vale pra um desenho só: se o card não está nesta aba, o pedido morre aqui
       (senão uma troca de aba depois roubava o foco pra uma resposta escondida). */
    const id = fila.foco;
    fila.foco = null;
    const foco = id && filaLista.querySelector(`[data-id="${id}"]`);
    if (foco) {
      foco.scrollIntoView({ block: 'nearest' });
      foco.classList.add('ce-card-foco');
      setTimeout(() => filaAberta() && foco.querySelector('textarea')?.focus(), 0);
    }
  }

  function card(c) {
    const art = document.createElement('article');
    art.className = 'ce-card';
    art.dataset.id = c.id;
    art.dataset.feito = c.feito ? '1' : '';
    const topo = document.createElement('div');
    topo.className = 'ce-card-topo';
    const n = document.createElement('span');
    n.className = 'ce-card-n';
    n.textContent = c.id;
    const onde = document.createElement('span');
    onde.className = 'ce-card-onde';
    onde.textContent = c.trecho ? `“${c.trecho}”` : c.seletor;
    onde.title = c.seletor;
    const st = document.createElement('button');
    st.type = 'button';
    st.className = 'ce-card-status';
    st.innerHTML = (c.feito ? ICONES.reabrir : ICONES.check) || '';
    st.append(' ' + (c.feito ? tx('Reabrir') : tx('Feito')));
    st.onclick = () => postarFila('/midas/__copy/comentario/status', { id: c.id, feito: !c.feito });
    const chip = document.createElement('span');
    chip.className = 'ce-estado';
    chip.dataset.estado = c.estado;
    chip.textContent = ROTULO_ESTADO[c.estado];
    topo.append(n, onde, chip);
    if (agente.disponivel && !c.feito && !c.semThread) {
      const ja = document.createElement('button');
      ja.type = 'button';
      ja.className = 'ce-card-status ce-card-ja';
      ja.textContent = tx('Pedir agora');
      ja.onclick = () => {
        const el = elDe(c);
        abrirFila(false);
        fazer(c.id, el ? medidasDe(el) : '', null, el);
      };
      topo.append(ja);
    }
    topo.append(st);

    const msgs = document.createElement('div');
    msgs.className = 'ce-thread';
    const msg = (autor, texto) => {
      const m = document.createElement('p');
      m.className = 'ce-msg';
      m.dataset.autor = autor;
      const quem = document.createElement('b');
      quem.textContent = autor === 'ia' ? tx('Agente') : tx('Você');
      m.append(quem, document.createTextNode(texto));
      return m;
    };
    /* O pedido do designer é editável (lápis) e apagável (lixeira). Editar devolve pra
       "aguardando o agente": ele precisa ler de novo. */
    const pedido = msg('designer', c.texto);
    pedido.classList.add('ce-pedido');
    const acoes = document.createElement('span');
    acoes.className = 'ce-msg-acoes';
    const btEditar = document.createElement('button');
    btEditar.type = 'button';
    btEditar.setAttribute('aria-label', tx('editar comentário'));
    btEditar.innerHTML = ICONES.editar || '✎';
    const btApagar = document.createElement('button');
    btApagar.type = 'button';
    btApagar.setAttribute('aria-label', tx('apagar comentário'));
    btApagar.innerHTML = ICONES.apagar || '×';
    acoes.append(btEditar, btApagar);
    pedido.querySelector('b').append(acoes);
    btEditar.onclick = () => {
      const ed = document.createElement('textarea');
      ed.className = 'ce-editar';
      ed.value = c.texto;
      ed.rows = 2;
      pedido.replaceChildren(pedido.querySelector('b'), ed);
      ed.focus();
      ed.setSelectionRange(ed.value.length, ed.value.length);
      ed.addEventListener('keydown', async (e) => {
        e.stopPropagation();
        if (e.key === 'Escape') return desenharFila();
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          const texto = ed.value.trim();
          if (texto && texto !== c.texto) {
            fila.foco = c.id;
            await postarFila('/midas/__copy/comentario/editar', { id: c.id, texto });
          } else desenharFila();
        }
      });
    };
    btApagar.onclick = async () => {
      if (btApagar.dataset.confirma !== '1') {
        btApagar.dataset.confirma = '1';
        btApagar.setAttribute('aria-label', tx('clique de novo pra apagar'));
        diz(tx('clique de novo na lixeira pra apagar o #{0}', c.id));
        setTimeout(() => delete btApagar.dataset.confirma, 3000);
        return;
      }
      await postarFila('/midas/__copy/comentario/apagar', { id: c.id });
      diz(`#${c.id} apagado`);
    };
    msgs.append(pedido);
    if (c.rabisco) msgs.append(miniRabisco(c));
    for (const r of c.respostas) msgs.append(msg(r.autor, r.texto));

    const form = document.createElement('form');
    form.className = 'ce-responder';
    const ta = document.createElement('textarea');
    ta.rows = 1;
    ta.placeholder = c.feito ? tx('Reabrir com um pedido…') : tx('Responder…');
    const enviar = document.createElement('button');
    enviar.type = 'submit';
    enviar.setAttribute('aria-label', tx('enviar resposta'));
    enviar.innerHTML = ICONES.enviar || '→';
    form.append(ta, enviar);
    form.onsubmit = async (e) => {
      e.preventDefault();
      const texto = ta.value.trim();
      if (!texto) return;
      ta.value = '';
      fila.foco = c.id;
      /* Responder num feito é dizer "ainda não": reabre junto. */
      if (c.feito) await postarFila('/midas/__copy/comentario/status', { id: c.id, feito: false, texto });
      else await postarFila('/midas/__copy/comentario/responder', { id: c.id, texto });
    };
    ta.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        form.requestSubmit();
      }
      /* Esc com rascunho só sai do campo; com o campo vazio fecha o painel. */
      if (e.key === 'Escape') {
        if (ta.value.trim()) ta.blur();
        else abrirFila(false);
      }
    });

    /* Passar o mouse no card acende o elemento; clicar leva até ele. */
    art.addEventListener('mouseenter', () => elDe(c)?.classList.add('ce-mira'));
    art.addEventListener('mouseleave', () => elDe(c)?.classList.remove('ce-mira'));
    topo.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      const el = elDe(c);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      else diz(tx('#{0}: o elemento não está mais na página (seletor {1})', c.id, c.seletor));
    });

    art.append(topo, msgs, form);
    return art;
  }

  filaPainel.querySelector('.ce-abas').addEventListener('click', (e) => {
    const b = e.target.closest('[data-filtro]');
    if (!b) return;
    fila.filtro = b.dataset.filtro;
    for (const x of filaPainel.querySelectorAll('[data-filtro]'))
      x.setAttribute('aria-selected', String(x === b));
    desenharPinos();
    desenharFila();
  });
  filaPainel.querySelector('.ce-fila-fechar').onclick = () => abrirFila(false);

  /* Botão da fila na pílula, logo depois do comentar. */
  const grupo = barra.querySelector('.ce-grupo');
  grupo.querySelector('.ce-comentar').insertAdjacentHTML(
    'afterend',
    botao('ce-fila-bt', 'fila', tx('Comentários'), 'F', 'aria-pressed="false"')
  );
  const filaBt = grupo.querySelector('.ce-fila-bt');
  filaBt.onclick = () => abrirFila(!filaAberta());

  /* ── troca de rota sem recarregar (Next, React Router) ────────────────────
     A barra ficava presa na página em que subiu: o texto novo não editava, e o comentário
     ia pra rota errada. Olhar a URL é mais simples e mais robusto do que interceptar o
     history, que o próprio roteador já remenda. */
  async function sincronizarPagina() {
    if (location.pathname === PAGINA) return;
    fecharTexto(true);
    fecharCampo(true);
    fecharNota();
    esconderCaixa();
    selecionar(null);
    PAGINA = location.pathname;
    fila.itens = [];
    pinos.innerHTML = '';
    fonte = {};
    carregado = false;
    regua.dataset.chave = '';
    recarregarFila();
    if (reguaAberta()) recarregarRegua();
    const r = await carregarFonte();
    if (r && painel.dataset.aberto === '1') carregar();
  }
  setInterval(sincronizarPagina, 300);
  /* O arquivo pode mudar por fora (o agente, outra aba, git): o texto da tela muda junto e o
     mapa do arquivo precisa acompanhar. */
  let fonteT = null;
  new MutationObserver((ms) => {
    /* Com o aviso do servidor não precisa; sem ele, só quando muda um texto do editor. */
    if (aoVivo || !ms.some((m) => (m.target.nodeType === 1 ? m.target : m.target.parentElement)?.closest('[data-copy]:not([data-ce-editando])'))) return;
    clearTimeout(fonteT);
    fonteT = setTimeout(carregarFonte, 500);
  }).observe(document.body, { subtree: true, childList: true, characterData: true });
  addEventListener('focus', carregarFonte);
  carregarFonte();

  recarregarFila();
  setInterval(() => {
    if (document.hidden || aoVivo) return;
    recarregarFila();
    if (!SO_COMENTARIO) olharAgente();
  }, 5000);
  ouvir();

  /* ── command palette (⌘K) ───────────────────────────────────────────────
     Uma caixa, três tipos de resultado: ações da barra, textos editáveis da página (pela
     chave ou pelo texto) e comentários. Setas navegam, Enter executa, Esc fecha. */
  const paleta = document.createElement('div');
  paleta.className = 'ce-paleta';
  paleta.setAttribute('role', 'dialog');
  paleta.setAttribute('aria-label', tx('buscar no editor'));
  paleta.innerHTML =
    '<div class="ce-paleta-caixa">' +
    '<label>' +
    (ICONES.busca || '') +
    '<input type="text" placeholder="' + tx('Buscar texto, chave, comentário ou ação…') + '" aria-label="' + tx('buscar') + '"></label>' +
    '<ul role="listbox"></ul>' +
    '<footer><kbd>↑↓</kbd> ' + tx('navegar') + ' <kbd>Enter</kbd> ' + tx('abrir') + ' <kbd>Esc</kbd> ' + tx('fechar') + '</footer>' +
    '</div>';
  document.body.append(paleta);
  const pInput = paleta.querySelector('input');
  const pLista = paleta.querySelector('ul');
  let pItens = [];
  let pSel = 0;

  const ACOES = [
    [tx('Pausar ou retomar a edição'), 'E', '.ce-toggle'],
    [tx('Comentar um elemento'), 'C', '.ce-comentar'],
    [tx('Abrir comentários'), 'F', '.ce-fila-bt'],
    [tx('Textos sem cara (alt, title, og)'), 'K', '.ce-chaves'],
    [tx('Ver no celular'), 'M', '.ce-regua'],
    [tx('Desfazer o último save'), '⌘Z', '.ce-desfazer'],
    [tx('Rabiscar na tela'), 'R', '.ce-rabiscar'],
    [tx('Atalhos'), '?', '.ce-atalhos'],
  ].filter(([, , sel]) => !SO_COMENTARIO || !SEM_TEXTO.includes(sel));

  const norm = (t) =>
    String(t || '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase();

  function fonteDaPaleta() {
    const out = ACOES.map(([rot, tecla, sel]) => ({
      tipo: tx('ação'),
      rotulo: rot,
      tecla,
      busca: rot,
      fazer: () => barra.querySelector(sel)?.click(),
    }));
    const acao = (rotulo, busca, url, corpo) =>
      out.push({ tipo: tx('ação'), rotulo, busca: rotulo + ' ' + busca, fazer: () => postar(url, corpo).then((r) => (r.erro ? diz(r.erro, 'erro') : /idioma/.test(url) ? location.reload() : diz(rotulo))) });
    for (const a of agente.outros || []) acao(tx('Usar o {0} como agente', a.nome), 'agente agent', '/midas/__copy/agente/trocar', { qual: a.qual });
    /* Página de demonstração tem um idioma só. */
    const { fixo, idioma } = window.__midas || {};
    if (fixo);
    else if (idioma === 'en') acao(tx('Editor em português'), 'idioma language', '/midas/__copy/idioma', { idioma: 'pt' });
    else acao(tx('Editor in English'), 'idioma language', '/midas/__copy/idioma', { idioma: 'en' });
    for (const c of fila.itens) {
      out.push({
        tipo: c.feito ? tx('feito') : c.estado === 'lido' ? tx('agente leu') : tx('comentário'),
        rotulo: `#${c.id} ${c.texto}`,
        busca: `#${c.id} ${c.texto} ${c.trecho}`,
        fazer: () => abrirFila(true, c.id),
      });
    }
    for (const el of editaveis()) {
      const texto = ler(el).replace(/\s+/g, ' ');
      if (!texto) continue;
      out.push({
        tipo: tx('texto'),
        rotulo: texto.slice(0, 90),
        detalhe: el.dataset.copy,
        busca: `${texto} ${el.dataset.copy}`,
        fazer: () => {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.classList.add('ce-mira');
          setTimeout(() => el.classList.remove('ce-mira'), 1200);
          if (ligado) setTimeout(() => editar(el), 350);
        },
      });
    }
    return out;
  }

  function filtrarPaleta() {
    const q = norm(pInput.value.trim());
    const todos = fonteDaPaleta();
    pItens = q ? todos.filter((i) => norm(i.busca).includes(q)) : todos;
    pItens = pItens.slice(0, 60);
    pSel = 0;
    pLista.innerHTML = '';
    pItens.forEach((it, i) => {
      const li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.dataset.i = i;
      const tipo = document.createElement('span');
      tipo.className = 'ce-p-tipo';
      tipo.textContent = it.tipo;
      const rot = document.createElement('span');
      rot.className = 'ce-p-rot';
      rot.textContent = it.rotulo;
      li.append(tipo, rot);
      if (it.detalhe || it.tecla) {
        const d = document.createElement(it.tecla ? 'kbd' : 'span');
        d.className = 'ce-p-det';
        d.textContent = it.tecla || it.detalhe;
        li.append(d);
      }
      li.onmousemove = () => marcarPaleta(i);
      li.onclick = () => executarPaleta(i);
      pLista.append(li);
    });
    if (!pItens.length) pLista.innerHTML = '<li class="ce-p-vazio">' + tx('Nada encontrado.') + '</li>';
    marcarPaleta(0);
  }
  function marcarPaleta(i) {
    pSel = Math.max(0, Math.min(i, pItens.length - 1));
    for (const li of pLista.children) li.setAttribute('aria-selected', String(Number(li.dataset.i) === pSel));
    pLista.children[pSel]?.scrollIntoView({ block: 'nearest' });
  }
  function executarPaleta(i) {
    const it = pItens[i];
    abrirPaleta(false);
    if (it) setTimeout(it.fazer, 0);
  }
  const paletaAberta = () => paleta.dataset.aberto === '1';
  function abrirPaleta(abre) {
    paleta.dataset.aberto = abre ? '1' : '0';
    if (abre) {
      pInput.value = '';
      filtrarPaleta();
      /* Foco na hora (a caixa já está visível): com setTimeout, quem digitasse rápido
         mandava as letras pros atalhos da barra (o "e" de "celular" pausava a edição). */
      pInput.focus();
    } else pInput.blur();
  }
  pInput.addEventListener('input', filtrarPaleta);
  pInput.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'ArrowDown') (e.preventDefault(), marcarPaleta(pSel + 1));
    else if (e.key === 'ArrowUp') (e.preventDefault(), marcarPaleta(pSel - 1));
    else if (e.key === 'Enter') (e.preventDefault(), executarPaleta(pSel));
    else if (e.key === 'Escape') abrirPaleta(false);
  });
  paleta.addEventListener('mousedown', (e) => {
    if (e.target === paleta) abrirPaleta(false);
  });

  /* Teclas novas: ⌘/Ctrl+K e F. Em captura, antes do teclado da v2, pra o ⌘K valer até
     com foco num texto editável (é a saída rápida de qualquer lugar). */
  document.addEventListener(
    'keydown',
    (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        e.stopImmediatePropagation();
        abrirPaleta(!paletaAberta());
        return;
      }
      if (paletaAberta() && e.target !== pInput) {
        if (e.key === 'Escape') abrirPaleta(false);
        else pInput.focus();
        e.stopImmediatePropagation();
        return;
      }
      if (e.key === 'Escape' && filaAberta() && !paletaAberta()) {
        const a = document.activeElement;
        if (a && filaPainel.contains(a) && a.tagName === 'TEXTAREA') return;
        e.stopImmediatePropagation();
        abrirFila(false);
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey || emCampo()) return;
      if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        e.stopImmediatePropagation();
        filaBt.click();
      }
    },
    true
  );

  /* ══ rabisco (R) ══════════════════════════════════════════════════════════════════════
     Uma camada por cima da página recebe o traço (perfect-freehand, o mesmo do tldraw).
     Soltou o traço, abre a nota no meio do rabisco: dá pra seguir rabiscando antes de
     escrever. Enter envia a foto da tela COM o rabisco (modern-screenshot), que vira um
     comentário com pin, igual aos outros, e um PNG em docs/comentarios/<n>.png pro agente.
     As duas libs só carregam no primeiro R. */
  const SVGNS = 'http://www.w3.org/2000/svg';
  const COR_RABISCO = '#ff9a3c';
  const TRACO = { size: 7, thinning: 0.55, smoothing: 0.5, streamline: 0.45, simulatePressure: true };
  const rabisco = { ligado: false, tracos: [], atual: null, lib: null };
  const tela = document.createElementNS(SVGNS, 'svg');
  tela.setAttribute('class', 'ce-tela');
  tela.setAttribute('aria-hidden', 'true');
  document.body.append(tela);

  async function libsRabisco() {
    if (!rabisco.lib) {
      const [f, s] = await Promise.all([import('/midas/__copy/freehand.mjs'), import('/midas/__copy/screenshot.mjs')]);
      rabisco.lib = { getStroke: f.getStroke || f.default, domToCanvas: s.domToCanvas };
    }
    return rabisco.lib;
  }

  /* Contorno do perfect-freehand → path SVG (a função do README da lib). */
  const media = (a, b) => (a + b) / 2;
  function pathDe(pts) {
    const c = rabisco.lib.getStroke(pts, TRACO);
    if (c.length < 4) return '';
    let a = c[0];
    let b = c[1];
    let d = `M${a[0].toFixed(1)},${a[1].toFixed(1)} Q${b[0].toFixed(1)},${b[1].toFixed(1)} ${media(b[0], c[2][0]).toFixed(1)},${media(b[1], c[2][1]).toFixed(1)} T`;
    for (let i = 2; i < c.length - 1; i++) {
      a = c[i];
      b = c[i + 1];
      d += `${media(a[0], b[0]).toFixed(1)},${media(a[1], b[1]).toFixed(1)} `;
    }
    return d + 'Z';
  }

  function limparTela() {
    rabisco.tracos = [];
    rabisco.atual = null;
    tela.replaceChildren();
  }

  function modoRabisco(liga) {
    rabisco.ligado = liga === undefined ? !rabisco.ligado : liga;
    rabiscarBt.setAttribute('aria-pressed', String(rabisco.ligado));
    document.body.classList.toggle('ce-rabiscando', rabisco.ligado);
    if (rabisco.ligado) {
      if (comentando) modoComentar(false);
      libsRabisco().catch((e) => diz(tx('rabisco não carregou: ') + e.message, 'erro'));
      diz(tx('arraste pra rabiscar · Enter envia · Esc cancela · ⌘Z tira o último traço'));
    } else {
      limparTela();
    }
  }

  /* O elemento debaixo do meio do rabisco: é nele que o pin fica. */
  function alvoDoRabisco() {
    const xs = rabisco.tracos.flatMap((t) => t.pts.map((p) => p[0]));
    const ys = rabisco.tracos.flatMap((t) => t.pts.map((p) => p[1]));
    const x = media(Math.min(...xs), Math.max(...xs));
    const y = media(Math.min(...ys), Math.max(...ys));
    const el = document.elementsFromPoint(x, y).find((n) => !n.closest(UI)) || document.body;
    return { el, x, y };
  }

  tela.addEventListener('pointerdown', (e) => {
    if (!rabisco.ligado || !rabisco.lib || e.button !== 0) return;
    e.preventDefault();
    tela.setPointerCapture(e.pointerId);
    const path = document.createElementNS(SVGNS, 'path');
    path.setAttribute('fill', COR_RABISCO);
    tela.append(path);
    rabisco.atual = { pts: [[e.clientX, e.clientY, e.pressure || 0.5]], path };
  });
  tela.addEventListener('pointermove', (e) => {
    const t = rabisco.atual;
    if (!t) return;
    for (const ev of e.getCoalescedEvents ? e.getCoalescedEvents() : [e])
      t.pts.push([ev.clientX, ev.clientY, ev.pressure || 0.5]);
    t.path.setAttribute('d', pathDe(t.pts));
  });
  const soltarTraco = () => {
    const t = rabisco.atual;
    rabisco.atual = null;
    if (!t) return;
    if (t.pts.length < 2) t.pts.push([t.pts[0][0] + 0.5, t.pts[0][1] + 0.5, 0.5]);
    t.path.setAttribute('d', pathDe(t.pts));
    rabisco.tracos.push(t);
    const { el, x, y } = alvoDoRabisco();
    if (nota.dataset.aberto === '1') {
      /* Nota já aberta: só troca o alvo, sem apagar o que foi escrito. */
      const texto = notaTxt.value;
      abrirNota(el, x, y);
      notaTxt.value = texto;
    } else abrirNota(el, x, y);
    notaTxt.placeholder = tx('O que é esse rabisco? (Enter envia, pode seguir rabiscando)');
  };
  tela.addEventListener('pointerup', soltarTraco);
  tela.addEventListener('pointercancel', soltarTraco);

  /* A foto: a página sem a casca do editor, cortada no que está na tela, com os traços
     pintados por cima. Se a captura falhar (raro: canvas sujo, fonte de outro domínio),
     vai só o rabisco sobre fundo escuro, e o seletor e o ponto continuam no comentário. */
  async function fotoRabisco() {
    const cv = await fotoDaTela();
    const ctx = cv.getContext('2d');
    ctx.fillStyle = COR_RABISCO;
    for (const t of rabisco.tracos) ctx.fill(new Path2D(pathDe(t.pts)));
    return cv.toDataURL('image/png');
  }
  async function fotoDaTela() {
    const lib = await libsRabisco();
    const W = innerWidth;
    const H = innerHeight;
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = getComputedStyle(document.body).backgroundColor || '#0b0b0c';
    ctx.fillRect(0, 0, W, H);
    try {
      const raiz = document.documentElement;
      const base = await lib.domToCanvas(raiz, {
        scale: 1,
        filter: (n) => !(n.nodeType === 1 && n.matches(UI)),
      });
      const k = base.width / Math.max(raiz.scrollWidth, W);
      ctx.drawImage(base, scrollX * k, scrollY * k, W * k, H * k, 0, 0, W, H);
    } catch (e) {
      diz(tx('A foto da tela falhou: ') + e.message, 'erro');
    }
    return cv;
  }

  function miniRabisco(c) {
    const a = document.createElement('a');
    a.className = 'ce-rabisco-mini';
    a.href = '/midas/__copy/rabisco?id=' + c.id;
    a.target = '_blank';
    a.rel = 'noopener';
    const img = document.createElement('img');
    img.src = a.href;
    img.alt = tx('rabisco do comentário {0}', c.id);
    img.loading = 'lazy';
    a.append(img);
    return a;
  }

  grupo.querySelector('.ce-comentar').insertAdjacentHTML(
    'afterend',
    botao('ce-rabiscar', 'rabiscar', tx('Rabiscar'), 'R', 'aria-pressed="false"')
  );
  const rabiscarBt = grupo.querySelector('.ce-rabiscar');
  rabiscarBt.onclick = () => modoRabisco();

  /* R liga/desliga; com o rabisco ligado, Esc cancela e ⌘Z tira o último traço (o ⌘Z do
     campo continua sendo do texto enquanto houver texto nele). */
  document.addEventListener(
    'keydown',
    (e) => {
      if (rabisco.ligado && e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        fecharNota();
        notaTxt.blur();
        return modoRabisco(false);
      }
      if (rabisco.ligado && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (document.activeElement === notaTxt && notaTxt.value) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        const t = rabisco.tracos.pop();
        if (t) t.path.remove();
        if (!rabisco.tracos.length) fecharNota();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey || emCampo()) return;
      if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        e.stopImmediatePropagation();
        modoRabisco();
      }
    },
    true
  );

  /* A lista de atalhos ganha as teclas novas. */
  for (const [k, v] of [
    ['R', tx('rabiscar na tela (Enter envia, Esc cancela, ⌘Z tira o último traço)')],
    ['Alt+M', tx('ditar o pedido no microfone (com a nota aberta; aperte de novo pra parar)')],
    ['F', tx('comentários (pins numerados, thread, feito)')],
    ['⌘/Ctrl+K', tx('buscar texto, chave, comentário ou ação')],
    [tx('Arrastar a alça de baixo'), tx('espaço até o próximo bloco (grade de 4px)')],
  ]) {
    const dt = document.createElement('dt');
    const kbd = document.createElement('kbd');
    kbd.textContent = k;
    dt.append(kbd);
    const dd = document.createElement('dd');
    dd.textContent = v;
    dl.append(dt, dd);
  }
})();
