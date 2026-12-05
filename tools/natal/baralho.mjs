// Gera o baralho de Natal (public/cards/natal/): as 40 cartas do truco e o verso, em SVG.
// Tudo desenhado aqui mesmo, com formas simples (círculos, retângulos e curvas).
//
//   node tools/natal/baralho.mjs
//
// Quer mudar uma cor ou um desenho? Mude aqui e rode de novo: os arquivos são reescritos.
// Copas e ouros saem em vermelho; espadas e paus, em verde (no lugar do preto).
// Figuras: K = Papai Noel, Q = Mamãe Noel, J = soldadinho quebra-nozes.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../../public/cards/natal');

// Mesmo tamanho das outras cartas do jogo (a proporção está em --card-ratio, no CSS).
const W = 240;
const H = 349;
const CX = W / 2;
const CY = H / 2;

const RED = '#c8102e';
const GREEN = '#0b6b3a';
const GOLD = '#d4a017';
const INK = '#2b1a12'; // contorno dos desenhos
const PAPER = '#fffdf7';
const SKIN = '#f6c9a0';
const WHITE = '#fdfdfd';
const FUR_EDGE = '#c9c9c9'; // contorno do pelo branco (barba, gola, pompom)

const SUITS = ['ouros', 'espadas', 'copas', 'paus'];
const RANKS = ['4', '5', '6', '7', 'Q', 'J', 'K', 'A', '2', '3'];
const SUIT_COLOR = { copas: RED, ouros: RED, espadas: GREEN, paus: GREEN };

// Naipes desenhados numa caixa de 100 x 100.
const SUIT_SHAPES = {
  copas: '<path d="M50 92 C46 86 6 62 6 33 C6 16 19 6 31 6 C41 6 47 12 50 19 C53 12 59 6 69 6 C81 6 94 16 94 33 C94 62 54 86 50 92 Z"/>',
  ouros: '<path d="M50 2 C60 20 74 36 90 50 C74 64 60 80 50 98 C40 80 26 64 10 50 C26 36 40 20 50 2 Z"/>',
  espadas:
    '<path d="M50 4 C56 18 92 38 92 62 C92 76 81 84 70 84 C62 84 56 80 53 74 C54 84 58 91 66 96 L34 96 C42 91 46 84 47 74 C44 80 38 84 30 84 C19 84 8 76 8 62 C8 38 44 18 50 4 Z"/>',
  paus:
    '<circle cx="50" cy="28" r="21"/><circle cx="27" cy="59" r="21"/><circle cx="73" cy="59" r="21"/>' +
    '<path d="M38 44 L62 44 L64 62 L36 62 Z"/><path d="M46 60 C46 77 41 88 32 96 L68 96 C59 88 54 77 54 60 Z"/>',
};

const r2 = (n) => Math.round(n * 100) / 100;

// Um naipe com centro em (cx, cy) e `size` de largura. `flip` vira de cabeça para baixo
// (as cartas da metade de baixo ficam viradas, como num baralho de verdade).
function suit(name, cx, cy, size, { flip = false, fill = SUIT_COLOR[name] } = {}) {
  const rotate = flip ? `rotate(180 ${r2(cx)} ${r2(cy)}) ` : '';
  const move = `translate(${r2(cx - size / 2)} ${r2(cy - size / 2)}) scale(${r2(size / 100)})`;
  return `<g fill="${fill}" transform="${rotate}${move}">${SUIT_SHAPES[name]}</g>`;
}

// Número e naipe nos cantos (o de baixo é o de cima girado 180°).
function corners(rank, suitName) {
  const color = SUIT_COLOR[suitName];
  const index =
    `<text x="24" y="44" fill="${color}" font-family="Georgia, 'Times New Roman', serif" font-size="34" font-weight="700" text-anchor="middle">${rank}</text>` +
    suit(suitName, 24, 63, 20);
  return `<g>${index}</g><g transform="rotate(180 ${CX} ${CY})">${index}</g>`;
}

