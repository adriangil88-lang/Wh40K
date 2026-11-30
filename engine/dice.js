'use strict';
// 01.05 Dice. RNG semilla (mulberry32) o cola de resultados forzados (tests).
class Dice {
  constructor(seed = 1) { this.s = seed >>> 0; this.queue = []; this.log = []; }
  force(...vals) { this.queue.push(...vals); }
  d6() {
    let v;
    if (this.queue.length) v = this.queue.shift();
    else { this.s = (this.s + 0x6D2B79F5) >>> 0; let t = this.s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); v = 1 + Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * 6); }
    return v;
  }
  rollN(n) { const r = []; for (let i = 0; i < n; i++) r.push(this.d6()); return r; }
  // 01.05: D3 = D6 / 2 redondeando hacia arriba; 2D6 = suma; D6+k
  d3() { return Math.ceil(this.d6() / 2); }
  twoD6() { return this.d6() + this.d6(); }
  // Evalúa una expresión de característica aleatoria: "D6", "D3", "2D6", "D6+1", "3D3+2", o número
  expr(e) {
    if (typeof e === 'number') return e;
    const m = /^(\d*)D(3|6)([+-]\d+)?$/i.exec(String(e).trim());
    if (!m) { const n = Number(e); if (Number.isFinite(n)) return n; throw new Error('Expresión inválida: ' + e); }
    const n = m[1] ? +m[1] : 1; let t = 0;
    for (let i = 0; i < n; i++) t += m[2] === '3' ? this.d3() : this.d6();
    return t + (m[3] ? +m[3] : 0);
  }
}
module.exports = { Dice };
