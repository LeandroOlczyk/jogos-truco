// O que cada jogador grita ao pedir truco, seis, nove ou doze (e ao aceitar).
// O texto é mostrado num balão e falado pela voz do navegador.
//
// Como escrever uma fala:
//   - MAIÚSCULAS são gritadas (mais rápido e mais agudo);
//   - letras repetidas ("TRUUUUCO") esticam a palavra (falada devagar, bem aguda);
//   - vírgula, "!", "?" e "." separam os pedaços, e cada pedaço tem o próprio ritmo.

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

const ESTICADA = /(\p{L})\1{2,}/u; // a mesma letra 3 ou mais vezes seguidas
const GRITO = /\p{Lu}{3,}/u; // uma palavra de 3+ letras em maiúsculas

// Transforma a fala escrita em pedaços para a voz do navegador, cada um com seu ritmo:
// [{ text: 'truco', rate: 0.65, pitch: 1.35 }, ...]
// `rate` (velocidade) e `pitch` (tom) multiplicam os valores da voz de cada jogador.
export function speechParts(fala) {
  const pedacos = fala.match(/[^,!?.]+[,!?.]*/g) ?? [];
  return pedacos
    .map((pedaco) => {
      const text = pedaco
        .trim()
        .toLowerCase()
        .replace(/(\p{L})\1{2,}/gu, '$1') // "truuuuco" -> "truco" (o esticar vem do rate)
        .replace(/([,!?.])[,!?.]+/g, '$1'); // "!!!" -> "!"
      if (ESTICADA.test(pedaco)) return { text, rate: 0.65, pitch: 1.35 };
      if (GRITO.test(pedaco)) return { text, rate: 1.05, pitch: 1.2 };
      return { text, rate: 1.2, pitch: 1 };
    })
    .filter((parte) => /\p{L}/u.test(parte.text)); // descarta pedaços só com pontuação
}
