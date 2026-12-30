/* A luz do agente: um shader por cima do elemento enquanto o agente trabalha nele. Fios de ciano
   correm e se dobram, e cada mudança que chega solta uma onda. Nasce com o pedido, some devagar
   no fim e não gasta nada fora disso. Sem WebGL fica só a borda que já existe. */
const FOLGA = 26; // px que a luz passa do elemento
const FRAG = `precision highp float;
uniform vec2 uTam;uniform float uT;uniform float uP;uniform float uOnda;uniform float uEsc;uniform vec3 uCor;uniform vec3 uBrilho;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fb(vec2 p){float v=0.,a=.55;for(int i=0;i<4;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.45;}return v;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uTam.y*uEsc-gl_FragCoord.y)/uEsc,m=p-uTam*.5;
  vec2 b=uTam*.5-${FOLGA}.;vec2 d=abs(m)-b+10.;float sd=length(max(d,0.))+min(max(d.x,d.y),0.)-10.;
  float dentro=1.-smoothstep(-2.,${FOLGA}.,sd);dentro*=dentro;
  float vao=clamp(min(uTam.x,uTam.y)*.75,130.,300.);vec2 q=p/vao;float t=uT*.42;
  vec2 w=vec2(fb(q*1.2+vec2(t,-t*.7)),fb(q*1.2+vec2(5.2-t*.6,1.3+t)));
  float f=fb(q*1.5+w*2.3+vec2(-t*.5,t*.3));
  float fio=pow(1.-abs(fract(f*3.2-t*.9)*2.-1.),7.);
  float veia=pow(1.-abs(fract(f*3.2-t*.9+.06)*2.-1.),2.);
  float eixo=(p.x+p.y*.45+(w.x-.5)*140.)/(uTam.x+uTam.y*.45),passa=fract(uT*.42)*1.5-.25;
  float faixa=exp(-pow((eixo-passa)*4.6,2.));
  float raio=length(m)/length(uTam*.5),onda=exp(-pow((raio+(w.y-.5)*1.1+(w.x-.5)*.7-uOnda*1.6)*17.,2.))*(1.-smoothstep(.55,1.,uOnda));
  float borda=exp(-abs(sd)/7.);
  float a=(.10+.26*w.x*w.y+veia*(.10+.30*faixa)+fio*(.22+.52*faixa)+faixa*.10+onda*(.18+.5*veia)+borda*(.12+.4*faixa))*dentro;
  vec3 c=mix(uCor,uBrilho,clamp(fio*(.25+.75*faixa)+onda*.6,0.,1.));
  a=clamp(a*uP,0.,.92);gl_FragColor=vec4(c*a,a);
}`;
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/* A luz tem que aparecer em qualquer fundo: em cima do próprio ciano ela escurece. */
function coresPara(el) {
  let fundo = [1, 1, 1];
  for (let e = el; e; e = e.parentElement) {
    const v = (getComputedStyle(e).backgroundColor.match(/[\d.]+/g) || []).map(Number);
    if (v.length >= 3 && (v[3] ?? 1) > 0.5) { fundo = v.slice(0, 3).map((x) => x / 255); break; }
  }
  const ciano = [0.3216, 0.8667, 0.9216];
  const perto = Math.hypot(...ciano.map((x, i) => x - fundo[i])) < 0.45;
  if (perto) return [[0.03, 0.30, 0.35], [1, 1, 1]];
  return lum(fundo) > 0.6 ? [ciano, [0.05, 0.62, 0.72]] : [ciano, [0.93, 1, 1]];
}

export function acender(casa, el) {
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

  let caixa = null, alvo = 1, forca = 0, tempo = Math.random() * 40, onda = 1, antes = 0, laco = 0, cores = coresPara(el);
  const quadro = (agora) => {
    const dt = antes ? Math.min(0.05, (agora - antes) / 1000) : 0;
    antes = agora;
    if (!calmo()) tempo += dt;
    onda = Math.min(1, onda + dt / 0.9);
    forca += Math.sign(alvo - forca) * Math.min(Math.abs(alvo - forca), dt / 0.45);
    if (!alvo && forca <= 0) return void apagarJa();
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
    },
    apagar: () => (alvo = 0),
  };
}