// Papel da carta com uma borda de bengala doce (listras vermelhas e brancas).
function card(content, defs = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
  <!-- Baralho de Natal: desenhado para este projeto (gerado por tools/natal/baralho.mjs). -->
  <defs>
    <pattern id="bengala" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="10" height="10" fill="${WHITE}"/><rect width="5" height="10" fill="${RED}"/>
    </pattern>${defs}
  </defs>
  <rect x="1" y="1" width="238" height="347" rx="13" fill="${PAPER}" stroke="#c9c9c9" stroke-width="1.5"/>
  <rect x="7.5" y="7.5" width="225" height="334" rx="9" fill="none" stroke="url(#bengala)" stroke-width="3"/>
  ${content}
</svg>
`;
}

// ---------------------------------------------------------------------------
// Enfeites
// ---------------------------------------------------------------------------

// Floco de neve: três traços cruzados, com galhinhos nas pontas.
function flake(x, y, size, { color = '#fff', opacity = 0.6 } = {}) {
  const arms = [0, 60, 120]
    .map((angle) => `<path d="M${-size} 0 H${size} M${size * 0.55} ${-size * 0.3} L${size * 0.75} 0 L${size * 0.55} ${size * 0.3} M${-size * 0.55} ${-size * 0.3} L${-size * 0.75} 0 L${-size * 0.55} ${size * 0.3}" transform="rotate(${angle})"/>`)
    .join('');
  return `<g transform="translate(${x} ${y})" stroke="${color}" stroke-width="1.4" stroke-linecap="round" fill="none" opacity="${opacity}">${arms}</g>`;
}

// Folha de azevinho (holly), com as bordas pontudas, deitada no eixo x.
const HOLLY_LEAF =
  'M-13 0 Q-9 -3 -8 -7 Q-5 -4 -2 -7 Q0 -3 3 -7 Q5 -4 8 -6 Q9 -2 13 0 Q9 2 8 6 Q5 4 3 7 Q0 3 -2 7 Q-5 4 -8 7 Q-9 3 -13 0 Z';
function leaf(x, y, angle, scale = 1) {
  return `<g transform="translate(${r2(x)} ${r2(y)}) rotate(${r2(angle)}) scale(${scale})"><path d="${HOLLY_LEAF}" fill="#1e7b3c" stroke="#0c4a22" stroke-width="1"/><path d="M-11 0 H11" stroke="#5fb36f" stroke-width=".9"/></g>`;
}
function berries(x, y, r = 3.4) {
  return [
    [x - r * 0.9, y + r * 0.4],
    [x + r * 0.9, y + r * 0.4],
    [x, y - r * 0.8],
  ]
    .map(([bx, by]) => `<circle cx="${r2(bx)}" cy="${r2(by)}" r="${r}" fill="#d7263d" stroke="#7a0f19" stroke-width=".8"/><circle cx="${r2(bx - r * 0.35)}" cy="${r2(by - r * 0.35)}" r="${r2(r * 0.3)}" fill="#fff" opacity=".8"/>`)
    .join('');
}

// Guirlanda de azevinho em volta do centro, com um laço vermelho embaixo.
function wreath(cx, cy, radius) {
  const count = 18;
  let leaves = '';
  for (let i = 0; i < count; i++) {
    const angle = (i * 360) / count;
    const rad = (angle * Math.PI) / 180;
    const tilt = i % 2 ? 28 : -28; // folhas alternadas para dentro e para fora
    leaves += leaf(cx + radius * Math.cos(rad), cy + radius * Math.sin(rad), angle + 90 + tilt);
  }
  let fruits = '';
  for (let i = 0; i < 6; i++) {
    const rad = ((i * 60 + 30) * Math.PI) / 180;
    fruits += berries(cx + radius * Math.cos(rad), cy + radius * Math.sin(rad));
  }
  const by = cy + radius; // laço
  const bow =
    `<path d="M${cx} ${by} C${cx - 10} ${by + 14} ${cx - 16} ${by + 22} ${cx - 20} ${by + 28} L${cx - 12} ${by + 27} L${cx - 9} ${by + 33} C${cx - 6} ${by + 22} ${cx - 3} ${by + 12} ${cx} ${by} Z" fill="${RED}" stroke="#7a0f19" stroke-width="1"/>` +
    `<path d="M${cx} ${by} C${cx + 10} ${by + 14} ${cx + 16} ${by + 22} ${cx + 20} ${by + 28} L${cx + 12} ${by + 27} L${cx + 9} ${by + 33} C${cx + 6} ${by + 22} ${cx + 3} ${by + 12} ${cx} ${by} Z" fill="${RED}" stroke="#7a0f19" stroke-width="1"/>` +
    `<ellipse cx="${cx - 11}" cy="${by - 3}" rx="11" ry="7" transform="rotate(-18 ${cx - 11} ${by - 3})" fill="${RED}" stroke="#7a0f19" stroke-width="1"/>` +
    `<ellipse cx="${cx + 11}" cy="${by - 3}" rx="11" ry="7" transform="rotate(18 ${cx + 11} ${by - 3})" fill="${RED}" stroke="#7a0f19" stroke-width="1"/>` +
    `<circle cx="${cx}" cy="${by - 1}" r="5" fill="#a50e24" stroke="#7a0f19" stroke-width="1"/>`;
  return leaves + fruits + bow;
}

// ---------------------------------------------------------------------------
// Cartas de número (A, 2 a 7)
// ---------------------------------------------------------------------------

const COL = { L: 80, C: 120, R: 160 };
const ROW = { top: 80, mid: CY, bottom: H - 80 };
const PIPS = {
  2: [['C', ROW.top], ['C', ROW.bottom]],
  3: [['C', ROW.top], ['C', ROW.mid], ['C', ROW.bottom]],
  4: [['L', ROW.top], ['R', ROW.top], ['L', ROW.bottom], ['R', ROW.bottom]],
  5: [['L', ROW.top], ['R', ROW.top], ['C', ROW.mid], ['L', ROW.bottom], ['R', ROW.bottom]],
  6: [['L', ROW.top], ['R', ROW.top], ['L', ROW.mid], ['R', ROW.mid], ['L', ROW.bottom], ['R', ROW.bottom]],
  7: [['L', ROW.top], ['R', ROW.top], ['C', (ROW.top + ROW.mid) / 2], ['L', ROW.mid], ['R', ROW.mid], ['L', ROW.bottom], ['R', ROW.bottom]],
};

function pipCard(rank, suitName) {
  const pips = PIPS[rank].map(([col, y]) => suit(suitName, COL[col], y, 46, { flip: y > CY })).join('');
  return card(pips + corners(rank, suitName));
}

// Ás: o naipe grande dentro de uma guirlanda.
function aceCard(suitName) {
  return card(wreath(CX, CY - 4, 60) + suit(suitName, CX, CY - 4, 74) + corners('A', suitName));
}

// ---------------------------------------------------------------------------
// Figuras (Q, J, K): um quadro no meio da carta com o personagem
// ---------------------------------------------------------------------------

const PANEL = { x: 46, y: 42, w: 148, h: 265 };

// O naipe num medalhão claro, para aparecer bem em cima de qualquer cor.
function badge(suitName, cx, cy, r) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${PAPER}" stroke="${GOLD}" stroke-width="2.2"/>` + suit(suitName, cx, cy, r * 1.2);
}

