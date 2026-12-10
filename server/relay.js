'use strict';
// Relay mínimo para partidas en red: salas por código, 2 asientos, registro de la partida para reanudar.
// Uso: node relay.js [puerto]   (por defecto 8787). Despliega en cualquier VPS/Fly/Render con Node; los clientes usan wss://tu-servidor
const { WebSocketServer } = require('ws'); const fs = require('fs');
const PORT = +(process.argv[2] || process.env.PORT || 8787), FILE = process.env.RELAY_STATE || null, TTL = 48 * 3600e3;
const rooms = new Map();
if (FILE && fs.existsSync(FILE)) try { for (const [k, v] of JSON.parse(fs.readFileSync(FILE, 'utf8'))) { v.conn = [null, null]; rooms.set(k, v); } } catch (e) {}
const save = () => { if (FILE) try { fs.writeFileSync(FILE, JSON.stringify([...rooms].map(([k, v]) => [k, { ...v, conn: undefined }]))); } catch (e) {} };
const wss = new WebSocketServer({ port: PORT });
const send = (ws, o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
wss.on('connection', ws => {
  let room = null, seat = -1;
  ws.on('message', raw => {
    let d; try { d = JSON.parse(raw); } catch (e) { return; }
    if (d.t === 'ping') return send(ws, { t: 'pong' });
    if (d.t === 'hello') {
      const code = String(d.room || '').slice(0, 40); if (!code) return send(ws, { t: 'error', msg: 'Código de sala vacío' });
      let r = rooms.get(code);
      if (!r) { if (d.role !== 'host') return send(ws, { t: 'error', msg: 'La sala no existe (el anfitrión debe crearla primero)' }); r = { tokens: [d.token || null, null], init: null, log: [], touched: Date.now(), conn: [null, null] }; rooms.set(code, r); }
      // reclamar asiento por token (reconexión) o tomar el libre
      seat = r.tokens.findIndex(t => t && t === d.token); if (seat < 0) seat = r.tokens.findIndex(t => !t);
      if (seat < 0) return send(ws, { t: 'error', msg: 'La sala ya tiene dos jugadores' });
      r.tokens[seat] = d.token || r.tokens[seat] || ('s' + Math.random().toString(36).slice(2)); r.conn[seat] = ws; room = r; r.touched = Date.now();
      send(ws, { t: 'joined', me: seat, init: r.init, log: r.log, opponentHere: !!r.conn[1 - seat], token: r.tokens[seat] });
      send(r.conn[1 - seat], { t: 'peer', here: true }); save(); return;
    }
    if (d.t === 'relay' && room) {
      const m = d.m || {}; room.touched = Date.now();
      if (m.t === 'init' && seat === 0) room.init = m; if (m.t === 'ans') { if (!room.log.some(x => x.seq === m.seq)) room.log.push(m); }
      send(room.conn[1 - seat], m); save();
    }
  });
  ws.on('close', () => { if (room && room.conn[seat] === ws) { room.conn[seat] = null; send(room.conn[1 - seat], { t: 'peer', here: false }); } });
});
setInterval(() => { const now = Date.now(); for (const [k, r] of rooms) if (now - r.touched > TTL) rooms.delete(k); save(); }, 3600e3);
console.log('Relay 40K escuchando en :' + PORT);
