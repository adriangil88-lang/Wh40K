'use strict';
// Wazdakka Gutsmek — Full Throttle: "In your Command phase, select one Throttlerokkit Shokka Engine ability (see above). This unit has that ability until the start of your next Command phase."
// Turbo Engine / Shokk Attack Engine / Pulse Jet.
const U = require('./unit');
const ABIL = ['Turbo Engine', 'Shokk Attack Engine', 'Pulse Jet'];
const has = (u, n) => ((u.sheet && u.sheet.rules && u.sheet.rules.abilities) || []).some(a => String(a.name).toLowerCase() === n.toLowerCase());
function install(game) {
  game.hasThrottle = u => has(u, 'Full Throttle');
  game.on('startOfCommand', async (g, p) => {
    for (const u of g.units) {
      if (u.owner !== p || !g.hasThrottle(u) || u.location === 'gone' || !U.alive(u).length) continue;
      u.flags.throttle = null; if (u.flags.throttleElig) { u.flags.elig = (u.flags.elig || []).filter(o => o !== u.flags.throttleElig); u.flags.throttleElig = null; }   // hasta el inicio de tu próxima fase de Mando
    }
  });
  game.on('startOfCommand', async (g, p) => {
    for (const u of g.units) {
      if (u.owner !== p || !g.hasThrottle(u) || u.location === 'gone' || !U.alive(u).length) continue;
      const pick = await g.ask('throttleChoice', p, { unit: u, options: ABIL }, () => ABIL[0]); const ab = ABIL.includes(pick) ? pick : ABIL[0];
      u.flags.throttle = ab; await g.notify(`FULL THROTTLE: ${u.name} tiene ${ab} hasta el inicio de tu próxima fase de Mando.`, p);
      if (ab === 'Turbo Engine') { const o = { do: 'declare a charge', after: 'any' }; u.flags.elig = (u.flags.elig || []).concat(o); u.flags.throttleElig = o; }   // advance/fall-back no impide declarar carga
      if (ab === 'Shokk Attack Engine' && u.location === 'battlefield' && !g.engagedWith(u).length && await g.ask('useUnitAbility', p, { unit: u, ability: ab, text: 'In your Command phase, if this unit is unengaged, you can place this unit in strategic reserves.' }, () => false)) {
        u.location = 'reserves'; U.alive(u).forEach(x => { x.onBattlefield = false; }); u.flags.ingressRound1 = true; await g.notify(`${ab}: ${u.name} pasa a Strategic Reserves.`, p);
      }
    }
  });
}
module.exports = { install, ABIL };
