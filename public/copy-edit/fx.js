/* A luz pontilhada e a tinta da LP do IA Labs (visantismo/js/lp-fx.js), sem o que é só de lá.
 * O demo.js usa a luz na mesa: window.visantLuz(canvas) devolve desenhar(p, forca) e .tingir([r,g,b]). */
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
  function mistura(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function el(tag, attrs) {
    var e = document.createElementNS(SVG, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  // Ruído determinístico: o mesmo bloco acende igual a cada redesenho.
  function sorte(i) {
    var x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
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

  /* ── A luz pontilhada ──────────────────────────────────────────────────
     shader-dither (mesma conta do registry): uma fonte 192×64 em tons de cinza
     vira pontos em Bayer 8×8 na rampa do tema (papel, ciano, texto). A fonte
     é o gradiente da dobra com blocos que acendem e apagam, como no Digital
     Metal. Usada no rodapé e na carta da Visant. Devolve desenhar(p, forca),
     p de 0 (apagada) a 1 (acesa); sem WebGL tira o canvas e devolve um nada. */
  function pontilhar(cv, aoMedir) {
    var gl = cv.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false });
    var FRAG = [
      'precision mediump float;',
      'uniform vec2 uRes;uniform sampler2D uTex;uniform float uPonto;uniform vec3 uRampa[4];',
      'float b2(vec2 a){a=mod(a,2.);return fract(a.x*.5+a.y*a.y*.75);}',
      'float bayer8(vec2 a){a=floor(a);vec2 m=floor(a*.5);return (b2(floor(m*.5))*.25+b2(m))*.25+b2(a);}',
      'vec3 rampa(float t){float p=clamp(t,0.,1.)*3.;vec3 c=uRampa[0];',
      'c=mix(c,uRampa[1],clamp(p,0.,1.));c=mix(c,uRampa[2],clamp(p-1.,0.,1.));c=mix(c,uRampa[3],clamp(p-2.,0.,1.));return c;}',
      'void main(){vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);vec2 cel=floor(px/uPonto);',
      'vec2 uv=((cel+.5)*uPonto)/uRes;float v=texture2D(uTex,uv).r;',
      'float x=max(v-.00001,0.)*3.;float baixo=floor(x);float lim=bayer8(cel)*.99+.005;',
      'gl_FragColor=vec4(rampa((fract(x)<lim?baixo:baixo+1.)/3.),1.);}'
    ].join('');
    function sh(t, src) {
      var o = gl.createShader(t);
      gl.shaderSource(o, src);
      gl.compileShader(o);
      return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null;
    }
    var prog = null;
    if (gl) {
      var vs = sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}');
      var fs = sh(gl.FRAGMENT_SHADER, FRAG);
      if (vs && fs) {
        prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) prog = null;
      }
    }
    if (!prog) {
      cv.remove();
      var nada = function () {};
      nada.tingir = nada;
      return nada;
    }
    gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var aPos = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    var uRes = gl.getUniformLocation(prog, 'uRes');
    var uPonto = gl.getUniformLocation(prog, 'uPonto');
    // Rampa do tema: papel, ciano fundo, ciano da marca, ciano puxado pro texto.
    var bg = hex(cv.dataset.papel || '--fundo', '#080808');
    var fg = [0.96, 0.96, 0.96];
    var uRampa = gl.getUniformLocation(prog, 'uRampa');
    function tingir(ac) { gl.uniform3fv(uRampa, [].concat(bg, mistura(bg, ac, 0.32), ac, mistura(ac, fg, 0.55))); }
    tingir(hex('--brasa', '#ff5a1f'));
    var tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.uniform1i(gl.getUniformLocation(prog, 'uTex'), 0);

    var fonte = document.createElement('canvas');
    fonte.width = 192;
    fonte.height = 64;
    var c2 = fonte.getContext('2d');
    var COLS = 12, LINS = 4;
    var imgFonte = c2.createImageData(fonte.width, fonte.height);
    var sortes = [];
    for (var sb = 0; sb < COLS * LINS; sb++) sortes.push(sorte(sb));
    var ondas = [];
    for (var ox = 0; ox < fonte.width; ox++) ondas.push(0.86 + 0.14 * Math.cos((ox / fonte.width - 0.5) * 2.4));
    var pintarFonte = function (p) {
      var w = fonte.width, h = fonte.height;
      var img = imgFonte;
      // Escuro no alto, ciano subindo até o chão, como um gradiente impresso
      // em pontos. Sobe um pouco quando acende.
      var alto = 0.08 - p * 0.06;
      for (var y = 0; y < h; y++) {
        var ny = y / h;
        var linha = 0.66 * Math.pow(Math.max(0, (ny - alto) / (1 - alto)), 1.6);
        for (var x = 0; x < w; x++) {
          var nx = x / w;
          var v = linha * ondas[x];
          var b = Math.floor(nx * COLS) + Math.floor(ny * LINS) * COLS;
          var s = sortes[b];
          if (s < 0.16) v *= 0.55; // bloco apagado: o preto chapado no meio da luz
          else if (s > 0.82) v = Math.min(0.8, v * 1.2);
          v *= 0.3 + 0.7 * p;
          var i = (y * w + x) * 4;
          var n = Math.round(Math.max(0, Math.min(1, v)) * 255);
          img.data[i] = img.data[i + 1] = img.data[i + 2] = n;
          img.data[i + 3] = 255;
        }
      }
      c2.putImageData(img, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte);
    };
    // Um pixel do canvas por ponto da luz (3px na tela), ampliado sem suavizar
    // (image-rendering: pixelated no CSS). O lado do ponto é inteiro em pixel
    // físico, senão a trama ondula.
    var medir = function () {
      var dpr = window.devicePixelRatio || 1;
      var lado = Math.max(1, Math.round(3 * dpr)) / dpr;
      var pai = cv.parentNode;
      cv.width = Math.max(1, Math.ceil(pai.clientWidth / lado));
      cv.height = Math.max(1, Math.ceil(pai.clientHeight / lado));
      cv.style.width = cv.width * lado + 'px';
      cv.style.height = cv.height * lado + 'px';
      gl.viewport(0, 0, cv.width, cv.height);
    };
    var ultimoP = -1;
    var desenhar = function (p, forca) {
      if (!forca && Math.abs(p - ultimoP) < 0.004) return;
      ultimoP = p;
      pintarFonte(p);
      gl.uniform2f(uRes, cv.width, cv.height);
      gl.uniform1f(uPonto, 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    medir();
    if ('ResizeObserver' in window) {
      new ResizeObserver(function () {
        medir();
        if (aoMedir) aoMedir();
        /* O Safari perde o desenho feito no mesmo quadro em que o canvas mudou de tamanho. */
        if (aoMedir) requestAnimationFrame(aoMedir);
      }).observe(cv.parentNode);
    }
    desenhar.tingir = tingir;
    return desenhar;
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

    // 1a. A luz pontilhada (o pontilhar(), acima).
    var luz = document.createElement('canvas');
    luz.className = 'vd-fim-luz';
    luz.setAttribute('aria-hidden', 'true');
    fim.insertBefore(luz, fim.firstChild);
    // Só liga o WebGL perto do fim: na abertura da página ele travava ~0,4 s.
    var desenharLuz = function () {};
    aoChegarPerto(fim, function () {
      desenharLuz = pontilhar(luz, function () {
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

  window.visantLuz = pontilhar;
})();
