// Transforma um trecho de voz falada num grito com o tom e o timbre de uma referência.
// 1) PSOLA: sobe a altura (f0) mantendo as vogais e estica a vogal tônica;
//    pulsos alternados mais fracos e levemente deslocados = "voz rachada" (sub-harmônicos);
// 2) STFT: desloca formantes (alpha), iguala o espectro médio ao da referência,
//    injeta ruído proporcional ao espectro (rouquidão);
// 3) saturação (tanh), volume igual ao da referência, fades.
import { readFileSync, writeFileSync } from 'node:fs';
import { readWav, writeWav, mono } from './wav.mjs';
import { fft, hann, ltas, ltasVoiced } from './fft.mjs';
import { yin } from './pitch.mjs';

const A = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, ...v] = a.split('='); return [k, v.join('=')]; }));
const num = (k, d) => (A[k] !== undefined ? Number(A[k]) : d);
const RATE = 44100;
const src = readWav(A.src), ref = mono(readWav(A.ref).chans);
if (src.rate !== RATE) throw new Error('fonte precisa ser 44100 Hz');
const all = mono(src.chans);
const from = num('from'), to = num('to');
const pad = Math.round(0.03 * RATE);
const off = Math.round(from * RATE) - pad;
let x = all.slice(off, Math.round(to * RATE) + pad);
const tSrc = (i) => (i + off) / RATE; // tempo no arquivo original
// boost=ini:fim:dB (tempo no arquivo original): reforça uma sílaba fraca (ex.: o "ze" de doze)
if (A.boost) {
  const [b0, b1, db] = A.boost.split(':').map(Number), g = 10 ** (db / 20), r = 0.02;
  x = x.map((v, i) => { const t = tSrc(i); const w = t < b0 - r || t > b1 + r ? 0 : t < b0 ? (t - b0 + r) / r : t > b1 ? (b1 + r - t) / r : 1; return v * (1 + (g - 1) * w); });
}
const peakIn = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0); x = x.map((v) => v / peakIn);

// ---------- 1. altura (f0) a cada 5 ms ----------
const HOP = 220, WIN = 1300;
const frames = [];
let rmsMax = 0;
for (let i = 0; i + WIN < x.length; i += HOP) {
  let e = 0; for (let j = 0; j < WIN; j++) e += x[i + j] ** 2; e = Math.sqrt(e / WIN);
  rmsMax = Math.max(rmsMax, e);
  frames.push({ c: i + WIN / 2, rms: e, f0: yin(x.subarray(i, i + WIN), RATE, 70, 420, 0.15) });
}
for (const f of frames) if (f.rms < rmsMax * num('gate', 0.12)) f.f0 = 0;
// continuidade: saltos de oitava viram metade/dobro do quadro anterior
let prev = 0;
for (const f of frames) {
  if (!f.f0) continue;
  if (prev) { while (f.f0 > prev * 1.6) f.f0 /= 2; while (f.f0 < prev / 1.6) f.f0 *= 2; }
  prev = f.f0;
}
// mediana de 5 e preenchimento de buracos curtos
const med = frames.map((f, k) => {
  if (!f.f0) return 0;
  const w = frames.slice(Math.max(0, k - 2), k + 3).map((g) => g.f0).filter(Boolean).sort((a, b) => a - b);
  return w[Math.floor(w.length / 2)];
});
med.forEach((v, k) => (frames[k].f0 = v));
for (let k = 1; k < frames.length; k++) {
  if (frames[k].f0 || !frames[k - 1].f0) continue;
  let e = k; while (e < frames.length && !frames[e].f0) e++;
  if (e < frames.length && e - k <= 6) for (let j = k; j < e; j++) frames[j].f0 = frames[k - 1].f0 + ((frames[e].f0 - frames[k - 1].f0) * (j - k + 1)) / (e - k + 1);
}
const frameAt = (i) => frames[Math.max(0, Math.min(frames.length - 1, Math.round((i - WIN / 2) / HOP)))];
const peakS = Math.max(...frames.map((f) => f.f0));

