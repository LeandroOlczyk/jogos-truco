// O que cada jogador grita ao pedir truco, seis, nove ou doze (e ao aceitar, ou ao topar a mão de onze).
// A fala aparece num balão ao lado de quem gritou; o som é a gravação do grito
// (veja VOICES em sounds.js) junto com os murros na mesa.

export const FALAS = {
  3: [
    'É truco nessa MERDA!!!',
    'TRUUUUCO, TRUUUUUUCO!!!',
    'Subi na mesa e caí de costa, TRUCO NESSA BOSTA!!!',
    'Vem cá e pega no meu TRUUUUUCO!!!',
    'Segura essa, patinho! TRUUUUCO!!!',
    'Desce o braço que é TRUUUCO!!!',
    'Olha a cara dele... TRUCO NELE!!!',
    'TRUCO, ladrão! TRUUUUCO!!!',
  ],
  6: [
    'Truco?? Quero SEIS, SEEEEEEIS!!!',
    'Truco é o caramba, é SEEEEIS!!!',
    'Pediu truco pro cara errado! SEEEEIS!!!',
    'Toma esse SEIS na fuça!!!',
    'SEIS, cambada! SEEEEIS!!!',
    'Vai correr agora? É SEIS, SEEEEIS!!!',
  ],
  9: [
    'Seis?? Seis é o caramba, é NOOOOVE!!!',
    'NOVE nessa BAGAÇA!!!',
    'Chama o garçom que é NOOOOVE!!!',
    'Derruba a cerveja que é NOOOOVE!!!',
    'Vai chorar? NOOOVE, NOOOOOVE!!!',
    'Nove, filho! NOOOOOVE!!!',
  ],
  12: [
    'Nove?? Eu quero é DOZE, DOOOOOZE!!!',
    'DOOOOZE!!! Vale o jogo, desgraça!!!',
    'Fecha o bar que é DOOOOZE!!!',
    'DOZE nessa porcaria!!! DOOOOZE!!!',
    'Aqui é DOZE, meu filho! DOOOOOOZE!!!',
    'Segura o copo que é DOOOZE!!!',
  ],
};

export const ACEITES = ['DESCE!!!', 'Desce que eu aguento!', 'Vem! Cai dentro!', 'Manda vir!!!', 'DESCE O PAU!!!'];

// Quem está com 11 resolveu jogar a mão de onze (valendo 3).
export const ONZE = ['Vou jogar! Vale 3!', 'Com essa mão eu não corro!', 'Bora fechar essa partida!', 'Onze é pra jogar!'];

// Quantos murros na mesa em cada pedido: quanto maior a aposta, maior a bagunça.
export const MURROS = { 3: 2, 6: 3, 9: 3, 12: 4 };

// Sorteia uma fala da lista, sem repetir a última que saiu dessa mesma lista.
const ultima = new Map();
export function sortear(lista, random = Math.random) {
  let i = Math.floor(random() * lista.length);
  if (lista.length > 1 && i === ultima.get(lista)) i = (i + 1) % lista.length;
  ultima.set(lista, i);
  return lista[i];
}
