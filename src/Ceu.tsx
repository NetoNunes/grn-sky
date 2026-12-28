import { LinearGradient } from 'expo-linear-gradient';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { ceu } from './tema';
import type { Tipo } from './tempo';
import Tempestade from './Tempestade';
import { css, Entra, WEB } from './ui';

const gira = (v: Animated.Value, ms: number) => Animated.loop(Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true }));
function Nuvem({ y, w, ms, ini, op, cor }: { y: number; w: number; ms: number; ini: number; op: number; cor: string }) {
  const v = useRef(new Animated.Value(0)).current, x0 = -w + (500 + w) * ini;
  useEffect(() => { if (WEB) return; const a = gira(v, ms); a.start(); return () => a.stop(); }, [v, ms]);
  const larga = Math.max(1, useWindowDimensions().width / 500), dur = Math.round(ms * larga);
  return (
    <Animated.View style={WEB ? [{ position: 'absolute', top: y, left: 0, opacity: op }, css('nuvem', dur, { animationIterationCount: 'infinite', animationTimingFunction: 'linear', animationDelay: -Math.round(dur * ini) + 'ms', willChange: 'transform' })] : { position: 'absolute', top: y, left: 0, opacity: op, transform: [{ translateX: v.interpolate({ inputRange: [0, 1 - ini, 1.0001 - ini, 1], outputRange: [x0, 500, -w, x0] }) }] }}>
      <Svg width={w} height={w * 0.5} viewBox="0 0 200 100"><Defs><RadialGradient id={'nv' + y} cx="0.5" cy="0.5" r="0.5"><Stop offset="0" stopColor={cor} stopOpacity={0.95} /><Stop offset="0.6" stopColor={cor} stopOpacity={0.45} /><Stop offset="1" stopColor={cor} stopOpacity={0} /></RadialGradient></Defs>
        {[[60, 58, 58, 32], [105, 44, 56, 40], [146, 60, 52, 30], [100, 70, 90, 24]].map(([x, yy, a, b]) => <Ellipse key={x} cx={x} cy={yy} rx={a} ry={b} fill={`url(#nv${y})`} />)}</Svg>
    </Animated.View>
  );
}
function Chuva({ n, alt }: { n: number; alt: number }) {
  const { width, height } = useWindowDimensions();
  if (WEB) return <ChuvaWeb n={Math.round(n * Math.min(2.2, Math.max(1, width / 500)) * 0.55)} voltas={Math.ceil((height + 200) / 480) + 1} />;
  return <ChuvaNativa n={n} alt={alt} />;
}
/** Duas camadas prontas que só deslizam: nada é redesenhado enquanto chove. */
const ChuvaWeb = memo(function ChuvaWeb({ n, voltas }: { n: number; voltas: number }) {
  const g = useMemo(() => Array.from({ length: n }, () => [Math.random() * 100, Math.random() * 480, 14 + Math.random() * 18]), [n]);
  return <>{[0, 1].map((c) => <View key={c} style={[{ position: 'absolute', left: -90, right: -90, top: -110, height: voltas * 480, opacity: 0.55 - c * 0.2 }, css('chuva', 520 + c * 230, { animationIterationCount: 'infinite', animationTimingFunction: 'linear', willChange: 'transform' })]}>{g.filter((_, k) => k % 2 === c).flatMap(([x, y, h], k) => Array.from({ length: voltas }, (_, r) => <View key={k + '-' + r} style={{ position: 'absolute', left: `${x}%`, top: y + r * 480, width: 1.6, height: h, borderRadius: 1, backgroundColor: '#D6F0FF' }} />))}</View>)}</>;
});
function ChuvaNativa({ n, alt }: { n: number; alt: number }) {
  const vs = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  const g = useMemo(() => Array.from({ length: n }, (_, k) => ({ x: Math.random() * 100, y: Math.random(), h: 14 + Math.random() * 18, c: k % 3 })), [n]);
  useEffect(() => { const a = vs.map((v, k) => gira(v, 900 + k * 330)); a.forEach((x) => x.start()); return () => a.forEach((x) => x.stop()); }, [vs]);
  return <>{vs.map((v, c) => <Animated.View key={c} style={[StyleSheet.absoluteFill, { opacity: 0.55 - c * 0.13, transform: [{ rotate: '7deg' }, { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-alt, 0] }) }] }]}>{g.filter((q) => q.c === c).flatMap((q, k) => [0, 1].map((r) => <View key={k + '-' + r} style={{ position: 'absolute', left: `${q.x}%`, top: q.y * alt + r * alt, width: 1.6, height: q.h, borderRadius: 1, backgroundColor: '#D6F0FF' }} />))}</Animated.View>)}</>;
}
function Clarao() {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (WEB) return; let vivo = true, t: ReturnType<typeof setTimeout>; const f = () => { if (!vivo) return; Animated.sequence([[0.4, 60], [0.05, 90], [0.28, 50], [0, 420]].map(([toValue, duration]) => Animated.timing(v, { toValue, duration, useNativeDriver: true }))).start(); t = setTimeout(f, 5500 + Math.random() * 6000); }; t = setTimeout(f, 2200); return () => { vivo = false; clearTimeout(t); }; }, [v]);
  return WEB ? <View style={[StyleSheet.absoluteFill, { backgroundColor: '#DDE6FF' }, css('clarao', 8200, { animationIterationCount: 'infinite', animationTimingFunction: 'linear' })]} /> : <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#DDE6FF', opacity: v }]} />;
}
/** O céu do fundo acompanha o tempo da cidade: sol, nuvem, chuva, raio, noite com lua e estrelas. */
export default memo(function Ceu({ tipo, dia, raios = 0 }: { tipo: Tipo; dia: boolean; /** raios vistos nos últimos 10 minutos: quanto mais, mais o céu relampeja */ raios?: number }) {
  // ao trocar de cidade, o céu novo aparece por cima do antigo, sem corte seco
  const [l, setL] = useState([{ tipo, dia }]), u = l[l.length - 1];
  if (u.tipo !== tipo || u.dia !== dia) setL([u, { tipo, dia }]);
  useEffect(() => { if (l.length < 2) return; const t = setTimeout(() => setL((x) => x.slice(-1)), 700); return () => clearTimeout(t); }, [l]);
  return <>{l.map((c) => <Entra key={c.tipo + c.dia} de={0} style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}><Cena tipo={c.tipo} dia={c.dia} pausa={c.tipo !== 'temporal' ? 0 : raios > 60 ? 2.2 : raios > 15 ? 3.5 : 6} /></Entra>)}</>;
});
const Cena = memo(function Cena({ tipo, dia, pausa }: { tipo: Tipo; dia: boolean; pausa: number }) {
  const [parado, setParado] = useState(false), [sem3d, setSem3d] = useState(!WEB);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setParado).catch(() => {}); }, []);
  const claro = tipo === 'sol' || tipo === 'parcial', nublado = tipo !== 'sol', chove = tipo === 'garoa' ? 18 : tipo === 'chuva' ? 42 : tipo === 'forte' || tipo === 'temporal' ? 75 : 0;
  const estrelas = useMemo(() => Array.from({ length: 70 }, () => [Math.random() * 430, Math.random() * 520, 0.5 + Math.random() * 1.1, 0.35 + Math.random() * 0.6]), []);
  const cor = dia ? (claro ? '#FFFFFF' : tipo === 'temporal' ? '#6F7FA6' : '#C3D2DF') : '#7C8DB3';
  if (!sem3d && (tipo === 'temporal' || tipo === 'forte' || tipo === 'chuva')) return <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', pointerEvents: 'none' }]} aria-hidden><LinearGradient colors={ceu(tipo, dia)} style={StyleSheet.absoluteFill} /><Tempestade dia={dia} chuva={tipo === 'chuva' ? 0.6 : 1} raios={pausa} parado={parado} falhou={() => setSem3d(true)} /></View>;
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', pointerEvents: 'none' }]} aria-hidden>
      <LinearGradient colors={ceu(tipo, dia)} style={StyleSheet.absoluteFill} />
      <Svg width="100%" height={620} viewBox="0 0 430 620" preserveAspectRatio="xMidYMin slice" style={{ position: 'absolute' }}>
        {!dia && claro && estrelas.map(([x, y, r, o], k) => <Circle key={k} cx={x} cy={y} r={r} fill="#FFFFFF" opacity={o} />)}
      </Svg>
      {claro && dia && <Svg width={420} height={420} style={{ position: 'absolute', top: -60, right: -165 }}><Defs><RadialGradient id="halo"><Stop offset="0" stopColor={'#FFF2B8'} stopOpacity={0.95} /><Stop offset="0.25" stopColor={'#FFD75E'} stopOpacity={0.55} /><Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} /></RadialGradient></Defs><Circle cx={210} cy={210} r={210} fill="url(#halo)" /></Svg>}
      {nublado && !parado && <><Nuvem y={40} w={330} ms={95000} ini={0.55} op={claro ? 0.5 : 0.75} cor={cor} /><Nuvem y={170} w={420} ms={130000} ini={0.25} op={claro ? 0.35 : 0.6} cor={cor} />{!claro && <Nuvem y={300} w={380} ms={110000} ini={0.8} op={0.5} cor={cor} />}</>}
      {chove > 0 && !parado && <Chuva n={chove} alt={900} />}
      {tipo === 'temporal' && !parado && <Clarao />}
    </View>
  );
});
