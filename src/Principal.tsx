import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, AppState, Image, Linking, PanResponder, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Agro, oesteDe } from './Agro';
import Ceu from './Ceu';
import { cidade, ESTADOS, focoDe, LEM, type Cidade } from './cidades';
import { ListaCidades, TelaCidades } from './Cidades';
import * as D from './dados';
import { Detalhe, type Medida } from './Detalhe';
import { ArcoSol, Bussola, Lua } from './Graficos';
import MapaChuva from './MapaChuva';
import { Plantio } from './Plantio';
import { Calendario, Periodo } from './Periodo';
import { pontosDo, TelaMapa } from './TelaMapa';
import { C } from './tema';
import agroFixo from './dados/agro.json';
import campoFixo from './dados/campo.json';
import type { Campo } from './campo';
import { agoraDe, agoraEm, avisos, desdeHoje, diaSem, dma, faseLua, frase, indiceHora, iso, janelas, mmTxt, nivelUv, nomeLua, num, pontoDe, quando, SEM, tipo, vento, type Mapa, type Previsao, type Tendencia } from './tempo';
import { alertasDC, avisoChegando, chegando, apitaDC, avisosInmet, avisoVisto, comSatelite, NIVEL_DC, type AlertaDC, repetido, pontoVisto, visto, type Satelite } from './satelite';
import { limiteMapa, limiteTempo } from './aovivo';
import Alarme from './Alarme';
import AvisoFechado from './AvisoFechado';
import { jaDeixou, ondeEstou, TEM_LOCAL } from './local';
import { Depois, Entra, Flutua, Fonte, Ico, Pilula, Tempo, Txt, Vidro, Vivo, type Nome } from './ui';