// ---------- 2. marcas de pulso (análise) ----------
// sinal suavizado (passa-baixa) para achar o pico de cada período sem pular de pico em pico
const lp = new Float32Array(x.length); { let a = 0, b = 0; const k = 0.12; for (let i = 0; i < x.length; i++) { a += k * (x[i] - a); b += k * (a - b); lp[i] = b; } }
const marks = [];
for (let i = 0; i < x.length;) {
  const f = frameAt(i);
  if (f.f0) {
    const T = RATE / f.f0;
    const lo = Math.max(0, Math.round(i - (marks.at(-1)?.voiced ? 0.3 * T : 0))), hi = Math.min(x.length - 1, Math.round(i + (marks.at(-1)?.voiced ? 0.3 * T : T)));
    let p = lo; for (let j = lo; j <= hi; j++) if (lp[j] > lp[p]) p = j;
    marks.push({ pos: p, T, voiced: true });
    i = p + T;
  } else { marks.push({ pos: Math.round(i), T: HOP, voiced: false }); i += HOP; }
}
let mi = 0;
const nearest = (t) => { while (mi + 1 < marks.length && Math.abs(marks[mi + 1].pos - t) <= Math.abs(marks[mi].pos - t)) mi++; return marks[mi]; };
const rewind = () => (mi = 0);

// ---------- 3. síntese PSOLA ----------
const peakT = num('f0', 500), gamma = num('gamma', 0.6);
const ratioAt = (f0) => (peakT * Math.pow(f0 / peakS, gamma)) / f0;
const sa = num('sa', 0), sb = num('sb', 0), sk = num('stretch', 1), ramp = 0.03;
const stretchAt = (i) => {
  const t = tSrc(i); if (sk === 1 || t < sa - ramp || t > sb + ramp) return 1;
  const r = t < sa ? (t - (sa - ramp)) / ramp : t > sb ? (sb + ramp - t) / ramp : 1;
  return 1 + (sk - 1) * Math.max(0, Math.min(1, r));
};
const shimmer = num('shimmer', 0.35), jitter = num('jitter', 0.04), rjit = num('rjit', 0.02), unv = num('unv', 1);
// mark=t (tempo no original): em que ponto do arquivo final ele cai (para o murro da 2ª sílaba)
const markSrc = A.mark !== undefined ? Number(A.mark) * RATE - off : null; let markOut = null;
// `scale` multiplica a altura: 0.5 gera a mesma fala uma oitava abaixo (camada de peito)
function psola(scale, track) {
rewind();
const y0 = new Float32Array(Math.round(x.length * Math.max(1, sk) * 1.3 / Math.min(1, ratioAt(peakS) * scale)) + RATE);
let ts = marks[0].pos, ta = marks[0].pos, k = 0;
while (ta < x.length - 1 && ts < y0.length - 2 * RATE / 50) {
  const m = nearest(ta);
  let Ts = m.voiced ? m.T / (ratioAt(RATE / m.T) * scale) : m.T;
  // jitter alternado (sub-harmônico, "voz rachada") + aleatório (borra os harmônicos agudos: rouquidão)
  if (m.voiced) Ts *= 1 + jitter * (k % 2 ? 1 : -1) + rjit * (Math.random() - 0.5);
  const H = Math.round(m.voiced ? Math.min(m.T, 2 * Ts) : m.T);
  // consoantes surdas (S, T, C) mais baixas: no grito quem manda é a vogal
  const g = (m.voiced ? (k % 2 ? 1 : 1 - shimmer) : unv) * (Ts / H);
  const c = Math.round(ts);
  for (let j = -H; j < H; j++) {
    const si = m.pos + j; if (si < 0 || si >= x.length || c + j < 0) continue;
    y0[c + j] += g * (0.5 + 0.5 * Math.cos((Math.PI * j) / H)) * x[si];
  }
  ts += Ts; ta += Ts / stretchAt(ta); k++;
  if (track && markSrc !== null && markOut === null && ta >= markSrc) markOut = ts;
}
return y0.subarray(0, Math.round(ts) + 2048);
}
let y = psola(1, true);
// octave=dB: mistura a mesma fala uma oitava abaixo (voz grave e "grande")
if (A.octave !== undefined) {
  const low = psola(0.5, false), g = 10 ** (Number(A.octave) / 20);
  const mix = new Float32Array(Math.max(y.length, low.length));
  for (let i = 0; i < mix.length; i++) mix[i] = (y[i] ?? 0) + g * (low[i] ?? 0);
  y = mix;
}

