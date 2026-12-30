/* A fumaça ciano e o logo em tinta das páginas de ferramenta da casa. A tinta vem da LP do IA Labs
 * (visantismo/js/lp-fx.js). O demo.js usa a fumaça na mesa: window.visantLuz(canvas) devolve desenhar(p). */
(function () {
  var reduz = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SVG = 'http://www.w3.org/2000/svg';
  var css = getComputedStyle(document.documentElement);
  function hex(nome, reserva) {
    var v = (css.getPropertyValue(nome) || reserva).trim().replace('#', '');
    if (v.length === 3) v = v.replace(/./g, '$&$&');
    var n = parseInt(v, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  function el(tag, attrs) {
    var e = document.createElementNS(SVG, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }

  /* ── O motor da tinta ─────────────────────────────────────────────────
     O mesmo do Ink Bleed Machine (visantlabs-os → jaques-website/lib/ink-bleed/
     engine.ts), portado pra JS puro: borda que engorda e funde (desfoque +
     corte de alfa), fibra do papel, grão de toner, arrasto de scanner. Nada de
     onda grande: a forma da letra fica, a tinta é que sangra. Preset
     "photostat" do jaques-website. */
  // Camada invisível que o navegador ainda assim desenha de antemão: com 0 ele
  // pula a camada e o filtro só seria calculado no meio da animação.
  var QUASE_NADA = 0.004;
  // Corpo de letra em que a escala da tinta vale 1 (o motor nasceu pra arte
  // de ~1200 px com letra de ~110 a 420 px).
  var ESC_TEXTO = 150;
  // Letra inchada e redonda, grão de toner, pouca onda: o "inkbleed" das
  // referências do dono (25/11). Fantasma e arrasto desligados no texto.
  var TINTA = { bleedSpread: 90, roughness: 22, frequency: 0.03, octaves: 3, edgeFeather: 22, tonerGrit: 30, capillaryStreaks: 20, halo: 10, drag: 0, ghost: 0 };
  // Uma tarefa por vez, nas folgas do navegador: calcular toda a tinta num
  // quadro só congelava a página.
  function aosPoucos(tarefas) {
    var folga = window.requestIdleCallback || function (f) { setTimeout(f, 60); };
    var proxima = function () {
      var f = tarefas.shift();
      if (!f) return;
      f();
      // dois quadros pra esta camada ir pra tela antes da próxima
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { folga(proxima, { timeout: 200 }); });
      });
    };
    proxima();
  }
  // Roda uma vez, quando o elemento está a uma tela e meia de aparecer.
  function aoChegarPerto(alvo, f) {
    if (!('IntersectionObserver' in window)) return f();
    var io = new IntersectionObserver(function (es) {
      if (!es[es.length - 1].isIntersecting) return;
      io.disconnect();
      f();
    }, { rootMargin: '150% 0px' });
    io.observe(alvo);
  }
  function lim(v, a, b) { return Math.min(b, Math.max(a, v)); }
  // bleed-in: seco em t=0.5, encharcado em t=1 (os valores do preset).
  function molhar(t) {
    var w = 0.5 + 0.5 * Math.cos(lim(t, 0, 1) * Math.PI * 2);
    return { spread: 0.05 + 0.95 * Math.pow(w, 0.85), rough: 0.15 + 0.85 * Math.pow(w, 0.7), freq: 1.15 - 0.15 * w };
  }
  /* DESEMPENHO: o filtro é caro (ruído de várias oitavas). Ele é calculado UMA
     vez por camada e nunca muda: quem anima é a opacidade entre a camada seca e
     a encharcada, e nada se mexe DENTRO de um elemento filtrado. Reescrever o
     filtro por quadro travava a página (até 220 ms num PC sem placa de vídeo).

     Devolve os primitivos do <filter> (sem a tag). `escala` leva as distâncias
     pro tamanho da letra; `extra` (0-1) é tinta a mais, do ponteiro. */
  function tintaFiltro(progresso, escala, extra, seed) {
    var k = TINTA, m = molhar(progresso), x = extra || 0;
    var spread = (k.bleedSpread + x * 45) * m.spread;
    var rough = (k.roughness + x * 40) * m.rough;
    var freq = Math.max(0.005, k.frequency * m.freq);
    var feather = k.edgeFeather / 100;
    var fx = freq / escala, fy = (freq * (1 + k.capillaryStreaks * 0.006)) / escala;
    var optica = Math.min(1, m.spread);
    var halo = (k.halo / 100) * optica;
    var drag = lim((k.drag + x * 50) / 100, 0, 1) * optica;
    var ghost = k.ghost / 100;
    var mult = 18 + (1 - feather) * 20, off = 6 + (1 - feather) * 8;
    var desl = (rough / 100) * 28 * escala;
    var blur = Math.max(0.1, (spread / 100) * 6) * escala;
    var dragS = Math.pow(drag, 1.6) * 200 * escala, dragB = drag * 10 * escala;
    var grit = k.tonerGrit / 100, gritF = Math.min(0.9, (0.55 + grit * 0.3) / escala), gritT = 0.1 + grit * 0.3;
    var n = function (v) { return v.toFixed(3); };
    var fases = [
      '<feTurbulence type="fractalNoise" baseFrequency="' + n(0.085 / escala) + ' ' + (0.0012 / escala).toFixed(5) + '" numOctaves="2" seed="' + (seed + 5) + '" result="dR"/>',
      '<feColorMatrix in="dR" type="matrix" values="2.4 0 0 0 -0.7 0 0 0 0 0.5 0 0 0 0 0 0 0 0 0 1" result="dN"/>',
      '<feDisplacementMap in="SourceGraphic" in2="dN" scale="' + n(dragS) + '" xChannelSelector="G" yChannelSelector="R" result="dF"/>',
      '<feTurbulence type="fractalNoise" baseFrequency="' + (0.0065 / escala).toFixed(5) + '" numOctaves="2" seed="' + (seed + 6) + '" result="pR"/>',
      '<feColorMatrix in="pR" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 8 0 0 0 ' + n(-(4.6 - drag * 2.4)) + '" result="pM"/>',
      '<feComposite in="dF" in2="pM" operator="in" result="dP"/>',
      '<feMerge result="arr"><feMergeNode in="SourceGraphic"/><feMergeNode in="dP"/></feMerge>'
    ];
    if (dragS < 0.05) fases = ['<feMerge result="arr"><feMergeNode in="SourceGraphic"/></feMerge>'];
    var fant = ghost > 0;
    return fases.concat([
      '<feTurbulence type="fractalNoise" baseFrequency="' + fx.toFixed(5) + ' ' + fy.toFixed(5) + '" numOctaves="' + k.octaves + '" seed="' + seed + '" result="cN"/>',
      '<feDisplacementMap in="arr" in2="cN" scale="' + n(desl) + '" xChannelSelector="R" yChannelSelector="G" result="ond"/>',
      '<feTurbulence type="fractalNoise" baseFrequency="' + (fx * 3.4).toFixed(5) + '" numOctaves="2" seed="' + (seed + 3) + '" result="fN"/>',
      '<feDisplacementMap in="ond" in2="fN" scale="' + n(desl * 0.42) + '" xChannelSelector="G" yChannelSelector="R" result="desl"/>',
      '<feGaussianBlur in="desl" stdDeviation="' + n(blur) + ' ' + n(blur + dragB) + '" result="bl"/>',
      '<feColorMatrix in="bl" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 ' + n(mult) + ' -' + n(off) + '" result="cont"/>',
      '<feMerge result="ink"><feMergeNode in="cont"/><feMergeNode in="desl"/></feMerge>',
      '<feTurbulence type="fractalNoise" baseFrequency="' + gritF.toFixed(5) + '" numOctaves="2" seed="' + ((seed * 7) % 500) + '" result="gN"/>',
      '<feColorMatrix in="gN" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 9 ' + n(-gritT * 9) + '" result="gM"/>',
      '<feComposite in="ink" in2="gM" operator="in" result="grao"/>',
      fant ? '<feOffset in="desl" dx="' + n(-ghost * 70 * escala) + '" dy="' + n(ghost * 38 * escala) + '" result="gs"/><feGaussianBlur in="gs" stdDeviation="' + n(4 * escala) + '" result="gb"/><feComponentTransfer in="gb" result="fant"><feFuncA type="linear" slope="' + n(0.06 + ghost * 0.22) + '"/></feComponentTransfer>' : '',
      '<feGaussianBlur in="desl" stdDeviation="' + n(halo * 36 * escala) + '" result="hs"/>',
      '<feComponentTransfer in="hs" result="halo"><feFuncA type="linear" slope="' + n(Math.min(1, halo * 1.3)) + '"/></feComponentTransfer>',
      '<feMerge>' + (fant ? '<feMergeNode in="fant"/>' : '') + '<feMergeNode in="halo"/><feMergeNode in="grao"/></feMerge>'
    ]).join('');
  }

  /* ── A fumaça ──────────────────────────────────────────────────────────
     Um gradiente esfumado no ciano da marca, subindo do chão. O pontilhado é
     do Club e fica só lá (dono, 29/12). Ruído em camadas dobrado sobre ele
     mesmo, desenhado pequeno e ampliado liso, então custa pouco. Devolve
     desenhar(p): p de 0 (apagada) a 1 (acesa). Anda sozinha, bem devagar, só
     enquanto aparece na tela. Sem WebGL fica o fundo chapado. */
  function esfumar(cv, aoMedir) {
    var gl = cv.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true });
    var nada = function () {};
    if (!gl) { cv.remove(); return nada; }
    var FRAG = [
      'precision highp float;',
      'uniform vec2 uRes;uniform float uT;uniform float uP;uniform vec3 uBg;uniform vec3 uCor;',
      'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
      'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);',
      'return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}',
      'float fb(vec2 p){float v=0.,a=.55;for(int i=0;i<4;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.45;}return v;}',
      'void main(){vec2 uv=gl_FragCoord.xy/uRes;vec2 q=vec2(uv.x*uRes.x/uRes.y,uv.y)*1.15;',
      'float t=uT*.045;vec2 w=vec2(fb(q+vec2(t,-t*1.4)),fb(q+vec2(4.7-t*.8,2.1-t)));',
      'float f=fb(q*1.1+w*1.9+vec2(0.,-t*1.6));',
      'float alto=mix(.42,1.18,uP);',
      'float corpo=smoothstep(alto,-.12,uv.y+(f-.5)*.85);',
      'float v=corpo*corpo*mix(.30,1.,uP)*(.55+.75*f);',
      'vec3 c=mix(uBg,uCor,clamp(v,0.,1.));c=mix(c,vec3(.93,.99,1.),smoothstep(.72,1.25,v)*.5);',
      'c+=(h(gl_FragCoord.xy+fract(uT))-.5)/200.;gl_FragColor=vec4(c,1.);}'
    ].join('\n');
    var prog = gl.createProgram();
    [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (x) {
      var o = gl.createShader(x[0]);
      gl.shaderSource(o, x[1]);
      gl.compileShader(o);
      gl.attachShader(prog, o);
    });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { cv.remove(); return nada; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var aPos = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    var u = function (nome) { return gl.getUniformLocation(prog, nome); };
    var uRes = u('uRes'), uT = u('uT'), uP = u('uP');
    gl.uniform3fv(u('uBg'), hex(cv.dataset.papel || '--fundo', '#080808'));
    gl.uniform3fv(u('uCor'), hex('--ciano', '#52ddeb'));
    var p = 0, tempo = 7, antes = 0, laco = 0;
    var pintar = function () {
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(uRes, cv.width, cv.height);
      gl.uniform1f(uT, tempo);
      gl.uniform1f(uP, p);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    var medir = function () {
      cv.width = Math.max(1, Math.ceil(cv.parentNode.clientWidth / 3));
      cv.height = Math.max(1, Math.ceil(cv.parentNode.clientHeight / 3));
      pintar();
    };
    // 30 quadros por segundo bastam pra fumaça.
    var andar = function (agora) {
      laco = requestAnimationFrame(andar);
      if (agora - antes < 32) return;
      tempo += Math.min(0.1, (agora - antes) / 1000);
      antes = agora;
      pintar();
    };
    medir();
    if ('ResizeObserver' in window) {
      new ResizeObserver(function () {
        medir();
        if (aoMedir) aoMedir();
      }).observe(cv.parentNode);
    }
    if (!reduz && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        cancelAnimationFrame(laco);
        if (es[es.length - 1].isIntersecting) laco = requestAnimationFrame(andar);
      }).observe(cv);
    }
    return function (novo) {
      if (novo === p) return;
      p = novo;
      pintar();
    };
  }

  /* ── A chapa ───────────────────────────────────────────────────────────
     Midas impresso em tinta. São três impressões prontas da mesma palavra (seca, molhada e
     estourada, feitas pelo tintaFiltro em buril-reel/historia/tinta.mjs). Entra seca e branca, a
     tinta ciano se espalha, e onde quem visita encosta ela estoura. */
  function imprimir(chapa) {
    var cv = chapa.querySelector('canvas'), cx = cv.getContext('2d');
    if (!cx) return;
    var RAZAO = 1204 / 346, L = 0, A = 0, dpr = 1, area = null, folhas = null, imgs = [], laco = 0, visto = false, espalha = 0, t0 = 0, ultimo = null;
    var nova = function (w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
    // A impressão pintada numa cor só.
    var tingir = function (img, cor) {
      var c = nova(area.w, area.h), x = c.getContext('2d');
      x.drawImage(img, 0, 0, area.w, area.h);
      x.globalCompositeOperation = 'source-in';
      x.fillStyle = cor;
      x.fillRect(0, 0, area.w, area.h);
      return c;
    };
    var medir = function () {
      var l = chapa.clientWidth, a = chapa.clientHeight;
      if (!l || (l === L && a === A)) return;
      L = l; A = a; dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = L * dpr; cv.height = A * dpr;
      var w = Math.min(L * 0.9, A * 0.72 * RAZAO) * dpr, h = w / RAZAO;
      area = { x: Math.round((cv.width - w) / 2), y: Math.round((cv.height - h) / 2), w: Math.round(w), h: Math.round(h) };
      folhas = [tingir(imgs[0], '#f5f5f5'), tingir(imgs[1], '#52ddeb'), tingir(imgs[2], '#52ddeb')];
      folhas.molhado = nova(area.w, area.h); // onde o ciano já chegou
      folhas.toque = nova(area.w, area.h); // onde a mão encostou
      folhas.junta = nova(area.w, area.h);
    };
    var borrao = function (c, x, y, r, forca) {
      var g = c.createRadialGradient(x, y, r * 0.35, x, y, r);
      g.addColorStop(0, 'rgba(0,0,0,' + forca + ')');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    };
    var porCima = function (folha, mascara) {
      var x = folhas.junta.getContext('2d');
      x.globalCompositeOperation = 'source-over';
      x.clearRect(0, 0, area.w, area.h);
      x.drawImage(mascara, 0, 0);
      x.globalCompositeOperation = 'source-in';
      x.drawImage(folha, 0, 0);
      cx.drawImage(folhas.junta, area.x, area.y);
    };
    // A mancha nasce em poucos pontos e cresce até tomar a palavra inteira.
    var GOTAS = [[0.1, 0.62, 0], [0.42, 0.45, 0.16], [0.72, 0.6, 0.3], [0.93, 0.42, 0.42]];
    var pintar = function () {
      cx.clearRect(0, 0, cv.width, cv.height);
      if (espalha < 1) {
        cx.drawImage(folhas[0], area.x, area.y);
        var m = folhas.molhado.getContext('2d');
        m.clearRect(0, 0, area.w, area.h);
        GOTAS.forEach(function (g) {
          var k = lim((espalha - g[2]) / 0.58, 0, 1);
          if (k > 0) borrao(m, g[0] * area.w, g[1] * area.h, (1 - Math.pow(1 - k, 2)) * area.w * 0.46, 1);
        });
        porCima(folhas[1], folhas.molhado);
      } else cx.drawImage(folhas[1], area.x, area.y);
      porCima(folhas[2], folhas.toque);
    };
    var pedir = function () { if (!laco) laco = requestAnimationFrame(function () { laco = 0; pintar(); }); };
    var entrar = function () {
      if (visto) return;
      visto = true;
      if (reduz) { espalha = 1; return pintar(); }
      requestAnimationFrame(function anda(t) {
        t0 = t0 || t;
        espalha = lim((t - t0 - 350) / 2200, 0, 1);
        pintar();
        if (espalha < 1) requestAnimationFrame(anda);
      });
    };
    window.addEventListener('pointermove', function (e) {
      if (espalha < 1 || !folhas) return;
      var r = chapa.getBoundingClientRect(), x = (e.clientX - r.left) * dpr - area.x, y = (e.clientY - r.top) * dpr - area.y, raio = area.h * 0.3;
      if (x < -raio || y < -raio || x > area.w + raio || y > area.h + raio) { ultimo = null; return; }
      var de = ultimo || { x: x, y: y }, n = Math.max(1, Math.ceil(Math.hypot(x - de.x, y - de.y) / (raio * 0.3))), c = folhas.toque.getContext('2d');
      for (var k = 1; k <= n; k++) borrao(c, de.x + (x - de.x) * k / n, de.y + (y - de.y) * k / n, raio, 0.6);
      ultimo = { x: x, y: y };
      pedir();
    }, { passive: true });
    var faltam = 3, comecar = function () {
      if (--faltam) return;
      medir();
      if ('ResizeObserver' in window) new ResizeObserver(function () { medir(); if (visto) pedir(); }).observe(chapa);
      if (!('IntersectionObserver' in window)) return entrar();
      new IntersectionObserver(function (es) { if (es[es.length - 1].isIntersecting) entrar(); }, { threshold: 0.35 }).observe(chapa);
    };
    aoChegarPerto(chapa, function () {
      ['seca', 'molhada', 'estourada'].forEach(function (n, i) { imgs[i] = new Image(); imgs[i].onload = comecar; imgs[i].src = '/midas/midas-' + n + '.png'; });
    });
  }

  /* ── 1. O fim ─────────────────────────────────────────────────────────── */
  var fim = document.querySelector('[data-fim]');
  if (fim) {
    var progresso = 0; // 0 com o rodapé entrando por baixo, 1 com o fim da página
    var alvoP = reduz ? 1 : 0;
    function medirP() {
      var r = fim.getBoundingClientRect();
      var vh = window.innerHeight;
      alvoP = Math.max(0, Math.min(1, (vh - r.top) / Math.max(1, r.height)));
    }

    // 1a. A fumaça (o esfumar(), acima).
    var luz = document.createElement('canvas');
    luz.className = 'vd-fim-luz';
    luz.setAttribute('aria-hidden', 'true');
    fim.insertBefore(luz, fim.firstChild);
    // Só liga o WebGL perto do fim: na abertura da página ele travava ~0,4 s.
    var desenharLuz = function () {};
    aoChegarPerto(fim, function () {
      desenharLuz = esfumar(luz, function () {
        desenharLuz(progresso, true);
      });
      desenharLuz(progresso, true);
    });

    // 1b. O logo em tinta (ink-wordmark, fx "tinta"). O SVG vem do próprio
    // logotipo.svg, pra não duplicar 3 kB de path em quatro páginas.
    var marca = fim.querySelector('.vd-marca');
    var tinta = null;
    var energia = 0, ultimoPt = null;
    var acordar = function () {};
    if (marca) {
      (function () {
          var fonteSvg = marca.querySelector('svg');
          // Quatro camadas fixas, da seca à encharcada; a última é a tinta a
          // mais do ponteiro. Cada uma tem o filtro calculado uma vez só.
          var caixa = document.createElement('span');
          caixa.className = 'vd-marca-tinta';
          caixa.setAttribute('role', 'img');
          caixa.setAttribute('aria-label', 'Visant');
          var letras = [].slice.call(fonteSvg.children);
          var niveis = reduz ? [[1, 0]] : [[0.5, 0], [0.8, 0], [1, 0], [1, 0.8]];
          var camadas = niveis.map(function (nv, i) {
            var svg = el('svg', { viewBox: '0 0 2028 177', 'aria-hidden': 'true', focusable: 'false' });
            var defs = el('defs', {});
            var f = el('filter', { id: 'vd-tinta-' + i, filterUnits: 'userSpaceOnUse', x: '-60', y: '-80', width: '2148', height: '337', 'color-interpolation-filters': 'sRGB' });
            f.innerHTML = tintaFiltro(nv[0], 0.7, nv[1], 7);
            defs.appendChild(f);
            svg.appendChild(defs);
            var g = el('g', { fill: 'currentColor', filter: 'url(#vd-tinta-' + i + ')' });
            Array.prototype.forEach.call(letras, function (n) {
              g.appendChild(document.importNode(n, true));
            });
            svg.appendChild(g);
            svg.style.opacity = reduz ? '1' : QUASE_NADA;
            if (reduz) caixa.appendChild(svg);
            return svg;
          });
          marca.replaceWith(caixa);
          if (reduz) return;
          tinta = camadas;
          aoChegarPerto(fim, function () {
            aosPoucos(camadas.map(function (svg) {
              return function () { caixa.appendChild(svg); };
            }));
          });
          fim.addEventListener('pointermove', function (e) {
            if (ultimoPt) energia = Math.min(1, energia + Math.hypot(e.clientX - ultimoPt.x, e.clientY - ultimoPt.y) / 140);
            ultimoPt = { x: e.clientX, y: e.clientY };
            acordar();
          });
          fim.addEventListener('pointerleave', function () {
            ultimoPt = null;
          });
          acordar();
        })();
    }

    if (reduz) {
      progresso = 1;
      desenharLuz(1, true);
    } else {
      // Laço só com o rodapé perto da tela e só enquanto algo muda: parado, não
      // gasta nada. Rolagem e ponteiro acordam de novo.
      var raf = 0, visivel = false;
      var pintarTinta = function () {
        var geral = Math.min(1, progresso / 0.55);
        // 0 seca, 2 encharcada, 3 com a tinta do ponteiro por cima
        var m = 2 * Math.min(1, progresso / 0.9);
        tinta.forEach(function (svg, i) {
          var o = i === 3 ? lim(energia * 1.4, 0, 1) * lim(m - 1, 0, 1) : lim(m - i + 1, 0, 1);
          // coberta por inteiro pela seguinte, sai: o halo não soma
          if (i < 2) o *= 1 - lim((m - i - 1) * 4, 0, 1);
          svg.style.opacity = Math.max(QUASE_NADA, o * geral).toFixed(3);
        });
      };
      var quadro = function () {
        progresso += (alvoP - progresso) * 0.09; // a mola do useSpring, em uma linha
        energia *= 0.94;
        var parado = Math.abs(alvoP - progresso) < 0.002 && energia < 0.01;
        if (parado) {
          progresso = alvoP;
          energia = 0;
        }
        desenharLuz(progresso, parado);
        if (tinta) pintarTinta();
        raf = visivel && !parado ? requestAnimationFrame(quadro) : 0;
      };
      acordar = function () {
        if (visivel && !raf) raf = requestAnimationFrame(quadro);
      };
      var medirEacordar = function () {
        if (!visivel) return;
        medirP();
        acordar();
      };
      addEventListener('scroll', medirEacordar, { passive: true });
      addEventListener('resize', medirEacordar);
      new IntersectionObserver(
        function (es) {
          visivel = es[0].isIntersecting;
          medirEacordar();
        },
        { rootMargin: '200px 0px' }
      ).observe(fim);
    }
  }

  window.visantLuz = esfumar;
  var chapa = document.querySelector('.chapa');
  if (chapa) imprimir(chapa);
})();
