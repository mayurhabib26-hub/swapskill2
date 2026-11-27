import { io, Socket } from 'socket.io-client';

// Connects through Vite's /socket.io proxy in development or same-origin in production
export const socket: Socket = io({
  path: '/socket.io',
  transports: ['websocket', 'polling'],
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
});
