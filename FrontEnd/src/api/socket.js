import { io } from 'socket.io-client';
import { FETCH_URL } from '../config.js';
import { getToken } from '../utils/auth.js';

// Realtime (REQ-RT): one authenticated Socket.IO connection per session.
// Pages keep their REST polling as a fallback and simply refetch sooner when an
// event arrives, so the UI still works if the socket is down.
let socket = null;

export function getSocket() {
  const token = getToken();
  if (!token) return null;
  if (!socket) {
    socket = io(FETCH_URL, { auth: { token }, reconnectionDelayMax: 10000 });
  }
  return socket;
}

export function closeSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

// Subscribe to server events; returns an unsubscribe function.
export function onRealtime(events, handler) {
  const s = getSocket();
  if (!s) return () => {};
  events.forEach((e) => s.on(e, handler));
  return () => events.forEach((e) => s.off(e, handler));
}
