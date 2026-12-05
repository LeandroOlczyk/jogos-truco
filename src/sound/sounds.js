// Tocar sons no navegador. Os arquivos ficam em public/sounds/
// (tudo que está em public/ é servido na raiz do site: /sounds/...).
// Gravações reais com licença CC0 (uso livre); veja public/sounds/LICENSE.txt.

// Cada som tem algumas variações; a cada vez sorteamos uma, para não ficar repetitivo.
export const SOUNDS = {
  // carta escorregando na mesa
  card: [
    'card-slide-1.ogg',
    'card-slide-2.ogg',
    'card-slide-3.ogg',
    'card-slide-4.ogg',
    'card-slide-5.ogg',
    'card-slide-6.ogg',
    'card-slide-7.ogg',
    'card-slide-8.ogg',
  ],
  // embaralhando e distribuindo no começo de cada mão.
  // A animação de distribuir dura exatamente o tempo deste som (veja Game.jsx).
  shuffle: ['card-shuffle.ogg'],
  // recolhendo as cartas da rodada que você ganhou
  trickWon: ['card-shove-1.ogg', 'card-shove-2.ogg', 'card-shove-3.ogg', 'card-shove-4.ogg'],
  // recolhendo todas as cartas da mesa no fim da mão
  collect: ['card-shove-1.ogg', 'card-shove-2.ogg', 'card-shove-3.ogg', 'card-shove-4.ogg'],
  // puxando as fichas quando você ganha a mão
  handWon: ['chips-handle-1.ogg', 'chips-handle-2.ogg', 'chips-handle-5.ogg', 'chips-handle-6.ogg'],
  // murro na mesa: soco + madeira + copos tremendo + fichas pulando (mixados num arquivo só)
  murro: ['murro-1.ogg', 'murro-2.ogg', 'murro-3.ogg', 'murro-4.ogg'],
  // dados rolando e copos chacoalhando, para o nove e o doze
  bagunca: ['bagunca.ogg'],
  // tim-tim de dois copos: toca quando uma partida termina e um copo de vodka enche
  brinde: ['brinde.ogg'],
  // gritos gravados (veja VOICES, logo abaixo)
  truco: ['voz-truco.ogg'],
};

// Qual grito cada pedido usa e onde caem os murros na mesa (em ms, dentro da gravação):
// o primeiro murro na primeira sílaba e o segundo na segunda (TRU-CO).
// O grito só toca quando VOCÊ pede (veja useShouts.js). Um pedido com null toca só os
// murros e a bagunça. Gravou um "SEEEIS!"? Acrescente o arquivo em SOUNDS e troque o null
// por { sound: 'seis', beats: [...] }, com os murros nas sílabas do seu grito.
export const VOICES = {
  3: { sound: 'truco', beats: [0, 400] },
  6: null,
  9: null,
  12: null,
};

const VOLUME = 0.8;
const loaded = {};

function getAudio(file) {
  if (!loaded[file]) {
    loaded[file] = new Audio(`/sounds/${file}`);
    loaded[file].preload = 'auto';
  }
  return loaded[file];
}

// Começa a baixar todos os sons, para que já estejam prontos (e com a duração conhecida)
// quando o jogo precisar deles.
export function preloadSounds() {
  Object.values(SOUNDS).flat().forEach(getAudio);
}

// Duração de um som em milissegundos, lida do próprio arquivo.
// Se o arquivo ainda não carregou, devolve `fallbackMs`.
// (Se o som tiver variações, vale a duração da primeira.)
export function soundDuration(name, fallbackMs) {
  const seconds = getAudio(SOUNDS[name][0]).duration;
  return Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds * 1000) : fallbackMs;
}

// Toca um som pelo nome (sorteando uma das variações).
// `rate` muda a velocidade: acima de 1 fica mais rápido e mais agudo; abaixo de 1, mais lento e grave.
export function playSound(name, { volume = VOLUME, rate = 1 } = {}) {
  const variants = SOUNDS[name];
  const file = variants[Math.floor(Math.random() * variants.length)];
  // cloneNode() permite tocar o mesmo som duas vezes ao mesmo tempo.
  const audio = getAudio(file).cloneNode();
  audio.volume = volume;
  audio.playbackRate = rate;
  audio.preservesPitch = false; // senão o navegador mantém o tom e só muda a velocidade
  // O navegador bloqueia som antes do primeiro clique na página; ignoramos esse erro.
  audio.play().catch(() => {});
}
