'use dom';
// Mapa 3D do plantio: a altura e a cor de cada estado mostram quanto já foi plantado. As colunas mostram área por município ou chuva.
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import estados from './dados/estados.json';
import { FOCO, X, Z } from './foco';

export type EstadoMapa = { v: number; cor: string; t: string };
/** la, lo, altura de 0 a 1, cor, nome, texto do valor, código do município. */
export type Coluna = [la: number, lo: number, h: number, cor: string, nome: string, t: string, id: string];
type Props = { est: Record<string, EstadoMapa>; cols: Coluna[]; foco: string; sel: string; selId: string; parado?: boolean; rotulo: string; aoTocar?: (uf: string, id: string) => Promise<void>; dom?: import('expo/dom').DOMProps };
const MAX = 700, suave = (a: number, b: number, k: number) => a + (b - a) * k;

export default function MapaPlantio(p: Props) {
  const caixa = useRef<HTMLDivElement>(null), rot = useRef<HTMLDivElement>(null), est = useRef(p); est.current = p;
  useEffect(() => {
    const el = caixa.current!, rotulos = rot.current!; let R: THREE.WebGLRenderer;
    try { R = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); } catch { el.dataset.erro = '1'; return; }
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches; let nitidez = Math.min(devicePixelRatio, 2); R.setPixelRatio(nitidez); el.prepend(R.domElement);
    const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, 0.5, 400), nevoa = (cena.fog = new THREE.Fog(0x0b2550, 40, 95));
    cena.add(new THREE.HemisphereLight(0xe6f3ff, 0x1a3358, 2)); const sol = new THREE.DirectionalLight(0xfff0c8, 2.5); sol.position.set(-10, 16, 9); cena.add(sol);
    const lixo: { dispose(): void }[] = [], g = <T extends { dispose(): void }>(o: T) => (lixo.push(o), o);
    const linha = g(new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.38 })), linhaS = g(new THREE.LineBasicMaterial({ color: 0xffc629 }));
    type E = { uf: string; alt: number; cor: THREE.Color; topo: THREE.MeshLambertMaterial; lado: THREE.MeshLambertMaterial; corpo: THREE.Mesh[]; borda: THREE.Line[]; cx: number; cz: number; d: HTMLDivElement; b: HTMLElement; w: number; tx: string };
    const terra: E[] = [], corpos: THREE.Mesh[] = [], por = new Map<string, E>();
    const nova = () => { const d = document.createElement('div'); d.className = 'etq'; const a = document.createElement('span'), b = document.createElement('b'); d.append(a, b); rotulos.append(d); return { d, a, b }; };
    for (const s of estados as { uf: string; p: number[][][] }[]) {
      const topo = g(new THREE.MeshLambertMaterial({ color: 0x5c7391 })), lado = g(new THREE.MeshLambertMaterial({ color: 0x24465c })), maior = s.p.reduce((m, a) => (a.length > m.length ? a : m)), n = nova(); n.a.textContent = s.uf;
      const xs = maior.map((q) => q[0]), ys = maior.map((q) => q[1]), e: E = { uf: s.uf, alt: 0.2, cor: new THREE.Color(0x5c7391), topo, lado, corpo: [], borda: [], cx: X((Math.min(...xs) + Math.max(...xs)) / 2), cz: Z((Math.min(...ys) + Math.max(...ys)) / 2), d: n.d, b: n.b, w: 0, tx: '' };
      for (const anel of s.p) {
        const ge = g(new THREE.ExtrudeGeometry(new THREE.Shape(anel.map(([lo, la]) => new THREE.Vector2(X(lo), -Z(la)))), { depth: 1, bevelEnabled: false })); ge.rotateX(-Math.PI / 2);
        const m = new THREE.Mesh(ge, [topo, lado]); m.userData.uf = s.uf; e.corpo.push(m); corpos.push(m); cena.add(m);
        const l = new THREE.Line(g(new THREE.BufferGeometry().setFromPoints(anel.map(([lo, la]) => new THREE.Vector3(X(lo), 0.02, Z(la))))), linha); e.borda.push(l); cena.add(l);
      }
      terra.push(e); por.set(s.uf, e);
    }
    const mar = new THREE.Mesh(g(new THREE.CircleGeometry(75, 48)), g(new THREE.MeshLambertMaterial({ color: 0x123f7c }))); mar.rotation.x = -Math.PI / 2; mar.position.y = -0.02; cena.add(mar);
    const haste = new THREE.InstancedMesh(g(new THREE.CylinderGeometry(0.5, 0.5, 1, 14)), g(new THREE.MeshLambertMaterial({ emissive: 0x1c2a3c })), MAX), copa = new THREE.InstancedMesh(g(new THREE.SphereGeometry(0.5, 14, 10)), g(new THREE.MeshLambertMaterial({ emissive: 0x2c3a4c })), MAX);
    haste.frustumCulled = copa.frustumCulled = false; haste.count = copa.count = 0; cena.add(haste, copa);
    const anel = new THREE.Mesh(g(new THREE.RingGeometry(0.26, 0.36, 40)), g(new THREE.MeshBasicMaterial({ color: 0xffc629, transparent: true, side: THREE.DoubleSide, depthTest: false }))); anel.rotation.x = -Math.PI / 2; anel.renderOrder = 3; anel.visible = false; cena.add(anel);
    const nomes = Array.from({ length: 26 }, () => ({ ...nova(), w: 0, tx: '' }));

    /* de lado o dedo gira o mapa; para cima e para baixo a página rola */
    let az = 0, az0 = -0.1, el0 = 0.92, ela = 0.92, dist = 60, cx = X(-52), cz = Z(-14), dedo = -1, ux = 0, ax = 0, ay = 0, lar = 1, altu = 1, esc = 1;
    const baixa = (e: PointerEvent) => { dedo = e.pointerId; ux = ax = e.clientX; ay = e.clientY; };
    const move = (e: PointerEvent) => { if (e.pointerId !== dedo) return; az0 -= (e.clientX - ux) * 0.008; ux = e.clientX; };
    const raio = new THREE.Raycaster(), v2 = new THREE.Vector2(), v3 = new THREE.Vector3(), tela = (x: number, y: number, z: number) => { v3.set(x, y, z).project(cam); return [((v3.x + 1) / 2) * lar, ((1 - v3.y) / 2) * altu]; };
    const sobe = (e: PointerEvent) => {
      if (e.pointerId !== dedo) return; dedo = -1; if (e.type === 'pointercancel' || Math.hypot(e.clientX - ax, e.clientY - ay) > 9) return;
      const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, l = est.current.cols; let m = 24, id = '';
      for (let i = 0; i < Math.min(l.length, MAX); i++) { const q = tela(X(l[i][1]), chao(l[i]) + alturas[i], Z(l[i][0])), d = Math.hypot(q[0] - x, q[1] - y); if (d < m) { m = d; id = l[i][6]; } }
      raio.setFromCamera(v2.set((x / lar) * 2 - 1, 1 - (y / altu) * 2), cam); const h = raio.intersectObjects(corpos, false)[0], uf = h?.object.userData.uf ?? '';
      if (uf || id) est.current.aoTocar?.(uf, id);
    };
    const c = R.domElement; c.addEventListener('pointerdown', baixa); c.addEventListener('pointermove', move); c.addEventListener('pointerup', sobe); c.addEventListener('pointercancel', sobe);
    const mede = () => { lar = el.clientWidth || 1; altu = el.clientHeight || 1; R.setSize(lar, altu); cam.aspect = lar / altu; cam.updateProjectionMatrix(); }, ro = new ResizeObserver(mede); ro.observe(el); mede();
    let vis = true, quadro = 0, t1 = 0, qn = 0, lento = 0, prim = true, colsAnt: Coluna[] | null = null; const io = new IntersectionObserver(([e]) => (vis = e.isIntersecting)); io.observe(el);
    const alturas = new Float32Array(MAX), CO = new THREE.Color(), M = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), S3 = new THREE.Vector3(), P3 = new THREE.Vector3(), cores = new Map<string, THREE.Color>(), cor = (s: string) => cores.get(s) ?? (cores.set(s, new THREE.Color(s)), cores.get(s)!);
    const ufDe = new Map<string, string>(), chao = (q: Coluna) => por.get(ufDe.get(q[6]) ?? '')?.alt ?? 0.2;
    const dentro = (x: number, z: number) => { raio.set(P3.set(x, 9, z), v3.set(0, -1, 0)); return raio.intersectObjects(corpos, false)[0]?.object.userData.uf ?? ''; };
    function anda(t: number) {
      quadro = requestAnimationFrame(anda); const e = est.current; if (!vis || document.hidden || e.parado) { t1 = 0; return; } if (t - t1 < 15) return;
      const passo = t1 ? t - t1 : 0, dt = Math.min(0.05, passo / 1000 || 0.016), k = prim ? 1 : 1 - Math.exp(-dt * 3.4); t1 = t;
      if (passo && passo < 300) { lento = lento * 0.95 + (passo > 28 ? 0.05 : 0); if (lento > 0.5 && nitidez > 1) { nitidez = Math.max(1, nitidez - 0.5); lento = 0; R.setPixelRatio(nitidez); mede(); } }
      const f = FOCO[e.foco] ?? FOCO.BRASIL, V = 2 * Math.tan((cam.fov * Math.PI) / 360), alvo = f[4] * 1.08 * Math.max((f[1] - f[0]) / (V * cam.aspect), ((f[3] - f[2]) * Math.sin(ela) * altu) / (V * Math.max(120, altu - 60)));
      dist = suave(dist, alvo, k); cx = suave(cx, X((f[0] + f[1]) / 2), k); cz = suave(cz, Z((f[2] + f[3]) / 2), k); ela = suave(ela, el0, k); az = suave(az, az0 + (calmo || dedo >= 0 ? 0 : Math.sin(t / 4200) * 0.09), Math.min(1, k * 2)); esc = Math.min(2.2, Math.max(0.5, dist / 26));
      nevoa.near = dist * 1.3; nevoa.far = dist * 2.6; cam.position.set(cx + Math.sin(az) * Math.cos(ela) * dist, Math.sin(ela) * dist, cz + Math.cos(az) * Math.cos(ela) * dist); cam.lookAt(cx, 0, cz);
      for (const s of terra) {
        const d = e.est[s.uf], on = s.uf === e.sel, h = 0.2 + (d ? d.v * 1.5 : 0) * Math.min(1, esc) + (on ? 0.12 : 0); s.alt = suave(s.alt, h, prim && !calmo ? 0.02 : k); s.cor.lerp(cor(d?.cor ?? '#5C7391'), k);
        s.topo.color.copy(s.cor); s.lado.color.copy(s.cor).multiplyScalar(0.5); s.topo.emissive.setHex(on ? 0x2a2000 : 0);
        s.corpo.forEach((o) => { o.scale.y = s.alt; }); s.borda.forEach((o) => { o.position.y = s.alt; o.material = on ? linhaS : linha; });
      }
      const l = e.cols, n = Math.min(l.length, MAX); if (l !== colsAnt) { colsAnt = l; alturas.fill(0); cena.updateMatrixWorld(); for (let i = 0; i < n; i++) if (!ufDe.has(l[i][6])) ufDe.set(l[i][6], dentro(X(l[i][1]), Z(l[i][0]))); }
      const raioC = Math.min(0.34, 0.1 * esc + 0.03) * (n > 300 ? 0.75 : 1); anel.visible = false;
      for (let i = 0; i < n; i++) {
        const q = l[i], x = X(q[1]), z = Z(q[0]), y = chao(q), on = q[6] === e.selId; alturas[i] = suave(alturas[i], (0.12 + q[2] * 2.6) * Math.min(1.5, Math.max(0.55, esc)), calmo ? 1 : k); const a = alturas[i], w = raioC * (on ? 2.6 : 2); CO.copy(cor(on ? '#FFC629' : q[3]));
        M.compose(P3.set(x, y + a / 2, z), Q4.identity(), S3.set(w, a, w)); haste.setMatrixAt(i, M); haste.setColorAt(i, CO); M.compose(P3.set(x, y + a, z), Q4.identity(), S3.setScalar(w * 1.25)); copa.setMatrixAt(i, M); copa.setColorAt(i, CO);
        if (on) { const u = calmo ? 0.5 : (t / 1250) % 1; anel.visible = true; anel.position.set(x, y + 0.05, z); anel.scale.setScalar((0.7 + u * 1.6) * esc); (anel.material as THREE.MeshBasicMaterial).opacity = 1 - u; }
      }
      haste.count = copa.count = n; haste.instanceMatrix.needsUpdate = copa.instanceMatrix.needsUpdate = true; if (haste.instanceColor) haste.instanceColor.needsUpdate = true; if (copa.instanceColor) copa.instanceColor.needsUpdate = true;
      prim = false; cam.updateMatrixWorld(); R.render(cena, cam); if (qn++ % 2) return;
      const ocup: number[][] = [], poe = (o: { d: HTMLDivElement; b: HTMLElement; w: number; tx: string }, tx: string, x: number, y: number, on: boolean) => {
        if (o.tx !== tx) { o.tx = tx; o.b.textContent = tx.split('|').at(-1)!; o.w = 0; } if (!o.w) o.w = o.d.offsetWidth; const w = o.w; if (x > 0 && x < lar) x = Math.min(lar - w / 2 - 4, Math.max(w / 2 + 4, x));
        const r = [x - w / 2, y - 18, x + w / 2, y + 18], ok = r[0] > 0 && r[2] < lar && r[1] > 2 && r[3] < altu - 2 && !ocup.some((u) => r[0] < u[2] + 2 && r[2] > u[0] - 2 && r[1] < u[3] + 2 && r[3] > u[1] - 2);
        o.d.style.opacity = ok ? '1' : '0'; if (ok) { ocup.push(r); o.d.style.transform = `translate(${r[0].toFixed(1)}px,${r[1].toFixed(1)}px)`; } o.d.classList.toggle('sel', on);
      };
      const some = (o: { d: HTMLDivElement }) => { o.d.style.opacity = '0'; };
      if (n) { terra.forEach(some); const ord = [...Array(n).keys()].sort((a, b) => +(l[b][6] === e.selId) - +(l[a][6] === e.selId) || l[b][2] - l[a][2]).filter((i) => { const q = tela(X(l[i][1]), 0, Z(l[i][0])); return q[0] > 0 && q[0] < lar && q[1] > 0 && q[1] < altu; }); nomes.forEach((o, j) => { const i = ord[j]; if (i == null) return some(o); const c = l[i], q = tela(X(c[1]), chao(c) + alturas[i], Z(c[0])); if (o.a.textContent !== c[4]) { o.a.textContent = c[4]; o.w = 0; } poe(o, c[4] + '|' + c[5], q[0], q[1] - 28, c[6] === e.selId); }); }
      else { nomes.forEach(some); [...terra].sort((a, b) => +(b.uf === e.sel) - +(a.uf === e.sel) || (e.est[b.uf]?.v ?? -1) - (e.est[a.uf]?.v ?? -1)).forEach((s) => { const d = e.est[s.uf]; if (!d?.t) return some(s); const q = tela(s.cx, s.alt, s.cz); poe(s, d.t, q[0], q[1], s.uf === e.sel); }); }
    }
    quadro = requestAnimationFrame(anda);
    return () => { cancelAnimationFrame(quadro); ro.disconnect(); io.disconnect(); lixo.forEach((o) => o.dispose()); haste.dispose(); copa.dispose(); R.dispose(); R.forceContextLoss(); c.remove(); rotulos.replaceChildren(); };
  }, []);
  return (
    <div ref={caixa} role="img" aria-label={p.rotulo} className="mapap">
      <style>{`html,body{margin:0;height:100%}.mapap{position:absolute;inset:0;overflow:hidden;background:radial-gradient(120% 80% at 50% 20%,#2C78C8,#123F7C 55%,#0A2550);font-family:Outfit_600SemiBold,-apple-system,system-ui,sans-serif;user-select:none;-webkit-user-select:none}.mapap canvas{display:block;touch-action:pan-y}.mapap[data-erro]::after{content:'Este aparelho não conseguiu abrir o mapa 3D.';position:absolute;inset:40% 20px auto;text-align:center;color:#fff;font-size:16px}.mapap .rotp{position:absolute;inset:0;pointer-events:none}.mapap .etq{position:absolute;left:0;top:0;padding:3px 7px 4px;border-radius:9px;background:rgba(6,24,56,.8);color:#fff;font-size:12px;line-height:1.15;text-align:center;white-space:nowrap;opacity:0;transition:opacity .25s}.mapap .etq span{display:block}.mapap .etq b{display:block;color:#C9F2B8;font-size:13px}.mapap .etq.sel{background:#FFC629;color:#1B2338}.mapap .etq.sel b{color:#1B2338}`}</style>
      <div ref={rot} className="rotp" />
    </div>
  );
}
