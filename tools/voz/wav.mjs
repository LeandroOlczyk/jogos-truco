// Leitura/escrita mínima de WAV PCM (16/24/32 bits int ou 32 float), sempre como Float32 por canal.
import { readFileSync, writeFileSync } from 'node:fs';
export function readWav(path) {
  const b = readFileSync(path);
  let p = 12, fmt, data;
  while (p < b.length - 8) {
    const id = b.toString('ascii', p, p + 4), size = b.readUInt32LE(p + 4);
    if (id === 'fmt ') fmt = { format: b.readUInt16LE(p + 8), ch: b.readUInt16LE(p + 10), rate: b.readUInt32LE(p + 12), bits: b.readUInt16LE(p + 22) };
    if (id === 'data') { data = b.subarray(p + 8, p + 8 + size); break; }
    p += 8 + size + (size & 1);
  }
  if (fmt.format === 0xfffe) fmt.format = fmt.bits === 32 ? 3 : 1; // WAVE_FORMAT_EXTENSIBLE (assume PCM/float)
  const bps = fmt.bits / 8, frames = Math.floor(data.length / (bps * fmt.ch));
  const chans = Array.from({ length: fmt.ch }, () => new Float32Array(frames));
  for (let i = 0; i < frames; i++) for (let c = 0; c < fmt.ch; c++) {
    const o = (i * fmt.ch + c) * bps;
    let v;
    if (fmt.format === 3) v = data.readFloatLE(o);
    else if (bps === 2) v = data.readInt16LE(o) / 32768;
    else if (bps === 3) v = data.readIntLE(o, 3) / 8388608;
    else if (bps === 4) v = data.readInt32LE(o) / 2147483648;
    else v = (data[o] - 128) / 128;
    chans[c][i] = v;
  }
  return { rate: fmt.rate, chans };
}
export function writeWav(path, rate, chans) {
  const frames = chans[0].length, ch = chans.length;
  const b = Buffer.alloc(44 + frames * ch * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + frames * ch * 2, 4); b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(ch, 22); b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * ch * 2, 28); b.writeUInt16LE(ch * 2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(frames * ch * 2, 40);
  for (let i = 0; i < frames; i++) for (let c = 0; c < ch; c++)
    b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(chans[c][i] * 32767))), 44 + (i * ch + c) * 2);
  writeFileSync(path, b);
}
export const mono = (chans) => chans[0].map((_, i) => chans.reduce((s, c) => s + c[i], 0) / chans.length);
