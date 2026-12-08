'use strict';
const { Game } = require('./game'); require('./phase_move'); require('./phase_adv'); require('./combat'); require('./phase_fight'); require('./phase_misc'); require('./boarding').install(require('./game').Game.prototype, require('./terrain'));
const strat = require('./strat'); const U = require('./unit'); const { Dice } = require('./dice');
module.exports = { Game, strat, U, Dice, A: require('./attack'), T: require('./terrain'), W: require('./weapons'), asks: require('./asks'), AI: require('./ai'), M: require('./missions'), S: require('./secondaries'), layouts: require('./layouts'), muster: require('./muster'), armyrules: require('./armyrules'), roster: require('./roster'), net: require('./net') };
