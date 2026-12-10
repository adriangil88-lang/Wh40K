# Servidor de partidas online (relay)

Partidas jugador-vs-jugador por internet. El servidor NO ejecuta el juego: solo une a dos jugadores en una sala y guarda el registro
de decisiones, así que si alguien pierde la conexión o recarga, la partida se reproduce hasta el punto actual y continúa.

    cd server && npm install && node relay.js 8787          # local
    RELAY_STATE=/data/relay.json node relay.js 8787         # con persistencia de salas

Despliegue: cualquier host con Node (Fly.io, Render, VPS). Con HTTPS usa `wss://tu-dominio` (el iPhone/Safari exige wss en páginas https).
En la app: Modo de juego → crear partida (te da un código de sala) / unirse (introduces el código) y escribes la URL del relay.

Cómo funciona (engine/net.js): sincronización determinista. Ambos clientes ejecutan el mismo motor con la misma semilla y listas; cada decisión la
responde solo su dueño y se difunde. Cada mensaje lleva un resumen del estado; si difiere se avisa de desincronización.
Nota: al ser determinista, cada cliente conoce el estado completo (incl. secundarias robadas); es partida entre amigos, no anti-trampas.
