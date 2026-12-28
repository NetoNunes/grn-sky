import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Estado, Passa, Quatro } from './Avanco';
import type { Campo, Noticia } from './campo';
import { cidade, ESTADOS, MATOPIBA, MUN, type Cidade } from './cidades';
import * as D from './dados';
import fixo from './dados/plantio.json';
import { Folha } from './Folha';
import { Barras, Legenda } from './Graficos';
import MapaPlantio, { type Coluna, type EstadoMapa } from './MapaPlantio';
import { corPlantio, encaixe, falhas, fase, FAIXAS_PLANTIO, janelas, resumoSolo, SETE, sinais, soma, tri, type Janela, type Sinal, type Solo } from './plantio';
import { C } from './tema';
import { corMm, dma, FAIXAS, iso, mmTxt, num, quando, type Mapa } from './tempo';
import { Fonte, Ico, Pilula, Redondo, Txt, Vidro, type Nome } from './ui';

type Aba = 'avanco' | 'cidade' | 'risco' | 'nino' | 'mundo';
type Props = { ag: D.DadosAgro; ca: Campo; mapa: Mapa | null; minhas: number[]; sel: number; aberta: boolean; fecha: () => void; pedeBrasil: () => void };
const ABAS: [Aba, string, Nome][] = [['avanco', 'Avanço', 'mapa'], ['cidade', 'Minha cidade', 'trator'], ['risco', 'Regras e risco', 'aviso'], ['nino', 'El Niño', 'termo'], ['mundo', 'Do exterior', 'olho']];
const ha = (v: number) => (v >= 1e6 ? num(v / 1e6, 2) + ' milhões de ha' : num(v) + ' ha'), abre = (u: string) => { Linking.openURL(u); };
const Selo = ({ t, c, fundo }: { t: string; c: string; fundo: string }) => <View style={{ alignSelf: 'flex-start', backgroundColor: fundo, borderRadius: 9, paddingHorizontal: 9, paddingVertical: 3 }}><Txt t={13} f="s" c={c}>{t}</Txt></View>;
const Fila = ({ children }: { children: ReactNode }) => <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: 7, paddingHorizontal: 16 }}>{children}</ScrollView>;
const Bot = ({ t, f }: { t: string; f: () => void }) => <Pressable onPress={f} accessibilityRole="link" style={({ pressed }) => ({ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: C.ouro, opacity: pressed ? 0.75 : 1 })}><Txt t={15} f="b" c="#1B2338">{t}</Txt><Ico n="seta" t={17} c="#1B2338" /></Pressable>;
const Numero = ({ t, v, s }: { t: string; v: string; s?: string }) => <View accessible style={{ flex: 1, minWidth: 96, backgroundColor: 'rgba(255,255,255,.08)', borderRadius: 14, padding: 10 }}><Txt t={13} c={C.fraca}>{t}</Txt><Txt t={20} f="b">{v}</Txt>{s && <Txt t={12.5} c={C.leve}>{s}</Txt>}</View>;

/* ---------- notícias ---------- */
const REG = ['Todas', 'Oeste da Bahia', 'Bahia', 'Matopiba', 'Brasil'], COR: Record<string, string> = { Plantio: '#A9E08B', 'El Niño': '#FFB08F', Clima: '#8FDBFF', Safra: '#FFE08A', Soja: '#FFE08A', Milho: '#FFE08A', Algodão: '#FFFFFF', Mercado: '#D9C7FF' };
function Noticias({ l, em, ativo }: { l: Noticia[]; em: string; ativo: boolean }) {
  const [r, setR] = useState('Todas'), [k, setK] = useState(0), [todas, setTodas] = useState(false);
  const v = useMemo(() => { const s = Date.now() - 7 * 864e5, x = l.filter((n) => Date.parse(n.d) > s); return r === 'Todas' ? x : r === 'Brasil' ? x.filter((n) => !['Oeste da Bahia', 'Bahia', 'Matopiba'].includes(n.r)) : x.filter((n) => n.r === r || (r === 'Bahia' && n.r === 'Oeste da Bahia')); }, [l, r]), n = v[Math.min(k, v.length - 1)];
  return (
    <Vidro titulo="Notícias dos últimos 7 dias" icone="info">
      <Fila>{REG.map((x) => <Pilula key={x} on={r === x} aoTocar={() => { setR(x); setK(0); }}>{x}</Pilula>)}</Fila><View style={{ height: 12 }} />
      {n ? <Passa n={v.length} k={k} muda={setK} ms={7000} ativo={ativo && !todas} rotulo="Notícias passando" min={188}>
        <View style={{ flexDirection: 'row', gap: 6 }}><Selo t={n.k} c="#12233F" fundo={COR[n.k] ?? '#FFFFFF'} /><Selo t={n.r} c={C.tinta} fundo="rgba(255,255,255,.16)" /></View>
        <Txt t={18} f="s" style={{ marginTop: 8 }} numberOfLines={5}>{n.t}</Txt><Txt t={14} c={C.fraca} style={{ marginTop: 6, marginBottom: 8 }}>{n.f}, {quando(n.d)}</Txt><Bot t="Ler no site" f={() => abre(n.u)} />
      </Passa> : <Txt t={15} c={C.fraca}>Nenhuma notícia desta região nos últimos 7 dias.</Txt>}
      {v.length > 1 && <Pressable onPress={() => setTodas(!todas)} accessibilityRole="button" accessibilityState={{ expanded: todas }} style={{ minHeight: 44, justifyContent: 'center' }}><Txt t={15} f="s" c={C.ouro}>{todas ? 'Fechar a lista' : `Ver as ${v.length} em lista`}</Txt></Pressable>}
      {todas && v.map((x) => <Pressable key={x.u} onPress={() => abre(x.u)} accessibilityRole="link" style={{ paddingVertical: 10, borderTopWidth: 1, borderColor: C.linha }}><Txt t={15} f="m">{x.t}</Txt><Txt t={13} c={C.leve}>{x.f}, {quando(x.d)}, {x.r}</Txt></Pressable>)}
      <Txt t={13} c={C.leve}>Fontes conferidas em {quando(em)}.{D.PREVIA ? ' Na prévia, duas vezes por dia.' : ' O aplicativo procura notícia nova de hora em hora.'}</Txt>
    </Vidro>
  );
}

