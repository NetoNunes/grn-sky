import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { busca, cidade, ESTADOS, FIXAS, type Cidade } from './cidades';
import { Folha } from './Folha';
import { fraseVivo } from './satelite';
import { C, ceu, F } from './tema';
import { frase, iso, tipo, type Mapa } from './tempo';
import { Ico, Pilula, Tempo, Txt } from './ui';

type Pr = { mapa: Mapa | null; minhas: number[]; sel: number; escolhe: (c: Cidade) => void; muda: (c: Cidade) => void };
export function CartaoCidade({ c, mapa, on, minha, escolhe, muda }: { c: Cidade; mapa: Mapa | null; on: boolean; minha: boolean; escolhe: Pr['escolhe']; muda: Pr['muda'] }) {
  const p = mapa?.pts[c.id], k = mapa ? Math.max(0, mapa.dias.indexOf(iso(new Date()))) : 0, t = p ? tipo(p.vivo ?? p.c[k]) : 'parcial', s7 = p ? p.mm.slice(k, k + 7).reduce((a, b) => a + b, 0) : 0;
  return (
    <View style={{ borderRadius: 20, overflow: 'hidden', borderWidth: on ? 2.5 : 1, borderColor: on ? C.ouro : C.linha }}>
      <LinearGradient colors={ceu(t, p ? !!p.a[2] : true)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Pressable onPress={() => escolhe(c)} accessibilityRole="button" accessibilityLabel={`${c.nome}, ${c.uf}. ${p ? `Máxima ${p.x[k]} graus, ${p.p[k]}% de chance de chuva` : ''}`} style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13, paddingRight: 4, opacity: pressed ? 0.75 : 1 })}>
          <Tempo tipo={t} t={46} />
          <View style={{ flex: 1 }}><Txt t={c.nome.length > 19 ? 15.5 : 18} f="b" numberOfLines={1}>{c.nome}{c.uf in FIXAS ? '' : `, ${c.uf}`}</Txt><Txt t={14} c={C.fraca} numberOfLines={1}>{p ? (p.vivo ? fraseVivo(p.vivo) : frase[t]) : 'Carregando'}</Txt>{p && <Txt t={14} f="s" c="#D3F0FF">{p.p[k]}% hoje, {Math.round(s7)} mm em 7 dias</Txt>}</View>
          {p && <View style={{ alignItems: 'flex-end' }}><Txt t={30} f="m">{p.x[k]}°</Txt><Txt t={14} c={C.fraca}>mín. {p.n[k]}°</Txt></View>}
        </Pressable>
        <Pressable onPress={() => muda(c)} accessibilityRole="button" accessibilityLabel={minha ? `Tirar ${c.nome} das minhas cidades` : `Adicionar ${c.nome} às minhas cidades`} style={{ width: 46, minHeight: 60, alignItems: 'center', justifyContent: 'center' }}><Ico n={minha ? 'tirar' : 'mais'} t={22} c={minha ? C.fraca : C.ouro} /></Pressable>
      </LinearGradient>
    </View>
  );
}
export const Abas = ({ a, setA, n }: { a: string; setA: (x: string) => void; n: number }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{[['M', `Minhas (${n})`], ...Object.keys(FIXAS).map((k) => [k, ESTADOS[k]])].map(([k, t]) => <Pilula key={k} on={a === k} aoTocar={() => setA(k)}>{t}</Pilula>)}</View>;
export function ListaCidades(p: Pr) {
  const [a, setA] = useState('M'), l = a === 'M' ? p.minhas.map((i) => cidade(i)).filter((c): c is Cidade => !!c) : FIXAS[a];
  return <View style={{ gap: 10 }}><Abas a={a} setA={setA} n={p.minhas.length} />{l.map((c) => <CartaoCidade key={c.id} c={c} mapa={p.mapa} on={c.id === p.sel} minha={p.minhas.includes(c.id)} escolhe={p.escolhe} muda={p.muda} />)}{!l.length && <Txt c={C.fraca}>Nenhuma cidade ainda. Toque em Adicionar cidade.</Txt>}</View>;
}
export function TelaCidades({ aberta, fecha, ...p }: Pr & { aberta: boolean; fecha: () => void }) {
  const [q, setQ] = useState(''), i = useSafeAreaInsets(), r = useMemo(() => busca(q), [q]);
  return (
    <Folha titulo="Cidades" aberta={aberta} fecha={() => { setQ(''); fecha(); }} rodape={
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ position: 'absolute', left: 16, right: 16, bottom: i.bottom + 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 56, borderRadius: 28, paddingHorizontal: 18, backgroundColor: '#FFFFFF' }}>
          <Ico n="busca" c="#3B5273" /><TextInput value={q} onChangeText={setQ} placeholder="Buscar qualquer cidade do Brasil" placeholderTextColor="#5A6E8C" accessibilityLabel="Adicionar cidade" autoCorrect={false} returnKeyType="search" style={{ flex: 1, fontFamily: F.m, fontSize: 18, color: '#12233F', height: 54, outlineStyle: 'none' } as any} />
          {!!q && <Pressable onPress={() => setQ('')} accessibilityRole="button" accessibilityLabel="Limpar busca" hitSlop={12}><Ico n="fechar" c="#3B5273" /></Pressable>}
        </View>
      </KeyboardAvoidingView>}>
      {q.length > 1 ? <>{r.map((c) => { const minha = p.minhas.includes(c.id); return <Pressable key={c.id} accessibilityRole="button" onPress={() => { if (!minha) p.muda(c); p.escolhe(c); setQ(''); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderRadius: 16, paddingHorizontal: 16, backgroundColor: 'rgba(255,255,255,.1)', opacity: pressed ? 0.7 : 1 })}><View style={{ flex: 1 }}><Txt t={18} f="s">{c.nome}</Txt><Txt t={14} c={C.fraca}>{ESTADOS[c.uf] ?? c.uf}</Txt></View><Ico n={minha ? 'seta' : 'mais'} c={C.ouro} /></Pressable>; })}{!r.length && <Txt t={17} c={C.fraca}>Não achei essa cidade. Confira a escrita.</Txt>}</> : <ListaCidades {...p} />}
    </Folha>
  );
}