// ---------- 4. STFT: formantes, equalização, rouquidão ----------
const N = 2048, HP = 256, win = hann(N), LIFT = num('lift', 45);
function spectral(sig, { alpha = 1, eqDb = null, rough = 0 }) {
  const out = new Float32Array(sig.length + N), norm = new Float32Array(sig.length + N);
  const re = new Float32Array(N), im = new Float32Array(N), cre = new Float32Array(N), cim = new Float32Array(N);
  for (let s = -N / 2; s < sig.length; s += HP) {
    for (let j = 0; j < N; j++) { const v = sig[s + j] ?? 0; re[j] = v * win[j]; im[j] = 0; }
    fft(re, im);
    const mag = new Float32Array(N / 2 + 1), ph = new Float32Array(N / 2 + 1);
    for (let b = 0; b <= N / 2; b++) { mag[b] = Math.hypot(re[b], im[b]); ph[b] = Math.atan2(im[b], re[b]); }
    // envelope espectral por cepstro
    for (let b = 0; b < N; b++) { const bb = b <= N / 2 ? b : N - b; cre[b] = Math.log(mag[bb] + 1e-7); cim[b] = 0; }
    fft(cre, cim, true);
    for (let q = 0; q < N; q++) if (q > LIFT && q < N - LIFT) { cre[q] = 0; cim[q] = 0; }
    fft(cre, cim);
    const env = Float32Array.from({ length: N / 2 + 1 }, (_, b) => Math.exp(cre[b]));
    for (let b = 0; b <= N / 2; b++) {
      const sb2 = b / alpha, b0 = Math.floor(sb2), fr = sb2 - b0;
      const ew = b0 + 1 <= N / 2 ? env[b0] * (1 - fr) + env[b0 + 1] * fr : env[N / 2];
      const gain = eqDb ? 10 ** (eqDb[b] / 20) : 1;
      const m2 = (mag[b] / env[b]) * ew * gain;
      const f = (b * RATE) / N;
      const r = rough * (f < 1500 ? 0.3 + 0.7 * (f / 1500) : Math.min(1.8, f / 1500));
      const psi = Math.random() * 2 * Math.PI;
      re[b] = m2 * Math.cos(ph[b]) + r * m2 * Math.cos(psi);
      im[b] = m2 * Math.sin(ph[b]) + r * m2 * Math.sin(psi);
      if (b > 0 && b < N / 2) { re[N - b] = re[b]; im[N - b] = -im[b]; }
    }
    im[0] = 0; im[N / 2] = 0;
    fft(re, im, true);
    for (let j = 0; j < N; j++) { const o = s + j; if (o < 0) continue; out[o] += re[j] * win[j]; norm[o] += win[j] * win[j]; }
  }
  return out.map((v, i) => (norm[i] > 1e-3 ? v / norm[i] : 0)).subarray(0, sig.length);
}
const alpha = num('alpha', 1.12);
const y1 = spectral(y, { alpha });
// equalização: diferença entre o espectro médio da referência e o nosso, suavizada em 1 oitava
// A curva sai da calibração (a mesma palavra, TRUCO, nas duas vozes: a diferença é só o timbre)
// e é reaproveitada nas outras palavras com loadeq=, para não depender das consoantes de cada uma.
const y1peak = y1.reduce((m, u) => Math.max(m, Math.abs(u)), 0);
// target=f:dB,f:dB...: curva desenhada (ex.: voz gritada e grave) no lugar do espectro da referência
const curve = A.target ? A.target.split(',').map((p) => p.split(':').map(Number)) : null;
const fromCurve = (f) => { if (f <= curve[0][0]) return curve[0][1]; for (let c = 1; c < curve.length; c++) if (f <= curve[c][0]) { const [f0, d0] = curve[c - 1], [f1, d1] = curve[c]; return d0 + ((d1 - d0) * Math.log(f / f0)) / Math.log(f1 / f0); } return curve.at(-1)[1]; };
const Lr = curve ? Array.from({ length: N / 2 }, (_, b) => fromCurve(Math.max(20, (b * RATE) / N))) : ltas(ref, N, 512, 0.03);
// eqmode=voiced: mede só as vogais de cada palavra (para cada uma ficar igualmente "projetada")
const Ly = (A.eqmode === 'voiced' ? ltasVoiced : ltas)(y1.map((v) => v / y1peak), N, 512, 0.03);
const fb = (b) => Math.max(40, (b * RATE) / N);
const raw = Lr.map((v, b) => v - Ly[b]);
const eq = new Float32Array(N / 2 + 1);
for (let b = 0; b <= N / 2; b++) {
  const f = fb(b); let s = 0, n = 0;
  for (let c = 1; c < N / 2; c++) { const fc = fb(c); if (fc >= f / Math.SQRT2 && fc <= f * Math.SQRT2 && fc <= 11000) { s += raw[c]; n++; } }
  eq[b] = n ? s / n : 0;
}
const ref1k = eq[Math.round((1000 * N) / RATE)];
for (let b = 0; b <= N / 2; b++) eq[b] = Math.max(-num('eqmax', 14), Math.min(num('eqmax', 14), eq[b] - ref1k));
if (A.saveeq) writeFileSync(A.saveeq, JSON.stringify(Array.from(eq)));
if (A.loadeq) JSON.parse(readFileSync(A.loadeq, 'utf8')).forEach((v, b) => (eq[b] = v));
let z = spectral(y, { alpha, eqDb: eq, rough: num('rough', 0.45) });

