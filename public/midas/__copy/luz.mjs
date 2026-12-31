/* A luz do agente: enquanto ele trabalha, um brilho leve atravessa o elemento e um cursor com o nome dele
   passa de parte em parte. Cada mudança que chega dá um pulso e leva o cursor adiante. Nasce com o pedido,
   some devagar no fim e não gasta nada fora disso. Sem WebGL fica só a borda que já existe. */
const FOLGA = 26; // px que a luz passa do elemento
const FRAG = `precision highp float;
uniform vec2 uTam;uniform float uT;uniform float uP;uniform float uOnda;uniform float uEsc;uniform vec3 uCor;uniform vec3 uBrilho;
void main(){
  vec2 p=vec2(gl_FragCoord.x,uTam.y*uEsc-gl_FragCoord.y)/uEsc,m=p-uTam*.5;
  vec2 b=uTam*.5-${FOLGA}.;vec2 d=abs(m)-b+10.;float sd=length(max(d,0.))+min(max(d.x,d.y),0.)-10.;
  float dentro=1.-smoothstep(-1.,1.,sd),fora=1.-smoothstep(0.,${FOLGA}.,sd);
  float eixo=(p.x+p.y*.35)/(uTam.x+uTam.y*.35),passa=fract(uT*.38)*1.9-.45;
  float faixa=exp(-pow((eixo-passa)*3.4,2.));
  float pulso=(1.-uOnda)*(1.-uOnda);
  float borda=exp(-abs(sd)/6.)*fora;
  float brilho=dentro*(.02+.20*faixa+.10*pulso)*uP,anel=borda*(.18+.4*faixa+.25*pulso)*uP;
  gl_FragColor=vec4(uBrilho*brilho+uCor*anel,min(1.,brilho+anel));
}`;
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/* [borda, brilho]. O brilho é branco pra não sujar a cor da página; só no fundo claro ele é ciano. */
function coresPara(el) {
  let fundo = [1, 1, 1];
  for (let e = el; e; e = e.parentElement) {
    const v = (getComputedStyle(e).backgroundColor.match(/[\d.]+/g) || []).map(Number);
    if (v.length >= 3 && (v[3] ?? 1) > 0.5) { fundo = v.slice(0, 3).map((x) => x / 255); break; }
  }
  const ciano = [0.3216, 0.8667, 0.9216];
  const perto = Math.hypot(...ciano.map((x, i) => x - fundo[i])) < 0.45;
  if (perto) return [[0.03, 0.30, 0.35], [1, 1, 1]];
  return lum(fundo) > 0.85 ? [[0.05, 0.62, 0.72], ciano] : [ciano, [1, 1, 1]];
}

/* Onde o cursor do agente pousa em cada parte. A etiqueta fica à direita dele: não pode sair da tela. */
const pouso = (r) => [Math.min(innerWidth - 112, Math.max(12, r.left + Math.min(r.width * 0.6, 220))), Math.min(innerHeight - 72, Math.max(12, r.top + r.height * 0.6))];

