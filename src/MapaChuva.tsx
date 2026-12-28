'use dom';
// Mapa 3D do GRN Sky. É web de propósito: o mesmo desenho roda igual no iPhone, no Android e na prévia.
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import estados from './dados/estados.json';
import type { Mapa } from './tempo';

export type Camada = 'chuva' | 'chance' | 'calor';
/** m: cidade da pessoa. f: uma das 41 fixas. */
type Ponto = { id: string; la: number; lo: number; nome?: string; uf?: string; m?: boolean; f?: boolean };
type Props = { mapa: Mapa; pontos: Ponto[]; sel: string; dia: number; camada: Camada; foco: string; vivo: boolean; parado?: boolean; aoTocar?: (id: string) => Promise<void>; dom?: import('expo/dom').DOMProps };

const ALVO = ['MA', 'TO', 'PI', 'BA'], CX = -45.5, CY = -10;
const X = (lo: number) => lo - CX, Z = (la: number) => CY - la;
/* área de cada foco: oeste, leste, sul, norte e folga. A câmera se afasta até caber no espaço livre da tela. */
const FOCO: Record<string, [number, number, number, number, number]> = { MATOPIBA: [-50.8, -37.6, -18.4, -1, 0.84], BRASIL: [-74, -34.6, -33.8, 5.4, 0.98], BA: [-47.3, -37.4, -18.4, -8.5, 1.02], MA: [-48.8, -41.7, -10.4, -1, 1.02], TO: [-50.8, -45.7, -13.5, -5.1, 1.05], PI: [-46, -40.3, -11, -2.7, 1.05] };
for (const s of estados as { uf: string; p: number[][][] }[]) if (!FOCO[s.uf]) {
  const q = s.p.flat(), a = q.map((x) => x[0]), b = q.map((x) => x[1]), mx = s.uf === 'DF' ? 1.6 : 0.35;
  FOCO[s.uf] = [Math.min(...a) - mx, Math.max(...a) + mx, Math.min(...b) - mx, Math.max(...b) + mx, 1.08];
}
/** Estados que o foco levanta. */
const LEVANTA = (f: string) => (f === 'MATOPIBA' ? ALVO : f === 'BRASIL' ? [] : [f]);
type Parada = [v: number, r: number, g: number, b: number, a: number];
const ESCALA: Record<Camada, Parada[]> = {
  chuva: [[0, 232, 200, 116, 0.25], [1, 200, 214, 150, 0.35], [3, 142, 216, 248, 0.75], [7, 63, 169, 245, 0.9], [15, 28, 111, 232, 0.95], [30, 90, 59, 224, 1], [50, 194, 43, 208, 1]],
  chance: [[0, 232, 200, 116, 0.2], [20, 170, 214, 190, 0.45], [40, 110, 200, 245, 0.8], [60, 44, 140, 240, 0.95], [80, 74, 74, 228, 1], [100, 170, 40, 214, 1]],
  calor: [[20, 70, 150, 230, 0.95], [25, 90, 200, 170, 0.95], [29, 235, 215, 90, 0.95], [33, 250, 150, 40, 1], [37, 226, 60, 40, 1], [41, 140, 16, 60, 1]],
};
function cor(v: number, e: Parada[]): [number, number, number, number] {
  if (v <= e[0][0]) return e[0].slice(1) as any;
  for (let i = 1; i < e.length; i++) if (v <= e[i][0]) { const a = e[i - 1], b = e[i], k = (v - a[0]) / (b[0] - a[0]); return [1, 2, 3, 4].map((j) => a[j] + (b[j] - a[j]) * k) as any; }
  return e.at(-1)!.slice(1) as any;
}
const suave = (a: number, b: number, k: number) => a + (b - a) * k;

