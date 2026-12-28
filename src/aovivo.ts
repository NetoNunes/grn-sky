/** Regras da atualização em tempo real, sem rede nem tela, para poderem ser testadas. */
const MIN = 6e4, QUARTO = 15 * MIN;
/** O tempo de agora sai em passos de 15 minutos. Um minuto de folga evita ler antes de a fonte virar. */
export const inicioPasso = (t: number) => Math.floor((t - MIN) / QUARTO) * QUARTO + MIN;
/** A fonte pede 10 minutos depois de anunciar uma rodada nova, para todos os servidores dela já terem o dado. */
export const rodadaPronta = (avisos: (number | null | undefined)[], t: number) => Math.max(0, ...avisos.map((s) => (s ? s * 1000 + 10 * MIN : 0)).filter((x) => x <= t));
/** Leituras feitas antes deste instante já têm coisa mais nova na fonte. */
export const limiteTempo = (t: number, rodada: number) => Math.max(inicioPasso(t), rodada);
/** O mapa lê centenas de pontos de uma vez: renova a cada rodada nova dos modelos e, sem rodada, a cada 60 minutos. */
export const limiteMapa = (t: number, rodada: number) => Math.max(t - 60 * MIN, rodada);
