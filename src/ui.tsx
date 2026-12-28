import { useDeferredValue, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Animated, Easing, Linking, Platform, Pressable, StyleSheet, Text, View, type StyleProp, type TextProps, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { C, F } from './tema';
import type { Tipo } from './tempo';

type P = TextProps & { t?: number; f?: keyof typeof F; c?: string; centro?: boolean };
/** Texto padrão. Cresce com o tamanho de letra do celular, até 30%. */
export const Txt = ({ t = 16, f = 'n', c = C.tinta, centro, style, ...r }: P) => <Text maxFontSizeMultiplier={1.3} {...r} style={[{ fontFamily: F[f], fontSize: t, color: c, lineHeight: Math.round(t * (t > 30 ? 1.08 : 1.35)), textAlign: centro ? 'center' : undefined }, style]} />;
export const Vidro = ({ titulo, icone, extra, children, style, aoTocar, rotulo }: { titulo?: string; icone?: Nome; extra?: ReactNode; children: ReactNode; style?: StyleProp<ViewStyle>; aoTocar?: () => void; rotulo?: string }) => {
  const dentro = <>{titulo && <View style={s.cab}>{icone && <Ico n={icone} t={17} c={C.ouro} />}<Txt t={15} f="s" c={C.fraca} style={{ flex: 1 }} accessibilityRole="header">{titulo}</Txt>{extra}{aoTocar && <Ico n="seta" t={16} c={C.leve} />}</View>}{children}</>;
  return aoTocar ? <Pressable accessibilityRole="button" accessibilityLabel={rotulo ?? titulo} onPress={aoTocar} style={({ pressed }) => [s.vidro, style, pressed && { opacity: 0.8 }]}>{dentro}</Pressable> : <View style={[s.vidro, style]}>{dentro}</View>;
};
export const Pilula = ({ on, children, aoTocar, rotulo }: { on: boolean; children: ReactNode; aoTocar: () => void; rotulo?: string }) => (
  <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={rotulo} onPress={aoTocar} hitSlop={4} style={({ pressed }) => [s.pil, on && s.pilOn, pressed && { opacity: 0.75 }]}>{typeof children === 'string' ? <Txt t={15} f="s" c={on ? '#1B2338' : C.tinta}>{children}</Txt> : children}</Pressable>
);
export const Redondo = ({ n, aoTocar, rotulo }: { n: Nome; aoTocar: () => void; rotulo: string }) => <Pressable accessibilityRole="button" accessibilityLabel={rotulo} onPress={aoTocar} style={({ pressed }) => [s.red, pressed && { opacity: 0.7 }]}><Ico n={n} t={22} /></Pressable>;
export const Fonte = ({ nome, url, antes = 'Fonte:' }: { nome: string; url: string; antes?: string }) => <Txt t={13} c={C.leve} accessibilityRole="link" onPress={() => Linking.openURL(url)}>{antes} <Text style={{ textDecorationLine: 'underline' }}>{nome}</Text></Txt>;

/* ícones de linha */
const D = {
  mapa: 'M9 4 3 6.5v13L9 17l6 3 6-2.5v-13L15 7 9 4ZM9 4v13M15 7v13', lista: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01', safra: 'M12 21V9M12 13c-4 0-6.5-2.5-6.5-6C9.5 7 12 9 12 13ZM12 10c0-4 2.5-6.5 7-6.5 0 4.5-3 6.5-7 6.5Z',
  atualiza: 'M20 11.5a8 8 0 1 0-2.300 6.200M20 5v6.500h-6.500', fechar: 'M6 6l12 12M18 6 6 18', seta: 'm9 5 7 7-7 7', volta: 'm15 5-7 7 7 7', busca: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM20 20l-4-4', mais: 'M12 5v14M5 12h14', tirar: 'M5 12h14', toca: 'M8 5v14l11-7L8 5Z', pausa: 'M8 5v14M16 5v14', gota: 'M12 3.5C15 8 18 11 18 14.5a6 6 0 0 1-12 0C6 11 9 8 12 3.5Z',
  vento: 'M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h6', termo: 'M14 14V5a2 2 0 1 0-4 0v9a4 4 0 1 0 4 0ZM12 9v8', sol: 'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.7 1.7M17.300 17.300 19 19M19 5l-1.7 1.7M6.700 17.300 5 19', lua: 'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z',
  nascer: 'M3 18h18M6.5 18a5.5 5.5 0 0 1 11 0M12 3v6M9 6l3-3 3 3M3.5 12.5 5 13.5M20.5 12.5 19 13.5', olho: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z', medidor: 'M4 17a9 9 0 1 1 16 0M12 14l4-5', aviso: 'M12 4 2.5 20h19L12 4ZM12 10v5M12 17.5h.01', relogio: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM12 7.5V12l3 2', dias: 'M4 6h16v14H4V6ZM4 10h16M8 3.5V7M16 3.5V7', trator: 'M7.5 13a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM18 16.5a2.25 2.25 0 1 0 0 4.5 2.25 2.25 0 0 0 0-4.5ZM5 13V5h7l2 7h6v5M11.5 18.5h4.200', dinheiro: 'M3 17l6-6 4 4 8-8M15 7h6v6', info: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM12 11v5M12 8h.01',
};
export type Nome = keyof typeof D;
export const Ico = ({ n, t = 20, c = C.tinta }: { n: Nome; t?: number; c?: string }) => <Svg width={t} height={t} viewBox="0 0 24 24"><Path d={D[n]} stroke={c} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill={n === 'toca' ? c : 'none'} /></Svg>;

/* ícones de tempo com volume, da mesma família da logo */
const GOTA = 'M0-26C10-10 17 0 17 10a17 17 0 0 1-34 0C-17 0-10-10 0-26Z', NUV = 'M62 190a62 62 0 0 1 6-124A92 92 0 0 1 242 48a78.8 78.8 0 1 1 46 142Z';
let serie = 0;
export function Tempo({ tipo, dia = true, t = 34 }: { tipo: Tipo; dia?: boolean; t?: number }) {
  const id = useRef('t' + serie++).current, u = (x: string) => `url(#${id}${x})`;
  const astro = tipo === 'sol' || tipo === 'parcial' || tipo === 'garoa', nuvem = tipo !== 'sol', escura = tipo === 'temporal' || tipo === 'forte', so = tipo === 'sol';
  const gotas = tipo === 'garoa' ? [[185, 262]] : tipo === 'chuva' ? [[130, 258], [225, 270]] : tipo === 'forte' ? [[95, 252], [180, 282], [265, 252]] : tipo === 'temporal' ? [[90, 256], [285, 256]] : [];
  return (
    <Svg width={t} height={t} viewBox="0 0 360 360">
      <Defs>
        <LinearGradient id={id + 'n'} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={escura ? '#C9D6E8' : '#FFFFFF'} /><Stop offset="0.6" stopColor={escura ? '#94A8C4' : '#EAF4FD'} /><Stop offset="1" stopColor={escura ? '#5D7396' : '#A9CDEC'} /></LinearGradient>
        <RadialGradient id={id + 's'} cx="0.38" cy="0.32" r="0.75"><Stop offset="0" stopColor={dia ? '#FFF3B0' : '#FFFFFF'} /><Stop offset="0.45" stopColor={dia ? '#FFC629' : '#E6ECF7'} /><Stop offset="1" stopColor={dia ? '#EF8A00' : '#9FB0CC'} /></RadialGradient>
        <LinearGradient id={id + 'g'} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#D7F0FF" /><Stop offset="1" stopColor="#3FA9F5" /></LinearGradient>
      </Defs>
      {astro && <G transform={so ? 'translate(180 180)' : 'translate(232 112) scale(0.8)'}>{dia && Array.from({ length: 12 }, (_, k) => <Path key={k} d="M0-112V-148" transform={`rotate(${k * 30})`} stroke="#FFD24A" strokeWidth={15} strokeLinecap="round" />)}{dia ? <Circle r={86} fill={u('s')} /> : <Path d="M30-92A98 98 0 1 0 92 40 80 80 0 0 1 30-92Z" fill={u('s')} />}</G>}
      {nuvem && <G transform="translate(11 50) scale(0.92)"><Path d={NUV} fill={u('n')} /><Path d="M96 78a62 62 0 0 1 60-44" fill="none" stroke="#FFFFFF" strokeOpacity={escura ? 0.4 : 1} strokeWidth={9} strokeLinecap="round" /></G>}
      {gotas.map(([x, y]) => <Path key={x} d={GOTA} transform={`translate(${x} ${y}) translate(0 26) rotate(12) scale(1.25)`} fill={u('g')} />)}
      {tipo === 'temporal' && <Path d="M205 205 150 290H190L168 352 246 262H203L232 205Z" fill="#FFD740" />}
      {tipo === 'nevoa' && <Path d="M50 270H300M90 312H330" stroke="#DDE8F2" strokeWidth={17} strokeLinecap="round" />}
    </Svg>
  );
}
/* No navegador, quem anima é a placa de vídeo (CSS): a tela continua lisa mesmo quando o app está lendo dados ou montando o mapa. No aparelho, o driver nativo faz o mesmo papel. */
export const WEB = Platform.OS === 'web';
if (WEB && typeof document !== 'undefined' && !document.getElementById('gs-anima')) {
  const e = document.createElement('style'); e.id = 'gs-anima';
  const q: Record<string, string> = {
    flutua: 'from{transform:translate3d(0,3.5px,0)}to{transform:translate3d(0,-3.5px,0)}', vivo: 'from{opacity:1}to{opacity:.3}', surge: 'from{opacity:0}to{opacity:1}',
    direita: 'from{opacity:0;transform:translate3d(46px,0,0)}to{opacity:1;transform:none}', esquerda: 'from{opacity:0;transform:translate3d(-46px,0,0)}to{opacity:1;transform:none}',
    cresce: 'from{transform:scale(.8)}to{transform:none}', nuvem: 'from{transform:translate3d(-100%,0,0)}to{transform:translate3d(max(100vw,500px),0,0)}',
    chuva: 'from{transform:rotate(7deg) translate3d(0,-480px,0)}to{transform:rotate(7deg) translate3d(0,0,0)}', clarao: '0%,26%,34%,100%{opacity:0}27%{opacity:.4}28%{opacity:.05}29%{opacity:.28}',
  };
  e.textContent = Object.entries(q).map(([k, v]) => `@keyframes gs-${k}{${v}}`).join('') + '@media (prefers-reduced-motion:reduce){' + Object.keys(q).map((k) => `@keyframes gs-${k}{}`).join('') + '}';
  document.head.append(e);
}
/** Animação por CSS, só no navegador. */
export const css = (nome: string, ms: number, mais: object = {}): any => ({ animationName: 'gs-' + nome, animationDuration: ms + 'ms', animationFillMode: 'both', animationTimingFunction: 'cubic-bezier(.2,.8,.2,1)', ...mais });
const VAI = { animationIterationCount: 'infinite', animationDirection: 'alternate', animationTimingFunction: 'ease-in-out', willChange: 'transform, opacity' };
function useVaivem(ms: number) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (WEB) return; const a = Animated.loop(Animated.sequence([1, 0].map((toValue) => Animated.timing(v, { toValue, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true })))); a.start(); return () => a.stop(); }, [v, ms]);
  return v;
}
/** Balanço lento: dá profundidade sem cansar. */
export function Flutua({ children }: { children: ReactNode }) {
  const v = useVaivem(3200);
  return WEB ? <View style={css('flutua', 3200, VAI)}>{children}</View> : <Animated.View style={{ transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [3.5, -3.5] }) }] }}>{children}</Animated.View>;
}
/** Ponto verde que respira: os dados estão chegando sozinhos. */
export function Vivo() {
  const v = useVaivem(900), f = { width: 10, height: 10, borderRadius: 5, backgroundColor: '#5BE38A' };
  return WEB ? <View style={[f, css('vivo', 900, VAI)]} /> : <Animated.View style={[f, { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.3] }) }]} />;
}
/** Entra deslizando de um lado. Use com key: cada chave nova entra de novo. */
export function Entra({ de, children, style }: { de: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (!WEB) Animated.timing(v, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [v]);
  return WEB ? <View style={[style, css(de > 0 ? 'direita' : de < 0 ? 'esquerda' : 'surge', 340)]}>{children}</View> : <Animated.View style={[style, { opacity: v, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [46 * Math.sign(de), 0] }) }] }]}>{children}</Animated.View>;
}
/** Desenha com calma o que está embaixo: o toque responde na hora e o resto da página vem em pedaços, sem prender a tela. */
export function Depois({ children }: { children: () => ReactNode }) {
  const f = useDeferredValue(children);
  return useMemo(() => <>{f()}</>, [f]);
}
const s = StyleSheet.create({
  vidro: { backgroundColor: C.vidro, borderRadius: 22, borderWidth: 1, borderColor: C.linha, padding: 16 }, cab: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  pil: { minHeight: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: 'rgba(255,255,255,.13)', alignItems: 'center', justifyContent: 'center' }, pilOn: { backgroundColor: C.ouro },
  red: { width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(6,24,56,.72)', borderWidth: 1, borderColor: C.linha, alignItems: 'center', justifyContent: 'center' },
});