/* a conta mais pesada do mapa. Fica guardada: o mapa da tela inicial e o mapa grande usam os mesmos pontos */
type Pesos = { qi: Uint16Array; qw: Float32Array; dentro: Int32Array };
let guardado: { ch: string; v: Pesos } | null = null;
function pesos(pts: Ponto[], W: number, H: number, K: number, L0: number, L1: number, A0: number, A1: number): Pesos {
  const ch = pts.map((q) => q.id).join(); if (guardado?.ch === ch) return guardado.v;
  const n = pts.length, lo = Float64Array.from(pts, (q) => q.lo), la = Float64Array.from(pts, (q) => q.la), qi = new Uint16Array(W * H * K), qw = new Float32Array(W * H * K), dentro: number[] = [], D = new Float64Array(K), I = new Int32Array(K);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = L0 + ((x + 0.5) / W) * (L1 - L0), b = A1 - ((y + 0.5) / H) * (A1 - A0); D.fill(1e9); I.fill(0);
    for (let i = 0; i < n; i++) { const d = (lo[i] - a) ** 2 + (la[i] - b) ** 2; if (d >= D[K - 1]) continue; let j = K - 1; while (j > 0 && D[j - 1] > d) { D[j] = D[j - 1]; I[j] = I[j - 1]; j--; } D[j] = d; I[j] = i; }
    if (D[0] > 5) continue; const p = y * W + x; dentro.push(p);
    let s = 0; for (let j = 0; j < K; j++) s += 1 / (D[j] + 0.08);
    for (let j = 0; j < K; j++) { qi[p * K + j] = I[j]; qw[p * K + j] = 1 / (D[j] + 0.08) / s; }
  }
  const v = { qi, qw, dentro: Int32Array.from(dentro) }; guardado = { ch, v }; return v;
}
/* cores já prontas em 512 degraus, para pintar o mapa sem fazer conta de cor ponto a ponto */
const TABELA = Object.fromEntries((Object.keys(ESCALA) as Camada[]).map((c) => { const e = ESCALA[c], a = e[0][0], b = e.at(-1)![0], t = new Uint8ClampedArray(512 * 4); for (let i = 0; i < 512; i++) { const q = cor(a + ((b - a) * i) / 511, e); t.set([q[0], q[1], q[2], q[3] * 255], i * 4); } return [c, { a, k: 511 / (b - a), t }]; })) as unknown as Record<Camada, { a: number; k: number; t: Uint8ClampedArray }>;