// Corpo (ombros e peito) que sai pela parte de baixo do quadro.
const BODY = 'M52 307 L56 250 C58 226 76 210 98 204 L142 204 C164 210 182 226 184 250 L188 307 Z';
const mirror = (path) => path.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${r2(W - Number(x))} ${y}`);

function courtCard(rank, suitName, scene) {
  const { x, y, w, h } = PANEL;
  const defs = `
    <clipPath id="quadro"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/></clipPath>
    <linearGradient id="fundo" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${scene.sky[0]}"/><stop offset="1" stop-color="${scene.sky[1]}"/>
    </linearGradient>`;
  const flakes = scene.flakes.map(([fx, fy, size]) => flake(fx, fy, size, { color: scene.flakeColor, opacity: 0.7 })).join('');
  return card(
    `<g clip-path="url(#quadro)">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#fundo)"/>
    ${flakes}
    ${scene.figure(suitName)}
  </g>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="none" stroke="${GOLD}" stroke-width="3"/>
  <rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}" rx="5" fill="none" stroke="${GOLD}" stroke-width="1" opacity=".7"/>
  ${corners(rank, suitName)}`,
    defs,
  );
}

const FLAKES = [
  [62, 62, 7],
  [178, 66, 6],
  [64, 112, 4],
  [176, 124, 5],
  [60, 182, 5],
  [182, 186, 4],
];

// K: Papai Noel segurando um presente
function santa(suitName) {
  const arm = 'M60 254 C62 234 72 220 84 213 C94 228 100 244 102 260 C90 268 72 268 60 254 Z';
  return `
    <path d="${BODY}" fill="${RED}" stroke="${INK}" stroke-width="2"/>
    <rect x="111" y="206" width="18" height="101" fill="${WHITE}" stroke="${FUR_EDGE}"/>
    <rect x="56" y="268" width="128" height="13" fill="#1f1f1f"/>
    <path d="${arm}" fill="${RED}" stroke="${INK}" stroke-width="1.8"/>
    <path d="${mirror(arm)}" fill="${RED}" stroke="${INK}" stroke-width="1.8"/>
    <rect x="100" y="242" width="40" height="44" rx="3" fill="#e8b923" stroke="${INK}" stroke-width="1.8"/>
    <rect x="116" y="242" width="8" height="44" fill="#1b7a4a"/>
    <rect x="97" y="235" width="46" height="10" rx="2" fill="#f2c94c" stroke="${INK}" stroke-width="1.6"/>
    <rect x="116" y="235" width="8" height="10" fill="#1b7a4a"/>
    <ellipse cx="112" cy="231" rx="8" ry="5" transform="rotate(-20 112 231)" fill="#1b7a4a" stroke="${INK}" stroke-width="1.2"/>
    <ellipse cx="128" cy="231" rx="8" ry="5" transform="rotate(20 128 231)" fill="#1b7a4a" stroke="${INK}" stroke-width="1.2"/>
    ${badge(suitName, 120, 266, 11)}
    <circle cx="99" cy="262" r="8" fill="${WHITE}" stroke="${FUR_EDGE}" stroke-width="1.5"/>
    <circle cx="141" cy="262" r="8" fill="${WHITE}" stroke="${FUR_EDGE}" stroke-width="1.5"/>
    <circle cx="93" cy="150" r="9" fill="${WHITE}" stroke="${FUR_EDGE}"/>
    <circle cx="147" cy="150" r="9" fill="${WHITE}" stroke="${FUR_EDGE}"/>
    <ellipse cx="120" cy="148" rx="24" ry="25" fill="${SKIN}" stroke="${INK}" stroke-width="1.5"/>
    <g fill="${WHITE}" stroke="${FUR_EDGE}" stroke-width="1.5">
      <circle cx="94" cy="170" r="7"/><circle cx="99" cy="190" r="7"/><circle cx="108" cy="207" r="7"/>
      <circle cx="120" cy="216" r="8"/><circle cx="132" cy="207" r="7"/><circle cx="141" cy="190" r="7"/><circle cx="146" cy="170" r="7"/>
    </g>
    <path d="M92 150 C90 178 100 210 120 222 C140 210 150 178 148 150 C140 160 132 163 120 163 C108 163 100 160 92 150 Z" fill="${WHITE}"/>
    <ellipse cx="109" cy="137" rx="7" ry="3.2" fill="${WHITE}" stroke="${FUR_EDGE}"/>
    <ellipse cx="131" cy="137" rx="7" ry="3.2" fill="${WHITE}" stroke="${FUR_EDGE}"/>
    <path d="M105 146 Q110 141 115 146 M125 146 Q130 141 135 146" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <circle cx="101" cy="154" r="5.5" fill="#ef8f80" opacity=".75"/>
    <circle cx="139" cy="154" r="5.5" fill="#ef8f80" opacity=".75"/>
    <ellipse cx="120" cy="168" rx="4" ry="2.6" fill="#8c2a2a"/>
    <path d="M120 158 C113 152 101 153 95 162 C103 165 113 165 120 161 Z" fill="${WHITE}" stroke="#bdbdbd"/>
    <path d="M120 158 C127 152 139 153 145 162 C137 165 127 165 120 161 Z" fill="${WHITE}" stroke="#bdbdbd"/>
    <circle cx="120" cy="153" r="5.5" fill="#ec9a86" stroke="${INK}" stroke-width=".8"/>
    <path d="M94 124 C95 96 112 80 134 80 C152 80 166 92 172 108 L160 112 C156 102 148 96 140 98 C148 106 148 116 146 124 Z" fill="${RED}" stroke="${INK}" stroke-width="2"/>
    <circle cx="168" cy="111" r="9" fill="${WHITE}" stroke="${FUR_EDGE}" stroke-width="1.5"/>
    <rect x="90" y="118" width="60" height="17" rx="8.5" fill="${WHITE}" stroke="${FUR_EDGE}" stroke-width="1.5"/>`;
}

// Q: Mamãe Noel, de óculos e coque com azevinho
function mrsClaus(suitName) {
  const hair = '#ecebf2';
  const hairEdge = '#a3a8ba';
  const collar = Array.from({ length: 8 }, (_, i) => `<circle cx="${92 + i * 8}" cy="208" r="7.5"/>`).join('');
  // A cabeça é desenhada um pouco mais para baixo (translate), para o pescoço não ficar comprido.
  return `
    <g transform="translate(0 10)">
      <ellipse cx="120" cy="146" rx="33" ry="33" fill="${hair}" stroke="${hairEdge}" stroke-width="1.5"/>
      <circle cx="120" cy="107" r="15" fill="${hair}" stroke="${hairEdge}" stroke-width="1.5"/>
      ${leaf(136, 101, -30, 0.8)}${leaf(140, 108, 20, 0.7)}${berries(132, 99, 2.6)}
    </g>
    <path d="${BODY}" fill="#b5122b" stroke="${INK}" stroke-width="2"/>
    <rect x="109" y="176" width="22" height="34" fill="${SKIN}" stroke="${INK}" stroke-width="1.5"/>
    <path d="M92 307 L96 238 C104 231 136 231 144 238 L148 307 Z" fill="${PAPER}" stroke="#d9cfc0" stroke-width="1.5"/>
    <path d="M96 248 H144" stroke="${GREEN}" stroke-width="3"/>
    ${badge(suitName, 120, 272, 13)}
    <g fill="${WHITE}" stroke="${FUR_EDGE}" stroke-width="1.5">${collar}</g>
    <g transform="translate(0 10)">
    <ellipse cx="120" cy="152" rx="23" ry="26" fill="${SKIN}" stroke="${INK}" stroke-width="1.5"/>
    <path d="M96 142 C98 122 110 116 120 118 C130 116 142 122 144 142 C138 132 128 130 120 135 C112 130 102 132 96 142 Z" fill="${hair}" stroke="${hairEdge}" stroke-width="1.5"/>
    <circle cx="110" cy="151" r="2.2" fill="${INK}"/>
    <circle cx="130" cy="151" r="2.2" fill="${INK}"/>
    <circle cx="110" cy="150" r="7.5" fill="#fff" fill-opacity=".2" stroke="#b8860b" stroke-width="2"/>
    <circle cx="130" cy="150" r="7.5" fill="#fff" fill-opacity=".2" stroke="#b8860b" stroke-width="2"/>
    <path d="M117.5 150 Q120 147 122.5 150" stroke="#b8860b" stroke-width="2" fill="none"/>
    <circle cx="102" cy="162" r="5" fill="#ef8f80" opacity=".75"/>
    <circle cx="138" cy="162" r="5" fill="#ef8f80" opacity=".75"/>
    <path d="M118 157 Q120 160 122 157" stroke="#c27b62" stroke-width="1.5" fill="none" stroke-linecap="round"/>
    <path d="M111 166 Q120 173 129 166" stroke="#9b2335" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <circle cx="97" cy="168" r="3.5" fill="${RED}" stroke="${GOLD}" stroke-width="1"/>
    <circle cx="143" cy="168" r="3.5" fill="${RED}" stroke="${GOLD}" stroke-width="1"/>
    </g>`;
}

// J: soldadinho quebra-nozes, de chapéu alto e boca de dentes
function nutcracker(suitName) {
  const belt = 'M64 232 L162 307 L180 307 L80 222 Z';
  const epaulette = (x) =>
    `<ellipse cx="${x}" cy="220" rx="17" ry="7" fill="${GOLD}" stroke="${INK}" stroke-width="1.5"/>` +
    `<path d="M${x - 13} 226 v7 M${x - 7} 227 v8 M${x} 227 v8 M${x + 7} 227 v8 M${x + 13} 226 v7" stroke="${GOLD}" stroke-width="2"/>`;
  const mustache = 'M120 165 C112 160 102 163 97 172 C101 169 106 169 110 171 C114 171 118 169 120 168 Z';
  return `
    <path d="${BODY}" fill="${RED}" stroke="${INK}" stroke-width="2"/>
    <path d="${belt}" fill="${WHITE}" stroke="${FUR_EDGE}"/>
    <path d="${mirror(belt)}" fill="${WHITE}" stroke="${FUR_EDGE}"/>
    <circle cx="120" cy="266" r="15" fill="${GOLD}" stroke="${INK}" stroke-width="1.5"/>
    ${badge(suitName, 120, 266, 10)}
    ${epaulette(70)}${epaulette(170)}
    <rect x="102" y="194" width="36" height="14" rx="3" fill="#1f1f1f" stroke="${GOLD}" stroke-width="1.5"/>
    <rect x="88" y="128" width="12" height="58" rx="6" fill="${WHITE}" stroke="${FUR_EDGE}"/>
    <rect x="140" y="128" width="12" height="58" rx="6" fill="${WHITE}" stroke="${FUR_EDGE}"/>
    <rect x="96" y="118" width="48" height="80" rx="12" fill="#f3cfa8" stroke="${INK}" stroke-width="1.8"/>
    <path d="M100 182 C104 196 112 202 120 202 C128 202 136 196 140 182 C134 188 128 190 120 190 C112 190 106 188 100 182 Z" fill="${WHITE}" stroke="${FUR_EDGE}"/>
    <ellipse cx="110" cy="141" rx="5.5" ry="6.5" fill="#fff" stroke="${INK}" stroke-width="1"/>
    <ellipse cx="130" cy="141" rx="5.5" ry="6.5" fill="#fff" stroke="${INK}" stroke-width="1"/>
    <circle cx="110" cy="142" r="3" fill="${INK}"/><circle cx="130" cy="142" r="3" fill="${INK}"/>
    <circle cx="109" cy="141" r="1" fill="#fff"/><circle cx="129" cy="141" r="1" fill="#fff"/>
    <path d="M103 131 Q110 126 117 131 M123 131 Q130 126 137 131" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="104" cy="158" r="6" fill="#e8606a" opacity=".85"/>
    <circle cx="136" cy="158" r="6" fill="#e8606a" opacity=".85"/>
    <path d="M116 143 L124 143 L126 161 Q120 165 114 161 Z" fill="#f0b98f" stroke="${INK}" stroke-width="1.2"/>
    <rect x="106" y="172" width="28" height="12" rx="2" fill="#fff" stroke="#8c2a2a" stroke-width="1.5"/>
    <path d="M113 172 v12 M120 172 v12 M127 172 v12 M106 178 h28" stroke="#c9c9c9" stroke-width="1"/>
    <path d="${mustache}" fill="${INK}"/>
    <path d="${mirror(mustache)}" fill="${INK}"/>
    <ellipse cx="120" cy="52" rx="7" ry="12" fill="${RED}" stroke="${INK}" stroke-width="1.2"/>
    <ellipse cx="120" cy="44" rx="4" ry="5" fill="${WHITE}"/>
    <rect x="94" y="62" width="52" height="60" rx="4" fill="#1d1d1f" stroke="${INK}" stroke-width="1.5"/>
    <rect x="92" y="60" width="56" height="7" rx="2" fill="${GOLD}" stroke="${INK}" stroke-width="1"/>
    <rect x="93" y="110" width="54" height="9" fill="${GOLD}" stroke="${INK}" stroke-width="1"/>
    <path d="M120 76 L123.5 85 L133 85 L125.5 91 L128.5 100 L120 94.5 L111.5 100 L114.5 91 L107 85 L116.5 85 Z" fill="${GOLD}" stroke="${INK}" stroke-width=".8"/>
    <path d="M94 119 Q120 131 146 119 L146 124 Q120 136 94 124 Z" fill="#111"/>`;
}

const COURTS = {
  K: { sky: ['#1b7a4a', '#0d4a2c'], flakeColor: '#fff', flakes: FLAKES, figure: santa },
  Q: { sky: ['#2a4c88', '#122347'], flakeColor: '#fff', flakes: FLAKES, figure: mrsClaus },
  J: { sky: ['#d6eef8', '#9fcde4'], flakeColor: '#fff', flakes: FLAKES, figure: nutcracker },
};

// ---------------------------------------------------------------------------
// Verso: árvore de Natal geométrica com estrela, entre faixas de bandeirinhas
// ---------------------------------------------------------------------------

const PARTY = ['#e63946', '#f4a261', '#e9c46a', '#2a9d8f', '#1d6fb8', '#7b2cbf', '#d62889', '#43aa8b', '#ff6b35'];

// Faixa de triângulos coloridos, uns para cima e outros para baixo, sem espaço entre eles.
function bunting(y0, y1) {
  const x0 = 14;
  const count = 9;
  const step = (W - 2 * x0) / count;
  let out = '';
  for (let i = 0; i < count; i++) {
    const a = x0 + i * step;
    out += `<path d="M${r2(a)} ${y0} H${r2(a + step)} L${r2(a + step / 2)} ${y1} Z" fill="${PARTY[i % PARTY.length]}"/>`;
    if (i < count - 1) out += `<path d="M${r2(a + step / 2)} ${y1} H${r2(a + step * 1.5)} L${r2(a + step)} ${y0} Z" fill="${PARTY[(i + 4) % PARTY.length]}"/>`;
  }
  // as pontas que sobram nos cantos
  out += `<path d="M${x0} ${y0} L${r2(x0 + step / 2)} ${y1} H${x0} Z" fill="${PARTY[8]}"/>`;
  out += `<path d="M${W - x0} ${y0} L${r2(W - x0 - step / 2)} ${y1} H${W - x0} Z" fill="${PARTY[2]}"/>`;
  return out;
}

// Um andar da árvore: triângulo com a borda de baixo em serrinha, e uma guirlanda em zigue-zague.
function tier(apex, base, halfWidth, fill, garland) {
  const teeth = Math.round(halfWidth / 7);
  const step = (2 * halfWidth) / teeth;
  let edge = '';
  for (let i = 1; i <= teeth; i++) {
    const x = CX + halfWidth - i * step;
    edge += ` L${r2(x + step / 2)} ${base - 7} L${r2(x)} ${base}`;
  }
  const shape = `M${CX} ${apex} L${CX + halfWidth} ${base}${edge} Z`;
  // guirlanda: zigue-zague que acompanha a largura do andar a 60% da altura
  const gy = apex + (base - apex) * 0.62;
  const gw = halfWidth * 0.62;
  const zig = Array.from({ length: 7 }, (_, i) => `${r2(CX - gw + (i * 2 * gw) / 6)} ${r2(gy + (i % 2 ? -5 : 5))}`).join(' L');
  return `<path d="${shape}" fill="${fill}" stroke="#0c4a22" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M${zig}" fill="none" stroke="${garland}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M${zig}" fill="none" stroke="#fff" stroke-width="1" stroke-linejoin="round" opacity=".7"/>`;
}

