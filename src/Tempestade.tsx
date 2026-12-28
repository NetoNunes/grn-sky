// Céu de tempestade em 3D, só no navegador: um teto de nuvens em perspectiva, raio que acende a nuvem por dentro e chuva em três distâncias.
// Tudo num desenho só da placa de vídeo, em resolução reduzida, sem baixar imagem. Se o aparelho não puder, "falhou" avisa e volta o céu comum.
import { useEffect, useRef } from 'react';
import { View } from 'react-native';

const FS = `precision highp float;
uniform vec2 r; uniform float t, dia, chuva, clarao, semente, vida; uniform vec2 foco;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float f5(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }
float tr(float y, float s){ return (f5(vec2(y*5.,s))-.48)*.34+(n(vec2(y*38.,s+9.))-.5)*.022; }
float raio(vec2 p, float s, float topo, float fim){ if(p.y>topo||p.y<fim) return 0.; float d=abs(p.x-foco.x-tr(p.y,s)+tr(topo,s)); float a=smoothstep(fim,fim+.12,p.y)*smoothstep(topo,topo-.09,p.y); return a*(.0030/(d+.0013)+.016/(d+.05)); }
float gotas(vec2 p, float e, float v, float s){ p.x+=p.y*.10; p*=vec2(e,e*.10); p.y+=t*v; float c=floor(p.x); p.y+=h(vec2(c,s))*9.; vec2 i=vec2(c,floor(p.y)), f=vec2(fract(p.x),fract(p.y)); float k=h(i+s); if(k>.42) return 0.; float x=abs(f.x-.2-k*1.4); return smoothstep(.055+e*.0016,.0,x)*smoothstep(.0,.25,f.y)*smoothstep(.62,.25,f.y); }
float h3(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
// quanto de nuvem há neste ponto do espaço: base irregular, topo mais ralo
float nuvem(vec3 p, float fino){ vec3 q=p+vec3(t*.03,0.,t*.10); float s=n3(q*1.5)*.50+n3(q*3.3+3.)*.27+n3(q*7.+7.)*.15; if(fino>0.) s+=n3(q*15.+1.)*.08; else s+=.04; float y=(p.y-1.)/1.5; return clamp((s-.41-.10*abs(y-.45))*4.6,0.,1.)*smoothstep(0.,.16,y)*smoothstep(1.,.7,y); }
void main(){
  vec2 q=gl_FragCoord.xy/r, p=vec2((q.x-.5)*r.x/r.y,q.y);
  vec3 ceuA=mix(vec3(.050,.066,.15),vec3(.15,.19,.29),dia), ceuB=mix(vec3(.11,.13,.27),vec3(.34,.40,.51),dia);
  vec3 cor=mix(ceuB,ceuA,smoothstep(.0,.8,q.y));
  vec3 esc=mix(vec3(.050,.062,.135),vec3(.13,.16,.235),dia), cla=mix(vec3(.27,.31,.49),vec3(.66,.71,.80),dia);
  float perto=exp(-3.4*length((p-foco)*vec2(1.,1.4)));
  float bri=clarao*(perto*1.7+.14);
  cor+=vec3(.5,.6,.95)*clarao*(.05+perto*.22);
  // a câmera olha para cima: o raio de visão atravessa a camada de nuvens entre 1 e 2,5 de altura
  vec3 dir=normalize(vec3(p.x*1.25,q.y*1.15-.30,1.));
  if(dir.y>.045){
    float ini=1./dir.y, fim=min(2.5/dir.y,ini+7.), pas=(fim-ini)/14., z=ini+pas*h(gl_FragCoord.xy+fract(t)*7.); vec3 ac=vec3(0.); float tr=1.;
    vec3 fd=normalize(vec3(foco.x*1.25,foco.y*1.15-.30,1.)), lz=fd*(1.55/fd.y);
    for(int i=0;i<14;i++){
      vec3 c=dir*z; float d=nuvem(c,1.);
      if(d>.01){ float so=nuvem(c+vec3(.14,.24,-.12),0.), lu=exp(-so*2.6)*(.35+.65*clamp((c.y-1.)/1.2,0.,1.)); float al=1.-exp(-d*pas*2.6); vec3 v=c-lz; float g=clarao*(.80/(1.+dot(v,v)*2.6)+.09);
        ac+=tr*al*(mix(esc,cla,lu)+vec3(.62,.72,1.)*g*(.35+lu)); tr*=1.-al; if(tr<.03) break; }
      z+=pas;
    }
    // ao longe a nuvem se perde na chuva
    cor=mix(cor,ac+cor*tr,smoothstep(.045,.20,dir.y));
  }
  if(vida>0.){ float topo=foco.y; float z=raio(p,semente,topo,.16)+.45*raio(p+vec2((topo-.22-p.y)*.55*step(p.y,topo-.22),0.),semente+3.7,topo-.22,topo-.50)+.35*raio(p-vec2((topo-.12-p.y)*.65*step(p.y,topo-.12),0.),semente+8.1,topo-.12,topo-.36); cor+=vec3(.78,.84,1.)*min(z,2.2)*vida; }
  if(chuva>0.){ float g=gotas(p,26.,1.15,1.)*.30+gotas(p+.37,38.,1.5,5.)*.20+gotas(p+.11,54.,1.9,9.)*.12; cor+=vec3(.70,.82,1.)*g*chuva*(1.+clarao*1.6); cor=mix(cor,ceuB*1.1,smoothstep(.5,.0,q.y)*.16*chuva); }
  // segura o branco: o texto por cima precisa continuar legível
  cor=mix(cor,1.-exp(-cor*1.25),smoothstep(.45,1.1,max(cor.r,cor.b)));
  cor+=(h(gl_FragCoord.xy+fract(t))-.5)*.012;
  gl_FragColor=vec4(cor,1.);
}`;
export default function Tempestade({ dia, chuva, raios, parado, falhou }: { dia: boolean; chuva: number; /** segundos entre clarões; 0 sem raio */ raios: number; parado: boolean; falhou: () => void }) {
  const caixa = useRef<any>(null), ritmo = useRef(raios); ritmo.current = raios;
  useEffect(() => {
    const cv = document.createElement('canvas'), el = caixa.current as HTMLElement; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
    const g = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }) as WebGLRenderingContext | null; if (!g) { falhou(); return; }
    const faz = (tp: number, s: string) => { const x = g.createShader(tp)!; g.shaderSource(x, s); g.compileShader(x); return x; }, pr = g.createProgram()!;
    g.attachShader(pr, faz(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); g.attachShader(pr, faz(g.FRAGMENT_SHADER, FS)); g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) { falhou(); return; }
    el.appendChild(cv); g.useProgram(pr); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(pr, 0, 'a'); const la = g.getAttribLocation(pr, 'a'); g.enableVertexAttribArray(la); g.vertexAttribPointer(la, 2, g.FLOAT, false, 0, 0);
    const u = Object.fromEntries(['r', 't', 'dia', 'chuva', 'clarao', 'semente', 'vida', 'foco'].map((k) => [k, g.getUniformLocation(pr, k)]));
    let escala = 0.6, rq = 0, ult = 0, t0 = performance.now(), lento = 0, quadros = 0, raio = { em: -9, x: 0, y: 0.8, s: 1, cai: true }, prox = 1.2;
    const mede = () => { cv.width = Math.max(2, Math.round(el.clientWidth * escala)); cv.height = Math.max(2, Math.round(el.clientHeight * escala)); g.viewport(0, 0, cv.width, cv.height); };
    const desenha = (t: number) => {
      const ra = ritmo.current;
      if (ra > 0 && t > prox) { const asp = cv.width / cv.height; raio = { em: t, x: (Math.random() - 0.5) * asp * 0.8, y: 0.74 + Math.random() * 0.14, s: Math.random() * 90, cai: Math.random() < 0.6 }; prox = t + ra * (0.6 + Math.random() * 0.8); }
      // um clarão forte e um eco fraco: nunca pisca mais de duas vezes por segundo
      const i = t - raio.em, c = i < 0 ? 0 : Math.min(1, i / 0.04) * Math.exp(-i * 5.5) + (i > 0.34 ? 0.45 * Math.exp(-(i - 0.34) * 4.5) : 0), v = raio.cai && i >= 0 && i < 0.7 ? Math.exp(-i * 3.6) : 0;
      g.uniform2f(u.r!, cv.width, cv.height); g.uniform1f(u.t!, t % 3000); g.uniform1f(u.dia!, dia ? 1 : 0); g.uniform1f(u.chuva!, chuva); g.uniform1f(u.clarao!, ra > 0 ? c : 0); g.uniform1f(u.vida!, ra > 0 ? v : 0); g.uniform1f(u.semente!, raio.s); g.uniform2f(u.foco!, raio.x, raio.y); g.drawArrays(g.TRIANGLES, 0, 3);
    };
    // 30 quadros por segundo bastam. Se o aparelho não acompanha, diminui a resolução
    const volta = (a: number) => {
      rq = requestAnimationFrame(volta); if (a - ult < 30) return; const dt = a - ult; ult = a;
      if (dt < 400 && ++quadros > 20) { lento = lento * 0.94 + dt * 0.06; if (lento > 52 && escala > 0.26) { escala *= 0.75; lento = 34; quadros = 0; mede(); } }
      desenha((a - t0) / 1000);
    };
    const liga = () => { cancelAnimationFrame(rq); if (!parado && !document.hidden) rq = requestAnimationFrame(volta); };
    const ob = new ResizeObserver(() => { mede(); if (parado) desenha(8); }); ob.observe(el); mede(); lento = 34; if (parado) desenha(8); liga();
    const perdeu = (e: Event) => { e.preventDefault(); falhou(); }; cv.addEventListener('webglcontextlost', perdeu); document.addEventListener('visibilitychange', liga);
    return () => { cancelAnimationFrame(rq); ob.disconnect(); document.removeEventListener('visibilitychange', liga); cv.removeEventListener('webglcontextlost', perdeu); g.getExtension('WEBGL_lose_context')?.loseContext(); cv.remove(); };
  }, [dia, chuva, parado]);
  return <View ref={caixa} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />;
}
