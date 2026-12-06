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

    // A browser says which restaurant page it has open with { type: 'view', restaurantId }.
    // restaurantId is null when it leaves the page. Anything else is ignored.
    socket.on('message', (data) => {
      const message = parseMessage(data);
      if (message?.type === 'writing') {
        announceWriting(socket, message.restaurantId);
        return;
      }
      if (message?.type !== 'view') return;
      const { restaurantId } = message;
      if (restaurantId !== null && !isPlaceId(restaurantId)) return;

      const previous = socket.restaurantId;
      socket.restaurantId = restaurantId;
      // The restaurant it left has one fewer viewer, and the one it joined has one more
      if (previous && previous !== restaurantId) {
        announceViewers(previous);
      }
      announceViewers(restaurantId);
    });

    // A closed socket no longer counts, so everyone still on that restaurant's page hears the new number
    socket.on('close', () => {
      announceViewers(socket.restaurantId);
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

// A browser can announce that it is writing a review at most this often, so nobody can flood a restaurant's feed
const writingCooldownMs = 15000;

// Messages from browsers are JSON, but nothing stops a client from sending something else
function parseMessage(data) {
  try {
    return JSON.parse(data.toString());
  } catch {
    return null;
  }
}

// Google place IDs are short strings. The limit keeps a client from filling memory with a huge "restaurant".
function isPlaceId(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 200;
}

// Tells everyone looking at a restaurant how many people are looking at it, themselves included.
// Browsers on other pages don't need to hear about it.
function announceViewers(restaurantId) {
  if (!restaurantId) return;
  const viewers = [...socketServer.clients].filter((socket) => socket.readyState === WebSocket.OPEN && socket.restaurantId === restaurantId);
  const text = JSON.stringify({ type: 'viewers', restaurantId, count: viewers.length });
  for (const socket of viewers) {
    socket.send(text);
  }
}

// Tells everyone looking at a restaurant that someone started a review there, except the person writing it.
// The message carries no name. The WebSocket doesn't know who is logged in (the login cookie only goes to /api), so it says "someone".
function announceWriting(writer, restaurantId) {
  if (!isPlaceId(restaurantId)) return;

  const now = Date.now();
  if (writer.lastWriting && now - writer.lastWriting < writingCooldownMs) return;
  writer.lastWriting = now;

  const text = JSON.stringify({ type: 'writing', restaurantId });
  for (const socket of socketServer.clients) {
    if (socket !== writer && socket.readyState === WebSocket.OPEN && socket.restaurantId === restaurantId) {
      socket.send(text);
    }
  }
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
