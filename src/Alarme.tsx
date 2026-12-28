// Alerta da Defesa Civil: tela cheia, som e vibração com o aplicativo aberto.
import { useEffect, useRef } from 'react';
import { Linking, Platform, Pressable, ScrollView, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NIVEL_DC, type AlertaDC } from './satelite';
import { Ico, Txt } from './ui';

const WEB = Platform.OS === 'web';
let ctx: AudioContext | null = null;
/** O navegador só deixa tocar depois do primeiro toque na tela: o primeiro toque já deixa o som pronto. */
const prepara = () => { try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume().catch(() => {}); } catch { /* aparelho sem som */ } };
if (WEB && typeof document !== 'undefined') for (const e of ['pointerdown', 'touchend', 'keydown']) document.addEventListener(e, prepara, { passive: true });

/** Dois tons que se alternam por 24 segundos. Devolve quem desliga. */
function apita() {
  const vibra = () => { if (WEB) (navigator as any).vibrate?.([700, 250, 700, 250, 1000]); else Vibration.vibrate([0, 700, 250, 700, 250, 1000]); };
  vibra(); const t = setInterval(vibra, 5000), fim = setTimeout(() => clearInterval(t), 24000); let para = () => {};
  const toca = () => {
    if (!ctx || ctx.state !== 'running') return false;
    const a = ctx.currentTime + 0.03, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; g.gain.setValueAtTime(0, a);
    for (let k = 0; k < 40; k++) { const s = a + k * 0.6; o.frequency.setValueAtTime(k % 2 ? 740 : 988, s); g.gain.setTargetAtTime(k % 8 > 5 ? 0 : 0.22, s, 0.012); }
    o.connect(g).connect(ctx.destination); o.start(a); o.stop(a + 24); para = () => { try { o.stop(); } catch { /* já parou */ } }; return true;
  };
  // sem toque anterior o som fica preso: tenta de novo até a pessoa tocar na tela ou fechar o aviso
  let espera: ReturnType<typeof setInterval> | undefined; if (WEB && !toca()) espera = setInterval(() => { if (toca()) clearInterval(espera); }, 300);
  return () => { clearInterval(t); clearTimeout(fim); clearInterval(espera); para(); if (WEB) (navigator as any).vibrate?.(0); else Vibration.cancel(); };
}
export default function Alarme({ a, cidade, teste, fecha }: { a: AlertaDC; cidade: string; teste: boolean; fecha: () => void }) {
  const i = useSafeAreaInsets(), sai = useRef(fecha); sai.current = fecha;
  useEffect(() => { prepara(); const para = apita(); return para; }, [a.id]);
  const h = (d: string) => { const x = new Date(d); return `${x.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} às ${x.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`; };
  return (
    <View accessibilityRole="alert" accessibilityViewIsModal style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 50, backgroundColor: a.s === 'Extreme' ? '#8E1010' : '#9A3B00' }}>
      <ScrollView contentContainerStyle={{ width: '100%', maxWidth: 520, alignSelf: 'center', padding: 22, paddingTop: i.top + 30, gap: 14 }}>
        <View style={{ alignItems: 'center', gap: 10 }}><View style={{ width: 92, height: 92, borderRadius: 46, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}><Ico n="aviso" t={56} c={a.s === 'Extreme' ? '#B71414' : '#B24700'} /></View>
          <Txt t={17} f="b" centro>{teste ? 'TESTE, NÃO É UM ALERTA REAL' : 'ALERTA DA DEFESA CIVIL'}</Txt><Txt t={30} f="b" centro accessibilityRole="header">{a.e}</Txt><Txt t={18} f="s" centro>{cidade}, {NIVEL_DC[a.s] ?? 'alerta'}</Txt></View>
        <View style={{ backgroundColor: 'rgba(0,0,0,.24)', borderRadius: 22, padding: 18, gap: 12 }}>
          {!!a.h && <Txt t={19} f="s">{a.h}</Txt>}{!!a.d && a.d !== a.h && <Txt t={16}>{a.d}</Txt>}{!!a.o && <><Txt t={16} f="b">O que fazer</Txt><Txt t={16}>{a.o}</Txt></>}
          <Txt t={14}>{a.q}. Emitido em {h(a.i)}. Vale até {h(a.f)}.</Txt>
        </View>
      </ScrollView>
      <View style={{ width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 10, paddingBottom: i.bottom + 18, gap: 10 }}>
        <Pressable onPress={() => sai.current()} accessibilityRole="button" style={({ pressed }) => ({ height: 58, borderRadius: 29, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}><Txt t={19} f="b" c="#5A0B0B">Entendi, parar o som</Txt></Pressable>
        {!teste && <Pressable onPress={() => Linking.openURL('tel:199')} accessibilityRole="button" style={({ pressed }) => ({ height: 52, borderRadius: 26, borderWidth: 2, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}><Txt t={17} f="s">Ligar para a Defesa Civil, 199</Txt></Pressable>}
      </View>
    </View>
  );
}