/* ---------- avanço ---------- */
type Camada = 'plantado' | 'area' | 'chuva';
function Avanco({ ca, ag, mapa, ar, uf, setUf, ativo, sel }: { ca: Campo; ag: D.DadosAgro; mapa: Mapa | null; ar: D.Areas | null; uf: string; setUf: (u: string) => void; ativo: boolean; sel: Cidade }) {
  const [q, setQ] = useState(0), [cam, setCam] = useState<Camada>('plantado'), [foco, setFoco] = useState('BRASIL'), [toc, setToc] = useState(''), S = SETE[q];
  const cul = ca.conab.culturas.filter((x) => S.c.test(x.n) && x.br), c = cul.at(-1), hoje = iso(new Date());
  const est = useMemo(() => { const o: Record<string, EstadoMapa> = {}; if (cam === 'plantado' && c) for (const [u, v] of Object.entries(c.uf)) o[u] = { v: v[0] / 100, cor: corPlantio(v[0]), t: num(v[0]) + '%' }; else for (const u of Object.keys(ESTADOS)) o[u] = { v: 0, cor: '#47705F', t: '' }; return o; }, [cam, c]);
  const cols = useMemo((): Coluna[] => {
    const no = (m: Cidade) => foco === 'BRASIL' || (foco === 'MATOPIBA' ? MATOPIBA.includes(m.uf) : m.uf === foco);
    if (cam === 'area' && ar) { const l = MUN.map((m) => [m, ar.m[m.id]?.[S.k] ?? 0] as const).filter(([m, v]) => v > 0 && no(m)).sort((a, b) => b[1] - a[1]).slice(0, 420), mx = l[0]?.[1] ?? 1; return l.map(([m, v]) => [m.la, m.lo, Math.sqrt(v / mx), v / mx > 0.5 ? '#FFD45A' : v / mx > 0.2 ? '#B9E06A' : '#5CC98B', m.nome, num(Math.round(v / 1000)) + ' mil ha', String(m.id)]); }
    if (cam === 'chuva' && mapa) { const l = Object.entries(mapa.pts).flatMap(([i, x]): Coluna[] => { const m = cidade(+i); if (!m || !no(m)) return []; const k = Math.max(0, mapa.dias.indexOf(hoje)), v = x.mm.slice(k).reduce((a, b) => a + b, 0); return [[m.la, m.lo, v, corMm(v / 7.5), m.nome, mmTxt(v), i]]; }), mx = Math.max(60, ...l.map((x) => x[2])); return l.map((x) => { const y = [...x] as Coluna; y[2] = x[2] / mx; return y; }); }
    return [];
  }, [cam, ar, mapa, foco, S, hoje]);
  const ufs = Object.entries(c?.uf ?? {}).sort((a, b) => +(b[0] === uf) - +(a[0] === uf) || b[1][0] - a[1][0]), v = c?.uf[uf], tm = toc ? cidade(+toc) : undefined, dif = v?.[2] != null ? v[0] - v[2] : null, a = ag.aiba, ult = a.soja.at(-1) as [string, number, number], p = ag.proj, mxP = Math.max(...p.soja.map((x) => x[1] as number));
  return <>
    <Vidro titulo="Plantio no mapa 3D" icone="mapa">
      <Fila>{SETE.map((x, k) => <Pilula key={x.n} on={k === q} aoTocar={() => setQ(k)}>{x.n}</Pilula>)}</Fila>
      <View style={{ flexDirection: 'row', backgroundColor: 'rgba(6,24,56,.5)', borderRadius: 24, padding: 3, marginTop: 10 }}>{([['plantado', '% plantado'], ['area', 'Área'], ['chuva', 'Chuva 15 dias']] as [Camada, string][]).map(([k, t]) => <Pressable key={k} onPress={() => { setCam(k); setToc(''); if (k === 'chuva' && foco === 'BRASIL') setFoco('MATOPIBA'); }} accessibilityRole="button" accessibilityState={{ selected: cam === k }} style={{ flex: 1, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: cam === k ? C.ouro : 'transparent' }}><Txt t={14.5} f="s" c={cam === k ? '#1B2338' : C.tinta}>{t}</Txt></Pressable>)}</View>
      <View style={{ height: 400, marginHorizontal: -16, marginVertical: 10, backgroundColor: '#123F7C', overflow: 'hidden' }}><MapaPlantio dom={{ style: { flex: 1 }, scrollEnabled: false }} est={est} cols={cols} foco={foco} sel={uf} selId={toc || (cam === 'plantado' ? '' : String(sel.id))} parado={!ativo} rotulo={`Mapa 3D do Brasil: ${S.n}, ${cam === 'plantado' ? 'percentual plantado por estado' : cam === 'area' ? 'área por município' : 'chuva prevista'}`} aoTocar={async (u, i) => { setToc(cam === 'plantado' ? '' : i); if (u) setUf(u); }} /></View>
      <Fila>{([['BRASIL', 'Brasil'], ['MATOPIBA', 'Matopiba'], [uf, ESTADOS[uf]]] as [string, string][]).map(([k, t]) => <Pilula key={k} on={foco === k} aoTocar={() => setFoco(k)}>{t}</Pilula>)}</Fila><View style={{ height: 10 }} />
      {cam === 'plantado' ? c ? <Legenda l={FAIXAS_PLANTIO} /> : <Txt t={15} c={C.fraca}>{S.n === 'Trigo' ? 'O plantio de trigo começa no outono. Nesta época a Conab só mede a colheita.' : `A Conab não divulga nesta época o avanço semanal do ${S.n.toLowerCase()}. Veja a camada Área.`}</Txt> : cam === 'chuva' ? <Legenda l={['até 7 mm', '7 a 37', '37 a 75', '75 a 150', '150 a 300', 'mais de 300'].map((t, k): [string, string] => [FAIXAS[k][1], t])} /> : <Txt t={14} c={C.fraca}>{ar ? `Cada coluna é um município e a área plantada com ${S.n.toLowerCase()} em ${ar.ano}. Aparecem os ${cols.length} maiores.` : 'Lendo a área dos municípios.'}</Txt>}
      {cam === 'chuva' && <Txt t={13} c={C.leve} style={{ marginTop: 6 }}>Soma da previsão até {mapa ? dma(mapa.dias.at(-1)!) : ''}.</Txt>}
      <Txt t={13} c={C.leve} style={{ marginTop: 6 }}>Toque em um estado{cam === 'plantado' ? '' : ' ou em uma coluna'}. Arraste para os lados para girar.</Txt>
      {tm && cam !== 'plantado' && <View style={{ backgroundColor: 'rgba(255,198,41,.16)', borderRadius: 14, padding: 12, marginTop: 10 }}><Txt t={17} f="b">{tm.nome}, {tm.uf}</Txt><Txt t={15} c={C.fraca}>{cam === 'area' ? `${ha(ar?.m[tm.id]?.[S.k] ?? 0)} de ${S.n.toLowerCase()} em ${ar?.ano}, segundo o IBGE.` : `${cols.find((x) => x[6] === toc)?.[5] ?? 'Sem leitura'} previstos até ${mapa ? dma(mapa.dias.at(-1)!) : ''}.`}</Txt></View>}
    </Vidro>
    {c?.br && <Vidro titulo={`${c.n}${/ª$/.test(c.n) ? ' safra' : ''}, safra ${c.safra}`} icone="safra">
      {v ? <><Txt t={22} f="b">{ESTADOS[uf]}</Txt><Txt t={15} c={C.fraca} style={{ marginBottom: 12 }}>{dif == null ? `${num(v[0])}% plantado.` : Math.abs(dif) < 1 ? 'No mesmo ritmo do ano passado.' : `${num(Math.abs(dif), dif % 1 ? 1 : 0)} ${Math.abs(dif) === 1 ? 'ponto' : 'pontos'} ${dif > 0 ? 'à frente' : 'atrás'} do ano passado.`}</Txt><Quatro v={v} nome={ESTADOS[uf]} /></> : <Txt t={15} c={C.fraca}>A Conab não acompanha {c.n.toLowerCase()} toda semana em {ESTADOS[uf]}.</Txt>}
      <View style={{ height: 16 }} /><Txt t={16} f="s" style={{ marginBottom: 8 }}>Brasil</Txt><Quatro v={c.br} nome="Brasil" /><View style={{ height: 10 }} />
      {ufs.map(([u, x]) => <Estado key={u} uf={u} v={x} on={u === uf} aoTocar={() => setUf(u)} />)}
      <Txt t={13} c={C.leve} style={{ marginVertical: 8 }}>Risco amarelo: ano passado na mesma semana. Risco branco: média de 5 anos.</Txt><Fonte antes={`Conab, semana até ${dma(c.data)}:`} nome="Progresso de Safra" url={ca.conab.url} />
    </Vidro>}
    <Vidro titulo="Oeste da Bahia de perto" icone="trator">
      <Txt t={42} f="b">{num(ult[1], 1)}%</Txt><Txt t={15} c={C.fraca}>da soja semeada até {dma(ult[0])}, contra {num(ult[2], 1)}% um ano antes. Vale para o Oeste inteiro, com Barreiras, Luís Eduardo Magalhães e São Desidério.</Txt><View style={{ height: 14 }} />
      {(a.soja as [string, number, number][]).map(([d, x, y]) => <View key={d} accessible accessibilityLabel={`${dma(d)}: ${x}%, um ano antes ${y}%`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 34 }}><Txt t={14} f="m" style={{ width: 46 }}>{dma(d)}</Txt><View style={{ flex: 1, height: 14, borderRadius: 7, backgroundColor: 'rgba(255,255,255,.14)' }}><View style={{ width: `${x}%`, height: 14, borderRadius: 7, backgroundColor: corPlantio(x) }} /><View style={{ position: 'absolute', left: `${Math.min(98.5, y)}%`, top: -4, width: 3, height: 22, backgroundColor: C.ouro }} /></View><Txt t={15} f="b" style={{ width: 54, textAlign: 'right' }}>{num(x, 1)}%</Txt></View>)}
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>{a.fase.map(([n, x]) => <Numero key={n as string} t={`Fase ${(n as string).toLowerCase()}`} v={num(x as number, 1) + '%'} />)}</View>
      <Txt t={15} style={{ marginTop: 12 }}>Perda possível: {a.perda}.</Txt><Txt t={14} c={C.fraca}>{a.perdaObs} {a.replantio}</Txt><Txt t={14} c={C.fraca} style={{ marginTop: 6 }}>Chuva: {a.chuva}</Txt><View style={{ height: 8 }} /><Fonte antes={`Dados até ${dma(a.data)}.`} nome={a.fonte} url={a.url} />
    </Vidro>
    <Vidro titulo="Expectativa da safra 2026/27" icone="dinheiro">
      <Txt t={16} f="s" style={{ marginBottom: 6 }}>Soja no Brasil, em milhões de toneladas</Txt>
      {(p.soja as [string, number, string][]).map(([n, x, d]) => <View key={n} accessible style={{ marginBottom: 8 }}><View style={{ flexDirection: 'row' }}><Txt t={15} style={{ flex: 1 }}>{n}</Txt><Txt t={16} f="b">{num(x, 1)}</Txt></View><View style={{ height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,.14)' }}><View style={{ width: `${(x / mxP) * 100}%`, height: 10, borderRadius: 5, backgroundColor: C.agua }} /></View><Txt t={12.5} c={C.leve}>Lido em {dma(d)}</Txt></View>)}
      <Fonte antes="São previsões, não colheita. Fonte:" nome={p.fonte} url={p.url} />
      <Txt t={16} f="s" style={{ marginTop: 16, marginBottom: 2 }}>Oeste da Bahia, estimativa da Aiba</Txt>
      {(a.est.itens as [string, number, number, number, string][]).map(([n, x, y, r, u]) => <View key={n} accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderTopWidth: 1, borderColor: C.linha }}><View style={{ flex: 1 }}><Txt t={15} f="m">{n}</Txt><Txt t={13} c={C.leve}>rende {num(r)} {u}</Txt></View><View style={{ alignItems: 'flex-end' }}><Txt t={16} f="b">{num(x)} ha</Txt><Txt t={13} c={x > y ? C.alta : x < y ? C.baixa : C.leve}>{x === y ? 'igual à safra passada' : `${x > y ? '▲' : '▼'} ${num((Math.abs(x - y) / y) * 100, 1)}% de área`}</Txt></View></View>)}
      <Fonte antes={`De ${dma(a.est.data)}.`} nome={a.est.fonte} url={a.est.url} />
    </Vidro>
  </>;
}