/* As partes do elemento que dá pra ver agora, da maior pra menor: nada apagado nem atrás do painel. */
function partes(el) {
  const boas = [];
  for (const e of el.querySelectorAll('*')) {
    if (e.firstElementChild || e.closest('svg, script, style')) continue;
    const r = e.getBoundingClientRect();
    if (r.width < 8 || r.height < 8 || r.right < 20 || r.left > innerWidth - 20 || r.bottom < 20 || r.top > innerHeight - 20) continue;
    if (e.checkVisibility && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const p = pouso(r), em = document.elementFromPoint(p[0], p[1]);
    if (em && el.contains(em)) boas.push([r.height * Math.min(r.width, 600), p, e]);
  }
  boas.sort((a, b) => b[0] - a[0]);
  return boas;
}

/* O jeito de cada parte agora: quando muda, é pra lá que o cursor vai. */
const jeito = (e) => {
  const c = getComputedStyle(e), r = e.getBoundingClientRect();
  return [e.textContent, c.color, c.backgroundColor, c.fontSize, c.fontWeight, Math.round(r.width), Math.round(r.height)].join('|');
};

function cursor(casa, el, nome) {
  const no = document.createElement('span');
  no.className = 'ce-agente';
  no.setAttribute('aria-hidden', 'true');
  no.innerHTML = '<svg width="30" height="36" viewBox="-2 -2 18 24"><path d="M0 0V17.2L4.1 13.4L6.7 19.6L9.6 18.4L7 12.3H12.4Z"/></svg><b></b>';
  no.querySelector('b').textContent = nome;
  casa.append(no);
  let i = 0, de = null, para = null, k = 1, espera = 0.25, toque = 0, x = 0, y = 0, antes = new Map(), veio = false;
  const alvo = () => {
    const ps = partes(el);
    const mudou = veio && ps.find((b) => antes.has(b[2]) && antes.get(b[2]) !== jeito(b[2]));
    veio = false;
    antes = new Map(ps.map((b) => [b[2], jeito(b[2])]));
    if (mudou) return mudou[1];
    return ps.length ? ps[i++ % Math.min(ps.length, 6)][1] : pouso(el.getBoundingClientRect());
  };
  return {
    anda(dt, forca, parado) {
      if (!para) [x, y] = de = para = alvo();
      if (!parado) {
        if (k < 1) {
          k = Math.min(1, k + dt / 0.75);
          const q = k * k * k * (k * (k * 6 - 15) + 10);
          x = de[0] + (para[0] - de[0]) * q;
          y = de[1] + (para[1] - de[1]) * q - Math.sin(q * Math.PI) * Math.min(26, Math.abs(para[0] - de[0]) * 0.08);
          if (k === 1) (toque = 1), (espera = 0.55);
        } else if ((espera -= dt) <= 0) (de = [x, y]), (para = alvo()), (k = 0);
        toque = Math.max(0, toque - dt / 0.28);
      }
      no.style.opacity = forca;
      no.style.transform = `translate(${x}px,${y}px) scale(${1 - 0.14 * Math.sin(toque * Math.PI)})`;
    },
    adiante: () => ((veio = true), (espera = Math.min(espera, 0.1))),
    tirar: () => no.remove(),
  };
}

export function acender(casa, el, nome = 'Agent') {
  const cv = document.createElement('canvas');
  cv.className = 'ce-luz';
  cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const prog = gl.createProgram();
  for (const [tipo, fonte] of [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, fonte);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(prog, 0, 'a');
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['uTam', 'uT', 'uP', 'uOnda', 'uEsc', 'uCor', 'uBrilho'].map((k) => [k, gl.getUniformLocation(prog, k)]));
  casa.prepend(cv);
  const seta = cursor(casa, el, nome);

  let caixa = null, alvo = 1, forca = 0, tempo = 0.4, onda = 1, antes = 0, laco = 0, cores = coresPara(el);
  const quadro = (agora) => {
    const dt = antes ? Math.min(0.05, (agora - antes) / 1000) : 0;
    antes = agora;
    if (!calmo()) tempo += dt;
    onda = Math.min(1, onda + dt / 0.9);
    forca += Math.sign(alvo - forca) * Math.min(Math.abs(alvo - forca), dt / 0.45);
    if (!alvo && forca <= 0) return void apagarJa();
    seta.anda(dt, forca, calmo());
    if (caixa) {
      /* Metade da resolução basta: a luz é macia. */
      const esc = Math.min(1, 900 / Math.max(caixa.w, caixa.h));
      const W = Math.max(1, Math.round(caixa.w * esc)), H = Math.max(1, Math.round(caixa.h * esc));
      if (cv.width !== W || cv.height !== H) (cv.width = W), (cv.height = H);
      gl.viewport(0, 0, W, H);
      gl.uniform2f(u.uTam, caixa.w, caixa.h);
      gl.uniform1f(u.uEsc, esc);
      gl.uniform1f(u.uT, tempo);
      gl.uniform1f(u.uP, forca * forca * (3 - 2 * forca));
      gl.uniform1f(u.uOnda, onda);
      gl.uniform3fv(u.uCor, cores[0]);
      gl.uniform3fv(u.uBrilho, cores[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    laco = requestAnimationFrame(quadro);
  };
  const apagarJa = () => {
    cancelAnimationFrame(laco);
    cv.remove();
    seta.tirar();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  laco = requestAnimationFrame(quadro);
  return {
    em(r) {
      caixa = { w: r.width + FOLGA * 2, h: r.height + FOLGA * 2 };
      cv.style.cssText = `left:${r.left - FOLGA}px;top:${r.top - FOLGA}px;width:${caixa.w}px;height:${caixa.h}px`;
    },
    mudou() {
      if (!calmo()) onda = 0;
      cores = coresPara(el);
      seta.adiante();
    },
    apagar: () => (alvo = 0),
  };
}
