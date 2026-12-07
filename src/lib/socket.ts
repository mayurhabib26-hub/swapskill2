import { io, Socket } from 'socket.io-client';
import { BACKEND_ORIGIN, getAuthToken } from './api';

const SOCKET_ORIGIN =
  BACKEND_ORIGIN ||
  (import.meta.env.DEV
    ? `${window.location.protocol}//${window.location.hostname}:5000`
    : window.location.origin);

// Connect directly to the backend in dev to avoid Vite WS proxy ECONNRESET drops
export const socket: Socket = io(SOCKET_ORIGIN, {
  path: '/socket.io',
  transports: ['websocket', 'polling'],
  tryAllTransports: true,
  timeout: 5000,
  auth: (provideAuth) => provideAuth({ token: getAuthToken() }),
  autoConnect: false,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
});