function star(cx, cy, outer, inner, attrs) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = ((i * 36 - 90) * Math.PI) / 180;
    const r = i % 2 ? inner : outer;
    return `${r2(cx + r * Math.cos(angle))} ${r2(cy + r * Math.sin(angle))}`;
  });
  return `<path d="M${points.join(' L')} Z" ${attrs}/>`;
}

function back() {
  // [ponta, base, meia largura, cor, cor da guirlanda], de baixo para cima (o de cima cobre o de baixo)
  const tiers = [
    [152, 252, 92, 'url(#verde4)', '#e63946'],
    [128, 216, 74, 'url(#verde3)', '#e9c46a'],
    [106, 180, 56, 'url(#verde2)', '#1d6fb8'],
    [86, 144, 38, 'url(#verde1)', '#d62889'],
  ];
  const greens = [
    ['#4cd07d', '#1e9e55'],
    ['#3fc070', '#17894a'],
    ['#35b465', '#147a41'],
    ['#2aa65a', '#0f6b38'],
  ];
  const defs = greens
    .map(([a, b], i) => `<linearGradient id="verde${i + 1}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`)
    .join('');
  // Bolinhas: duas perto da base de cada andar (abaixo da guirlanda)
  const balls = ['#e9c46a', '#e63946', '#d62889', '#2a9d8f'];
  const ornaments = tiers
    .flatMap(([apex, base, halfWidth], i) => [-1, 1].map((side) => [CX + side * halfWidth * 0.42, base - (base - apex) * 0.17, balls[(i + (side > 0 ? 1 : 0)) % balls.length]]))
    .map(([x, y, c]) => `<circle cx="${r2(x)}" cy="${r2(y)}" r="4.6" fill="${c}" stroke="#fff" stroke-width="1.2"/>`)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
  <!-- Verso do baralho de Natal: árvore geométrica. Desenhado para este projeto (tools/natal/baralho.mjs). -->
  <defs>${defs}</defs>
  <rect x="1" y="1" width="238" height="347" rx="13" fill="#fff" stroke="#c9c9c9" stroke-width="1.5"/>
  <rect x="14" y="16" width="212" height="317" rx="4" fill="${PAPER}"/>
  ${bunting(16, 40)}
  ${bunting(333, 309)}
  ${[...tiers].map((t) => tier(...t)).join('\n  ')}
  ${ornaments}
  <rect x="111" y="250" width="18" height="14" fill="#7a4a24" stroke="#4a2a12" stroke-width="1.2"/>
  <rect x="100" y="262" width="40" height="32" rx="2" fill="${RED}" stroke="#7a0f19" stroke-width="1.4"/>
  <path d="M120 262 V294 M100 278 H140" stroke="#e9c46a" stroke-width="4"/>
  ${star(CX, 76, 21, 9, `fill="#ffd23f" stroke="#e09f1f" stroke-width="2" stroke-linejoin="round"`)}
  ${star(CX, 77, 9, 3.8, `fill="${RED}"`)}
  <rect x="14" y="16" width="212" height="317" rx="4" fill="none" stroke="#e5ddcf" stroke-width="1"/>
</svg>
`;
}

// ---------------------------------------------------------------------------

mkdirSync(OUT, { recursive: true });
let count = 0;
for (const suitName of SUITS) {
  for (const rank of RANKS) {
    let svg;
    if (COURTS[rank]) svg = courtCard(rank, suitName, COURTS[rank]);
    else if (rank === 'A') svg = aceCard(suitName);
    else svg = pipCard(rank, suitName);
    writeFileSync(join(OUT, `${rank}-${suitName}.svg`), svg);
    count++;
  }
}
writeFileSync(join(OUT, 'verso.svg'), back());
console.log(`${count} cartas e o verso em ${OUT}`);