type Tela = '' | 'mapa' | 'cidades' | 'agro' | 'plantio';
const toque = () => { if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); };
export default function Principal() {
  const i = useSafeAreaInsets(), roda = useRef<any>(null);
  const [minhas, setMinhas] = useState<number[] | null>(null), [sel, setSel] = useState(LEM), [v, setV] = useState<{ id: number; p: Previsao; velho: boolean } | null>(null), [tend, setTend] = useState<{ id: number; t: Tendencia | null } | null>(null), [mapaLido, setMapa] = useState<Mapa | null>(null), [agoras, setAgoras] = useState<Record<string, [number, number, number]>>({}), [erro, setErro] = useState('');
  const [tela, setTela] = useState<Tela>(''), [det, setDet] = useState<{ d: string; m: Medida } | null>(null), [hora, setHora] = useState<'tempo' | 'chuva' | 'vento'>('tempo'), [puxa, setPuxa] = useState(false), [relogio, setAgora] = useState(new Date()), [ag, setAg] = useState<D.DadosAgro>(agroFixo), [ca, setCa] = useState<Campo>(campoFixo as unknown as Campo), [fora, setFora] = useState(false), vez = useRef(0), [sat, setSat] = useState<Satelite | null>(null), [aqui, setAqui] = useState<number | null>(null), lugarDC = aqui ?? sel;

  useEffect(() => { (async () => { const m = await D.minhasCidades([LEM, 2903201, 2928901, 2911105, 2101400, 1721000, 2211209, 5218300]), s = await D.guardado<number>('sel', LEM); if (cidade(s)) setSel(s); setMinhas(m.filter((x) => cidade(x))); })(); }, []);
  // cidades já lidas ficam na memória: trocar de cidade mostra tudo na hora, sem tela de espera
  const mem = useRef(new Map<number, { id: number; p: Previsao; velho: boolean }>()), tends = useRef(new Map<number, Tendencia | null>()), lado = useRef(0);
  useEffect(() => {
    if (!minhas) return; let vivo = true;
    (async () => {
      for (const id of minhas) { const r = mem.current.has(id) ? null : await D.jaTem(cidade(id)!); if (r && !mem.current.has(id)) mem.current.set(id, { id, p: r.v, velho: r.velho }); }
      await new Promise((r) => setTimeout(r, 2500));
      for (const id of minhas) { if (!vivo) return; if (!mem.current.has(id)) await D.previsao(cidade(id)!).then((r) => { mem.current.set(id, { id, p: r.v, velho: r.velho }); }).catch(() => {}); if (!tends.current.has(id)) await D.tendencia(cidade(id)!).then((t) => { tends.current.set(id, t); }).catch(() => {}); await new Promise((r) => setTimeout(r, 400)); }
    })();
    return () => { vivo = false; };
  }, [minhas]);
  const le = useCallback(async (id: number, novo = false, desde = 0) => {
    const c = cidade(id)!, n = ++vez.current; setErro('');
    D.tendencia(c, novo).catch(() => null).then((t) => { tends.current.set(id, t); if (n === vez.current) setTend({ id, t }); });
    try { const r = await D.previsao(c, novo, desde); mem.current.set(id, { id, p: r.v, velho: r.velho }); if (n === vez.current) { setV({ id, p: r.v, velho: r.velho }); setAgora(new Date()); } }
    catch { if (n === vez.current) setErro('Não consegui ler a previsão. Confira a internet e tente de novo.'); }
  }, []);
  useEffect(() => { if (minhas) le(sel); }, [sel, !minhas, le]);
  const brasil = fora || [sel, ...(minhas ?? [])].some((x) => focoDe(cidade(x)!) !== 'MATOPIBA');
  useEffect(() => { if (minhas) { D.mapa(minhas, false, brasil).then((r) => setMapa(r.v)).catch(() => {}); D.contaCidades(minhas); } }, [minhas, brasil]);
  useEffect(() => { D.leAgro().then(setAg); D.leCampo().then(setCa); }, []);
  /** Lê tudo de novo: previsão, tendência, mapa, soja e plantio. Roda no botão. */
  const atualiza = useCallback(async () => { setPuxa(true); await Promise.all([le(sel, true), D.mapa(minhas ?? [], true, brasil).then((r) => setMapa(r.v)).catch(() => {}), D.leAgro(true).then(setAg), D.leCampo(true).then(setCa), D.satelite([sel, lugarDC, ...(minhas ?? [])].map(String)).then(setSat), new Promise((r) => setTimeout(r, 700))]); setPuxa(false); }, [le, sel, minhas, brasil, aqui]);
  /** Tempo real: a cada 30 segundos confere se a fonte já tem dado mais novo que o da tela e, se tiver, troca na hora, sem ninguém tocar. */
  const feito = useRef({ sat: 0, satMapa: 0, agora: 0, agro: Date.now(), versao: Date.now(), toque: 0, ocupado: false });
  const pulsa = async (volta = false) => {
    const f = feito.current; setAgora((a) => (Math.floor(a.getTime() / 6e4) === Math.floor(Date.now() / 6e4) ? a : new Date()));
    if (!minhas || f.ocupado || AppState.currentState !== 'active') return;
    f.ocupado = true;
    try {
      const r = await D.rodada(), t = Date.now(), lt = limiteTempo(t, r), lm = limiteMapa(t, r), id = sel;
      const tempo = v?.id !== id || Date.parse(v.p.em) < lt ? le(id, false, lt) : null;
      const lista = f.agora < lt ? ((f.agora = t), D.agoraDas(minhas).then(setAgoras).catch(() => {})) : null;
      const m = !mapaLido || Date.parse(mapaLido.em) < lm ? D.mapa(minhas, false, brasil, lm).then((x) => setMapa((a) => (a?.em === x.v.em ? a : x.v))).catch(() => {}) : null;
      const s = volta || t - f.agro > 6e5 ? ((f.agro = t), D.leCampo(true).then((x) => setCa((a) => (a.em === x.em ? a : x))), D.leAgro(true).then((x) => setAg((a) => (JSON.stringify(a) === JSON.stringify(x) ? a : x)))) : null;
      // raio e chuva de agora: as cidades da pessoa a cada minuto, o resto do mapa a cada 5
      const largo = volta || t - f.satMapa > 3e5;
      if (volta || t - f.sat > 55e3) { f.sat = t; if (largo) f.satMapa = t; D.satelite([sel, lugarDC, ...minhas, ...(largo && mapaLido ? Object.keys(mapaLido.pts) : [])].map(String)).then(setSat); }
      await Promise.all([tempo, lista, m, s]);
      if (volta || (t - f.versao > 6e5 && t - f.toque > 12e4 && !tela && !det)) { f.versao = t; await D.trocaVersao(); }
    } finally { f.ocupado = false; }
  };
  const pulso = useRef(pulsa); pulso.current = pulsa;
  const cada = useRef(atualiza); cada.current = atualiza;
  useEffect(() => {
    // dentro do Claude não há internet: a prévia só relê a fotografia, de hora em hora
    if (D.PREVIA) { const a = setInterval(() => cada.current(), 36e5), b = setInterval(() => setAgora(new Date()), 6e4); return () => { clearInterval(a); clearInterval(b); }; }
    const t = setInterval(() => pulso.current(), 3e4), s = AppState.addEventListener('change', (e) => { if (e === 'active') pulso.current(true); });
    return () => { clearInterval(t); s.remove(); };
  }, []);
  /** Defesa Civil: vale o lugar da pessoa, se ela deixou, ou a cidade aberta. Cada alerta grave apita uma vez por aparelho. */
  const [vistosDC, setVistosDC] = useState<string[] | null>(null), [testeDC, setTesteDC] = useState(false), [msgLocal, setMsgLocal] = useState('');
  useEffect(() => { if (D.PREVIA) return; (async () => { setVistosDC(await D.guardado<string[]>('vistosDC', [])); const g = await D.guardado<number>('aqui', 0); if (cidade(g)) setAqui(g); if (g && (await jaDeixou())) ondeEstou().then((id) => { setAqui(id); D.guarda('aqui', id); }).catch(() => {}); })(); }, []);
  const alarmeDC = vistosDC ? alertasDC(sat, lugarDC, relogio.getTime()).find((x) => apitaDC(x) && !vistosDC.includes(x.id)) : undefined;
  const viDC = (id: string) => { const l = [...(vistosDC ?? []), id].slice(-60); setVistosDC(l); D.guarda('vistosDC', l); };
  const usaLocal = async () => { toque(); setMsgLocal('Procurando onde você está...'); try { const id = await ondeEstou(); setAqui(id); D.guarda('aqui', id); setMsgLocal(''); escolhe(cidade(id)!); } catch { setMsgLocal('Não consegui a localização. Libere o acesso nos ajustes do navegador e tente de novo.'); } };
  /** Ao abrir e ao trocar de cidade, lê o satélite na hora, sem esperar a próxima volta. */
  useEffect(() => { if (!minhas) return; feito.current.sat = Date.now(); D.satelite([sel, lugarDC, ...minhas].map(String)).then(setSat); }, [sel, minhas, lugarDC]);
  /** O mapa, a lista de cidades e a tela principal mostram sempre o mesmo número. */
  const mapa = useMemo(() => {
    if (!mapaLido) return null;
    const pts = { ...mapaLido.pts };
    for (const [k, a] of Object.entries(agoras)) if (pts[k]) pts[k] = { ...pts[k], a };
    const agr = Date.now(), dh = mapaLido.dias.indexOf(iso(agoraEm(-10800))), mn0 = dh < 0 ? 0 : Date.parse(mapaLido.dias[dh] + 'T00:00:00-03:00');
    if (sat) for (const k of Object.keys(sat.c)) if (pts[k]) pts[k] = pontoVisto(pts[k], sat, k, dh, mn0, agr);
    if (v && v.p.d[0]?.d === mapaLido.dias[0] && v.p.d.length >= mapaLido.dias.length) { const x = visto(sat, v.id, agr); pts[v.id] = { ...pontoDe(comSatelite(v.p, sat, v.id, agr)), vivo: x?.c || undefined }; }
    return { ...mapaLido, pts };
  }, [mapaLido, agoras, v, sat, relogio]);

  const escolhe = useCallback((c: Cidade) => { toque(); lado.current = 0; setSel(c.id); D.guardaFirme('sel', c.id); setMinhas((m) => { if (!m || m.includes(c.id)) return m; const n = [...m, c.id]; D.guardaFirme('minhas', n); return n; }); setTela(''); roda.current?.scrollTo({ y: 0, animated: true }); }, []);
  const muda = useCallback((c: Cidade) => { toque(); setMinhas((m) => { const n = m!.includes(c.id) ? m!.filter((x) => x !== c.id) : [...m!, c.id]; D.guardaFirme('minhas', n); return n; }); }, []);
  const passa = useRef((_: number) => {}); passa.current = (d) => { const l = minhas ?? []; if (l.length < 2 && l.includes(sel)) return; const k = l.indexOf(sel), n = l[(k + d + l.length) % l.length]; if (n) { toque(); lado.current = d; setSel(n); D.guarda('sel', n); } };
  // o topo acompanha o dedo enquanto a pessoa arrasta
  const dx = useRef(new Animated.Value(0)).current, solta = () => Animated.spring(dx, { toValue: 0, useNativeDriver: false }).start();
  const pan = useRef(PanResponder.create({ onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 18 && Math.abs(g.dx) > Math.abs(g.dy) * 1.8, onPanResponderMove: (_, g) => dx.setValue(g.dx * 0.5), onPanResponderTerminate: () => solta(), onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) > 45) { dx.setValue(0); passa.current(g.dx < 0 ? 1 : -1); } else solta(); } })).current;

  const c = cidade(sel)!, vis = v?.id === sel ? v : mem.current.get(sel) ?? null, olho = visto(sat, sel, relogio.getTime()), avOlho = avisoVisto(olho), p = useMemo(() => (vis ? comSatelite(vis.p, sat, sel, relogio.getTime()) : null), [vis, sat, sel, relogio]), tendSel = tend?.id === sel ? tend.t : tends.current.get(sel) ?? null, temTend = tend?.id === sel || tends.current.has(sel), vem = avisoChegando(chegando(sat, sel, relogio.getTime()), relogio.getTime(), p?.fz), agora = agoraEm(p?.fz, relogio), oeste = oesteDe(ag, ca), soja = oeste.itens[0], plantioBA = ca.conab.culturas.find((x) => x.n === 'Soja')?.uf.BA?.[0] ?? (ag.plantio.culturas[0].uf.BA![0] as number), hoje = iso(agora);
  const dias = useMemo(() => (p ? desdeHoje(p.d, (d) => d.d, hoje) : []), [p, hoje]), a = p ? agoraDe(p, agora) : null, t = a ? tipo(a.c) : 'parcial', dia = a ? !!a.d : agora.getHours() > 5 && agora.getHours() < 18;
  const k0 = p ? Math.max(0, Math.min(p.h.t.length - 25, indiceHora(p.h, agora))) : 0, horas = p ? Array.from({ length: 25 }, (_, k) => k0 + k) : [], hj = dias[0], oficiais = avisosInmet(sat, sel, relogio.getTime(), p?.fz), av = p ? avisos(dias).filter((x) => !(avOlho && x.titulo === 'Risco de temporal') && !repetido(x.titulo, oficiais)) : [];
  const mn = Math.min(...dias.map((d) => d.n)), mx = Math.max(...dias.map((d) => d.x)), pontos = useMemo(() => pontosDo(minhas ?? []), [minhas]), diaMapa = mapa ? Math.max(0, mapa.dias.indexOf(hoje)) : 0;
  const abre = (m: Medida, d = hj?.d) => { toque(); setDet({ d, m }); }, jan = p ? janelas(p.h, k0, Math.min(k0 + 24, p.h.t.length)) : [], hh = (k: number) => String(k % 24).padStart(2, '0') + 'h', lua = faseLua(agora), prox = dias.find((d) => d.mm >= 1);
  const aoVivo = !D.PREVIA && !!p && !vis?.velho && relogio.getTime() - Date.parse(p.em) < 20 * 6e4;
  const larg = { flexBasis: '47%', flexGrow: 1, minHeight: 168 } as const;
  return (
    <View style={{ flex: 1, backgroundColor: '#0B2C5E' }} onTouchStart={() => { feito.current.toque = Date.now(); }}>
      <Ceu tipo={t} dia={dia} raios={olho?.raios ?? 0} />
      <ScrollView ref={roda} showsVerticalScrollIndicator={false} refreshControl={Platform.OS === 'web' ? undefined : <RefreshControl refreshing={puxa} tintColor="#FFFFFF" onRefresh={() => { toque(); atualiza(); }} />}
        contentContainerStyle={{ width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 14, paddingTop: i.top + 8, paddingBottom: i.bottom + 108, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Image source={require('../assets/marca.png')} accessibilityLabel="GRN Sky" resizeMode="contain" style={{ width: 132, height: 81 }} />
          <Image source={require('../assets/grupo.png')} accessibilityLabel="Grupo Robinson Nunes" resizeMode="contain" style={{ width: 142, height: 47 }} />
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>{aoVivo && !puxa && <Vivo />}<Txt t={14} f="m" c={C.fraca} style={{ flexShrink: 1 }}>{puxa ? 'Buscando informações novas...' : !p ? '' : aoVivo ? `Ao vivo, atualizado às ${quando(p.em).slice(-5)}` : `Atualizado em ${quando(p.em)}`}</Txt></View>
          <Pressable onPress={() => { toque(); if (!puxa) atualiza(); }} accessibilityRole="button" accessibilityLabel="Atualizar todas as previsões" accessibilityState={{ busy: puxa }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 7, height: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: C.ouro, opacity: pressed || puxa ? 0.7 : 1 })}>{puxa ? <ActivityIndicator size="small" color="#1B2338" /> : <Ico n="atualiza" t={19} c="#1B2338" />}<Txt t={15} f="b" c="#1B2338">Atualizar</Txt></Pressable>
        </View>

        <Animated.View {...pan.panHandlers} style={{ alignItems: 'center', minHeight: 292, transform: [{ translateX: dx }] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%' }}>
            <Pressable onPress={() => passa.current(-1)} accessibilityRole="button" accessibilityLabel="Cidade anterior" style={st.passa}><Ico n="volta" c={C.fraca} /></Pressable>
            <Entra key={sel} de={lado.current} style={{ flex: 1 }}><Txt t={c.nome.length > 19 ? 25 : 31} f="b" centro accessibilityRole="header" numberOfLines={2} style={st.sombra}>{c.nome}</Txt><Txt t={15} f="m" centro c={C.fraca} style={st.sombra}>{ESTADOS[c.uf]}</Txt></Entra>
            <Pressable onPress={() => passa.current(1)} accessibilityRole="button" accessibilityLabel="Próxima cidade" style={st.passa}><Ico n="seta" c={C.fraca} /></Pressable>
          </View>
          {a && hj ? <Entra key={sel} de={lado.current} style={{ alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}><Flutua><Tempo tipo={t} dia={dia} t={148} /></Flutua><Txt t={112} f="fina" style={[st.sombra, { lineHeight: 128 }]}>{a.t}°</Txt></View>
            <Txt t={21} f="s" centro style={st.sombra}>{frase[t]}, sensação de {a.s}°</Txt>
            <Txt t={17} f="m" centro style={st.sombra}>Máx. {hj.x}°  Mín. {hj.n}°</Txt>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>{([['gota', `Chuva ${hj.p}%`], ['vento', `${a.v} km/h`], ['termo', `${a.u}% umid.`]] as [Nome, string][]).map(([n, x]) => <View key={x} style={st.selo}><Ico n={n} t={16} c={C.ouro} /><Txt t={14} f="s">{x}</Txt></View>)}</View>
          </Entra> : erro ? <View style={{ gap: 14, alignItems: 'center', paddingTop: 50, paddingHorizontal: 20 }}><Txt t={17} centro>{erro}</Txt><Pilula on aoTocar={() => le(sel, true)}>Tentar de novo</Pilula></View> : <ActivityIndicator color="#FFFFFF" size="large" style={{ marginTop: 90 }} accessibilityLabel="Carregando a previsão" />}
          {minhas && minhas.length > 1 && minhas.length < 16 && <View style={{ flexDirection: 'row', gap: 6, marginTop: 14 }}>{minhas.map((x) => <View key={x} style={{ width: x === sel ? 18 : 7, height: 7, borderRadius: 4, backgroundColor: x === sel ? C.ouro : 'rgba(255,255,255,.45)' }} />)}</View>}
        </Animated.View>

        <Depois>{() => <>{p && a && hj && <>
          {vis?.velho && <Vidro><Txt t={15}>{D.PREVIA ? `Leitura de ${quando(p.em)}. No aplicativo instalado, ela é buscada na hora.` : `Sem conexão. Mostrando a leitura de ${quando(p.em)}.`}</Txt></Vidro>}
          {vem && <Vidro style={{ borderColor: vem.nivel === 2 ? '#FFB13D' : C.linha }} titulo={vem.titulo} icone="aviso"><Txt t={16} style={{ marginBottom: 4 }}>{vem.texto}</Txt><Txt t={13} c={C.leve}>Calculado pelo movimento da chuva no satélite{sat?.vem_em ? `, imagem das ${quando(sat.vem_em).slice(-5)}` : ''}. Chuva que nasce em cima da cidade pode não aparecer aqui.</Txt></Vidro>}
          {avOlho && olho && !(vem && avOlho.titulo === 'Chuva por perto') && <Vidro style={{ borderColor: avOlho.nivel === 2 ? '#FFB13D' : C.linha }} titulo={avOlho.titulo} icone="aviso"><Txt t={16} style={{ marginBottom: 4 }}>{avOlho.texto}</Txt><Txt t={13} c={C.leve}>Visto pelo satélite GOES-19, da NOAA.{olho.raioEm ? ` Raios até ${quando(olho.raioEm).slice(-5)}.` : ''}{olho.chuvaEm ? ` Chuva da imagem das ${quando(olho.chuvaEm).slice(-5)}.` : ''}</Txt></Vidro>}
          {[...new Set([lugarDC, sel])].flatMap((id) => alertasDC(sat, id, relogio.getTime()).map((x): [AlertaDC, number] => [x, id])).filter(([x], k, l) => l.findIndex((q) => q[0].id === x.id) === k).map(([x, id]) => <Vidro key={x.id} style={{ borderColor: '#FF6B5E', backgroundColor: 'rgba(120,16,16,.72)' }} titulo={`Defesa Civil: ${NIVEL_DC[x.s] ?? 'alerta'}`} icone="aviso"><Txt t={18} f="s">{x.e}, {cidade(id)!.nome}</Txt>{!!(x.h || x.d) && <Txt t={16} style={{ marginTop: 4 }}>{x.h || x.d}</Txt>}<Txt t={13} c={C.fraca} style={{ marginTop: 6 }}>{x.q}. Vale até {quando(x.f)}. Emergência: 199.</Txt></Vidro>)}
          {oficiais.length > 0 && <Vidro style={{ borderColor: oficiais[0].nivel === 2 ? '#FFB13D' : C.linha }} titulo={oficiais.length > 1 ? 'Alertas do Inmet' : 'Alerta do Inmet'} icone="aviso">{oficiais.map((x) => <View key={x.titulo} style={{ marginBottom: 8 }}><Txt t={16} f="m">{x.titulo}</Txt><Txt t={15}>{x.texto}</Txt></View>)}<Txt t={13} c={C.leve} accessibilityRole="link" onPress={() => Linking.openURL('https://alertas2.inmet.gov.br/')}>Aviso oficial do Instituto Nacional de Meteorologia. <Txt t={13} c={C.leve} style={{ textDecorationLine: 'underline' }}>Ver no site</Txt></Txt></Vidro>}
          {av.length > 0 && <Vidro style={{ borderColor: av[0].nivel === 2 ? '#FFB13D' : C.linha }} titulo={av.length > 1 ? `${av[0].titulo} e mais ${av.length - 1}` : av[0].titulo} icone="aviso">{av.map((x) => <Txt key={x.titulo} t={16} style={{ marginBottom: 4 }}>{x.texto}</Txt>)}<Txt t={13} c={C.leve} accessibilityRole="link" onPress={() => Linking.openURL('https://alertas2.inmet.gov.br/')}>Calculado pela previsão. <Txt t={13} c={C.leve} style={{ textDecorationLine: 'underline' }}>Ver alertas oficiais do Inmet</Txt></Txt></Vidro>}

          <Vidro titulo="Hora a hora" icone="relogio" extra={<View style={{ flexDirection: 'row', gap: 4 }}>{([['tempo', 'termo'], ['chuva', 'gota'], ['vento', 'vento']] as const).map(([k, n]) => <Pressable key={k} onPress={() => { toque(); setHora(k); }} hitSlop={{ top: 6, bottom: 6 }} accessibilityRole="button" accessibilityState={{ selected: hora === k }} accessibilityLabel={`Ver ${k} por hora`} style={{ width: 40, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: hora === k ? C.ouro : 'transparent' }}><Ico n={n} t={18} c={hora === k ? '#1B2338' : C.tinta} /></Pressable>)}</View>}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 8 }}>{horas.map((k) => { const d = p.d[Math.floor(k / 24)], h = k % 24, claro = d ? h >= +d.ns.slice(0, 2) + 1 && h <= +d.ps.slice(0, 2) : true, H = p.h; return (
              <View key={k} accessible accessibilityLabel={`${hh(k)}: ${H.t[k]} graus, ${H.p[k]}% de chance, vento ${H.v[k]}`} style={{ width: 60, alignItems: 'center', gap: 5 }}><Txt t={15} f="s" c={k === k0 ? C.ouro : C.fraca}>{k === k0 ? 'Agora' : hh(k)}</Txt>
                {hora === 'tempo' ? <><Tempo tipo={tipo(H.c[k])} dia={claro} t={38} /><Txt t={19} f="b">{H.t[k]}°</Txt></> : hora === 'chuva' ? <><View style={{ height: 38, width: 22, borderRadius: 8, backgroundColor: 'rgba(255,255,255,.13)', justifyContent: 'flex-end', overflow: 'hidden' }}><View style={{ height: `${H.p[k]}%`, backgroundColor: '#3FA9F5' }} /></View><Txt t={18} f="b">{H.p[k]}%</Txt></> : <><View style={{ height: 38, justifyContent: 'center' }}><Ico n="vento" t={26} c="#8FF0D0" /></View><Txt t={18} f="b">{H.v[k]}</Txt></>}
                <Txt t={13} f="m" c={C.agua}>{hora === 'tempo' ? `${H.p[k]}%` : hora === 'chuva' ? mmTxt(H.mm[k]) : 'km/h'}</Txt></View>); })}</ScrollView>
          </Vidro>

          {mapa && <Pressable onPress={() => { toque(); setTela('mapa'); }} accessibilityRole="button" accessibilityLabel="Abrir o mapa 3D da chuva" style={{ height: 380, borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: C.linha, backgroundColor: '#123F7C' }}>
            <View style={{ flex: 1, pointerEvents: 'none' }}><MapaChuva dom={{ style: { flex: 1 }, scrollEnabled: false }} mapa={mapa} pontos={pontos} sel={String(sel)} dia={diaMapa} hoje={diaMapa} camada="chuva" foco={focoDe(c)} vivo={false} parado={tela !== '' || !!det} /></View>
            <View style={{ position: 'absolute', left: 14, right: 14, bottom: 14, minHeight: 50, borderRadius: 25, backgroundColor: C.ouro, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Ico n="toca" c="#1B2338" /><Txt t={17} f="b" c="#1B2338">Ver a chuva nos próximos 15 dias</Txt></View>
          </Pressable>}

          <Vidro titulo={`Próximos ${dias.length} dias`} icone="dias">{dias.map((d, k) => { const w = (x: number) => ((x - mn) / (mx - mn || 1)) * 100; return (
            <Pressable key={d.d} onPress={() => abre(d.mm >= 1 ? 'chuva' : 'temp', d.d)} accessibilityRole="button" accessibilityLabel={`${k ? dma(d.d) : 'Hoje'}: ${frase[tipo(d.c)]}, de ${d.n} a ${d.x} graus, ${d.p}% de chance, ${mmTxt(d.mm)}`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', minHeight: 54, borderTopWidth: k ? 1 : 0, borderColor: C.linha, opacity: pressed ? 0.7 : 1 })}>
              <View style={{ width: 52 }}><Txt t={16} f="s">{k ? SEM[diaSem(d.d)] : 'Hoje'}</Txt><Txt t={13} c={C.leve}>{dma(d.d)}</Txt></View><Tempo tipo={tipo(d.c)} t={36} />
              <View style={{ width: 62, alignItems: 'center' }}><Txt t={15} f="b" c={C.agua}>{d.p}%</Txt><Txt t={13} c={C.fraca}>{mmTxt(d.mm)}</Txt></View>
              <Txt t={17} c={C.fraca} style={{ width: 32, textAlign: 'right' }}>{d.n}°</Txt><View style={{ flex: 1, height: 7, borderRadius: 4, marginHorizontal: 8, backgroundColor: 'rgba(255,255,255,.16)' }}><View style={{ position: 'absolute', left: `${w(d.n)}%`, width: `${w(d.x) - w(d.n)}%`, height: 7, borderRadius: 4, backgroundColor: d.x >= 36 ? '#FF7A3D' : d.x >= 32 ? '#FFB13D' : '#FFDD66' }} /></View><Txt t={17} f="b" style={{ width: 34 }}>{d.x}°</Txt>
            </Pressable>); })}</Vidro>

          <Periodo dias={dias} tend={tendSel} carregando={!temTend} abre={(d) => abre('chuva', d)} nome={c.nome} />
          {tendSel && <Calendario key={sel} dias={dias} tend={tendSel} abre={(d) => abre('chuva', d)} />}

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            <Vidro titulo="Vento" icone="vento" style={larg} aoTocar={() => abre('vento')}><Bussola g={a.vd} v={a.v} /><Txt t={14} c={C.fraca} centro>De {vento(a.vd)}, rajadas de {a.r}</Txt></Vidro>
            <Vidro titulo="Pulverizar" icone="trator" style={larg} aoTocar={() => abre('vento')}><Txt t={jan.length ? 25 : 21} f="b" style={{ marginBottom: 6 }}>{jan.length ? `${hh(jan[0][0])} às ${hh(jan[0][1])}` : 'Sem janela boa'}</Txt><Txt t={14} c={C.fraca}>{jan.length ? 'Próxima janela boa nas 24 horas: vento, calor e umidade no ponto.' : 'Nas próximas 24 horas, vento, calor, umidade ou chuva atrapalham.'}</Txt></Vidro>
            <Vidro titulo="Raios UV" icone="sol" style={larg} aoTocar={() => abre('uv')}><Txt t={34} f="b">{hj.uv}</Txt><Txt t={16} f="s">{nivelUv(hj.uv)}</Txt><View style={{ flexDirection: 'row', height: 7, marginTop: 14, gap: 2 }}>{['#59C36A', '#F5D547', '#F79A2E', '#E8432E', '#A23BD0'].map((x) => <View key={x} style={{ flex: 1, borderRadius: 4, backgroundColor: x }} />)}<View style={{ position: 'absolute', top: -4, left: `${Math.min(94, (hj.uv < 3 ? hj.uv / 3 : hj.uv < 6 ? 1 + (hj.uv - 3) / 3 : hj.uv < 8 ? 2 + (hj.uv - 6) / 2 : hj.uv < 11 ? 3 + (hj.uv - 8) / 3 : 4.5) * 20)}%`, width: 15, height: 15, borderRadius: 8, backgroundColor: '#FFFFFF', borderWidth: 3, borderColor: '#1B2338' }} /></View></Vidro>
            <Vidro titulo="Umidade" icone="gota" style={larg} aoTocar={() => abre('umidade')}><Txt t={34} f="b">{a.u}%</Txt><Txt t={14} c={C.fraca}>Hoje vai de {hj.ur[0]}% a {hj.ur[1]}%. Ponto de orvalho em {a.o}°.</Txt></Vidro>
            <Vidro titulo="Sol" icone="nascer" style={larg}><Txt t={24} f="b">{hj.ns}</Txt><ArcoSol ns={hj.ns} ps={hj.ps} agora={agora} /><Txt t={14} c={C.fraca}>Pôr do sol às {hj.ps}</Txt></Vidro>
            <Vidro titulo="Lua" icone="lua" style={larg}><View style={{ alignItems: 'center' }}><Lua f={lua} /></View><Txt t={15} f="s" centro style={{ marginTop: 6 }}>{nomeLua(lua)}</Txt></Vidro>
            <Vidro titulo="Pressão" icone="medidor" style={larg} aoTocar={() => abre('pressao')}><Txt t={30} f="b">{num(a.pr)}</Txt><Txt t={14} c={C.fraca}>hPa. {(() => { const q = (p.h.pr[Math.min(k0 + 3, p.h.pr.length - 1)] ?? 0) - p.h.pr[k0]; return q <= -2 ? 'Caindo nas próximas 3 horas.' : q >= 2 ? 'Subindo nas próximas 3 horas.' : 'Estável nas próximas 3 horas.'; })()}</Txt></Vidro>
            <Vidro titulo="Vem chuva" icone="gota" style={larg} aoTocar={() => abre('chuva', prox?.d)}><Txt t={27} f="b">{prox ? (prox === hj ? 'Hoje' : prox === dias[1] ? 'Amanhã' : dma(prox.d)) : 'Sem chuva'}</Txt><Txt t={14} c={C.fraca}>{prox ? `${mmTxt(prox.mm)}, com ${prox.p}% de chance.` : 'Nenhum dia com 1 mm ou mais nesta previsão.'}</Txt></Vidro>
          </View>
        </>}

        <Pressable onPress={() => { toque(); setTela('agro'); }} accessibilityRole="button" style={({ pressed }) => ({ backgroundColor: C.ouro, borderRadius: 22, padding: 16, flexDirection: 'row', alignItems: 'center', opacity: pressed ? 0.85 : 1 })}>
          <View style={{ flex: 1.15 }}><Txt t={14} f="s" c="#4A3500">Soja, Oeste da Bahia</Txt><Txt t={27} f="b" c="#1B2338">R$ {num(soja[2], 2)}</Txt><Txt t={13} c="#3A2B00">saca, em {dma(oeste.data)}</Txt></View><View style={{ flex: 1 }}><Txt t={14} f="s" c="#4A3500">Soja plantada, BA</Txt><Txt t={27} f="b" c="#1B2338">{plantioBA}%</Txt><Txt t={13} c="#3A2B00">ver todas as culturas</Txt></View><Ico n="seta" c="#1B2338" />
        </Pressable>

        {!D.PREVIA && <Vidro titulo="Alerta da Defesa Civil" icone="aviso"><Txt t={16}>Com o GRN Sky aberto, um alerta severo ou extremo {aqui ? `em ${cidade(aqui)!.nome}, onde você está,` : `em ${c.nome}`} toma a tela e apita.</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>{TEM_LOCAL && <Pilula on={!aqui} aoTocar={usaLocal}>{aqui ? 'Atualizar minha localização' : 'Usar minha localização'}</Pilula>}<Pilula on={false} aoTocar={() => setTesteDC(true)}>Testar o alerta</Pilula></View>
          {!!msgLocal && <Txt t={14} c={C.fraca} style={{ marginTop: 8 }}>{msgLocal}</Txt>}
          <Txt t={13} c={C.leve} style={{ marginTop: 10 }}>{sat?.dc_em && relogio.getTime() - Date.parse(sat.dc_em) < 18e5 ? `Lista oficial conferida às ${quando(sat.dc_em).slice(-5)}.` : 'Sem leitura recente da lista oficial.'} Sua posição exata fica só no aparelho. Este aviso não substitui o alerta que o governo manda direto ao celular.</Txt>
          <AvisoFechado aqui={aqui ?? 0} sel={sel} /></Vidro>}

        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}><Txt t={24} f="b" style={{ flex: 1 }} accessibilityRole="header">Cidades</Txt><Pilula on aoTocar={() => setTela('cidades')} rotulo="Adicionar cidade"><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ico n="mais" t={18} c="#1B2338" /><Txt t={15} f="s" c="#1B2338">Adicionar cidade</Txt></View></Pilula></View>
        <ListaCidades mapa={mapa} minhas={minhas ?? []} sel={sel} escolhe={escolhe} muda={muda} />

        </>}</Depois>

        <View style={{ borderRadius: 24, overflow: 'hidden', backgroundColor: 'rgba(6,20,48,.72)', borderWidth: 1, borderColor: 'rgba(255,198,41,.45)', padding: 22, alignItems: 'center', gap: 18, marginTop: 8 }}>
          <Image source={require('../assets/grupo.png')} accessibilityLabel="Grupo Robinson Nunes" resizeMode="contain" style={{ width: '88%', height: 92 }} /><View style={{ height: 1.5, width: '70%', backgroundColor: C.ouro, opacity: 0.6 }} /><Image source={require('../assets/construtora.png')} accessibilityLabel="GRN Construtora e Incorporadora" resizeMode="contain" style={{ width: '56%', height: 88 }} />
        </View>
        <View style={{ gap: 5, paddingHorizontal: 4 }}><Fonte antes="Previsão:" nome="Open-Meteo, CC BY 4.0" url="https://open-meteo.com/" />{!D.PREVIA && <><Fonte antes="Alertas:" nome="Defesa Civil (IDAP) e Inmet" url="https://www.gov.br/mdr/pt-br/assuntos/protecao-e-defesa-civil/" /><Fonte antes="Raios e chuva de agora:" nome="satélite GOES-19, NOAA" url="https://www.star.nesdis.noaa.gov/goes/" /><Txt t={13} c={C.leve}>{sat?.raio && relogio.getTime() - Date.parse(sat.raio) < 9e5 ? `Raios conferidos até ${quando(sat.raio).slice(-5)}${sat.chuva ? `, chuva até ${quando(sat.chuva).slice(-5)}` : ''}. ` : 'Sem leitura recente do satélite: valendo só a previsão. '}A chuva é estimada pela nuvem, não medida no chão. Os números de hoje juntam o que já choveu com o que está previsto.</Txt></>}{p && <Txt t={13} c={C.leve}>Lida em {quando(p.em)}. {D.PREVIA ? 'Na prévia, a previsão chega duas vezes por dia. No site, ela se atualiza sozinha.' : 'O tempo de agora se atualiza sozinho a cada 15 minutos, e a previsão e o mapa quando os centros de meteorologia publicam dados novos.'}</Txt>}<Txt t={13} c={C.leve}>Previsão é estimativa: confirme antes de decidir plantio, colheita ou entrega. O aplicativo não tem propaganda e guarda suas cidades só neste aparelho, fora a do aviso com o site fechado, se você ligar.</Txt>{Platform.OS === 'web' && !D.PREVIA && <Txt t={13} c={C.leve}>Este site conta as visitas para o Grupo Robinson Nunes: hora, tempo de uso, tipo de aparelho, cidade aproximada e endereço de internet (IP) com o final escondido. Um número sorteado, guardado neste aparelho, mostra quando ele volta. Esses registros são apagados em 30 dias.</Txt>}</View>
      </ScrollView>

      <LinearGradient colors={['rgba(8,28,64,0)', 'rgba(8,28,64,.92)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: i.bottom + 104, pointerEvents: 'none' }} />
      <View style={{ position: 'absolute', bottom: i.bottom + 12, left: 14, right: 14, maxWidth: 400, marginHorizontal: 'auto', flexDirection: 'row', justifyContent: 'center', backgroundColor: '#0A2048', borderRadius: 32, borderWidth: 1, borderColor: C.linha, padding: 5 }}>
        {([['', 'Tempo', 'sol'], ['mapa', 'Mapa', 'mapa'], ['plantio', 'Plantio', 'trator'], ['agro', 'Safra', 'safra'], ['cidades', 'Cidades', 'lista']] as [Tela, string, Nome][]).map(([k, n, ic]) => <Pressable key={n} disabled={k === 'mapa' && !mapa} onPress={() => { toque(); if (k) setTela(k); else roda.current?.scrollTo({ y: 0, animated: true }); }} accessibilityRole="button" accessibilityLabel={n} style={({ pressed }) => ({ flex: 1, maxWidth: 78, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: k === '' ? 'rgba(255,198,41,.18)' : 'transparent', opacity: pressed ? 0.6 : 1 })}><Ico n={ic} t={22} c={k === '' ? C.ouro : C.tinta} /><Txt t={13} f="s" c={k === '' ? C.ouro : C.tinta}>{n}</Txt></Pressable>)}
      </View>

      {mapa && <TelaMapa aberta={tela === 'mapa'} fecha={() => setTela('')} mapa={mapa} minhas={minhas ?? []} sel={sel} pedeBrasil={() => setFora(true)} escolhe={(id) => { toque(); setSel(id); D.guarda('sel', id); }} />}
      <TelaCidades aberta={tela === 'cidades'} fecha={() => setTela('')} mapa={mapa} minhas={minhas ?? []} sel={sel} escolhe={escolhe} muda={muda} />
      <Agro ag={ag} ca={ca} aberta={tela === 'agro'} fecha={() => setTela('')} />
      <Plantio ag={ag} ca={ca} mapa={mapa} minhas={minhas ?? []} sel={sel} aberta={tela === 'plantio'} fecha={() => setTela('')} pedeBrasil={() => setFora(true)} />
      {(testeDC || alarmeDC) && <Alarme key={testeDC ? 'teste' : alarmeDC!.id} teste={testeDC} cidade={cidade(lugarDC)!.nome} fecha={() => (testeDC ? setTesteDC(false) : viDC(alarmeDC!.id))} a={testeDC ? { id: 'teste', e: 'Teste do som', s: 'Severe', h: 'É assim que um alerta da Defesa Civil vai aparecer aqui.', d: '', o: 'No iPhone, tire do modo silencioso e aumente o volume para ouvir.', q: 'GRN Sky', i: new Date().toISOString(), f: new Date(Date.now() + 36e5).toISOString(), c: [] } : alarmeDC!} />}
      {p && dias.length > 0 && <Detalhe v={p} dias={dias} tend={tendSel} agora={agora} dia={det?.d ?? null} med={det?.m ?? 'temp'} nome={c.nome} abre={(d, m) => { toque(); setDet({ d, m }); }} fecha={() => setDet(null)} />}
    </View>
  );
}
const st = StyleSheet.create({
  passa: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' }, sombra: { textShadowColor: 'rgba(5,25,65,.45)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 10 },
  selo: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.vidro, borderRadius: 18, paddingHorizontal: 11, height: 36 },
});
