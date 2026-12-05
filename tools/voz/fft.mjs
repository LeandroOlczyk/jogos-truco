// FFT radix-2 in-place (re, im)
export function fft(re, im, inverse = false) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (2 * Math.PI / len) * (inverse ? 1 : -1), wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0;
      for (let j = 0; j < len / 2; j++) { const a = i + j, b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr; } }
  }
  if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
export const hann = (n) => Float32Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
// espectro médio (LTAS) em dB, só nos quadros com energia
export function ltas(x, N = 2048, hop = 512, gate = 0.03) {
  const w = hann(N), acc = new Float64Array(N / 2); let count = 0;
  for (let i = 0; i + N < x.length; i += hop) {
    let e = 0; for (let j = 0; j < N; j++) e += x[i + j] ** 2; if (Math.sqrt(e / N) < gate) continue;
    const re = new Float32Array(N), im = new Float32Array(N);
    for (let j = 0; j < N; j++) re[j] = x[i + j] * w[j];
    fft(re, im); for (let k = 0; k < N / 2; k++) acc[k] += re[k] ** 2 + im[k] ** 2; count++;
  }
  return Array.from(acc, (v) => 10 * Math.log10(v / count + 1e-12));
}
// igual ao ltas, mas só nos quadros de vogal: poucos cruzamentos por zero (S, X e T cruzam muito)
export function ltasVoiced(x, N = 2048, hop = 512, gate = 0.03, maxZcr = 0.12) {
  const w = hann(N), acc = new Float64Array(N / 2); let count = 0;
  for (let i = 0; i + N < x.length; i += hop) {
    let e = 0, z = 0; for (let j = 0; j < N; j++) { e += x[i + j] ** 2; if (j && (x[i + j] >= 0) !== (x[i + j - 1] >= 0)) z++; }
    if (Math.sqrt(e / N) < gate || z / N > maxZcr) continue;
    const re = new Float32Array(N), im = new Float32Array(N);
    for (let j = 0; j < N; j++) re[j] = x[i + j] * w[j];
    fft(re, im); for (let k = 0; k < N / 2; k++) acc[k] += re[k] ** 2 + im[k] ** 2; count++;
  }
  return Array.from(acc, (v) => 10 * Math.log10(v / Math.max(1, count) + 1e-12));
}
