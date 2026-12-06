// The app's one WebSocket connection to the service. Every page shares it, and messages are JSON objects with a type.
// In development Vite proxies /ws to the service, and in production the service answers it itself.

// How long to wait before trying again after the connection closes
const retryMs = 3000;

let socket = null;
const subscribers = new Set();

// Opens the connection if there isn't one already
export function connect() {
  if (socket) return;

  // A page served over https has to use the secure wss protocol
  const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
  socket = new WebSocket(`${protocol}://${window.location.host}/ws`);

  socket.onopen = () => {
    for (const subscriber of subscribers) {
      subscriber.onOpen?.();
    }
  };

  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    for (const subscriber of subscribers) {
      subscriber.onMessage?.(message);
    }
  };

  // Fires when the service restarts, the network drops, or the first attempt fails
  socket.onclose = () => {
    socket = null;
    setTimeout(connect, retryMs);
  };
}

// onMessage gets every message from the service.
// onOpen runs each time the connection opens, including after a reconnect, or right away if it is already open.
// That is the place to tell the service anything it forgot while disconnected.
// Returns a function that unsubscribes, so it can be used as a React effect's cleanup.
export function subscribe({ onMessage, onOpen }) {
  const subscriber = { onMessage, onOpen };
  subscribers.add(subscriber);
  connect();
  if (socket.readyState === WebSocket.OPEN) {
    onOpen?.();
  }
  return () => subscribers.delete(subscriber);
}

// A message sent while disconnected is dropped. Anything that has to survive a reconnect belongs in onOpen.
export function send(message) {
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(message));
  }
}
