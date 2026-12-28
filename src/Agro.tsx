import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Estado, Passa, Quatro } from './Avanco';
import type { Campo } from './campo';
import type { DadosAgro } from './dados';
import fixo from './dados/plantio.json';
import { Folha } from './Folha';
import { SETE } from './plantio';
import { C } from './tema';
import { dma, num, quando } from './tempo';
import { Fonte, Ico, Pilula, Txt, Vidro } from './ui';

const real = (v: number) => 'R$ ' + num(v, 2);
/** A referência mais nova entre a leitura de hora em hora e a guardada. */
export const oesteDe = (ag: DadosAgro, ca: Campo) => (ca.oeste && ca.oeste.data >= ag.oeste.data ? ca.oeste : ag.oeste) as { data: string; fonte: string; url: string; itens: [string, string, number, number | null][] };
const Var = ({ v }: { v: number | null }) => v == null ? null : <Txt t={14} f="s" c={v > 0 ? C.alta : v < 0 ? C.baixa : C.leve}>{v > 0 ? '▲ ' : v < 0 ? '▼ ' : ''}{v ? num(Math.abs(v), 2) + '%' : 'estável'}</Txt>;
const Linha = ({ a, b, c, d }: { a: string; b: string; c: string; d: number | null }) => <View accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderTopWidth: 1, borderColor: C.linha }}><View style={{ flex: 1 }}><Txt t={16} f="m">{a}</Txt><Txt t={13} c={C.leve}>{b}</Txt></View><View style={{ alignItems: 'flex-end' }}><Txt t={18} f="b">{c}</Txt><Var v={d} /></View></View>;
/** Uma cultura: avanço no Brasil e nos estados, área e quem comanda. */
function Cultura({ q, ca }: { q: (typeof SETE)[number]; ca: Campo }) {
  const l = ca.conab.culturas.filter((x) => q.c.test(x.n)), a = fixo.area;
  return (
    <View>
      <Txt t={26} f="b">{q.n}</Txt>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 6, marginBottom: 14 }}>{([['Brasil', a.br[q.k]], ['Oeste da Bahia', a.oe[q.k]]] as [string, number][]).map(([t, v]) => <View key={t} style={{ flex: 1, backgroundColor: 'rgba(255,255,255,.08)', borderRadius: 14, padding: 10 }}><Txt t={13} c={C.fraca}>{t}</Txt><Txt t={19} f="b">{v >= 1e6 ? num(v / 1e6, 2) + ' mi' : num(v)}</Txt><Txt t={12.5} c={C.leve}>hectares em {a.ano}, IBGE</Txt></View>)}</View>
      {l.map((c) => { const ufs = Object.entries(c.uf).sort((x, y) => +(y[0] === 'BA') - +(x[0] === 'BA') || y[1][0] - x[1][0]); return (
        <View key={c.n} style={{ marginBottom: 6 }}>
          {c.br ? <><Txt t={16} f="s" style={{ marginBottom: 8 }}>{c.n}{/ª$/.test(c.n) ? ' safra' : ''}, plantado no Brasil</Txt><Quatro v={c.br} nome={`${c.n} no Brasil`} /></>
            : c.colhe?.br && <><Txt t={16} f="s" style={{ marginBottom: 8 }}>Colheita {c.safra} no Brasil</Txt><Quatro v={c.colhe.br} nome={`Colheita de ${c.n}`} /><Txt t={14} c={C.fraca} style={{ marginTop: 10 }}>O plantio de trigo volta no outono. Agora a Conab mede a colheita.</Txt></>}
          {ufs.length > 0 && <View style={{ marginTop: 12 }}>{ufs.map(([u, v]) => <Estado key={u} uf={u} v={v} />)}</View>}
        </View>); })}
      {!l.length && <Txt t={15} c={C.fraca}>A Conab não divulga nesta época o avanço semanal do {q.n.toLowerCase()}. Por isso não mostro percentual: aqui só entra número com fonte.</Txt>}
      {l.some((c) => c.br) && <Txt t={13} c={C.leve} style={{ marginTop: 8 }}>Risco amarelo: ano passado na mesma semana. Risco branco: média de 5 anos.</Txt>}
    </View>
  );
}
type Preco = { n: string; onde: string; v: string; un: string; q: number | null; ref: string };
export function Agro({ ag, ca, aberta, fecha }: { ag: DadosAgro; ca: Campo; aberta: boolean; fecha: () => void }) {
  const [kp, setKp] = useState(0), [kc, setKc] = useState(0), o = oesteDe(ag, ca), b = ag.bolsas, d = ag.dolar as typeof ag.dolar & { hora?: string };
  const bol = b.itens as unknown as [string, string, string, string, string, number, number | null, string][], pr: Preco[] = [
    ...o.itens.map(([n, u, v, q]): Preco => ({ n, onde: 'Oeste da Bahia', v: real(v), un: 'por ' + u, q, ref: `Aiba, referência de ${dma(o.data)}` })),
    ...bol.map(([n, bo, ve, mo, un, v, q, dt]): Preco => ({ n, onde: `Bolsa: ${bo}`, v: `${mo} ${num(v, 2)}`, un: `por ${un}, vence em ${ve}`, q, ref: `Leitura de ${dma(dt)}` })),
    { n: 'Dólar comercial', onde: 'Brasil', v: 'R$ ' + num(d.v, 4), un: 'por 1 dólar', q: d.var, ref: d.hora ? `Às ${d.hora} de ${dma(d.data)}` : `Fechamento de ${dma(d.data)}` }], x = pr[Math.min(kp, pr.length - 1)], T = '#1B2338';
  return (
    <Folha titulo="Safra e preços" aberta={aberta} fecha={fecha}>
      <View style={{ backgroundColor: C.ouro, borderRadius: 22, padding: 18 }}>
        <Passa n={pr.length} k={kp} muda={setKp} ms={7000} ativo={aberta} rotulo="Preços passando" cor={T} min={170}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ico n="mapa" t={16} c="#4A3500" /><Txt t={14} f="s" c="#4A3500">{x.onde}</Txt></View>
          <Txt t={20} f="b" c={T} style={{ marginTop: 4 }}>{x.n}</Txt><Txt t={x.v.length > 12 ? 36 : 44} f="b" c={T} numberOfLines={1} adjustsFontSizeToFit>{x.v}</Txt>
          <Txt t={15} c="#3A2B00">{x.un}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>{x.q != null && <View style={{ backgroundColor: T, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 2 }}><Var v={x.q} /></View>}<Txt t={13} c="#3A2B00" style={{ flex: 1 }}>{x.ref}</Txt></View>
        </Passa>
        <Txt t={13} c="#3A2B00" style={{ marginTop: 8 }}>Preços do Oeste conferidos em {quando(ca.oeste ? ca.em : ag.em)}.</Txt>
      </View>
      <Vidro titulo="Quanto já foi plantado" icone="safra">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, marginBottom: 14 }} contentContainerStyle={{ gap: 7, paddingHorizontal: 16 }}>{SETE.map((q, k) => <Pilula key={q.n} on={k === kc} aoTocar={() => setKc(k)}>{q.n}</Pilula>)}</ScrollView>
        <Passa n={SETE.length} k={kc} muda={setKc} cima rotulo="Culturas"><Cultura q={SETE[kc]} ca={ca} /></Passa>
        <View style={{ height: 12 }} /><Fonte antes={`Conab, semana até ${dma(ca.conab.data)}:`} nome="Progresso de Safra" url={ca.conab.url} />
      </Vidro>
      <Vidro titulo="Preços no Oeste da Bahia" icone="dinheiro">{o.itens.map((x) => { const [n, u, v, q] = x; return <Linha key={n} a={n} b={'por ' + u} c={real(v)} d={q} />; })}<View style={{ height: 8 }} /><Fonte antes={`Referência de ${dma(o.data)}.`} nome={o.fonte} url={o.url} /></Vidro>
      <Vidro titulo="Agro nas bolsas" icone="dinheiro"><Txt t={14} c={C.fraca} style={{ marginBottom: 6 }}>{b.aviso}</Txt>{b.itens.map((x) => { const [n, bo, ve, mo, un, v, q, dt] = x as [string, string, string, string, string, number, number | null, string]; return <Linha key={n + bo + ve} a={`${n}, ${bo}`} b={`${ve}, por ${un}, em ${dma(dt)}`} c={`${mo} ${num(v, 2)}`} d={q} />; })}<View style={{ height: 8 }} /><Fonte nome={b.fonte} url={b.url} /></Vidro>
      <Vidro titulo="Dólar" icone="dinheiro"><Txt t={38} f="b">R$ {num(d.v, 4)}</Txt><Var v={d.var} /><Txt t={14} c={C.fraca}>Comercial, {d.hora ? `às ${d.hora} de` : 'fechamento de'} {dma(d.data)}. PTAX do Banco Central: R$ {num(d.ptax, 4)}, de {dma(d.ptaxData)}.</Txt><Fonte nome={d.fonte} url={d.url} /></Vidro>
    </Folha>
  );
}