// ---------- 5. passa-altas, saturação, volume, corte e fades ----------
// passa-altas (biquad, 2 vezes = 24 dB/oitava): tira o grave abaixo do f0 do grito
function highpass(sig, fc) {
  const w0 = (2 * Math.PI * fc) / RATE, q = Math.SQRT1_2, al = Math.sin(w0) / (2 * q), cs = Math.cos(w0);
  const b0 = (1 + cs) / 2, b1 = -(1 + cs), b2 = b0, a0 = 1 + al, a1 = -2 * cs, a2 = 1 - al;
  const o = new Float32Array(sig.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < sig.length; i++) { const v = (b0 * sig[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = sig[i]; y2 = y1; y1 = v; o[i] = v; }
  return o;
}
const hpf = num('hp', 260); z = highpass(highpass(z, hpf), hpf);
let pk = z.reduce((m, v) => Math.max(m, Math.abs(v)), 0); z = z.map((v) => v / pk);
// saturação em paralelo (sat = quanto do sinal saturado entra): rosna sem embolar as palavras
const drive = num('drive', 2.5), sat = num('sat', 1);
z = z.map((v) => (1 - sat) * v + (sat * Math.tanh(drive * v)) / Math.tanh(drive));
// comp=limiarDb: compressor (ataque 5 ms, soltura 80 ms, razão 4:1): voz densa e "na cara"
if (A.comp !== undefined) {
  const thr = 10 ** (Number(A.comp) / 20), at = Math.exp(-1 / (0.005 * RATE)), rl = Math.exp(-1 / (0.08 * RATE));
  let env = 0;
  z = z.map((v) => {
    const a = Math.abs(v); env = a > env ? at * env + (1 - at) * a : rl * env + (1 - rl) * a;
    const g = env > thr ? Math.pow(env / thr, 1 / 4 - 1) : 1;
    return v * g;
  });
  const pc = z.reduce((m, v) => Math.max(m, Math.abs(v)), 0); z = z.map((v) => v / pc);
}
// deess=dB: "de-esser" — depois da compressão, abaixa os trechos de S/X (muitos cruzamentos por zero)
if (A.deess !== undefined) {
  const F = 441, cut = 10 ** (-Number(A.deess) / 20), gains = [];
  for (let i = 0; i < z.length; i += F) {
    let zc = 0; for (let j = i + 1; j < Math.min(z.length, i + F); j++) if ((z[j] >= 0) !== (z[j - 1] >= 0)) zc++;
    gains.push(zc / F > 0.15 ? cut : 1);
  }
  let g = 1; const sm = Math.exp(-1 / (0.008 * RATE)); // rampa de ~8 ms entre os trechos
  z = z.map((v, i) => { g = sm * g + (1 - sm) * gains[Math.floor(i / F)]; return v * g; });
}
const rmsActive = (s) => { let a = 0, n = 0; for (let i = 0; i + 441 < s.length; i += 441) { let e = 0; for (let j = 0; j < 441; j++) e += s[i + j] ** 2; e = Math.sqrt(e / 441); if (e > 0.05) { a += e * e; n++; } } return Math.sqrt(a / Math.max(1, n)); };
const loud = rmsActive(ref) / rmsActive(z); z = z.map((v) => v * loud);
// limit: limitador suave — só arredonda os picos acima de 0,75 (o volume geral fica igual ao da referência)
if (A.limit) z = z.map((v) => { const a = Math.abs(v); return a <= 0.75 ? v : Math.sign(v) * (0.75 + 0.22 * Math.tanh((a - 0.75) / 0.22)); });
pk = z.reduce((m, v) => Math.max(m, Math.abs(v)), 0); if (pk > 0.97) z = z.map((v) => (v * 0.97) / pk);
// room=mistura: sala curta (reverb de Schroeder: 4 filtros pente + 2 passa-tudo)
if (A.room) {
  const wet = Number(A.room), tail = new Float32Array(z.length + Math.round(0.5 * RATE)); tail.set(z);
  const combs = [1557, 1617, 1491, 1422].map((d) => ({ d, buf: new Float32Array(d), i: 0, lp: 0 }));
  const aps = [225, 556].map((d) => ({ d, buf: new Float32Array(d), i: 0 }));
  const out = new Float32Array(tail.length);
  for (let n = 0; n < tail.length; n++) {
    let s = 0;
    for (const c of combs) { const o = c.buf[c.i]; c.lp = o * 0.7 + c.lp * 0.3; c.buf[c.i] = tail[n] + c.lp * 0.72; c.i = (c.i + 1) % c.d; s += o; }
    for (const a of aps) { const o = a.buf[a.i]; const v = -s * 0.5 + o; a.buf[a.i] = s + o * 0.5; a.i = (a.i + 1) % a.d; s = v; }
    out[n] = tail[n] + wet * s * 0.25;
  }
  z = out;
  const pr = z.reduce((m, v) => Math.max(m, Math.abs(v)), 0); if (pr > 0.97) z = z.map((v) => (v * 0.97) / pr);
}
// corta: começa 40 ms antes do ataque (como a referência) e termina quando cai 40 dB
pk = z.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
let first = z.findIndex((v) => Math.abs(v) > pk * 0.1); let last = z.length - 1; while (last > 0 && Math.abs(z[last]) < pk * 0.01) last--;
first = Math.max(0, first - Math.round(0.04 * RATE)); last = Math.min(z.length, last + Math.round(0.03 * RATE));
z = z.slice(first, last);
const fi = Math.round(0.004 * RATE), fo = Math.round(0.06 * RATE);
for (let i = 0; i < fi; i++) z[i] *= i / fi;
for (let i = 0; i < fo; i++) z[z.length - 1 - i] *= i / fo;
writeWav(A.out, RATE, [z]);
if (markOut !== null) console.log(`   marca ${A.mark}s → ${Math.round(((markOut - first) / RATE) * 1000)} ms no arquivo final`);
const vf = frames.filter((f) => f.f0);
console.log(A.out.split('/').pop(), `dur ${(z.length / RATE).toFixed(2)}s | f0 fonte ${Math.round(Math.min(...vf.map((f) => f.f0)))}-${Math.round(peakS)} → alvo pico ${peakT} | eq 200:${eq[9].toFixed(0)} 500:${eq[23].toFixed(0)} 2k:${eq[93].toFixed(0)} 4k:${eq[186].toFixed(0)} 8k:${eq[372].toFixed(0)}`);
