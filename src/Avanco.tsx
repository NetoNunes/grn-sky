import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, PanResponder, Pressable, View } from 'react-native';
import type { Uf4 } from './campo';
import { ESTADOS } from './cidades';
import { corPlantio } from './plantio';
import { C } from './tema';
import { num } from './tempo';
import { Entra, Ico, Txt, type Nome } from './ui';

const Bot = ({ n, r, f, c }: { n: Nome; r: string; f: () => void; c: string }) => <Pressable onPress={f} accessibilityRole="button" accessibilityLabel={r} style={({ pressed }) => ({ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: c === C.tinta ? 'rgba(255,255,255,.13)' : 'rgba(27,35,56,.14)', opacity: pressed ? 0.6 : 1 })}><Ico n={n} t={22} c={c} /></Pressable>;
/** Passa um cartão por vez: arrastando, pelas setas ou sozinho. Quem pediu menos movimento no aparelho passa só com o toque. */
export function Passa({ n, k, muda, ms, ativo = true, rotulo, cor = C.tinta, min, cima, children }: { n: number; k: number; muda: (k: number) => void; ms?: number; ativo?: boolean; rotulo: string; cor?: string; min?: number; cima?: boolean; children: ReactNode }) {
  const [anda, setAnda] = useState(!!ms), [calmo, setCalmo] = useState(false), lado = useRef(0), dedo = useRef(false), i = Math.min(k, n - 1);
  const vai = (d: number) => { lado.current = d; muda((i + d + n) % n); }, passo = useRef(vai); passo.current = vai;
  useEffect(() => { let v = true; AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((r) => { if (v) setCalmo(r); }); return () => { v = false; }; }, []);
  // o relógio recomeça a cada troca: depois de tocar, o cartão fica o tempo inteiro na tela
  useEffect(() => { if (!ms || !anda || !ativo || calmo || n < 2) return; const t = setInterval(() => { if (!dedo.current) passo.current(1); }, ms); return () => clearInterval(t); }, [ms, anda, ativo, calmo, n, i]);
  const pan = useRef(PanResponder.create({ onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 16 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6, onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) > 40) passo.current(g.dx < 0 ? 1 : -1); } })).current;
  return (
    <View accessibilityLabel={rotulo} style={{ flexDirection: cima ? 'column-reverse' : 'column' }}>
      <View {...pan.panHandlers} onTouchStart={() => { dedo.current = true; }} onTouchEnd={() => { dedo.current = false; }} onTouchCancel={() => { dedo.current = false; }} style={{ minHeight: min, overflow: 'hidden' }}><Entra key={i} de={lado.current}>{children}</Entra></View>
      {n > 1 && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: cima ? 0 : 10, marginBottom: cima ? 10 : 0 }}>
        <Bot n="volta" r="Anterior" f={() => vai(-1)} c={cor} />
        <View style={{ flex: 1, alignItems: 'center', gap: 5 }}>{n <= 18 && <View style={{ flexDirection: 'row', gap: 4 }}>{Array.from({ length: n }, (_, x) => <View key={x} style={{ width: x === i ? 16 : 6, height: 6, borderRadius: 3, backgroundColor: cor, opacity: x === i ? 1 : 0.35 }} />)}</View>}<Txt t={13} f="m" c={cor}>{i + 1} de {n}</Txt></View>
        {!!ms && !calmo && <Bot n={anda ? 'pausa' : 'toca'} r={anda ? 'Parar de passar sozinho' : 'Passar sozinho'} f={() => setAnda(!anda)} c={cor} />}
        <Bot n="seta" r="Próximo" f={() => vai(1)} c={cor} />
      </View>}
    </View>
  );
}
/** Colunas em pé: agora, semana anterior, ano passado e média de 5 anos. */
export function Quatro({ v, nome }: { v: Uf4; nome: string }) {
  const l: [string, number | null][] = [['Agora', v[0]], ['Semana antes', v[1]], ['Ano passado', v[2]], ['Média 5 anos', v[3]]];
  return <View style={{ flexDirection: 'row', gap: 8 }}>{l.map(([t, x], k) => <View key={t} accessible accessibilityLabel={`${nome}, ${t}: ${x == null ? 'sem número' : num(x, x % 1 ? 1 : 0) + '%'}`} style={{ flex: 1, alignItems: 'center', gap: 5 }}>
    <Txt t={k ? 16 : 19} f="b">{x == null ? 's/n' : num(x, x % 1 ? 1 : 0) + '%'}</Txt>
    <View style={{ width: '78%', height: 92, borderRadius: 10, backgroundColor: 'rgba(255,255,255,.12)', justifyContent: 'flex-end', overflow: 'hidden' }}><View style={{ height: `${x ?? 0}%`, backgroundColor: k ? 'rgba(143,219,255,.6)' : corPlantio(x), borderTopWidth: 5, borderColor: 'rgba(255,255,255,.35)', borderRadius: 10 }} /></View>
    <Txt t={12.5} c={k ? C.fraca : C.tinta} f={k ? 'n' : 's'} centro>{t}</Txt></View>)}</View>;
}
/** Uma linha por estado. O risco amarelo é o ano passado; o branco, a média de 5 anos. */
export function Estado({ uf, v, on, aoTocar }: { uf: string; v: Uf4 | undefined; on?: boolean; aoTocar?: () => void }) {
  const risco = (x: number | null | undefined, c: string) => x != null && <View style={{ position: 'absolute', left: `${Math.min(98.5, x)}%`, top: -4, width: 3, height: 24, borderRadius: 2, backgroundColor: c }} />;
  return (
    <Pressable disabled={!aoTocar} onPress={aoTocar} accessibilityRole={aoTocar ? 'button' : 'text'} accessibilityState={{ selected: !!on }} accessibilityLabel={`${ESTADOS[uf]}: ${v ? `${num(v[0], v[0] % 1 ? 1 : 0)}% plantado${v[2] != null ? `, ano passado ${num(v[2])}%` : ''}` : 'sem número divulgado'}`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, marginHorizontal: -8, paddingHorizontal: 8, borderRadius: 12, backgroundColor: on ? 'rgba(255,198,41,.16)' : 'transparent', opacity: pressed ? 0.7 : 1 })}>
      <Txt t={14.5} f="m" style={{ width: 98 }} numberOfLines={2}>{ESTADOS[uf]}</Txt>
      {v ? <><View style={{ flex: 1, height: 16, borderRadius: 8, backgroundColor: 'rgba(255,255,255,.14)' }}><View style={{ width: `${v[0]}%`, height: 16, borderRadius: 8, backgroundColor: corPlantio(v[0]) }} />{risco(v[3], '#FFFFFF')}{risco(v[2], C.ouro)}</View><Txt t={16} f="b" style={{ width: 52, textAlign: 'right' }}>{num(v[0], v[0] % 1 ? 1 : 0)}%</Txt></> : <Txt t={14} c={C.leve}>sem número divulgado</Txt>}
    </Pressable>
  );
}
