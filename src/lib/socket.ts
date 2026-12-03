import { io, Socket } from 'socket.io-client';
import { BACKEND_ORIGIN, getAuthToken } from './api';

// Connects through Vite's /socket.io proxy in development or same-origin in production
export const socket: Socket = io(BACKEND_ORIGIN || window.location.origin, {
  path: '/socket.io',
  transports: ['websocket', 'polling'],
  tryAllTransports: true,
  auth: (provideAuth) => provideAuth({ token: getAuthToken() }),
  autoConnect: false,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
});
