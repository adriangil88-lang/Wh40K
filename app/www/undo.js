'use strict';
// Deshacer acciones de tu turno (#58).
// El motor es una pila de llamadas asíncronas, así que no se puede "rebobinar": se RECONSTRUYE la partida desde el inicio
// y se reproducen las decisiones registradas (las tuyas y las de la IA) hasta el punto elegido. Las tiradas hasta ese punto
// salen idénticas (misma semilla); al llegar al punto, el generador de dados se re-siembra: lo que ocurra después puede
// cambiar (el azar NO se restaura), así que una ventaja que el rival obtuvo por una tirada puede no repetirse.
(function (root) {
  function Runner(o) {            // o: {N, newGame(), local(k,p,pl,def,g), notify(msg,g), label(k,pl,g), mine, snapshot(g), onGame(g)}
    const N = o.N, mine = o.mine || 0, REQ = { undo: 'req' }, S = { rec: null, g: null, REQ, undos: 0 };
    async function once(pre) {
      const g = o.newGame(); S.g = g; const rec = S.rec = { answers: [], cps: [], nots: 0, live: false, broken: false };
      const d6 = g.dice.d6.bind(g.dice); g.dice.n = 0; g.dice.d6 = function () { g.dice.n++; return d6(); };
      S.replaying = () => rec.answers.length < pre.answers.length || rec.nots < pre.nots;
      g.askFn = async (k, p, pl, def) => {
        const seq = rec.answers.length;
        if (seq < pre.answers.length) {                       // reproducción de lo ya decidido
          const a = pre.answers[seq]; if (a.k !== k || a.p !== p) throw new Error(`Deshacer: la reproducción diverge en la decisión #${seq} (${k}/${p} ≠ ${a.k}/${a.p})`);
          rec.answers.push(a); return N.decode(g, pl, a.a);
        }
        if (!rec.live) { rec.live = true; if (pre.reseed) g.dice.s = (Math.random() * 4294967296) >>> 0; }   // el azar NO se restaura
        if (p === mine && g.active === mine) { let label = k; try { label = o.label(k, pl, g); } catch (e) {} rec.cps.push({ idx: seq, nots: rec.nots, turn: g.turn, round: g.round, phase: g.phase, label, dice: g.dice.n, snap: o.snapshot(g), trace: o.traceLen ? o.traceLen() : 0 }); }
        const r = await o.local(k, p, pl, def, g), ans = r === undefined ? def() : r;
        try { rec.answers.push({ k, p, a: N.encode(g, pl, ans) }); } catch (e) { rec.broken = true; rec.answers.push({ k, p, a: null }); }
        if (o.onAnswer) { try { o.onAnswer(rec, g); } catch (e) {} }
        return ans;
      };
      g.notifyFn = async (m, who) => { const n = ++rec.nots; if (n <= pre.nots) return; return o.notify(m, g, who); };
      if (o.onGame) o.onGame(g, pre);
      await g.setupBattle(0); await g.playBattle(); return g;
    }
    // puntos a los que se puede volver: decisiones propias anteriores de ESTE turno (la actual es el punto presente)
    S.options = () => { const r = S.rec, g = S.g; if (!r || r.broken || !g) return []; return r.cps.filter(c => c.idx < r.answers.length && c.turn === g.turn).slice(-25).reverse(); };
    S.can = () => S.options().length > 0;
    S.request = cp => ({ undo: true, pre: { answers: S.rec.answers.slice(0, cp.idx), nots: cp.nots, reseed: true, trace: cp.trace } });
    S.run = async pre0 => { let pre = pre0 || { answers: [], nots: 0, reseed: false }; for (;;) { try { return await once(pre); } catch (e) { if (e && e.undo) { pre = e.pre; S.undos++; if (o.onUndo) o.onUndo(pre); continue; } throw e; } } };
    return S;
  }
  const api = { Runner }; if (typeof module !== 'undefined') module.exports = api; else root.WHUndoCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
