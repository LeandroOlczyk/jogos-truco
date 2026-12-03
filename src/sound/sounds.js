// Tocar sons no navegador. Os arquivos ficam em public/sounds/
// (tudo que está em public/ é servido na raiz do site: /sounds/...).
// Gravações reais com licença CC0 (uso livre); veja public/sounds/LICENSE.txt.

// Cada som tem algumas variações; a cada vez sorteamos uma, para não ficar repetitivo.
const SOUNDS = {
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

export function playSound(name, volume = VOLUME) {
  const variants = SOUNDS[name];
  const file = variants[Math.floor(Math.random() * variants.length)];
  // cloneNode() permite tocar o mesmo som duas vezes ao mesmo tempo.
  const audio = getAudio(file).cloneNode();
  audio.volume = volume;
  // O navegador bloqueia som antes do primeiro clique na página; ignoramos esse erro.
  audio.play().catch(() => {});
}

// ---------------------------------------------------------------------------
// Voz (Web Speech API): o navegador lê o texto em voz alta.
// ---------------------------------------------------------------------------

const hasSpeech = typeof window !== 'undefined' && 'speechSynthesis' in window;

// Cada jogador tem um tom de voz: o bot/rival 1 é mais grave, o parceiro mais agudo...
const PLAYER_PITCH = [1, 0.7, 1.2, 0.85];
const PLAYER_RATE = [1.1, 1, 1.15, 1.05];

// Se o sistema tiver mais de uma voz em português, cada jogador fica com uma.
function playerVoice(player) {
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.replace('_', '-') === 'pt-BR');
  return voices.length > 0 ? voices[player % voices.length] : null;
}

// Fala os pedaços de uma fala (veja speechParts em falas.js) com a voz de `player`.
// Não cancela o que já está sendo dito: as falas entram numa fila e saem uma depois da outra.
export function speak(parts, player = 0) {
  if (!hasSpeech) return;
  const voice = playerVoice(player);
  for (const part of parts) {
    const utterance = new SpeechSynthesisUtterance(part.text);
    utterance.lang = 'pt-BR';
    if (voice) utterance.voice = voice;
    utterance.volume = 1;
    utterance.rate = PLAYER_RATE[player] * part.rate;
    utterance.pitch = Math.min(2, PLAYER_PITCH[player] * part.pitch);
    speechSynthesis.speak(utterance);
  }
}

// Cala a boca de todo mundo (ao desligar o som ou sair da partida).
export function stopSpeaking() {
  if (hasSpeech) speechSynthesis.cancel();
}
