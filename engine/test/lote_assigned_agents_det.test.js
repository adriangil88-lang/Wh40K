// v1.7 Assigned Agents: con facción Agents of the Imperium se pueden elegir uno o más destacamentos disponibles como normal
const M = require('../muster'), assert = require('assert');
const r = M.validateDetachmentTags(['Black Spear Task Force', 'Veiled Blade Elimination Force']);
assert.strictEqual(r.length || (r.errors || []).length || 0, 0, 'dos destacamentos de Agents of the Imperium sin conflicto: ' + JSON.stringify(r));
console.log('assigned_agents_det ok');