/* ---------- cidade ---------- */
const TOM: Record<Sinal['s'], [string, string]> = { bom: ['#7BE3A0', 'Bom'], atencao: ['#FFC629', 'Atenção'], risco: ['#FFA08F', 'Risco'], sem: ['#C7D3E3', 'Sem dado'] };
const Sinais = ({ l }: { l: Sinal[] }) => <>{l.map((x) => <View key={x.n} accessible style={{ flexDirection: 'row', gap: 12, paddingVertical: 11, borderTopWidth: 1, borderColor: C.linha }}><View style={{ width: 74 }}><Selo t={TOM[x.s][1]} c="#12233F" fundo={TOM[x.s][0]} /></View><View style={{ flex: 1 }}><Txt t={14} c={C.fraca}>{x.n}</Txt><Txt t={17} f="b">{x.v}</Txt><Txt t={13} c={C.leve}>{x.por}</Txt></View></View>)}</>;
function MinhaCidade({ c, passa, ca, ag, ar, so, irr, setIrr, jan }: { c: Cidade; passa: (d: number) => void; ca: Campo; ag: D.DadosAgro; ar: D.Areas | null; so: { s: Solo; de?: string } | null | undefined; irr: boolean; setIrr: (x: boolean) => void; jan: Janela | undefined }) {
  const hoje = iso(new Date()), r = so ? resumoSolo(so.s, hoje) : null, oeste = ar?.oeste.includes(c.id), area = ar?.m[c.id] ?? [], ls = sinais(so?.s ?? null, hoje, jan, irr), bons = ls.filter((x) => x.s === 'bom').length, ult = ag.aiba.soja.at(-1) as [string, number, number];
  const av = ca.conab.culturas.filter((x) => x.uf[c.uf] && x.br);
  return <>
    <View style={{ flexDirection: 'row', alignItems: 'center' }}><Redondo n="volta" rotulo="Cidade anterior" aoTocar={() => passa(-1)} /><View style={{ flex: 1 }}><Txt t={c.nome.length > 18 ? 20 : 25} f="b" centro numberOfLines={2}>{c.nome}</Txt><Txt t={14} c={C.fraca} centro>{ESTADOS[c.uf]}</Txt></View><Redondo n="seta" rotulo="Próxima cidade" aoTocar={() => passa(1)} /></View>
    <View style={{ flexDirection: 'row', backgroundColor: 'rgba(6,24,56,.5)', borderRadius: 24, padding: 3 }}>{([[false, 'Sequeiro'], [true, 'Irrigado']] as [boolean, string][]).map(([k, t]) => <Pressable key={t} onPress={() => setIrr(k)} accessibilityRole="button" accessibilityState={{ selected: irr === k }} style={{ flex: 1, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: irr === k ? C.ouro : 'transparent' }}><Txt t={16} f="s" c={irr === k ? '#1B2338' : C.tinta}>{t}</Txt></Pressable>)}</View>
    <Vidro titulo={`Condição para semear soja, ${irr ? 'irrigado' : 'sequeiro'}`} icone="trator">
      {so === undefined ? <Txt t={15} c={C.fraca}>Lendo a chuva e o solo.</Txt> : <><Txt t={22} f="b" style={{ marginBottom: 8 }}>{bons} de {ls.length} sinais bons hoje</Txt><Sinais l={ls} /></>}
      <Txt t={13} c={C.leve} style={{ marginTop: 8 }}>É um apoio, não uma recomendação. As referências são da Embrapa e do calendário oficial; os cortes de atenção e risco são deste aplicativo. Confirme com seu agrônomo.</Txt>
    </Vidro>
    {r && so && <Vidro titulo="Chuva na área" icone="gota">
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}><Numero t="Últimos 30 dias" v={mmTxt(r.p30)} /><Numero t="Próximos 7" v={mmTxt(r.f7)} /><Numero t="Próximos 15" v={mmTxt(r.f15)} /></View>
      <Barras l={r.semanas.map(([d, v]) => ({ r: dma(d), v, dias: 7 }))} rotulo="Semana de" />
      <Txt t={13} c={C.leve} style={{ marginTop: 6 }}>As quatro primeiras barras já passaram e as duas últimas são previsão. A chuva passada é estimada pelos modelos do tempo, não é pluviômetro.{so.de ? ` Leitura de ${so.de}.` : ''}</Txt>
      {so.s.u2 != null && <Txt t={14} c={C.fraca} style={{ marginTop: 8 }}>Água no solo: {num((so.s.u1 ?? 0) * 100, 1)}% do volume de 3 a 9 cm e {num(so.s.u2 * 100, 1)}% de 9 a 27 cm, pela estimativa do modelo.</Txt>}
      <View style={{ height: 6 }} /><Fonte antes={`Lida em ${quando(so.s.em)}.`} nome="Open-Meteo, CC BY 4.0" url="https://open-meteo.com/" />
    </Vidro>}
    <Vidro titulo="Quanto já foi plantado aqui" icone="safra">
      {oeste && <View style={{ marginBottom: 12 }}><Txt t={34} f="b">{num(ult[1], 1)}%</Txt><Txt t={15} c={C.fraca}>da soja do Oeste da Bahia inteiro, até {dma(ult[0])}, pela Aiba.</Txt></View>}
      {av.map((x) => <View key={x.n} accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40 }}><Txt t={15} f="m" style={{ width: 98 }}>{x.n}</Txt><View style={{ flex: 1, height: 14, borderRadius: 7, backgroundColor: 'rgba(255,255,255,.14)' }}><View style={{ width: `${x.uf[c.uf][0]}%`, height: 14, borderRadius: 7, backgroundColor: corPlantio(x.uf[c.uf][0]) }} /></View><Txt t={16} f="b" style={{ width: 52, textAlign: 'right' }}>{num(x.uf[c.uf][0])}%</Txt></View>)}
      {av.length > 0 && <Fonte antes={`${ESTADOS[c.uf]}, até ${dma(ca.conab.data)}:`} nome="Conab" url={ca.conab.url} />}
      <Txt t={14} c={C.fraca} style={{ marginTop: 10 }}>Nenhum órgão publica o percentual plantado só de {c.nome}, nem separa sequeiro de irrigado. Por isso mostro o número {oeste ? 'da região e ' : ''}do estado, em vez de inventar um.</Txt>
    </Vidro>
    <Vidro titulo="Lavouras do município" icone="dias">
      {ar ? area.some(Boolean) ? SETE.map((q) => [q.n, area[q.k] ?? 0] as const).filter((x) => x[1]).sort((a, b) => b[1] - a[1]).map(([n, v], _, l) => <View key={n} accessible style={{ marginBottom: 10 }}><View style={{ flexDirection: 'row' }}><Txt t={15} f="m" style={{ flex: 1 }}>{n}</Txt><Txt t={16} f="b">{num(v)} ha</Txt></View><View style={{ height: 12, borderRadius: 6, backgroundColor: 'rgba(255,255,255,.14)' }}><View style={{ width: `${Math.max(1.5, (v / l[0][1]) * 100)}%`, height: 12, borderRadius: 6, backgroundColor: '#5CC98B' }} /></View></View>) : <Txt t={15} c={C.fraca}>O IBGE não registrou estas sete culturas aqui em {ar.ano}.</Txt> : <Txt t={15} c={C.fraca}>Lendo a área.</Txt>}
      <Fonte antes={`Área plantada em ${ar?.ano ?? fixo.area.ano}. Fonte:`} nome="IBGE, Produção Agrícola Municipal" url="https://sidra.ibge.gov.br/tabela/5457" />
    </Vidro>
  </>;
}

