const assert = require('assert'); const net = require('../net');
const a = net.detachmentList('10e'), b = net.detachmentList('11e'), s = new Set(b.map(x => x.detachment));
assert(a.length > b.length, '11e debe tener menos destacamentos que 10e');
for (const n of ['Company of Hunters', 'Saga of the Bold', 'Godhammer Assault Force', '1st Company Task Force', 'Firestorm Assault Force']) { assert(!s.has(n), n + ' no es vigente en 11e'); assert(a.some(x => x.detachment === n), n + ' sigue en 10e'); }
for (const n of ['Gladius Task Force', 'Tacticus Firestorm Force', 'Wrath of the Rock', 'Saga of the Great Wolf', 'Daemon Hunters']) assert(s.has(n), n + ' vigente en 11e');
console.log('ok');
