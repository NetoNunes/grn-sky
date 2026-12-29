// Liga e desliga o alerta da Defesa Civil no celular com o site fechado.
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { cidadeAviso, desligaAviso, estadoAviso, ligaAviso, renovaAviso, testaAviso, type EstadoAviso } from './avisa';
import { cidade } from './cidades';
import { C } from './tema';
import { Pilula, Txt } from './ui';

/** aqui: cidade onde a pessoa está, quando ela deixou; o aviso acompanha. Sem isso, vale a cidade escolhida ao ligar. */
export default function AvisoFechado({ aqui, sel }: { aqui: number; sel: number }) {
  const [e, setE] = useState<EstadoAviso | null>(null), [ci, setCi] = useState(0), [msg, setMsg] = useState(''), [ocupado, setOcupado] = useState(false), alvo = aqui || sel;
  useEffect(() => { (async () => { setCi(await cidadeAviso()); setE(await estadoAviso()); })().catch(() => setE('nao')); }, []);
  const ligado = e === 'ligado';
  useEffect(() => { if (!ligado || !ci) return; const q = aqui || ci; renovaAviso(q).then(() => setCi(q)).catch(() => {}); }, [ligado, aqui]);
  if (!e || e === 'nao') return null;
  const faz = async (f: () => Promise<string>) => { if (ocupado) return; setOcupado(true); setMsg(''); try { setMsg(await f()); } catch { setMsg('Não deu certo. Confira a internet e tente de novo.'); } setOcupado(false); };
  const liga = () => faz(async () => { const r = await ligaAviso(alvo); setE(r); if (r === 'ligado') setCi(alvo); return r === 'ligado' ? 'Ligado. Faça o teste e feche o site.' : ''; });
  return (
    <View style={{ marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: C.linha, gap: 10 }}>
      <Txt t={17} f="s" accessibilityRole="header">Com o site fechado</Txt>
      <Txt t={16}>{e === 'instala' ? 'No iPhone, o aviso só chega se o GRN Sky estiver na Tela de Início. No Safari, toque em Compartilhar e em Adicionar à Tela de Início. Depois abra pelo ícone e volte aqui para ligar.'
        : e === 'negado' ? 'As notificações estão bloqueadas. Libere o GRN Sky nos ajustes de notificações do aparelho e abra de novo.'
        : ligado ? `Ligado para ${cidade(ci)?.nome ?? 'sua cidade'}. Um alerta severo ou extremo chega como notificação.` : `Receba uma notificação quando sair um alerta severo ou extremo em ${cidade(alvo)!.nome}.`}</Txt>
      {(ligado || e === 'desligado') && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {!ligado && <Pilula on aoTocar={liga}>{ocupado ? 'Ligando...' : 'Ligar aviso'}</Pilula>}
        {ligado && <>{ci !== alvo && <Pilula on aoTocar={() => faz(async () => { await renovaAviso(alvo); setCi(alvo); return ''; })}>{`Trocar para ${cidade(alvo)!.nome}`}</Pilula>}
          <Pilula on={false} aoTocar={() => faz(async () => { await testaAviso(); return 'Feche o site agora. O teste chega em uns 15 segundos.'; })}>Testar com o site fechado</Pilula>
          <Pilula on={false} aoTocar={() => faz(async () => { await desligaAviso(); setE('desligado'); setCi(0); return 'Desligado. O registro deste aparelho foi apagado.'; })}>Desligar</Pilula></>}
      </View>}
      {!!msg && <Txt t={14} c={C.fraca} accessibilityLiveRegion="polite">{msg}</Txt>}
      {(ligado || e === 'desligado') && <Txt t={13} c={C.leve}>Ao ligar, guardamos no servidor só o endereço de aviso deste aparelho e a cidade. Desligar apaga os dois. O som é o de notificação do celular e não toca no silencioso.</Txt>}
    </View>
  );
}
