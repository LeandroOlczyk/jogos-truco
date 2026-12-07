// Os bots: o nome de cada um e o seu jeito de jogar, num lugar só. Para criar, renomear ou
// mudar um bot, é só mexer na lista BOTS, logo abaixo.
//
// Todos pensam do mesmo modo (simpleBot.js), mas cada um com os seus números, e é isso que
// faz um mentir mais, outro correr de tudo, outro esconder o jogo:
//
//   nome     aparece na mesa e no placar. Todos masculinos de propósito: os textos dizem
//            "venceu", "é campeão", "Ele". Até 20 letras, para caber na plaquinha.
//   blefe    0 a 1  o quanto mente: pede truco (ou aumenta) sem ter mão.
//   coragem  0 a 1  o quanto arrisca: aceita truco com mão fraca, joga a mão de onze, aumenta.
//   manha    0 a 1  o quanto esconde o jogo: com mão boa, segura a maior carta e espera o
//                   adversário pedir truco, para aumentar em cima.
//   memoria  sim/não  conta as cartas que já saíram: percebe quando a carta dele virou a maior
//                   que sobrou. Sem memória, ele só tem certeza de ganhar com o zap.
//   ritmo    tempo para jogar: 1 = normal, 0.7 = apressado, 1.5 = pensa muito.
//   jeito    frase curta que aparece ao passar o mouse no nome dele.
//
// O que não for informado vem do PERFIL_PADRAO.

export const PERFIL_PADRAO = {
  blefe: 0.3,
  coragem: 0.5,
  manha: 0.3,
  memoria: true,
  ritmo: 1,
  jeito: 'Joga certinho, sem invenção.',
};

const bot = (nome, valores = {}) => ({ ...PERFIL_PADRAO, ...valores, nome });

export const BOTS = [
  bot('João do Pneu'),
  bot('Zé do Fusca', { blefe: 0.1, coragem: 0.15, manha: 0.1, ritmo: 1.3, jeito: 'Medroso: corre de qualquer grito.' }),
  bot('Armando Pinto', { blefe: 0.85, coragem: 0.55, manha: 0.1, memoria: false, ritmo: 0.8, jeito: 'Mentiroso: truca até sem nada.' }),
  bot('Jacinto Leite', { blefe: 0.15, coragem: 0.35, manha: 0.5, ritmo: 1.4, jeito: 'Cauteloso: pensa antes de tudo.' }),
  bot('Tomaz Turbando', { blefe: 0.6, coragem: 0.95, manha: 0, memoria: false, ritmo: 0.7, jeito: 'Kamikaze: aceita e arrisca tudo.' }),
  bot('Paulinho', { blefe: 0.2, coragem: 0.6, manha: 0, memoria: false, ritmo: 1.2, jeito: 'Iniciante: esquece o que já saiu.' }),
  bot('Zelador Osvaldo', { blefe: 0.4, manha: 0.8, ritmo: 1.1, jeito: 'Malandro velho: esconde o jogo.' }),
  bot('Tonhão', { blefe: 0.5, coragem: 0.8, manha: 0.1, memoria: false, ritmo: 0.8, jeito: 'Brigão: grita truco e aumenta fácil.' }),
  bot('Akino Rego', { blefe: 0, coragem: 0.4, manha: 0.4, jeito: 'Honesto: só truca com mão boa.' }),
  bot('Zeca do trator', { blefe: 0.25, coragem: 0.85, manha: 0.2, memoria: false, ritmo: 1.5, jeito: 'Teimoso: dificilmente corre.' }),
  bot('Seu Madruga', { blefe: 0.75, coragem: 0.2, manha: 0.2, jeito: 'Blefa muito, mas corre se apertar.' }),
  bot('Professor Linguiça', { blefe: 0.35, coragem: 0.45, manha: 0.6, ritmo: 1.5, jeito: 'Conta as cartas e calcula tudo.' }),
  bot('Barriga', { blefe: 0.2, coragem: 0.7, manha: 0.1, memoria: false, ritmo: 1.1, jeito: 'Paga pra ver: não larga a mão.' }),
];

// Sorteia `count` bots diferentes (embaralhamento de Fisher-Yates e pega os primeiros).
// A cada jogo começado do zero, a mesa ganha adversários novos.
export function sortearBots(count, random = Math.random) {
  const lista = [...BOTS];
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista.slice(0, count);
}
