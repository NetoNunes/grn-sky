import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cidade, ESTADOS, focoDe, MATOPIBA, PONTOS, TODAS_FIXAS } from './cidades';
import malha from './dados/malha.json';
import MapaChuva, { type Camada } from './MapaChuva';
import { fraseVivo } from './satelite';
import { C } from './tema';
import { diaSem, dma, FAIXAS, frase, iso, mmTxt, SEM, tipo, type Mapa } from './tempo';
import { Pilula, Redondo, Ico, Tempo, Txt } from './ui';

const G = (malha as number[][]).map(([la, lo], k) => ({ id: 'g' + k, la, lo }));
export const pontosDo = (minhas: number[]) => { const f = new Set(TODAS_FIXAS.map((c) => c.id)), p = new Set([...f, ...PONTOS.map((c) => c.id)]), ex = minhas.filter((i) => !p.has(i)).map((i) => cidade(i)!).filter(Boolean); return [...TODAS_FIXAS, ...ex, ...PONTOS].map((c) => ({ id: String(c.id), la: c.la, lo: c.lo, nome: c.id === 2919553 ? 'LEM' : c.nome, uf: c.uf, f: f.has(c.id), m: minhas.includes(c.id) })).concat(G as any); };
const LEG: Record<Camada, [string, string][]> = {
  chuva: FAIXAS.map((f): [string, string] => [f[1], f[2]]), chance: [['#E8C874', 'até 20%'], ['#6EC8F5', '40%'], ['#2C8CF0', '60%'], ['#4A4AE4', '80%'], ['#AA28D6', '100%']], calor: [['#4696E6', '20°'], ['#5AC8AA', '25°'], ['#EBD75A', '29°'], ['#FA9628', '33°'], ['#E23C28', '37°'], ['#8C103C', '41°']],
};
const FOCOS: [string, string][] = [['MATOPIBA', 'Matopiba'], ['BRASIL', 'Brasil'], ...['BA', 'MA', 'TO', 'PI'].map((u): [string, string] => [u, ESTADOS[u]]), ...Object.entries(ESTADOS).filter(([u]) => !MATOPIBA.includes(u)).sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'))];
export function TelaMapa({ aberta, fecha, mapa, minhas, sel, escolhe, pedeBrasil }: { aberta: boolean; fecha: () => void; mapa: Mapa; minhas: number[]; sel: number; escolhe: (id: number) => void; pedeBrasil: () => void }) {
  const i = useSafeAreaInsets(), ini = Math.max(0, mapa.dias.indexOf(iso(new Date()))), [dia, setDia] = useState(ini), [cam, setCam] = useState<Camada>('chuva'), [foco, setFoco] = useState('MATOPIBA'), [toca, setToca] = useState(false), n = mapa.dias.length;
  const pontos = useMemo(() => pontosDo(minhas), [minhas]);
  useEffect(() => { if (!toca || !aberta) return; const t = setInterval(() => setDia((d) => (d + 1 >= n ? ini : d + 1)), 1500); return () => clearInterval(t); }, [toca, aberta, n, ini]);
  // abre já no estado da cidade escolhida, e lê o Brasil só quando ele aparece
  useEffect(() => { if (aberta) setFoco(focoDe(cidade(sel)!)); }, [aberta]);
  useEffect(() => { if (aberta && foco !== 'MATOPIBA') pedeBrasil(); }, [aberta, foco]);
  const vistas = useMemo(() => pontos.filter((x) => x.nome && mapa.pts[x.id] && (foco === 'BRASIL' || (foco === 'MATOPIBA' ? x.f : x.uf === foco))), [pontos, mapa, foco]), N = Math.max(1, vistas.length);
  const c = cidade(sel)!, p = mapa.pts[sel], d = mapa.dias[dia], nome = dia === ini ? 'Hoje' : dia === ini + 1 ? 'Amanhã' : SEM[diaSem(d)][0].toUpperCase() + SEM[diaSem(d)].slice(1);
  const chuvosas = vistas.filter((x) => (mapa.pts[x.id]?.mm[dia] ?? 0) >= 1).length;
  return (
    <Modal visible={aberta} animationType="fade" onRequestClose={fecha} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#0A2550' }}>
        {aberta && <MapaChuva dom={{ style: { flex: 1 }, scrollEnabled: false, contentInsetAdjustmentBehavior: 'never' }} mapa={mapa} pontos={pontos} sel={String(sel)} dia={dia} hoje={ini} camada={cam} foco={foco} vivo aoTocar={async (id) => escolhe(+id)} />}
        <View style={{ position: 'absolute', top: i.top + 10, left: 0, right: 0, gap: 8, pointerEvents: 'box-none' }}>
          <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 12, pointerEvents: 'box-none' }}>
            <Redondo n="volta" rotulo="Voltar" aoTocar={fecha} />
            <View style={{ flex: 1, flexDirection: 'row', backgroundColor: 'rgba(6,24,56,.78)', borderRadius: 24, padding: 3 }}>{([['chuva', 'Chuva'], ['chance', 'Chance'], ['calor', 'Calor']] as [Camada, string][]).map(([k, t]) => <Pressable key={k} onPress={() => setCam(k)} accessibilityRole="button" accessibilityState={{ selected: cam === k }} style={{ flex: 1, minHeight: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: cam === k ? C.ouro : 'transparent' }}><Txt t={15} f="s" c={cam === k ? '#1B2338' : C.tinta}>{t}</Txt></Pressable>)}</View>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7, paddingHorizontal: 12 }}>{FOCOS.map(([k, t]) => <View key={k} style={{ borderRadius: 20, backgroundColor: 'rgba(6,24,56,.6)' }}><Pilula on={foco === k} aoTocar={() => setFoco(k)}>{t}</Pilula></View>)}</ScrollView>
        </View>
        <View style={{ position: 'absolute', left: 12, right: 12, bottom: i.bottom + 12, maxWidth: 520, alignSelf: 'center', backgroundColor: 'rgba(6,24,56,.86)', borderRadius: 24, borderWidth: 1, borderColor: C.linha, padding: 14, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            {p && <Tempo tipo={tipo((dia === ini && p.vivo) || p.c[dia])} t={44} />}<View style={{ flex: 1 }}><Txt t={c.nome.length > 19 ? 15.5 : 18} f="b" numberOfLines={1}>{c.nome}, {c.uf}</Txt>{p && <Txt t={14} c={C.fraca} numberOfLines={1}>{dia === ini && p.vivo ? fraseVivo(p.vivo) : frase[tipo(p.c[dia])]}, {mmTxt(p.mm[dia])}, {p.p[dia]}%</Txt>}</View>{p && <Txt t={24} f="b">{p.x[dia]}°<Txt t={18} c={C.leve}> {p.n[dia]}°</Txt></Txt>}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable onPress={() => setToca(!toca)} accessibilityRole="button" accessibilityLabel={toca ? 'Pausar' : 'Tocar os próximos dias'} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: C.ouro, alignItems: 'center', justifyContent: 'center' }}><Ico n={toca ? 'pausa' : 'toca'} c="#1B2338" t={22} /></Pressable>
            <View style={{ flex: 1 }}><Txt t={16} f="s">{nome}, {dma(d)}</Txt><Txt t={13} c={C.fraca}>Chove em {chuvosas} de {vistas.length} {vistas.length === 1 ? 'cidade' : 'cidades'}</Txt></View>
          </View>
          <View style={{ flexDirection: 'row', height: 40, alignItems: 'flex-end' }}>{mapa.dias.map((x, k) => { const md = vistas.reduce((s, y) => s + (mapa.pts[y.id]?.mm[k] ?? 0), 0) / N; return <Pressable key={x} disabled={k < ini} onPress={() => { setToca(false); setDia(k); }} accessibilityRole="button" accessibilityLabel={`Ver ${dma(x)}`} style={{ flex: 1, height: 40, justifyContent: 'flex-end', alignItems: 'center', gap: 3, opacity: k < ini ? 0.3 : 1 }}><View style={{ width: '62%', height: 4 + Math.min(18, md * 1.6), borderRadius: 3, backgroundColor: k === dia ? C.ouro : 'rgba(143,219,255,.6)' }} /><Txt t={12} f={k === dia ? 'b' : 'n'} c={k === dia ? C.ouro : C.leve}>{x.slice(8)}</Txt></Pressable>; })}</View>
          <View style={{ flexDirection: 'row', gap: 3 }}>{LEG[cam].map(([co, t]) => <View key={t} style={{ flex: 1, gap: 3 }}><View style={{ height: 7, borderRadius: 4, backgroundColor: co }} /><Txt t={11.5} c={C.fraca} centro numberOfLines={1}>{t.replace('mais de 40', '+40 mm')}</Txt></View>)}</View>
        </View>
      </View>
    </Modal>
  );
}