/* ---------- regras e risco ---------- */
const Passo = ({ t, v, mais, menos }: { t: string; v: string; mais: () => void; menos: () => void }) => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 54 }}><Txt t={15} style={{ flex: 1 }}>{t}</Txt><Redondo n="tirar" rotulo={`Diminuir ${t}`} aoTocar={menos} /><Txt t={17} f="b" centro style={{ width: 74 }}>{v}</Txt><Redondo n="mais" rotulo={`Aumentar ${t}`} aoTocar={mais} /></View>;
const texJ = (j: Janela) => (j.estado === 'aberta' ? (j.dias ? `Aberta, faltam ${j.dias} dias` : 'Termina hoje') : j.estado === 'antes' ? `Abre em ${j.dias} dias` : `Encerrada há ${j.dias} dias`);
function Jan({ j }: { j: Janela }) {
  const t = Date.parse(j.fim) - Date.parse(j.ini), k = Math.max(0, Math.min(1, (Date.parse(iso(new Date())) - Date.parse(j.ini)) / t));
  return <View style={{ paddingVertical: 12, borderTopWidth: 1, borderColor: C.linha }}><Txt t={16} f="s">{j.regiao}</Txt><Txt t={15} f="b" c={j.estado === 'aberta' ? (j.dias <= 20 ? C.ouro : C.alta) : C.baixa}>{texJ(j)}</Txt>
    <View style={{ height: 12, borderRadius: 6, backgroundColor: 'rgba(255,255,255,.14)', marginVertical: 7 }}><View style={{ width: `${k * 100}%`, height: 12, borderRadius: 6, backgroundColor: j.estado === 'fechada' ? C.baixa : C.ouro }} /></View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt t={14}>Semeia de {dma(j.ini)}</Txt><Txt t={14}>até {dma(j.fim)}</Txt></View>
    {j.vazio[0] && j.vazio[1] && <Txt t={14} c={C.fraca}>Vazio sanitário de {dma(j.vazio[0])} a {dma(j.vazio[1])}</Txt>}{!j.firme && <Txt t={13} c={C.leve}>Data lida em uma fonte só. Confira com o órgão de defesa do estado.</Txt>}</View>;
}
const CICLOS: [string, number[], string][] = [['Soja', [100, 115, 130], 'Ciclos simulados pelo Zarc na Bahia. A floração e o enchimento pedem de 7 a 8 mm de água por dia.'], ['Milho', [110, 120, 130], 'Grupo I até 110 dias, grupo II de 110 a 130 e grupo III acima de 130.'], ['Algodão', [130, 150, 170], 'Grupo I até 130 dias, grupo II de 131 a 150 e grupo III de 151 para cima. Pede de 700 a 1.300 mm no ciclo.']];
function Risco({ uf, setUf, ag }: { uf: string; setUf: (u: string) => void; ag: D.DadosAgro }) {
  const hoje = iso(new Date()), js = janelas(fixo.soja, uf, hoje), ja = janelas(fixo.algodao, uf, hoje), com = useMemo(() => [...new Set(fixo.soja.map((x) => x[0] as string))].sort((a, b) => +MATOPIBA.includes(b) - +MATOPIBA.includes(a) || ESTADOS[a].localeCompare(ESTADOS[b], 'pt-BR')), []);
  const [cu, setCu] = useState(0), [ci, setCi] = useState(1), [dt, setDt] = useState(hoje), [se, setSe] = useState(14), [pl, setPl] = useState(120), [es, setEs] = useState(50), s2 = ag.proj.segunda, e = encaixe(dt, CICLOS[cu][1][ci], s2.fim), f = falhas(se, 10, pl, es)!;
  return <>
    <Vidro titulo="Regras sanitárias e janela de plantio" icone="aviso">
      <Fila>{com.map((u) => <Pilula key={u} on={u === uf} aoTocar={() => setUf(u)}>{ESTADOS[u]}</Pilula>)}</Fila>
      {uf === 'BA' && <View style={{ backgroundColor: 'rgba(255,198,41,.16)', borderRadius: 14, padding: 12, marginTop: 12 }}><Txt t={16} f="b">Prazo do Oeste foi esticado</Txt><Txt t={14}>A Adab levou o fim da semeadura e do replantio da soja na Região I de 31/12 para 15/01/2027, por causa da seca ligada ao El Niño. Vale só nesta safra.</Txt><Fonte nome="Portaria Adab 116, no Diário Oficial" url="https://dool.egba.ba.gov.br/apifront/portal/edicoes/publicacoes_ver_conteudo/1378162" /></View>}
      <Txt t={18} f="b" style={{ marginTop: 14, marginBottom: 6 }}>Soja, safra 2026/27</Txt>{js.length ? js.map((j) => <Jan key={j.regiao} j={j} />) : <Txt t={15} c={C.fraca}>Não encontrei o calendário de {ESTADOS[uf]} em fonte confiável.</Txt>}
      {ja.length > 0 && <><Txt t={18} f="b" style={{ marginTop: 14, marginBottom: 6 }}>Algodão, safra 2026/27</Txt>{ja.map((j) => <Jan key={j.regiao} j={j} />)}</>}
      <Txt t={14} c={C.fraca} style={{ marginVertical: 10 }}>No vazio sanitário não pode haver planta viva no campo: é a defesa contra a ferrugem da soja e o bicudo do algodão. Milho não tem vazio obrigatório que eu tenha encontrado.</Txt>
      <Fonte nome="Portaria SDA/MAPA 1.579, de 9/4/2026" url="https://in.gov.br/web/dou/-/portaria-sda/mapa-n-1.579-de-9-de-abril-de-2026-698696654" />
    </Vidro>
    <Vidro titulo="Risco agronômico oficial (Zarc)" icone="medidor">
      <Txt t={15}>O Zarc, do Ministério da Agricultura, diz em quais dez dias do mês o risco de perda é de 20%, 30% ou 40%, por município, cultura, solo e ciclo, no sequeiro e no irrigado. Seguro e crédito rural seguem essa regra.</Txt>
      <Txt t={14} c={C.fraca} style={{ marginVertical: 8 }}>A tabela por município está fora do ar para leitura automática. Consulte o seu município direto no painel oficial.</Txt><Bot t="Abrir o Zarc" f={() => abre('https://www.gov.br/agricultura/pt-br/assuntos/riscos-seguro/programa-nacional-de-zoneamento-agricola-de-risco-climatico')} />
    </Vidro>
    <Vidro titulo="Ciclo e segunda safra" icone="dias">
      <Fila>{CICLOS.map(([n], k) => <Pilula key={n} on={k === cu} aoTocar={() => setCu(k)}>{n}</Pilula>)}</Fila><View style={{ height: 8 }} /><Fila>{CICLOS[cu][1].map((d, k) => <Pilula key={d} on={k === ci} aoTocar={() => setCi(k)}>{`${d} dias`}</Pilula>)}</Fila>
      <Passo t="Data do plantio" v={dma(dt)} menos={() => setDt(soma(dt, -5))} mais={() => setDt(soma(dt, 5))} />
      <Txt t={15} c={C.fraca}>Colheita perto de</Txt><Txt t={34} f="b">{dma(e.colhe)}/{e.colhe.slice(0, 4)}</Txt>
      {cu === 0 && <View style={{ backgroundColor: e.cabe ? 'rgba(123,227,160,.18)' : 'rgba(255,160,143,.18)', borderRadius: 14, padding: 12, marginTop: 8 }}><Txt t={16} f="b" c={e.cabe ? C.alta : C.baixa}>{e.cabe ? `Cabe o milho segunda safra, com ${e.sobra} dias de folga` : `Passa ${-e.sobra} dias da janela do milho segunda safra`}</Txt><Txt t={14} c={C.fraca}>A Conab trabalha com semeadura de {dma(s2.ini)} a {dma(s2.fim)}. {s2.obs}</Txt></View>}
      <Txt t={13} c={C.leve} style={{ marginTop: 8 }}>{CICLOS[cu][2]} Somei 7 dias para emergir. Calor, frio e falta de água mudam a data.</Txt>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}><Numero t="Milho 2ª safra, Brasil" v={`${num(s2.t, 1)} mi t`} s={`em ${num(s2.ha, 2)} milhões de ha`} /></View><View style={{ height: 6 }} /><Fonte antes="Previsão." nome={s2.fonte} url={s2.url} />
    </Vidro>
    <Vidro titulo="Medir falhas na sua lavoura" icone="trator">
      <Txt t={15}>Estique uma trena de 10 metros na linha e conte as plantas em pé. Repita em vários pontos e use a média.</Txt>
      <Passo t="Sementes por metro" v={String(se)} menos={() => setSe(Math.max(2, se - 1))} mais={() => setSe(Math.min(40, se + 1))} /><Passo t="Plantas em 10 m" v={String(pl)} menos={() => setPl(Math.max(0, pl - 5))} mais={() => setPl(Math.min(400, pl + 5))} /><Passo t="Entre linhas" v={`${es} cm`} menos={() => setEs(Math.max(15, es - 5))} mais={() => setEs(Math.min(120, es + 5))} />
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}><Numero t="Falhas" v={num(f.falha, 1) + '%'} /><Numero t="Estande" v={num(f.estande, 1) + '%'} /><Numero t="Plantas por ha" v={num(f.porHa)} /></View>
      <Txt t={14} c={C.fraca} style={{ marginTop: 10 }}>Nenhuma fonte pública divulga o percentual de falhas por município. A conta acima usa os números da sua própria lavoura. Antes de replantar, some semente, diesel, operação, mão de obra e o risco de passar do prazo.</Txt>
    </Vidro>
  </>;
}

