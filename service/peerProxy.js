const { WebSocketServer, WebSocket } = require('ws');

// How often to check that every connection is still alive
const heartbeatMs = 10000;

// Browsers only ever send this service small JSON messages, so anything bigger is refused
const maxMessageBytes = 1024;

// Set by peerProxy, so the rest of the service can push messages without holding on to the server
let socketServer;

// Adds a WebSocket server to the HTTP server that Express is already using, so both share one port.
// Only upgrade requests for /ws become WebSocket connections.
function peerProxy(httpServer) {
  socketServer = new WebSocketServer({ server: httpServer, path: '/ws', maxPayload: maxMessageBytes });

  socketServer.on('connection', (socket) => {
    socket.isAlive = true;

    // The browser answers each ping with a pong on its own
    socket.on('pong', () => {
      socket.isAlive = true;
    });

    // Without a listener, one bad message (too big, or malformed) would crash the whole service
    socket.on('error', (err) => {
      console.log(`WebSocket error: ${err.message}`);
    });
  });

  // A connection can die without ever saying goodbye, like a phone losing signal.
  // Any socket that didn't answer the last ping is dropped, and the rest are pinged again.
  const heartbeat = setInterval(() => {
    for (const socket of socketServer.clients) {
      if (!socket.isAlive) {
        socket.terminate();
        continue;
      }
      socket.isAlive = false;
      socket.ping();
    }
  }, heartbeatMs);

  socketServer.on('close', () => clearInterval(heartbeat));
}

// Sends a message to every connected browser. Messages are JSON objects with a type.
function broadcast(message) {
  if (!socketServer) return;
  const text = JSON.stringify(message);
  for (const socket of socketServer.clients) {
    // A socket that is still connecting or already closing can't be sent to
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(text);
    }
  }
}

module.exports = { peerProxy, broadcast };
