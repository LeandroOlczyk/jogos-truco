import { useEffect, useRef, useState } from 'react';
import { reduceMotion } from '../animation.js';
import { ACEITES, FALAS, MURROS, ONZE, sortear } from './falas.js';
import { playSound, VOICES } from './sounds.js';

const SHOW_MS = 2800; // quanto tempo o balão com a fala fica na tela
const MURRO_GAP_MS = 200; // intervalo entre os murros que vêm depois do grito
const NO_VOICE_BEATS = [0, 260]; // sem gravação, os murros vêm em sequência, sem esperar sílaba

// Cada jogador grita num tom: o bot/rival 1 mais grave, o parceiro mais agudo...
// (velocidade da gravação: 0.88 = 12% mais lenta e mais grave)
const PLAYER_RATE = [1, 0.88, 1.1, 0.94];

// Os gritos de truco: quando alguém pede (ou aceita, ou topa jogar a mão de onze), sorteia uma fala e
//   1. toca os murros na mesa (a mesa treme a cada murro) e, se foi você (`me`) quem pediu,
//      o grito gravado;
//   2. devolve { id, player, text, value } para o Game mostrar o balão.
// `boardRef` aponta para o elemento da mesa, que é quem treme.
export function useShouts(log, me, muted, boardRef) {
  const seen = useRef(log.length);
  const [shout, setShout] = useState(null);

  useEffect(() => {
    // Numa partida nova o log recomeça do zero.
    if (log.length < seen.current) seen.current = 0;
    const fresh = log.slice(seen.current);
    seen.current = log.length;

    const event = fresh.findLast((e) => e.type === 'truco' || e.type === 'accept' || e.type === 'eleven');
    if (!event) return;

    const isTruco = event.type === 'truco';
    const falas = { truco: FALAS[event.value], accept: ACEITES, eleven: ONZE }[event.type];
    const text = sortear(falas);
    setShout({ id: log.length, player: event.player, text, value: isTruco ? event.value : null });

    let times = [0]; // quem aceita (o truco ou a mão de onze) dá um murro só
    if (isTruco) {
      // Grito gravado só no seu pedido (clicando em "Pedir Truco"); os bots só batem na mesa.
      const voice = event.player === me ? VOICES[event.value] : null;
      if (voice) {
        // Tocando mais rápido (rate > 1), as sílabas chegam antes: os murros acompanham.
        const rate = PLAYER_RATE[event.player];
        if (!muted) playSound(voice.sound, { volume: 1, rate });
        times = murroTimes(MURROS[event.value], voice.beats.map((ms) => ms / rate));
      } else {
        // Pedido sem gravação (veja VOICES): melhor nenhum grito do que o grito errado.
        // Ficam os murros, a bagunça e o balão com a fala.
        times = murroTimes(MURROS[event.value], NO_VOICE_BEATS);
      }
      if (!muted && event.value >= 9) setTimeout(() => playSound('bagunca', { volume: 0.6 }), times[1]);
    }
    for (const t of times) {
      setTimeout(() => {
        if (!muted) playSound('murro', { volume: 0.65 + Math.random() * 0.25 });
        shakeBoard(boardRef.current);
      }, t);
    }
  }, [log, me, muted, boardRef]);

  // O balão some sozinho depois de um tempo (ou quando chega outro grito).
  useEffect(() => {
    if (!shout) return;
    const timer = setTimeout(() => setShout(null), SHOW_MS);
    return () => clearTimeout(timer);
  }, [shout]);

  return shout;
}

// Momento de cada murro: um em cada sílaba do grito (`beats`) e, se a aposta for maior,
// mais alguns em seguida. O Math.random() deixa o ritmo um pouquinho irregular, como uma
// pessoa de verdade.
function murroTimes(count, beats) {
  const times = [...beats];
  while (times.length < count) times.push(times.at(-1) + MURRO_GAP_MS + Math.random() * 40);
  return times.slice(0, count).map(Math.round);
}

// A mesa dá um tranco. Element.animate() é a Web Animations API:
// a mesma ideia de um @keyframes do CSS, mas disparada pelo JavaScript na hora certa.
function shakeBoard(board) {
  if (!board || reduceMotion) return;
  board.animate(
    [
      { translate: '0 0', rotate: '0deg' },
      { translate: '0 5px', rotate: '0.4deg', offset: 0.15 },
      { translate: '-3px -2px', rotate: '-0.3deg', offset: 0.45 },
      { translate: '2px 1px', rotate: '0.15deg', offset: 0.75 },
      { translate: '0 0', rotate: '0deg' },
    ],
    { duration: 220, easing: 'ease-out' },
  );
}