/* ---------- El Niño ---------- */
function Nino({ ca, ag }: { ca: Campo; ag: D.DadosAgro }) {
  const e = ca.enso, f = fase(e.a34, e.prob), mx = Math.max(3, ...e.tri.map((x) => Math.abs(x[1]))), quente = e.a34 >= 0, [r, setR] = useState('Todas'), imp = ag.impactos as [string, string, string, string, string, string, string][], regs = ['Todas', ...new Set(imp.map((x) => x[0]))];
  return <>
    <Vidro titulo="Como está agora" icone="termo">
      <Txt t={32} f="b">{f.nome}{f.forca ? ` ${f.forca}` : ''}</Txt><Txt t={52} f="b" c={quente ? '#FFB08F' : '#8FDBFF'}>{e.a34 > 0 ? '+' : ''}{num(e.a34, 1)} °C</Txt>
      <Txt t={15} c={C.fraca}>acima do normal no meio do Pacífico, na semana de {dma(e.semana)}. A partir de +0,5 °C por vários meses é El Niño; abaixo de -0,5 °C, La Niña.</Txt>
      <Txt t={16} f="s" style={{ marginTop: 16 }}>Média de três meses</Txt>
      <View style={{ flexDirection: 'row', height: 150, alignItems: 'center', gap: 4, marginTop: 4 }}>{e.tri.map(([n, v]) => { const h = (Math.abs(v) / mx) * 62; return <View key={n} accessible accessibilityLabel={`${tri(n)}: ${num(v, 1)} graus`} style={{ flex: 1, height: 150 }}><View style={{ position: 'absolute', left: 0, right: 0, height: Math.max(3, h), top: v >= 0 ? 84 - h : 84, borderRadius: 5, backgroundColor: v >= 0.5 ? '#FF7A3D' : v <= -0.5 ? '#3FA9F5' : '#9FB3CC' }} /><Txt t={11.5} f="s" centro style={{ position: 'absolute', left: -6, right: -6, top: v >= 0 ? 84 - h - 18 : 84 + h + 2 }}>{num(v, 1)}</Txt></View>; })}</View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt t={13} c={C.leve}>{tri(e.tri[0][0])} de {e.tri[0][0].slice(4)}</Txt><Txt t={13} c={C.leve}>{tri(e.tri.at(-1)![0])} de {e.tri.at(-1)![0].slice(4)}</Txt></View>
      <Legenda l={[['#FF7A3D', 'El Niño'], ['#9FB3CC', 'Neutro'], ['#3FA9F5', 'La Niña']]} /><View style={{ height: 8 }} /><Fonte antes={`Lido em ${quando(e.em)}.`} nome="NOAA, Centro de Previsão Climática" url="https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso_advisory/" />
    </Vidro>
    {e.prob && <Vidro titulo="O que vem pela frente" icone="dias">
      <Txt t={18} f="b">{f.vira ? `${f.nome} deve perder força entre ${tri(f.vira)}` : `${f.nome} segue nos próximos meses`}</Txt><Txt t={15} c={C.fraca} style={{ marginBottom: 12 }}>{f.nina ? `La Niña passa a ser a mais provável só em ${tri(f.nina)}, e isso ainda pode mudar.` : 'La Niña não aparece como a mais provável em nenhum trimestre.'}</Txt>
      {e.prob.map(([n, a, b, c]) => <View key={n} accessible accessibilityLabel={`${tri(n)}: El Niño ${c}%, neutro ${b}%, La Niña ${a}%`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 36 }}><Txt t={14} f="m" style={{ width: 80 }}>{tri(n)}</Txt><View style={{ flex: 1, height: 22, borderRadius: 8, overflow: 'hidden', flexDirection: 'row' }}>{([[c, '#FF7A3D'], [b, '#9FB3CC'], [a, '#3FA9F5']] as [number, string][]).filter((x) => x[0] > 0).map(([v, co]) => <View key={co} style={{ width: `${v}%`, backgroundColor: co, alignItems: 'center', justifyContent: 'center' }}>{v >= 12 && <Txt t={12.5} f="b" c="#12233F">{v}%</Txt>}</View>)}</View></View>)}
      <Fonte antes="Chance de cada fase." nome="NOAA" url="https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso/roni/probabilities/" />
      <Txt t={15} style={{ marginTop: 14 }}>No Brasil, o Inpe espera mais chuva no Sul e seca no norte do Norte e do Nordeste até março.</Txt><Fonte antes="De 22/12." nome="Inpe" url="https://www.gov.br/inpe/pt-br/assuntos/ultimas-noticias/sob-el-nino-brasil-tera-verao-com-multiplos-focos-de-atencao" />
    </Vidro>}
    <Vidro titulo="O estrago até agora, por região" icone="aviso">
      <Fila>{regs.map((x) => <Pilula key={x} on={r === x} aoTocar={() => setR(x)}>{x}</Pilula>)}</Fila>
      {imp.filter((x) => r === 'Todas' || x[0] === r).map((x) => <Pressable key={x[2] + x[0]} onPress={() => abre(x[6])} accessibilityRole="link" style={{ paddingVertical: 12, borderTopWidth: 1, borderColor: C.linha, marginTop: 8 }}><View style={{ flexDirection: 'row', gap: 6, marginBottom: 5 }}><Selo t={x[1] === 'fato' ? 'Aconteceu' : 'Previsão'} c="#12233F" fundo={x[1] === 'fato' ? '#FFFFFF' : '#FFC629'} /><Selo t={x[0]} c={C.tinta} fundo="rgba(255,255,255,.16)" /></View><Txt t={16} f="b">{x[2]}</Txt><Txt t={15} c={C.fraca}>{x[3]}</Txt><Txt t={13} c={C.leve}>{x[4]}, {dma(x[5])}. Toque para ler.</Txt></Pressable>)}
      <Txt t={13} c={C.leve} style={{ marginTop: 8 }}>Nem todo dano é só do El Niño. Aqui está o que as fontes relataram durante ele.</Txt>
    </Vidro>
  </>;
}
const Mundo = ({ ag }: { ag: D.DadosAgro }) => <>
  <Txt t={15} c={C.fraca}>O que analistas de fora dizem sobre a lavoura brasileira, resumido em português. O texto completo, em inglês, fica no site de cada um.</Txt>
  {ag.mundo.itens.map((x) => <Vidro key={x.u} titulo={x.f} icone="olho"><Selo t={x.k} c="#12233F" fundo={x.k === 'Previsão' ? '#FFC629' : '#FFFFFF'} /><Txt t={20} f="b" style={{ marginTop: 8 }}>{x.t}</Txt><Txt t={15} style={{ marginTop: 6 }}>{x.r}</Txt><View style={{ borderLeftWidth: 3, borderColor: C.ouro, paddingLeft: 10, marginVertical: 10 }}><Txt t={13} f="s" c={C.ouro}>Por que importa</Txt><Txt t={15}>{x.i}</Txt></View><Txt t={13} c={C.leve} style={{ marginBottom: 8 }}>{x.pais}, {dma(x.d)}/{x.d.slice(0, 4)}. Resumo em português feito pelo GRN Sky.</Txt><Bot t="Ver o original" f={() => abre(x.u)} /></Vidro>)}
  <Txt t={13} c={C.leve}>Conferido em {quando(ag.mundo.em)}. Estes resumos são renovados duas vezes por dia, quando sai análise nova.</Txt>
