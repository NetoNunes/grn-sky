import { useEffect, useId, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Rect, Stop, Text as T } from 'react-native-svg';
import { C, F } from './tema';
import { corMm, num } from './tempo';
import { Txt } from './ui';

const useLargura = () => { const [w, setW] = useState(0); return [w, (e: any) => setW(Math.round(e.nativeEvent.layout.width))] as const; };
/** Linha das 24 horas, com máxima e mínima marcadas. */
export function Curva({ v, min, max, cores, un, agora, rotulo, alt = 190 }: { v: number[]; min: number; max: number; cores: [string, string]; un: string; agora?: number; rotulo: string; alt?: number }) {
  const [w, lay] = useLargura(), id = 'c' + useId().replace(/\W/g, ''), dir = 40, topo = 26, pe = 24, h = alt - topo - pe;
  const x = (k: number) => 4 + (k / (v.length - 1)) * (w - dir - 8), y = (q: number) => topo + h - ((q - min) / (max - min || 1)) * h;
  const pt = v.map((q, k) => [x(k), y(q)]), linha = pt.reduce((s, [a, b], k) => { if (!k) return `M${a} ${b}`; const [p, q] = pt[k - 1], m = (p + a) / 2; return `${s}C${m} ${q} ${m} ${b} ${a} ${b}`; }, '');
  const a = v.indexOf(Math.max(...v)), b = v.indexOf(Math.min(...v)), marcas = [min, min + (max - min) / 2, max];
  return (
    <View onLayout={lay} accessible accessibilityRole="image" accessibilityLabel={`${rotulo}: de ${num(v[b])} a ${num(v[a])} ${un}`} style={{ height: alt }}>
      {w > 0 && <Svg width={w} height={alt}>
        <Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={cores[0]} stopOpacity={0.75} /><Stop offset="1" stopColor={cores[1]} stopOpacity={0.08} /></LinearGradient></Defs>
        {marcas.map((m) => <G key={m}><Line x1={4} x2={w - dir} y1={y(m)} y2={y(m)} stroke="#FFFFFF" strokeOpacity={0.16} /><T x={w - dir + 6} y={y(m) + 4} fill={C.leve} fontSize={12} fontFamily={F.m}>{num(m)}</T></G>)}
        {[0, 6, 12, 18].map((k) => <T key={k} x={x(k)} y={alt - 5} fill={C.leve} fontSize={12} fontFamily={F.m} textAnchor={k ? 'middle' : 'start'}>{String(k).padStart(2, '0')}h</T>)}
        <Path d={`${linha}L${x(v.length - 1)} ${topo + h}L${x(0)} ${topo + h}Z`} fill={`url(#${id})`} /><Path d={linha} stroke={cores[0]} strokeWidth={3} fill="none" strokeLinecap="round" />
        {agora != null && agora >= 0 && agora < v.length && <Line x1={x(agora)} x2={x(agora)} y1={topo - 6} y2={topo + h} stroke="#FFFFFF" strokeDasharray="3 4" />}
        {(v[a] === v[b] ? [a] : [a, b]).map((k) => <G key={k}><Circle cx={x(k)} cy={y(v[k])} r={5} fill={C.noite} stroke="#FFFFFF" strokeWidth={2.5} /><T x={Math.max(20, Math.min(w - dir - 18, x(k)))} y={y(v[k]) + (k === b && v[a] !== v[b] && y(v[k]) < topo + h - 22 ? 21 : -11)} fill="#FFFFFF" fontSize={14} fontFamily={F.b} textAnchor="middle">{num(v[k])}{un}</T></G>)}
      </Svg>}
    </View>
  );
}
export type Barra = { r: string; v: number; max?: number; dias?: number; sub?: string; topo?: string; meio?: string };
/** Clareia (k > 0) ou escurece (k < 0) uma cor #RRGGBB. */
const tom = (c: string, k: number) => '#' + [1, 3, 5].map((i) => { const v = parseInt(c.slice(i, i + 2), 16); return Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)).toString(16).padStart(2, '0'); }).join('');
/** De 0 a 1 em meio segundo, toda vez que a chave muda. Quem pediu menos movimento vê o gráfico pronto. */
function useCresce(chave: string) {
  const [k, setK] = useState(0);
  useEffect(() => {
    let q = 0, vivo = true; const t0 = Date.now(), f = () => { const x = Math.min(1, (Date.now() - t0) / 550); setK(1 - (1 - x) ** 3); if (x < 1) q = requestAnimationFrame(f); };
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((r) => { if (!vivo) return; if (r) setK(1); else f(); });
    return () => { vivo = false; cancelAnimationFrame(q); };
  }, [chave]);
  return k;
}
/** Barras 3D de chuva com a escala única de cores. A coluna de vidro vai até o cenário chuvoso. */
export function Barras({ l, rotulo, alt = 180, aoTocar, dica, sel }: { l: Barra[]; rotulo: string; alt?: number; aoTocar?: (k: number) => void; dica?: string; sel?: number }) {
  const [w, lay] = useLargura(), id = 'b' + useId().replace(/\W/g, ''), n = l.length, det = l.some((b) => b.sub), cresce = useCresce(l.map((b) => b.r + b.v).join());
  const p = w / n, lb = Math.min(det ? 30 : 32, p * 0.56), pz = Math.min(11, lb * 0.38), topo = pz * 0.6 + (det ? 42 : 24), pe = det ? 42 : 24, h = alt - topo - pe, mx = Math.max(det ? 8 : 10, ...l.map((b) => (det ? b.v : b.max ?? b.v))), y0 = topo + h, chao = pz * 0.6;
  const cores = l.map((b) => corMm(b.dias ? (b.v / b.dias) * 2 : b.v));
  const lados = (x: number, y: number) => [`M${x} ${y}l${pz} ${-chao}h${lb}l${-pz} ${chao}Z`, `M${x + lb} ${y}l${pz} ${-chao}V${y0 - chao}L${x + lb} ${y0}Z`];
  return (
    <View onLayout={lay} style={{ height: alt }}>
      {w > 0 && <Svg width={w} height={alt} aria-hidden>
        <Defs>{cores.map((c, k) => <LinearGradient key={k} id={id + k} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={tom(c, 0.28)} /><Stop offset="1" stopColor={tom(c, -0.22)} /></LinearGradient>)}</Defs>
        <Path d={`M0 ${y0}L${pz * 1.6} ${y0 - chao * 1.6}H${w}V${y0}Z`} fill="#FFFFFF" opacity={0.07} /><Line x1={0} x2={w} y1={y0} y2={y0} stroke="#FFFFFF" strokeOpacity={0.22} />
        {l.map((b, k) => {
          const x = p * (k + 0.5) - lb / 2 - pz / 2, a = Math.max(3, (b.v / mx) * h) * cresce, y = y0 - a, c = cores[k], fundo = det ? 0 : ((b.max ?? 0) / mx) * h * cresce, [t, r] = lados(x, y), cx = x + lb / 2 + pz / 2;
          const [ft, fr] = lados(x, y0 - fundo), on = sel === k;
          return (
            <G key={k}>
              {on && <Rect x={p * k + 1} y={0} width={p - 2} height={alt} rx={13} fill="#FFFFFF" opacity={0.13} />}
              {fundo > a + 2 && <G><Rect x={x} y={y0 - fundo} width={lb} height={fundo - a} fill="#FFFFFF" opacity={0.13} /><Path d={ft} fill="#FFFFFF" opacity={0.3} /><Path d={fr} fill="#FFFFFF" opacity={0.08} /></G>}
              <Path d={r} fill={tom(c, -0.45)} /><Rect x={x} y={y} width={lb} height={a} fill={`url(#${id + k})`} /><Path d={t} fill={tom(c, 0.5)} /><Rect x={x + 2} y={y + 2} width={2} height={Math.max(0, a - 5)} rx={1} fill="#FFFFFF" opacity={0.35} />
              {det ? <><T x={cx} y={y - chao - 22} fill="#FFFFFF" fontSize={16} fontFamily={F.b} textAnchor="middle">{b.topo}</T><T x={cx} y={y - chao - 6} fill={C.agua} fontSize={13} fontFamily={F.s} textAnchor="middle">{b.meio}</T></>
                : <T x={cx} y={y - chao - 5} fill="#FFFFFF" fontSize={n > 13 ? 11 : 13} fontFamily={F.b} textAnchor="middle">{num(Math.round(b.v))}</T>}
              {(n < 9 || k % 2 === 0) && <T x={cx} y={y0 + 18} fill={on ? '#FFFFFF' : C.leve} fontSize={det ? 13 : 12} fontFamily={det ? F.s : F.m} textAnchor="middle">{b.r}</T>}
              {b.sub && <T x={cx} y={y0 + 34} fill={C.leve} fontSize={12} fontFamily={F.m} textAnchor="middle">{b.sub}</T>}
            </G>);
        })}
      </Svg>}
      <View style={[StyleSheet.absoluteFill, { flexDirection: 'row' }]}>{l.map((b, k) => <Pressable key={k} disabled={!aoTocar} onPress={() => aoTocar?.(k)} accessibilityRole={aoTocar ? 'button' : 'text'} accessibilityState={{ selected: sel === k }} accessibilityLabel={`${rotulo}, ${b.r} ${b.sub ?? ''}: ${num(b.v, det ? 1 : 0)} mm${b.meio ? `, ${b.meio} de chance` : ''}${dica ? '. ' + dica : ''}`} style={({ pressed }) => ({ flex: 1, borderRadius: 12, backgroundColor: pressed ? 'rgba(255,255,255,.12)' : 'transparent' })} />)}</View>
    </View>
  );
}
export function Bussola({ g, v }: { g: number; v: number }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Vento de ${v} quilômetros por hora`} style={{ alignItems: 'center' }}><Svg width={116} height={116} viewBox="-60 -60 120 120">
      {Array.from({ length: 48 }, (_, k) => <Line key={k} y1={-50} y2={k % 12 ? -44 : -40} stroke="#FFFFFF" strokeOpacity={k % 12 ? 0.35 : 0.9} strokeWidth={1.6} transform={`rotate(${k * 7.5})`} />)}
      {[['N', 0, -27], ['L', 31, 4], ['S', 0, 36], ['O', -31, 4]].map(([t, x, y]) => <T key={t} x={x} y={y} fill={C.leve} fontSize={11} fontFamily={F.s} textAnchor="middle">{t}</T>)}
      <G transform={`rotate(${g + 180})`}><Path d="M0-50 7-34H-7Z" fill={C.ouro} /><Line y1={-34} y2={-21} stroke={C.ouro} strokeWidth={3} /><Line y1={21} y2={46} stroke={C.ouro} strokeWidth={3} strokeLinecap="round" /></G>
      <T y={3} fill="#FFFFFF" fontSize={20} fontFamily={F.b} textAnchor="middle">{v}</T><T y={15} fill={C.leve} fontSize={10} fontFamily={F.m} textAnchor="middle">km/h</T>
    </Svg></View>
  );
}
/** f: 0 nova, 0,5 cheia. No hemisfério sul a crescente ilumina o lado esquerdo. */
export function Lua({ f, t = 92 }: { f: number; t?: number }) {
  const id = 'l' + useId().replace(/\W/g, ''), cres = f <= 0.5, k = Math.cos(f * 2 * Math.PI), rx = Math.abs(k) * 46, lado = cres ? 0 : 1;
  const d = `M0-46A46 46 0 0 ${lado} 0 46A${rx} 46 0 0 ${k > 0 ? 1 - lado : lado} 0-46Z`;
  return <Svg width={t} height={t} viewBox="-50 -50 100 100"><Defs><LinearGradient id={id} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFFFFF" /><Stop offset="1" stopColor="#B9C4D6" /></LinearGradient></Defs><Circle r={46} fill="#22304F" /><Path d={d} fill={`url(#${id})`} />{[[-14, -16, 9], [12, 8, 12], [-18, 18, 6], [18, -20, 5]].map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r} fill="#6D7C99" opacity={0.24} />)}</Svg>;
}
export function ArcoSol({ ns, ps, agora }: { ns: string; ps: string; agora: Date }) {
  const m = (s: string) => +s.slice(0, 2) * 60 + +s.slice(3), a = m(ns), b = m(ps), t = agora.getHours() * 60 + agora.getMinutes(), k = (t - a) / (b - a), dia = k >= 0 && k <= 1, an = Math.PI * (1 - Math.min(1, Math.max(0, k)));
  return <Svg width="100%" height={70} viewBox="0 0 150 70"><Path d="M20 60A55 52 0 0 1 130 60" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={3} strokeDasharray="2 6" strokeLinecap="round" fill="none" /><Line x1={4} x2={146} y1={60} y2={60} stroke="#FFFFFF" strokeOpacity={0.4} /><Circle cx={dia ? 75 + 55 * Math.cos(an) : k < 0 ? 12 : 138} cy={dia ? 60 - 52 * Math.sin(an) : 65} r={dia ? 9 : 5} fill={dia ? C.ouro : '#9FB0CC'} /></Svg>;
}
export const Legenda = ({ l }: { l: [string, string][] }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 4 }}>{l.map(([c, t]) => <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 12, height: 12, borderRadius: 4, backgroundColor: c }} /><Txt t={13} c={C.fraca}>{t}</Txt></View>)}</View>;
