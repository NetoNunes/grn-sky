import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Barras, Curva } from './Graficos';
import { Folha } from './Folha';
import { C } from './tema';
import { corMm, diaSem, dma, frase, janelas, mmTxt, nivelUv, nomeMes, num, SEM, tipo, todosDias, vento, type Dia, type DiaChuva, type Previsao, type Tendencia } from './tempo';
import { Ico, Pilula, Redondo, Tempo, Txt, Vidro } from './ui';

export type Medida = 'temp' | 'chuva' | 'vento' | 'uv' | 'umidade' | 'pressao';
const M: Record<Medida, { n: string; un: string; cores: [string, string]; sobre: string }> = {
  temp: { n: 'Temperatura', un: '°', cores: ['#FFB13D', '#FF6A3D'], sobre: 'A sensação junta temperatura, umidade e vento. Acima de 37 °C, prefira o serviço pesado cedo ou no fim da tarde.' },
  chuva: { n: 'Chuva', un: '%', cores: ['#6FD0FF', '#1C6FE8'], sobre: 'A porcentagem é a chance de chover em algum momento daquela hora. Os milímetros dizem quanto: 1 mm é 1 litro de água por metro quadrado.' },
  vento: { n: 'Vento', un: '', cores: ['#8FF0D0', '#1FA58A'], sobre: 'Para pulverizar, o vento ideal fica entre 3 e 10 km/h, com até 30 °C e umidade acima de 55%. Siga sempre a bula e o seu agrônomo.' },
  uv: { n: 'Raios UV', un: '', cores: ['#FFD23F', '#F0532D'], sobre: 'De 0 a 2 é baixo, 3 a 5 moderado, 6 a 7 alto, 8 a 10 muito alto e 11 ou mais é extremo, segundo a Organização Mundial da Saúde.' },
  umidade: { n: 'Umidade', un: '%', cores: ['#A9C6FF', '#4F6FE0'], sobre: 'Abaixo de 30% o ar está seco: beba água e redobre o cuidado com fogo. Alta umidade por muitas horas favorece doença na lavoura.' },
  pressao: { n: 'Pressão', un: '', cores: ['#E3A6FF', '#8A3FD0'], sobre: 'Pressão caindo rápido costuma anteceder chuva e vento. Subindo, o tempo tende a firmar. Valor ao nível do mar, em hPa.' },
};
const NOMES = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const HH = (h: number) => String(h).padStart(2, '0') + 'h';
/** O dia ampliado. Até 15 dias é previsão completa; depois, a tendência daquele dia. */
export function Detalhe({ v, dias, tend, dia, med, abre, fecha, nome, agora }: { v: Previsao; dias: Dia[]; tend: Tendencia | null; dia: string | null; med: Medida; abre: (d: string, m: Medida) => void; fecha: () => void; nome: string; agora: Date }) {
  const l = useMemo(() => todosDias(dias, tend), [dias, tend]), ult = useRef(dia); if (dia) ult.current = dia;
  const x = l.find((q) => q.d === ult.current) ?? l[0], k = l.indexOf(x), roda = useRef<any>(null), [w, setW] = useState(0);
  useEffect(() => { roda.current?.scrollTo({ x: Math.max(0, k * 58 - w / 2 + 42), animated: true }); }, [k, w, dia]);
  return (
    <Folha cresce titulo={nome} aberta={!!dia} fecha={fecha}>
      <ScrollView ref={roda} horizontal showsHorizontalScrollIndicator={false} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 6 }}>
        {l.map((q) => { const on = q === x, c = on ? '#1B2338' : C.tinta; return <Pressable key={q.d} onPress={() => abre(q.d, med)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${SEM[diaSem(q.d)]}, ${dma(q.d)}`} style={{ width: 52, paddingVertical: 8, borderRadius: 16, alignItems: 'center', gap: 2, backgroundColor: on ? C.ouro : 'rgba(255,255,255,.09)' }}><Txt t={13} f="m" c={on ? '#1B2338' : C.fraca}>{SEM[diaSem(q.d)]}</Txt><Txt t={19} f="b" c={c}>{q.d.slice(8)}</Txt>{q.prev ? <Tempo tipo={tipo(q.prev.c)} t={26} /> : <View style={{ width: 22, height: 10, borderRadius: 5, marginVertical: 8, backgroundColor: corMm(q.mm) }} />}</Pressable>; })}
      </ScrollView>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ opacity: k ? 1 : 0.3 }}><Redondo n="volta" rotulo="Dia anterior" aoTocar={() => k && abre(l[k - 1].d, med)} /></View>
        <View style={{ flex: 1, alignItems: 'center' }}><Txt t={21} f="b" centro>{k ? `${NOMES[diaSem(x.d)]}, ${dma(x.d)}` : `Hoje, ${dma(x.d)}`}</Txt><Txt t={14} f="s" c={C.ouro}>{x.prev ? 'Previsão do dia' : 'Tendência'}</Txt></View>
        <View style={{ opacity: k < l.length - 1 ? 1 : 0.3 }}><Redondo n="seta" rotulo="Próximo dia" aoTocar={() => k < l.length - 1 && abre(l[k + 1].d, med)} /></View>
      </View>
      {x.prev ? <Previsto v={v} d={x.prev} med={med} abre={abre} agora={k ? undefined : agora} /> : tend && <Tende l={l} k={k} tend={tend} abre={(d) => abre(d, med)} />}
    </Folha>
  );
}
const Numero = ({ n, t, c = C.tinta }: { n: string; t: string; c?: string }) => <View accessible style={{ flexBasis: '30%', flexGrow: 1, backgroundColor: 'rgba(255,255,255,.08)', borderRadius: 16, paddingVertical: 12, paddingHorizontal: 8, alignItems: 'center', gap: 2 }}><Txt t={21} f="b" c={c} centro>{n}</Txt><Txt t={13} c={C.fraca} centro>{t}</Txt></View>;
/** Dia de tendência: o que dá para dizer com honestidade, comparado com os vizinhos. */
function Tende({ l, k, tend, abre }: { l: DiaChuva[]; k: number; tend: Tendencia; abre: (d: string) => void }) {
  const x = l[k], a = Math.max(0, Math.min(l.length - 7, k - 3)), viz = l.slice(a, a + 7), m = tend.mes.find((q) => x.d.startsWith(q.m)), seco = 100 - x.p;
  return <>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}><View style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: corMm(x.mm), alignItems: 'center', justifyContent: 'center' }}><Ico n="gota" t={36} c={corMm(x.mm) === '#E8C874' ? '#1B2338' : '#FFFFFF'} /></View><View style={{ flex: 1 }}><Txt t={36} f="b">{num(x.mm, 1)} mm</Txt><Txt t={16} c={C.fraca}>estimados para o dia, com {x.p}% de chance de chuva</Txt></View></View>
    <Vidro titulo="Este dia e os vizinhos" icone="gota"><View style={{ flexDirection: 'row', gap: 14, marginBottom: 6 }}><Txt t={14} f="b">Branco: milímetros</Txt><Txt t={14} f="s" c={C.agua}>Azul: chance de chuva</Txt></View><Barras alt={270} rotulo="Dia" sel={k - a} aoTocar={(i) => abre(viz[i].d)} l={viz.map((q) => ({ r: SEM[diaSem(q.d)], sub: dma(q.d), v: q.mm, topo: num(q.mm, 1), meio: q.p + '%' }))} /></Vidro>
    <Vidro titulo="Quanto pode chover" icone="gota"><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Numero n={`${num(x.mm, 1)} mm`} t="média do dia" /><Numero n={`${num(x.max ?? 0)} mm`} t="se vier forte" c={C.agua} /><Numero n={`${seco}%`} t="chance de ficar seco" /></View><Txt t={14} c={C.fraca} style={{ marginTop: 10 }}>"Se vier forte" é o cenário chuvoso: só 1 em cada 10 contas passa desse valor.</Txt></Vidro>
    {m && <Vidro titulo={`O clima de ${nomeMes(m.m).toLowerCase()}`} icone="termo"><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Numero n={`${m.max}°`} t="máxima média" c="#FFB13D" /><Numero n={`${m.min}°`} t="mínima média" c={C.agua} /><Numero n={String(m.dias)} t="dias com chuva" /></View><Txt t={14} c={C.fraca} style={{ marginTop: 10 }}>De {dma(m.de)} a {dma(m.ate)}: perto de {num(m.media)} mm, com faixa provável de {num(m.p10)} a {num(m.p90)} mm.</Txt></Vidro>}
    <Vidro titulo="Isto é tendência" icone="info"><Txt t={15} c={C.fraca}>É a média de 51 contas do modelo europeu. Mostra se a época vem mais seca ou mais chuvosa, não o dia exato da chuva. Hora a hora, vento e umidade aparecem quando o dia entrar nos próximos 15.{tend.de ? ` Lida no ponto mais próximo: ${tend.de}.` : ''}</Txt></Vidro>
  </>;
}
function Previsto({ v, d, med, abre, agora }: { v: Previsao; d: Dia; med: Medida; abre: (d: string, m: Medida) => void; agora?: Date }) {
  const k0 = v.d.findIndex((x) => x.d === d.d) * 24, m = M[med];
  const f = (a: number[]) => a.slice(k0, k0 + 24), h = v.h, s = { temp: f(h.t), chuva: f(h.p), vento: f(h.v), uv: f(h.uv), umidade: f(h.u), pressao: f(h.pr) }[med];
  const lim: [number, number] = med === 'temp' ? [Math.floor(Math.min(...s) / 5) * 5, Math.ceil(Math.max(...s) / 5) * 5 + 1] : med === 'pressao' ? [Math.min(...s) - 2, Math.max(...s) + 2] : med === 'vento' ? [0, Math.max(20, ...s)] : med === 'uv' ? [0, 14] : [0, 100];
  const jan = janelas(h, k0, k0 + 24);
  const resumo = { temp: `Mínima de ${d.n} °C e máxima de ${d.x} °C, com sensação de até ${d.s} °C.`, chuva: `${mmTxt(d.mm)} no dia, com ${d.p}% de chance.`, vento: `Até ${d.v} km/h, vindo de ${vento(d.vd)}. Rajadas de até ${d.r} km/h.`, uv: `Índice máximo ${d.uv}: ${nivelUv(d.uv).toLowerCase()}.`, umidade: `Entre ${d.ur[0]}% e ${d.ur[1]}% ao longo do dia.`, pressao: `Entre ${Math.min(...s)} e ${Math.max(...s)} hPa.` }[med];
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><Tempo tipo={tipo(d.c)} t={78} /><View style={{ flex: 1 }}><Txt t={30} f="b">{d.x}° <Txt t={30} f="n" c={C.leve}>{d.n}°</Txt></Txt><Txt t={17} f="m">{frase[tipo(d.c)]}, {mmTxt(d.mm)}</Txt><Txt t={14} c={C.fraca}>Sol das {d.ns} às {d.ps}</Txt></View></View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{(Object.keys(M) as Medida[]).map((x) => <Pilula key={x} on={x === med} aoTocar={() => abre(d.d, x)}>{M[x].n}</Pilula>)}</View>
      <Vidro><Txt t={17} f="s" style={{ marginBottom: 8 }}>{resumo}</Txt><Curva v={s} min={lim[0]} max={lim[1]} cores={m.cores} un={m.un} rotulo={m.n} agora={agora?.getHours()} /></Vidro>
      {med === 'chuva' && <Vidro titulo="Chuva por horário" icone="gota"><View style={{ flexDirection: 'row', gap: 14, marginBottom: 6 }}><Txt t={14} f="b">Branco: milímetros</Txt><Txt t={14} f="s" c={C.agua}>Azul: chance de chuva</Txt></View><Barras alt={230} rotulo="Das" l={Array.from({ length: 8 }, (_, q) => { const a = k0 + q * 3, mm = h.mm.slice(a, a + 3).reduce((s, y) => s + y, 0); return { r: HH(q * 3), sub: 'a ' + HH(q * 3 + 3), v: mm, topo: num(mm, 1), meio: Math.max(...h.p.slice(a, a + 3)) + '%' }; })} /></Vidro>}
      <Vidro titulo="Partes do dia"><View style={{ flexDirection: 'row' }}>{['Madrugada', 'Manhã', 'Tarde', 'Noite'].map((n, k) => { const [c, p, mm, t] = d.pt[k]; return <View key={n} style={{ flex: 1, alignItems: 'center', gap: 2 }}><Txt t={13} f="m" c={C.fraca}>{n}</Txt><Tempo tipo={tipo(c)} dia={k === 1 || k === 2} t={42} /><Txt t={18} f="b">{t}°</Txt><Txt t={13} f="s" c={C.agua}>{p}%</Txt><Txt t={13} c={C.fraca}>{mmTxt(mm)}</Txt></View>; })}</View></Vidro>
      {d.vt && <Vidro titulo="Os modelos concordam?"><Txt t={17} f="s">{d.vt[0]} de {d.vt[1]} modelos preveem chuva de 1 mm ou mais.</Txt><View style={{ flexDirection: 'row', gap: 5, marginVertical: 10 }}>{Array.from({ length: d.vt[1] }, (_, k) => <View key={k} style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: k < d.vt![0] ? '#3FA9F5' : 'rgba(255,255,255,.2)' }} />)}</View><Txt t={14} c={C.fraca}>As contas vão de {mmTxt(Math.min(d.mm, d.vt[2]))} a {mmTxt(Math.max(d.mm, d.vt[3]))}. Quanto mais eles concordam, mais firme é a previsão.</Txt></Vidro>}
      <Vidro titulo="Pulverização"><Txt t={16}>{jan.length ? `Boas janelas: ${jan.map(([a, b]) => `${String(a - k0).padStart(2, '0')}h às ${String(b - k0).padStart(2, '0')}h`).join(', ')}.` : 'Sem janela boa de 2 horas ou mais neste dia.'}</Txt></Vidro>
      <Vidro titulo={`Sobre ${m.n.toLowerCase()}`}><Txt t={15} c={C.fraca}>{m.sobre}</Txt></Vidro>
    </>
  );
}