export default function MapaChuva(p: Props) {
  const caixa = useRef<HTMLDivElement>(null), rot = useRef<HTMLDivElement>(null), est = useRef(p);
  est.current = p;
  /* a cena só é refeita quando mudam as cidades. Dado novo entra na cena aberta: colunas e nuvens andam até o valor novo, sem piscar e sem mexer na câmera */
  const chaveDados = p.pontos.filter((q) => p.mapa.pts[q.id]).map((q) => q.id + (q.m ? 'm' : '')).join();
  useEffect(() => {
    const el = caixa.current!, rotulos = rot.current!;
    let R: THREE.WebGLRenderer;
    try { R = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); } catch { el.dataset.erro = '1'; return; }
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let nitidez = Math.min(devicePixelRatio, 2); R.setPixelRatio(nitidez); el.prepend(R.domElement);
    const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, 0.5, 400);
    const nevoa = (cena.fog = new THREE.Fog(0x0b2550, 40, 95));
    cena.add(new THREE.HemisphereLight(0xdcefff, 0x17305c, 2.1));
    const sol = new THREE.DirectionalLight(0xfff0c8, 2.6); sol.position.set(-9, 16, 8); cena.add(sol);
    const raioLuz = new THREE.PointLight(0xcfd8ff, 0, 14, 1.2); cena.add(raioLuz);
    const lixo: { dispose(): void }[] = [];
    const g = <T extends { dispose(): void }>(o: T) => (lixo.push(o), o);

    /* terra */
    const mTopo = g(new THREE.MeshLambertMaterial({ color: 0x4a7a63 })), mAlvo = g(new THREE.MeshLambertMaterial({ color: 0x5f8f55 })), mLado = g(new THREE.MeshLambertMaterial({ color: 0x24465c })), mLadoA = g(new THREE.MeshLambertMaterial({ color: 0xb97a12 }));
    const linha = g(new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22 })), linhaA = g(new THREE.LineBasicMaterial({ color: 0xffd977, transparent: true, opacity: 0.95 }));
    const W = 240, H = 240, L0 = -74.2, L1 = -34.4, A0 = -34, A1 = 5.6;
    const tela = document.createElement('canvas'); tela.width = W; tela.height = H;
    const cx = tela.getContext('2d')!, img = cx.createImageData(W, H);
    const tex = g(new THREE.CanvasTexture(tela)); tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearFilter;
    const mCampo = g(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })), mFraco = g(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.4 }));
    type Estado = { uf: string; alt: number; corpo: THREE.Mesh[]; borda: THREE.Line[]; campo: THREE.Mesh[] };
    const terra: Estado[] = [], alturaDe = new Map<string, Estado>();
    for (const s of estados as { uf: string; p: number[][][] }[]) {
      const E: Estado = { uf: s.uf, alt: 0.25, corpo: [], borda: [], campo: [] }; terra.push(E); alturaDe.set(s.uf, E);
      for (const anel of s.p) {
        const v = anel.map(([lo, la]) => new THREE.Vector2(X(lo), -Z(la))), sh = new THREE.Shape(v);
        const ge = g(new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false })); ge.rotateX(-Math.PI / 2);
        const co = new THREE.Mesh(ge, [mTopo, mLado]); E.corpo.push(co); cena.add(co);
        const li = g(new THREE.BufferGeometry().setFromPoints(anel.map(([lo, la]) => new THREE.Vector3(X(lo), 0.03, Z(la)))));
        const bo = new THREE.Line(li, linha); E.borda.push(bo); cena.add(bo);
        {
          const sg = g(new THREE.ShapeGeometry(sh)), po = sg.attributes.position, uv = sg.attributes.uv;
          for (let i = 0; i < po.count; i++) uv.setXY(i, (po.getX(i) + CX - L0) / (L1 - L0), (po.getY(i) + CY - A0) / (A1 - A0));
          sg.rotateX(-Math.PI / 2); const m = new THREE.Mesh(sg, mCampo); m.renderOrder = 1; E.campo.push(m); cena.add(m);
        }
      }
    }
    const mar = new THREE.Mesh(g(new THREE.CircleGeometry(75, 48)), g(new THREE.MeshLambertMaterial({ color: 0x123f7c }))); mar.rotation.x = -Math.PI / 2; mar.position.y = -0.02; cena.add(mar);

    /* pesos: cada ponto do campo usa as 5 leituras mais próximas */
    const pts = p.pontos.filter((q) => p.mapa.pts[q.id]), NP = pts.length, K = 5;
    const { qi, qw, dentro } = pesos(pts, W, H, K, L0, L1, A0, A1);
    const val = new Float32Array(NP), pts0 = p.mapa.pts;
    const valor = (i: number, d: number, c: Camada) => { const t = est.current.mapa.pts[pts[i].id] ?? pts0[pts[i].id], v = c === 'chuva' ? t.mm : c === 'chance' ? t.p : t.x, a = Math.min(Math.floor(d), v.length - 1), b = Math.min(a + 1, v.length - 1); return suave(v[a], v[b], d - Math.floor(d)); };
    function pintaCampo(d: number, c: Camada) {
      for (let i = 0; i < NP; i++) val[i] = valor(i, d, c);
      const { a, k: m, t } = TABELA[c], px = img.data;
      for (let n = 0; n < dentro.length; n++) { const k = dentro[n], o = k * K; let v = 0; for (let j = 0; j < K; j++) v += val[qi[o + j]] * qw[o + j]; const i = Math.max(0, Math.min(511, Math.round((v - a) * m))) * 4; px[k * 4] = t[i]; px[k * 4 + 1] = t[i + 1]; px[k * 4 + 2] = t[i + 2]; px[k * 4 + 3] = t[i + 3]; }
      cx.putImageData(img, 0, 0); tex.needsUpdate = true;
    }

    /* nuvens, chuva e raios */
    const TUFOS = [[0, 0, 0, 0.42], [-0.38, -0.08, 0.05, 0.3], [0.4, -0.07, -0.03, 0.33], [0.08, 0.05, 0.26, 0.29], [-0.12, 0.1, -0.24, 0.3]];
    const bola = g(new THREE.IcosahedronGeometry(1, NP > 160 ? 2 : 3)), mNuvem = g(new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.94, emissive: 0x5a7396, emissiveIntensity: 0.35 }));
    const nuvens = new THREE.InstancedMesh(bola, mNuvem, NP * TUFOS.length); nuvens.frustumCulled = false; cena.add(nuvens);
    const GOT = 16, gotas = new THREE.InstancedMesh(g(new THREE.CylinderGeometry(0.012, 0.022, 0.24, 5)), g(new THREE.MeshBasicMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.85 })), NP * GOT); gotas.frustumCulled = false; cena.add(gotas);
    const fg = Array.from({ length: NP * GOT }, () => [Math.random() - 0.5, Math.random() - 0.5, Math.random()]);
    const raio = new THREE.Mesh(g(new THREE.ShapeGeometry(new THREE.Shape([[0.1, 0.55], [-0.2, -0.05], [0, -0.05], [-0.12, -0.6], [0.24, 0.12], [0.03, 0.12], [0.22, 0.55]].map(([a, b]) => new THREE.Vector2(a, b))))), g(new THREE.MeshBasicMaterial({ color: 0xfff27a, side: THREE.DoubleSide }))); raio.visible = false; cena.add(raio);
    const esc = new Float32Array(NP), escuro = new Float32Array(NP);

    /* cidades */
    const cid = pts.map((q, i) => ({ q, i })).filter(({ q }) => q.nome), base = (q: Ponto) => alturaDe.get(q.uf!)?.alt ?? 0.25;
    /* fora do foco só aparecem as cidades que a pessoa escolheu */
    const mostra = (q: Ponto) => { const e = est.current; return q.id === e.sel || !!q.m || e.foco === 'BRASIL' || (e.foco === 'MATOPIBA' ? !!q.f : q.uf === e.foco); }, meus = new Set(pts.filter((q) => q.m && q.uf).map((q) => q.uf!));
    const pino = new THREE.InstancedMesh(g(new THREE.CylinderGeometry(0.075, 0.075, 1, 12)), g(new THREE.MeshLambertMaterial({ emissive: 0x223344 })), cid.length), cab = new THREE.InstancedMesh(g(new THREE.SphereGeometry(0.135, 16, 12)), g(new THREE.MeshLambertMaterial({ emissive: 0x333333 })), cid.length);
    pino.frustumCulled = cab.frustumCulled = false; cena.add(pino, cab);
    const anel = new THREE.Mesh(g(new THREE.RingGeometry(0.26, 0.36, 40)), g(new THREE.MeshBasicMaterial({ color: 0xffc629, transparent: true, side: THREE.DoubleSide, depthTest: false }))); anel.rotation.x = -Math.PI / 2; anel.renderOrder = 3; cena.add(anel);
    const alturas = new Float32Array(cid.length).fill(0.35);
    const etq = cid.map(({ q }) => { const d = document.createElement('div'); d.className = 'etq'; const a = document.createElement('span'), b = document.createElement('b'); a.textContent = q.nome!; d.append(a, b); rotulos.append(d); return { d, b, w: 0, v: '' }; });

    /* câmera e toque */
    const c = { az: -0.12, el: 0.86, dist: 60, x: X(-52), z: Z(-14), zoom: 1, az0: -0.12, el0: 0.86 };
    const dedos = new Map<number, [number, number]>(); let mexeu = 0, pinca = 0, ultFoco = '';
    const baixa = (e: PointerEvent) => { if (!est.current.vivo) return; dedos.set(e.pointerId, [e.clientX, e.clientY]); mexeu = 0; pinca = 0; try { R.domElement.setPointerCapture(e.pointerId); } catch { /* dedo já saiu */ } };
    const move = (e: PointerEvent) => {
      const a = dedos.get(e.pointerId); if (!a) return;
      const dx = e.clientX - a[0], dy = e.clientY - a[1]; mexeu += Math.abs(dx) + Math.abs(dy); dedos.set(e.pointerId, [e.clientX, e.clientY]);
      if (dedos.size === 1) { c.az0 -= dx * 0.006; c.el0 = Math.min(1.45, Math.max(0.35, c.el0 + dy * 0.005)); }
      else { const [m, n] = [...dedos.values()], d = Math.hypot(m[0] - n[0], m[1] - n[1]); if (pinca) c.zoom = Math.min(2.2, Math.max(0.35, c.zoom * (pinca / d))); pinca = d; }
    };
    const sobe = (e: PointerEvent) => {
      if (!dedos.delete(e.pointerId)) return; pinca = 0;
      if (mexeu > 9 || dedos.size) return;
      const r = el.getBoundingClientRect(); let m = 40, id = '';
      cid.forEach(({ q }, k) => { if (!mostra(q)) return; const s = projeta(k); const d = Math.hypot(s.x - (e.clientX - r.left), s.y - (e.clientY - r.top)); if (d < m) { m = d; id = q.id; } });
      if (id) est.current.aoTocar?.(id);
    };
    const roda = (e: WheelEvent) => { if (!est.current.vivo) return; e.preventDefault(); c.zoom = Math.min(2.2, Math.max(0.35, c.zoom * Math.exp(e.deltaY * 0.0012))); };
    R.domElement.addEventListener('pointerdown', baixa); R.domElement.addEventListener('pointermove', move); R.domElement.addEventListener('pointerup', sobe); R.domElement.addEventListener('pointercancel', sobe); R.domElement.addEventListener('wheel', roda, { passive: false });
    const v3 = new THREE.Vector3();
    const projeta = (k: number) => { const { q } = cid[k]; v3.set(X(q.lo), base(q) + alturas[k] * escP + 0.1, Z(q.la)).project(cam); return { x: ((v3.x + 1) / 2) * lar, y: ((1 - v3.y) / 2) * altu }; };
    let lar = 1, altu = 1, escP = 1, prim = true;
    const mede = () => { lar = el.clientWidth || 1; altu = el.clientHeight || 1; R.setSize(lar, altu); cam.aspect = lar / altu; cam.updateProjectionMatrix(); };
    const ro = new ResizeObserver(mede); ro.observe(el); mede();

    let dia = p.dia, pintado = '', mapaPintado = p.mapa, quadro = 0, t1 = 0, lento = 0, ultSel = p.sel, segura = 0, proxRaio = 1500, fimRaio = 0, qn = 0, vis = true;
    const io = new IntersectionObserver(([e]) => (vis = e.isIntersecting)); io.observe(el);
    const M = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), S3 = new THREE.Vector3(), P3 = new THREE.Vector3(), CO = new THREE.Color();
    function anda(t: number) {
      quadro = requestAnimationFrame(anda); let dt = 0;
      const e = est.current; if (!vis || document.hidden || e.parado) { t1 = 0; return; }
      // o mapa pequeno da tela inicial roda a 30 quadros e deixa folga para a rolagem e para a troca de cidade
      if (!e.vivo) { if (e.sel !== ultSel) { ultSel = e.sel; segura = t + 420; } if (t < segura || t - t1 < 30) return; }
      const passo = t1 ? t - t1 : 0; t1 = t; dt = Math.min(0.05, passo / 1000 || 0.016);
      // aparelho que não acompanha: baixa a nitidez aos poucos até ficar liso
      if (passo && passo < 300) { lento = lento * 0.95 + (passo > (e.vivo ? 24 : 45) ? 0.05 : 0); if (lento > 0.5 && nitidez > 1) { nitidez = Math.max(1, nitidez - 0.5); lento = 0; R.setPixelRatio(nitidez); mede(); } }
      const s = t / 1000, k = prim && !e.vivo ? 1 : 1 - Math.exp(-dt * 3.2);
      dia = Math.abs(e.dia - dia) > 1.6 ? e.dia : suave(dia, e.dia, 1 - Math.exp(-dt * 5)); if (Math.abs(dia - e.dia) < 0.01) dia = e.dia;
      const chavePintura = dia.toFixed(2) + e.camada; if (chavePintura !== pintado || e.mapa !== mapaPintado) { pintado = chavePintura; mapaPintado = e.mapa; pintaCampo(dia, e.camada); }
      if (e.foco !== ultFoco) { ultFoco = e.foco; c.zoom = 1; }
      const f = FOCO[e.foco] ?? FOCO.MATOPIBA, tT = e.vivo ? 118 : 26, tB = e.vivo ? 240 : 70, V = 2 * Math.tan((cam.fov * Math.PI) / 360), perto = f[4] * Math.max((f[1] - f[0]) / (V * cam.aspect), ((f[3] - f[2]) * Math.sin(c.el) * altu) / (V * Math.max(120, altu - tT - tB)));
      cam.setViewOffset(lar, altu, 0, (tB - tT) / 2, lar, altu); nevoa.near = c.dist * 1.35; nevoa.far = c.dist * 2.6;
      c.x = suave(c.x, X((f[0] + f[1]) / 2), k); c.z = suave(c.z, Z((f[2] + f[3]) / 2), k); c.dist = suave(c.dist, perto * c.zoom, k); c.az = suave(c.az, c.az0 + (calmo || dedos.size ? 0 : Math.sin(s * 0.22) * 0.07), k * 2 > 1 ? 1 : k * 2); c.el = suave(c.el, c.el0, k);
      cam.position.set(c.x + Math.sin(c.az) * Math.cos(c.el) * c.dist, Math.sin(c.el) * c.dist, c.z + Math.cos(c.az) * Math.cos(c.el) * c.dist); cam.lookAt(c.x, 0, c.z);
      const ergue = LEVANTA(e.foco), kt = prim ? 1 : k; prim = false; escP = Math.min(2.4, Math.max(0.55, c.dist / 26));
      for (const E of terra) {
        const alvo = ergue.includes(E.uf), meu = alvo || meus.has(E.uf); E.alt = suave(E.alt, alvo ? 0.6 : meu ? 0.45 : 0.25, kt);
        E.corpo.forEach((o) => { o.scale.y = E.alt; o.material = meu ? [mAlvo, mLadoA] : [mTopo, mLado]; }); E.borda.forEach((o) => { o.position.y = E.alt; o.material = meu ? linhaA : linha; }); E.campo.forEach((o) => { o.position.y = E.alt + 0.015; o.material = meu || e.foco === 'BRASIL' ? mCampo : mFraco; });
      }
      const mg = 2.5, perto2 = (q: Ponto) => q.lo > f[0] - mg && q.lo < f[1] + mg && q.la > f[2] - mg && q.la < f[3] + mg, nuv = Math.min(1.5, Math.max(0.5, c.dist / 28));
      const calor = e.camada === 'calor';
      let nt = 0, ng = 0; const temporais: number[] = [];
      for (let i = 0; i < NP; i++) {
        const mm = valor(i, dia, 'chuva'), pr = valor(i, dia, 'chance'), cod = (e.mapa.pts[pts[i].id] ?? pts0[pts[i].id]).c[Math.round(dia)] ?? 0, forte = cod >= 95 && pr >= 45;
        const alvo = calor || !perto2(pts[i]) ? 0 : mm >= 1 && pr >= 30 ? (0.5 + Math.min(mm, 40) / 55) * nuv : cod === 3 && pr >= 25 ? 0.36 * nuv : 0;
        esc[i] = suave(esc[i], alvo, k); escuro[i] = suave(escuro[i], forte ? 0.62 : Math.min(mm / 60, 0.45), k);
        if (forte && mm >= 3 && alvo) temporais.push(i);
        const vivo = esc[i] > 0.04, bx = X(pts[i].lo) + Math.sin(s * 0.25 + i) * 0.12, bz = Z(pts[i].la) + Math.cos(s * 0.2 + i * 2) * 0.08, by = 2.05 + Math.sin(s * 0.6 + i) * 0.05;
        if (vivo) for (const [ox, oy, oz, r] of TUFOS) { M.compose(P3.set(bx + ox * esc[i] * 1.25, by + oy, bz + oz * esc[i] * 1.25), Q4.identity(), S3.set(r * esc[i] * 1.25, r * esc[i] * 0.85, r * esc[i] * 1.25)); nuvens.setMatrixAt(nt, M); nuvens.setColorAt(nt++, CO.setRGB(1 - escuro[i] * 0.95, 1 - escuro[i] * 0.85, 1 - escuro[i] * 0.55)); }
        const n = vivo && mm >= 1 ? Math.min(GOT, 3 + Math.round(mm / 2)) : 0;
        for (let j = 0; j < n; j++) { const o = fg[i * GOT + j], q = (o[2] + s * (calmo ? 0.2 : 1.15)) % 1; M.makeTranslation(bx + o[0] * esc[i] * 1.1, 1.85 - q * 1.2, bz + o[1] * esc[i] * 0.9); gotas.setMatrixAt(ng++, M); }
      }
      nuvens.count = nt; gotas.count = ng; nuvens.instanceMatrix.needsUpdate = gotas.instanceMatrix.needsUpdate = true; if (nuvens.instanceColor) nuvens.instanceColor.needsUpdate = true;
      if (!calmo && temporais.length && t > proxRaio) { const q = pts[temporais[Math.floor(Math.random() * temporais.length)]]; raio.position.set(X(q.lo), 1.35, Z(q.la)); raioLuz.position.set(X(q.lo), 2.4, Z(q.la)); fimRaio = t + 190; proxRaio = t + 500 + Math.random() * 1500; }
      raio.visible = t < fimRaio; raio.quaternion.copy(cam.quaternion); raioLuz.intensity = t < fimRaio ? 60 * (Math.floor(t / 45) % 2) : 0;
      cid.forEach(({ q, i }, j) => {
        const ve = mostra(q) ? escP : 0, pe0 = base(q), v = val[i], h = 0.28 + (e.camada === 'chuva' ? Math.min(v, 50) / 28 : e.camada === 'chance' ? v / 75 : Math.max(0, v - 20) / 14), ativo = q.id === e.sel; alturas[j] = suave(alturas[j], h, k);
        const co = cor(v, ESCALA[e.camada]); CO.setRGB(co[0] / 255, co[1] / 255, co[2] / 255, THREE.SRGBColorSpace);
        M.compose(P3.set(X(q.lo), pe0 + (alturas[j] * ve) / 2, Z(q.la)), Q4.identity(), S3.set((ativo ? 1.5 : 1) * ve, alturas[j] * ve, (ativo ? 1.5 : 1) * ve)); pino.setMatrixAt(j, M); pino.setColorAt(j, CO);
        M.compose(P3.set(X(q.lo), pe0 + alturas[j] * ve, Z(q.la)), Q4.identity(), S3.setScalar((ativo ? 1.6 : 1) * ve)); cab.setMatrixAt(j, M); cab.setColorAt(j, ativo ? CO.set(0xffc629) : CO);
        if (ativo) { const pu = calmo ? 0.5 : (s * 0.8) % 1; anel.position.set(X(q.lo), pe0 + 0.06, Z(q.la)); anel.scale.setScalar((0.8 + pu * 1.9) * escP); (anel.material as THREE.MeshBasicMaterial).opacity = 1 - pu; }
      });
      pino.instanceMatrix.needsUpdate = cab.instanceMatrix.needsUpdate = true; if (pino.instanceColor) pino.instanceColor.needsUpdate = true; if (cab.instanceColor) cab.instanceColor.needsUpdate = true;
      cam.updateMatrixWorld(); R.render(cena, cam);
      if (qn++ % 2) return;
      /* nomes: a escolhida primeiro, depois as de maior valor, sem um cobrir o outro */
      const ocup: number[][] = [], ordem = cid.map((_, j) => j).sort((a, b) => +(cid[b].q.id === e.sel) - +(cid[a].q.id === e.sel) || +!!cid[b].q.m - +!!cid[a].q.m || a % 10 - (b % 10)), un = e.camada === 'chuva' ? ' mm' : e.camada === 'chance' ? '%' : '°', topo = e.vivo ? 108 : 4, pe = e.vivo ? 236 : 66;
      for (const j of ordem) {
        const o = etq[j]; if (!mostra(cid[j].q)) { o.d.style.opacity = '0'; continue; }
        const tx = Math.round(val[cid[j].i]) + un; if (o.v !== tx) { o.v = tx; o.b.textContent = tx; o.w = o.d.offsetWidth; } if (!o.w) o.w = o.d.offsetWidth;
        const q = projeta(j), w = o.w; if (q.x > 0 && q.x < lar) q.x = Math.min(lar - w / 2 - 6, Math.max(w / 2 + 6, q.x));
        const r = [q.x - w / 2, q.y - 44, q.x + w / 2, q.y - 9], ativo = cid[j].q.id === e.sel;
        const cabe = r[0] > 2 && r[2] < lar - 2 && r[1] > topo && r[3] < altu - pe && !ocup.some((u) => r[0] < u[2] + 3 && r[2] > u[0] - 3 && r[1] < u[3] + 2 && r[3] > u[1] - 2);
        o.d.style.opacity = cabe ? '1' : '0'; if (cabe) { ocup.push(r); o.d.style.transform = `translate(${r[0].toFixed(1)}px,${r[1].toFixed(1)}px)`; } o.d.classList.toggle('sel', ativo);
      }
    }
    quadro = requestAnimationFrame(anda);
    return () => { cancelAnimationFrame(quadro); ro.disconnect(); io.disconnect(); lixo.forEach((o) => o.dispose()); [nuvens, gotas, pino, cab].forEach((o) => o.dispose()); R.dispose(); R.forceContextLoss(); R.domElement.remove(); rotulos.replaceChildren(); };
  }, [chaveDados]);
  return (
    <div ref={caixa} role="img" aria-label="Mapa 3D da chuva prevista nas cidades do Brasil" className="mapa3d">
      <style>{`html,body{margin:0;height:100%}.mapa3d{position:absolute;inset:0;overflow:hidden;background:radial-gradient(120% 80% at 50% 20%,#2C78C8,#123F7C 55%,#0A2550);font-family:Outfit_600SemiBold,-apple-system,system-ui,sans-serif;user-select:none;-webkit-user-select:none}.mapa3d canvas{display:block;touch-action:${p.vivo ? 'none' : 'auto'}}.mapa3d[data-erro]::after{content:'Este aparelho não conseguiu abrir o mapa 3D.';position:absolute;inset:40% 20px auto;text-align:center;color:#fff;font-size:16px}.rot{position:absolute;inset:0;pointer-events:none}.etq{position:absolute;left:0;top:0;padding:4px 8px 5px;border-radius:9px;background:rgba(6,24,56,.78);color:#fff;font-size:12px;line-height:1.15;text-align:center;white-space:nowrap;opacity:0;transition:opacity .25s}.etq span{display:block}.etq b{display:block;color:#8FDBFF;font-size:13px}.etq.sel{background:#FFC629;color:#1B2338}.etq.sel b{color:#1B2338}`}</style>
      <div ref={rot} className="rot" />
    </div>
  );
}
