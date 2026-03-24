/**
 * socket.js — singleton Socket.IO client
 *
 * Usage:
 *   import { getSocket, disconnectSocket } from './socket';
 *   const socket = getSocket();   // connects if not already connected
 *   socket.on('new_message', handler);
 *   disconnectSocket();           // call on logout / unmount
 */
import { io } from 'socket.io-client';
import { serverURL } from './serverURL';

let socket = null;

export const getSocket = () => {
    const token = sessionStorage.getItem('token');
    if (!token) return null;

    // Reuse existing connected socket
    if (socket && socket.connected) return socket;

    // Disconnect stale socket before creating new one
    if (socket) socket.disconnect();

    socket = io(serverURL, {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
    });

    socket.on('connect',       () => console.log('[Socket] connected:', socket.id));
    socket.on('connect_error', (err) => console.error('[Socket] error:', err.message));
    socket.on('disconnect',    (reason) => console.log('[Socket] disconnected:', reason));

    return socket;
};

export const disconnectSocket = () => {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
};
