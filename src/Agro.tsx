import { View } from 'react-native';
import type { DadosAgro } from './dados';
import { Folha } from './Folha';
import { ESTADOS } from './cidades';
import { C } from './tema';
import { dma, num, quando } from './tempo';
import { Fonte, Txt, Vidro } from './ui';

const real = (v: number) => 'R$ ' + num(v, 2);
const Var = ({ v }: { v: number | null }) => v == null ? null : <Txt t={14} f="s" c={v > 0 ? C.alta : v < 0 ? C.baixa : C.leve}>{v > 0 ? '▲ ' : v < 0 ? '▼ ' : ''}{v ? num(Math.abs(v), 2) + '%' : 'estável'}</Txt>;
const Linha = ({ a, b, c, d }: { a: string; b: string; c: string; d: number | null }) => <View accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderTopWidth: 1, borderColor: C.linha }}><View style={{ flex: 1 }}><Txt t={16} f="m">{a}</Txt><Txt t={13} c={C.leve}>{b}</Txt></View><View style={{ alignItems: 'flex-end' }}><Txt t={18} f="b">{c}</Txt><Var v={d} /></View></View>;
export function Agro({ ag, aberta, fecha }: { ag: DadosAgro; aberta: boolean; fecha: () => void }) {
  const soja = ag.oeste.itens[0] as [string, string, number, number];
  const p = ag.plantio, o = ag.oeste, b = ag.bolsas, d = ag.dolar as typeof ag.dolar & { hora?: string };
  return (
    <Folha titulo="Safra e preços" aberta={aberta} fecha={fecha}>
      <View style={{ backgroundColor: C.ouro, borderRadius: 22, padding: 18 }}><Txt t={15} f="s" c="#4A3500">Soja disponível no Oeste da Bahia</Txt><Txt t={46} f="b" c="#1B2338">{real(soja[2])}</Txt><Txt t={15} c="#3A2B00">por saca de 60 kg, referência de {dma(o.data)}</Txt>{!!ag.em && <Txt t={13} c="#3A2B00" style={{ marginTop: 6 }}>Fontes conferidas em {quando(ag.em)}.</Txt>}</View>
      <Vidro titulo="Quanto já foi plantado" icone="safra">
        {p.culturas.map((c) => (
          <View key={c.n} style={{ marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: 6 }}><Txt t={19} f="b" style={{ flex: 1 }}>{c.n}</Txt><Txt t={14} c={C.fraca}>Brasil: {num(c.br, 1)}%</Txt></View>
            {(['BA', 'MA', 'TO', 'PI'] as const).map((u) => { const v = (c.uf as Record<string, (number | null)[] | null>)[u], h = v?.[0], ant = v?.[1]; return (
              <View key={u} accessible accessibilityLabel={`${ESTADOS[u]}: ${h != null ? h + '% plantado' : 'sem número divulgado'}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 }}>
                <Txt t={15} f="m" style={{ width: 82 }}>{ESTADOS[u]}</Txt>
                {h != null ? <><View style={{ flex: 1, height: 16, borderRadius: 8, backgroundColor: 'rgba(255,255,255,.14)' }}><View style={{ width: `${h}%`, height: 16, borderRadius: 8, backgroundColor: '#67C46F' }} />{ant != null && <View style={{ position: 'absolute', left: `${ant}%`, top: -4, width: 3, height: 24, borderRadius: 2, backgroundColor: C.ouro }} />}</View><Txt t={17} f="b" style={{ width: 50, textAlign: 'right' }}>{h}%</Txt></> : <Txt t={14} c={C.leve}>sem número divulgado</Txt>}
              </View>); })}
          </View>))}
        <Txt t={13} c={C.leve} style={{ marginBottom: 4 }}>O risco amarelo marca o ano passado na mesma época. Onde ele não aparece, a fonte não trouxe a comparação.</Txt>
        <Fonte antes={`Dados até ${dma(p.data)}.`} nome={p.fonte} url={p.url} />
      </Vidro>
      <Vidro titulo="Preços no Oeste da Bahia" icone="dinheiro">{o.itens.map((x) => { const [n, u, v, q] = x as [string, string, number, number]; return <Linha key={n} a={n} b={'por ' + u} c={real(v)} d={q} />; })}<View style={{ height: 8 }} /><Fonte antes={`Referência de ${dma(o.data)}.`} nome={o.fonte} url={o.url} /></Vidro>
      <Vidro titulo="Agro nas bolsas" icone="dinheiro"><Txt t={14} c={C.fraca} style={{ marginBottom: 6 }}>{b.aviso}</Txt>{b.itens.map((x) => { const [n, bo, ve, mo, un, v, q, dt] = x as [string, string, string, string, string, number, number | null, string]; return <Linha key={n + bo + ve} a={`${n}, ${bo}`} b={`${ve}, por ${un}, em ${dma(dt)}`} c={`${mo} ${num(v, 2)}`} d={q} />; })}<View style={{ height: 8 }} /><Fonte nome={b.fonte} url={b.url} /></Vidro>
      <Vidro titulo="Dólar" icone="dinheiro"><Txt t={38} f="b">R$ {num(d.v, 4)}</Txt><Var v={d.var} /><Txt t={14} c={C.fraca}>Comercial, {d.hora ? `às ${d.hora} de` : 'fechamento de'} {dma(d.data)}. PTAX do Banco Central: R$ {num(d.ptax, 4)}, de {dma(d.ptaxData)}.</Txt><Fonte nome={d.fonte} url={d.url} /></Vidro>
    </Folha>
  );
}
