import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Folha } from './Folha';
import { Barras, Legenda, type Barra } from './Graficos';
import { C } from './tema';
import { compoe, conselho, frase, corMm, diaSem, dma, FAIXAS, mmTxt, nomeMes, num, SEM, tipo, todosDias, type Dia, type SemanaChuva, type Tendencia } from './tempo';
import { Ico, Pilula, Redondo, Tempo, Txt, Vidro } from './ui';

export function Periodo({ dias, tend, carregando, abre, nome }: { dias: Dia[]; tend: Tendencia | null; carregando: boolean; abre: (d: string) => void; nome: string }) {
  const [p, setP] = useState('15'), meses = (tend?.mes ?? []).filter((m) => Date.parse(m.ate) - Date.parse(m.de) >= 9 * 864e5);
  const ops: [string, string][] = [['1', 'Hoje'], ['7', '7 dias'], ['15', '15 dias'], ['30', '30 dias'], ['60', '60 dias'], ['90', '90 dias'], ...meses.map((m): [string, string] => [m.m, nomeMes(m.m)])];
  const n = +p, longo = p.length > 3 || n > 15, mes = meses.find((m) => m.m === p), [sem, setSem] = useState<number | null>(null);
  const r = useMemo(() => (longo && tend ? compoe(tend, dias, p) : null), [longo, tend, dias, p]);
  let topo = '', sub = '', nota = '', leg = '', barras: Barra[] = [];
  if (!longo) {
    const x = dias.slice(0, n), t = x.reduce((s, d) => s + d.mm, 0), ch = x.filter((d) => d.mm >= 1).length;
    topo = mmTxt(t); sub = n === 1 ? `de chuva hoje, com ${x[0].p}% de chance.` : `de chuva somada em ${x.length} dias. Chove em ${ch} ${ch === 1 ? 'dia' : 'dias'}.`;
    nota = conselho(dias.slice(0, 7).reduce((s, d) => s + d.mm, 0));
    barras = n === 1 ? ['Madr.', 'Manhã', 'Tarde', 'Noite'].map((r, k) => ({ r, v: x[0].pt[k][2] })) : x.map((d) => ({ r: n === 7 ? SEM[diaSem(d.d)] : d.d.slice(8), v: d.mm }));
  } else if (r) {
    topo = `${num(r.v)} mm`; sub = `de chuva. A faixa provável vai de ${num(r.min)} a ${num(r.max)} mm.`;
    nota = (mes ? `${mes.de.endsWith('-01') && +mes.ate.slice(8) >= 28 ? 'Mês inteiro' : `De ${dma(mes.de)} a ${dma(mes.ate)}`}: cerca de ${mes.dias} dias com chuva, máximas perto de ${mes.max} °C e mínimas de ${mes.min} °C. ` : '') + (r.sem[0].dias[0].prev ? `Até ${dma(dias.at(-1)!.d)} vale a previsão do dia. Depois, a média de 51 cenários.` : 'Média de 51 cenários: mostra o rumo, não o dia exato.');
    barras = r.sem.map((s) => ({ r: dma(s.ini), v: s.v, max: s.max, dias: s.dias.length }));
    const fim = r.sem.at(-1)!.dias.length;
    leg = `O número é a soma da semana. A coluna de vidro vai até o cenário chuvoso.${fim < 7 ? ` A última barra tem só ${fim} ${fim > 1 ? 'dias' : 'dia'}.` : ''}`;
  }
  return (
    <Vidro titulo="Chuva por período, até 90 dias" icone="gota">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, marginBottom: 12 }} contentContainerStyle={{ gap: 7, paddingHorizontal: 16 }}>{ops.map(([k, t]) => <Pilula key={k} on={p === k} aoTocar={() => setP(k)}>{t}</Pilula>)}</ScrollView>
      {longo && <View style={{ alignSelf: 'flex-start', backgroundColor: 'rgba(255,198,41,.2)', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 2, marginBottom: 4 }}><Txt t={13} f="s" c={C.ouro}>Tendência</Txt></View>}
      {topo ? <><Txt t={44} f="b">{topo}</Txt><Txt t={16} c={C.fraca}>{sub}</Txt><View style={{ height: 10 }} /><Barras l={barras} rotulo={longo ? 'Semana de' : 'Chuva'} dica={longo ? 'Toque para abrir os dias' : 'Toque para abrir o dia'} aoTocar={(k) => (longo ? setSem(k) : abre(dias[n === 1 ? 0 : k].d))} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 8 }}><Ico n="mais" t={15} c={C.ouro} /><Txt t={14} f="s" c={C.ouro}>{longo ? 'Toque em uma semana para ampliar e ver os dias' : 'Toque em uma barra para ver o dia'}</Txt></View><Txt t={14} c={C.fraca} style={{ marginTop: 10 }}>{nota}</Txt>{longo && <Txt t={13} c={C.leve} style={{ marginTop: 4 }}>{leg}{tend?.de ? ` Tendência lida no ponto mais próximo: ${tend.de}.` : ''}</Txt>}</>
        : <Txt t={16} c={C.fraca}>{carregando ? 'Carregando a tendência.' : 'Não consegui ler a tendência desta cidade agora. Toque em Atualizar.'}</Txt>}
      {r && <SemanaAberta l={r.sem} k={sem} muda={setSem} fecha={() => setSem(null)} nome={nome} />}
    </Vidro>
  );
}
/** A semana ampliada: um dia por barra, com milímetros em cima e a chance logo abaixo. */
function SemanaAberta({ l, k, muda, fecha, nome }: { l: SemanaChuva[]; k: number | null; muda: (k: number) => void; fecha: () => void; nome: string }) {
  const [j, setJ] = useState(0), [ult, setUlt] = useState(0);
  useEffect(() => { if (k == null) return; setUlt(k); const d = l[k]?.dias ?? []; setJ(d.reduce((m, x, i) => (x.mm > d[m].mm ? i : m), 0)); }, [k]);
  const s = l[k ?? ult] ?? l[0], i = l.indexOf(s), d = s.dias[Math.min(j, s.dias.length - 1)], np = s.dias.filter((x) => x.prev).length, nt = s.dias.length - np, sem = (x: string) => SEM[diaSem(x)];
  return (
    <Folha cresce titulo={nome} aberta={k != null} fecha={fecha}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ opacity: i ? 1 : 0.3 }}><Redondo n="volta" rotulo="Semana anterior" aoTocar={() => i && muda(i - 1)} /></View>
        <View style={{ flex: 1, alignItems: 'center' }}><Txt t={19} f="b" centro>{s.dias.length > 1 ? `De ${dma(s.ini)} a ${dma(s.fim)}` : dma(s.ini)}</Txt><Txt t={14} c={C.fraca}>{num(s.v)} mm em {s.dias.length} {s.dias.length > 1 ? 'dias' : 'dia'}</Txt></View>
        <View style={{ opacity: i < l.length - 1 ? 1 : 0.3 }}><Redondo n="seta" rotulo="Próxima semana" aoTocar={() => i < l.length - 1 && muda(i + 1)} /></View>
      </View>
      <Vidro titulo="Chuva de cada dia" icone="gota">
        <View style={{ flexDirection: 'row', gap: 14, marginBottom: 6 }}><Txt t={14} f="b">Branco: milímetros</Txt><Txt t={14} f="s" c={C.agua}>Azul: chance de chuva</Txt></View>
        <Barras alt={330} l={s.dias.map((x) => ({ r: sem(x.d), sub: dma(x.d), v: x.mm, topo: num(x.mm, 1), meio: x.p + '%' }))} rotulo="Dia" sel={s.dias.indexOf(d)} aoTocar={setJ} />
        <View style={{ height: 14 }} /><Legenda l={FAIXAS.map((f): [string, string] => [f[1], f[2]])} />
      </Vidro>
      <Vidro>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          {d.prev ? <Tempo tipo={tipo(d.prev.c)} t={62} /> : <View style={{ width: 20, height: 62, borderRadius: 10, backgroundColor: corMm(d.mm) }} />}
          <View style={{ flex: 1 }}><Txt t={15} f="s" c={C.ouro}>{sem(d.d)}, {dma(d.d)}: {d.prev ? 'previsão' : 'tendência'}</Txt><Txt t={28} f="b">{num(d.mm, 1)} mm</Txt>
            <Txt t={15} c={C.fraca}>{d.prev ? `${frase[tipo(d.prev.c)]}, ${d.p}% de chance. Máxima de ${d.prev.x}° e mínima de ${d.prev.n}°.` : `${d.p}% de chance de 1 mm ou mais. No cenário chuvoso, até ${num(d.max ?? 0)} mm.`}</Txt></View>
        </View>
      </Vidro>
      {nt > 0 && <Vidro titulo={np ? 'Previsão e tendência' : 'Isto é tendência'} icone="info"><Txt t={15} c={C.fraca}>{np ? `Até ${dma(s.dias[np - 1].d)} é a previsão do dia. Depois disso, é tendência. ` : ''}Na tendência, o valor de cada dia é a média de 51 cenários. Serve para comparar semanas, não para marcar o dia exato da chuva.</Txt></Vidro>}
    </Folha>
  );
}
/** Mês a mês: em cada dia, a chance e os milímetros. Todo dia com dado abre ampliado. */
export function Calendario({ dias, tend, abre }: { dias: Dia[]; tend: Tendencia; abre: (d: string) => void }) {
  const ms = tend.mes.map((m) => m.m), [m, setM] = useState(ms[0]?.slice(5) === dias[0].d.slice(5, 7) && +dias[0].d.slice(8) > 24 ? ms[1] : ms[0]);
  const [a, me] = m.split('-').map(Number), n = new Date(a, me, 0).getDate(), vazio = new Date(a, me - 1, 1).getDay(), l = useMemo(() => new Map(todosDias(dias, tend).map((d) => [d.d, d])), [dias, tend]);
  return (
    <Vidro titulo="Calendário da chuva" icone="dias">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 10 }}>{ms.map((x) => <Pilula key={x} on={x === m} aoTocar={() => setM(x)}>{nomeMes(x)}</Pilula>)}</View>
      <Txt t={14} f="s" c={C.ouro} style={{ marginBottom: 10 }}>Toque em um dia para abrir</Txt>
      <View style={{ flexDirection: 'row', marginHorizontal: -8 }}>{SEM.map((s) => <Txt key={s} t={13} f="m" c={C.leve} centro style={{ flex: 1 }}>{s}</Txt>)}</View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4, marginHorizontal: -8 }}>
        {Array.from({ length: vazio + n }, (_, k) => {
          const d = k - vazio + 1; if (d < 1) return <View key={k} style={{ width: '14.28%' }} />;
          const s = `${m}-${String(d).padStart(2, '0')}`, x = l.get(s), cor = x ? corMm(x.mm) : '', tinta = x?.prev && ['#E8C874', '#8ED8F8', '#3FA9F5'].includes(cor) ? '#0B1C36' : C.tinta, mm = x ? (x.mm > 0 && x.mm < 0.5 ? '<1' : num(Math.round(x.mm))) : '';
          return <View key={k} style={{ width: '14.28%', padding: 2 }}><Pressable disabled={!x} onPress={() => abre(s)} accessibilityRole={x ? 'button' : undefined} accessibilityLabel={x ? `${dma(s)}: ${x.p}% de chance, ${x.prev ? '' : 'cerca de '}${mmTxt(x.mm)}${x.prev ? '' : ', tendência'}. Toque para abrir` : `${dma(s)}: sem dado`}
            style={({ pressed }) => ({ height: 68, borderRadius: 12, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: x?.prev ? cor : x ? cor + '3D' : 'rgba(255,255,255,.05)', borderWidth: x && !x.prev ? 1.5 : 0, borderColor: cor || 'transparent', transform: [{ scale: pressed ? 0.93 : 1 }] })}>
            <Txt t={17} f="b" c={x ? tinta : C.leve} maxFontSizeMultiplier={1.1}>{d}</Txt>{x && <><Txt t={12} f="s" c={tinta} maxFontSizeMultiplier={1.1}>{x.p}%</Txt><Txt t={12} f="s" c={tinta} maxFontSizeMultiplier={1.1} numberOfLines={1}>{mm} mm</Txt></>}</Pressable></View>;
        })}
      </View>
      <View style={{ height: 10 }} /><Legenda l={FAIXAS.map((f): [string, string] => [f[1], f[2]])} />
      <Txt t={13} c={C.leve} style={{ marginTop: 8 }}>Cor em milímetros. Dia de cor cheia, até {dma(dias.at(-1)!.d)}, é previsão. Dia de cor suave é tendência: o valor é uma estimativa.{tend.de ? ` Tendência lida no ponto mais próximo: ${tend.de}.` : ''}</Txt>
    </Vidro>
  );
}
