// Envelope de energia e altura (f0, pelo algoritmo YIN) a cada 10 ms.
import { readWav, mono } from './wav.mjs';
export function yin(x, rate, minF = 70, maxF = 700, thr = 0.15) {
  const maxLag = Math.floor(rate / minF), minLag = Math.floor(rate / maxF), W = maxLag;
  if (x.length < W + maxLag) return 0;
  const d = new Float32Array(maxLag + 1);
  for (let tau = 1; tau <= maxLag; tau++) { let s = 0; for (let i = 0; i < W; i++) { const v = x[i] - x[i + tau]; s += v * v; } d[tau] = s; }
  let run = 0; const cm = new Float32Array(maxLag + 1); cm[0] = 1;
  for (let tau = 1; tau <= maxLag; tau++) { run += d[tau]; cm[tau] = d[tau] * tau / (run || 1); }
  for (let tau = minLag; tau <= maxLag; tau++) {
    if (cm[tau] < thr) { while (tau + 1 <= maxLag && cm[tau + 1] < cm[tau]) tau++;
      const a = cm[tau - 1], b = cm[tau], c = cm[tau + 1] ?? b; const p = tau + (a - c) / (2 * (a - 2 * b + c) || 1);
      return rate / p; }
  }
  return 0;
}
export function track(x, rate, hop = 0.01) {
  const H = Math.round(rate * hop), out = [];
  const W = Math.floor(rate / 70) * 2;
  for (let i = 0; i + W < x.length; i += H) {
    const seg = x.subarray(i, i + W);
    let e = 0; for (let j = 0; j < H; j++) e += x[i + j] ** 2; e = Math.sqrt(e / H);
    out.push({ t: i / rate, rms: e, f0: e > 0.02 ? yin(seg, rate) : 0 });
  }
  return out;
}
if (process.argv[1].endsWith('pitch.mjs')) {
  const { rate, chans } = readWav(process.argv[2]);
  const x = mono(chans);
  const fr = track(x, rate);
  const step = Number(process.argv[3] ?? 2);
  for (let k = 0; k < fr.length; k += step) {
    const f = fr[k];
    const bar = '#'.repeat(Math.round(f.rms * 120));
    console.log(f.t.toFixed(2).padStart(5), (f.f0 ? f.f0.toFixed(0) : '-').padStart(4), bar);
  }
}
