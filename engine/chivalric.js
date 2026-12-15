'use strict';
// IMPERIAL KNIGHTS — Code Chivalric (Oath = Deed + Quality) y Honoured. Texto: Faction Pack Imperial Knights 11.1 (Wahapedia 11ª).
const U = require('./unit');
const DEEDS = [
  { id: 'tyrant', name: 'We vow to lay low the tyrant...', rng: '1-2' },
  { id: 'realm', name: 'We swear to reclaim the realm...', rng: '3-4' },
  { id: 'tally', name: 'We pledge to reap a great tally...', rng: '5-6' } ];
const QUALS = [
  { id: 'valour', name: '...with our martial valour risen over all.', rng: '1-2' },
  { id: 'eager', name: '...and we are eager for the challenge.', rng: '3-4' },
  { id: 'legacy', name: '...yet shall our legacy be unsullied.', rng: '5-6' } ];
const bucket = r => (r <= 2 ? 0 : r <= 4 ? 1 : 2);
const RANDOM = 'Aleatorio (D6)';
function install(game, p) {
  const mkEff = (...a) => require('./detrules').mkEff(...a);
  const pl = game.players[p]; pl.oaths = pl.oaths || []; pl.honoured = false; let tyrantTarget = null, destroyedRound = 0;
  const knights = () => game.units.filter(u => u.owner === p && ((u.sheet && u.sheet.rules && u.sheet.rules.faction) || []).some(a => String(a).toLowerCase() === 'code chivalric'));
  const applyQuality = (q) => { for (const u of knights()) {
    if (q.id === 'valour') continue;   // se aplica al seleccionar la unidad para disparar/combatir (flags.freeRr)
    if (q.id === 'eager') mkEff(game, p, 'Code Chivalric – ' + q.name, u, [{ k: 'unit.stat', stat: 'M', n: 2 }, { k: 'unit.flag', flag: 'advRollBonus', val: 1 }, { k: 'unit.chargeMod', n: 1 }], 'battle');
    else mkEff(game, p, 'Code Chivalric – ' + q.name, u, [{ k: 'unit.stat', stat: 'OC', n: 2 }, { k: 'unit.stat', stat: 'Ld', n: -1 }], 'battle'); } };
  const pickFrom = async (list, label, taken) => { const avail = list.filter(x => !taken.includes(x.id)); if (!avail.length) return null;
    const opts = avail.map(x => `${x.name} (D6 ${x.rng})`).concat([RANDOM]); const c = await game.ask('chooseAbilityOption', p, { ability: `Code Chivalric – ${label}`, options: opts }, () => opts[0]); const ch = opts.includes(c) ? c : opts[0];
    if (ch !== RANDOM) return { item: avail[opts.indexOf(ch)], rand: false };
    let r = game.dice.d6(), it = list[bucket(r)]; await game.notify(`Code Chivalric: ${label} aleatorio, dado ${r} → ${it.name}`, p);
    if (taken.includes(it.id)) { const o2 = avail.map(x => x.name); const c2 = await game.ask('chooseAbilityOption', p, { ability: `Code Chivalric – ${label} (ya elegido; elige uno no elegido)`, options: o2 }, () => o2[0]); it = avail[o2.indexOf(c2)] || avail[0]; }
    return { item: it, rand: true }; };
  const determine = async (additional) => {
    const d = await pickFrom(DEEDS, 'Deed', pl.oaths.map(o => o.deed.id)); const q = await pickFrom(QUALS, 'Quality', pl.oaths.map(o => o.quality.id));
    if (!d || !q) { if (additional) await game.notify('Heroes of Legend: no puedes determinar un Oath adicional (ya elegiste todos los Deeds o todas las Qualities).', p); return null; }
    const oath = { deed: d.item, quality: q.item, rand: d.rand || q.rand, additional: !!additional, fulfilled: false }; pl.oaths.push(oath);
    await game.notify(`Code Chivalric: tu Oath es «${oath.deed.name}» / «${oath.quality.name}». La Quality se aplica a tu ejército hasta el final de la batalla.`, p);
    applyQuality(oath.quality);
    if (oath.deed.id === 'tyrant') { const foes = game.units.filter(e => e.owner !== p && e.location !== 'destroyed' && U.alive(e).some(m => U.modelKw(m).includes('CHARACTER') || U.unitKeywords(e).has('CHARACTER')));
      if (foes.length) { const c = foes.length === 1 ? foes[0] : await game.ask('selectEnemyUnit', p, { units: foes, reason: 'Code Chivalric: elige un modelo CHARACTER enemigo', optional: false }, () => foes[0]); const t = foes.includes(c) ? c : foes[0];
        oath.target = U.alive(t).find(m => U.modelKw(m).includes('CHARACTER')) || U.alive(t)[0]; await game.notify(`Code Chivalric: el modelo CHARACTER enemigo elegido es de ${t.name}.`, p); } }
    return oath; };
  const fulfil = async (oath) => { oath.fulfilled = true;
    if (oath.additional) { pl.cp += 1; await game.notify(`Code Chivalric: Deed de Oath adicional completado: ganas 1 CP.`, p); }
    else { pl.honoured = true; const n = oath.rand ? 2 : 1; pl.cp += n;   // v1.7: 1CP, o 2CP si el Deed y/o la Quality se eligieron al azar (excepción al límite de CP por ronda)
     await game.notify(`Code Chivalric: Deed completado; tu ejército es Honoured hasta el final de la batalla y ganas ${n} CP.`, p); } };
  const open = () => pl.oaths.filter(o => !o.fulfilled);
  game.on('startOfBattle', async () => { if (!pl.oaths.length) await determine(false); });
  game.on('unitDestroyed', async (g, u) => { if (u.owner !== p) destroyedRound++; });
  game.on('endOfRound', async () => { for (const o of open()) if (o.deed.id === 'tally' && destroyedRound > game.round) await fulfil(o); destroyedRound = 0; });
  game.on('endOfTurn', async (g, who) => { for (const o of open()) {
    if (o.deed.id === 'tyrant' && o.target && (o.target.destroyed || !o.target.onBattlefield && !U.alive(o.target.unit).includes(o.target))) await fulfil(o);
    else if (o.deed.id === 'realm' && who !== p) { if (g.updateObjectives) g.updateObjectives(); const ob = g.scenario.objectives || []; if (ob.filter(x => x.controller === p).length > ob.filter(x => x.controller === 1 - p).length) await fulfil(o); } } });
  game.on('unitSelectedToShoot', async (g, u, who) => { if (u.owner !== p) return; const n = pl.oaths.filter(o => o.quality.id === 'valour').length; if (n && knights().includes(u)) { u.flags.freeRr = { hit: 1, wound: 1 }; } });
  game.on('unitSelectedToFight', async (g, u, who) => { if (u.owner !== p) return; const n = pl.oaths.filter(o => o.quality.id === 'valour').length; if (n && knights().includes(u)) { u.flags.freeRr = { hit: 1, wound: 1 }; } });
  game.on('startOfCommand', async (g, who) => { if (who !== p || pl.detachment === undefined && game.players[p].detachment !== 'Questoris Companions') return; if (game.players[p].detachment !== 'Questoris Companions') return;
    const last = pl.oaths[pl.oaths.length - 1]; if (!last || !last.fulfilled) return; await determine(true); });
}
module.exports = { install, DEEDS, QUALS };