</>;

export function Plantio({ ag, ca, mapa, minhas, sel, aberta, fecha, pedeBrasil }: Props) {
  const i = useSafeAreaInsets(), [aba, setAba] = useState<Aba>('avanco'), [id, setId] = useState(sel), [uf, setUf] = useState(cidade(sel)!.uf), [ar, setAr] = useState<D.Areas | null>(null), [so, setSo] = useState<{ id: number; r: { s: Solo; de?: string } | null } | null>(null), [irr, setIrr] = useState(false), c = cidade(id)!;
  useEffect(() => { if (!aberta) return; setId(sel); setUf(cidade(sel)!.uf); pedeBrasil(); if (!ar) D.leAreas().then(setAr).catch(() => {}); }, [aberta]);
  useEffect(() => { if (!aberta || aba !== 'cidade') return; let v = true; D.solo(cidade(id)!).then((r) => { if (v) setSo({ id, r }); }); return () => { v = false; }; }, [aberta, aba, id]);
  const passa = (d: number) => { const l = minhas.includes(id) ? minhas : [id, ...minhas], n = l[(l.indexOf(id) + d + l.length) % l.length]; setId(n); setUf(cidade(n)!.uf); }, jan = janelas(fixo.soja, c.uf, iso(new Date())), jc = jan.length === 1 || (c.uf === 'BA' && ar?.oeste.includes(c.id)) ? jan[0] : undefined;
  return (
    <Folha titulo="Plantio" aberta={aberta} fecha={fecha} solta>
      <ScrollView stickyHeaderIndices={[1]} contentContainerStyle={{ paddingBottom: i.bottom + 32 }}>
        <View style={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 6 }}><Noticias l={ca.noticias} em={ca.lidas} ativo={aberta} /></View>
        <View style={{ backgroundColor: '#0B2A5C', paddingVertical: 8, paddingHorizontal: 16 }}><Fila>{ABAS.map(([k, t, n]) => <Pilula key={k} on={aba === k} aoTocar={() => setAba(k)} rotulo={t}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 }}><Ico n={n} t={17} c={aba === k ? '#1B2338' : C.tinta} /><Txt t={15} f="s" c={aba === k ? '#1B2338' : C.tinta}>{t}</Txt></View></Pilula>)}</Fila></View>
        <View style={{ padding: 16, paddingTop: 6, gap: 14 }}>
          {aba === 'avanco' && <Avanco ca={ca} ag={ag} mapa={mapa} ar={ar} uf={uf} setUf={setUf} ativo={aberta} sel={c} />}
          {aba === 'cidade' && <MinhaCidade c={c} passa={passa} ca={ca} ag={ag} ar={ar} so={so?.id === id ? so.r : undefined} irr={irr} setIrr={setIrr} jan={jc} />}
          {aba === 'risco' && <Risco uf={uf} setUf={setUf} ag={ag} />}
          {aba === 'nino' && <Nino ca={ca} ag={ag} />}
          {aba === 'mundo' && <Mundo ag={ag} />}
          <Txt t={13} c={C.leve}>Informação de apoio, com fonte e data. Confirme com agrônomo e órgão oficial antes de decidir plantio, replantio ou venda.</Txt>
        </View>
      </ScrollView>
    </Folha>
  );
}
