import { Server as HttpServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { env } from '../config/env';

let io: SocketIOServer | null = null;

export const initSocket = (httpServer: HttpServer): SocketIOServer => {
    io = new SocketIOServer(httpServer, {
        cors: {
            origin: env.CLIENT_URL,
            credentials: true,
        },
    });

    io.on('connection', (socket) => {
        const userId = socket.handshake.query.userId as string | undefined;
        if (userId) {
            socket.join(`user:${userId}`);
        }

        socket.on('disconnect', () => {
            // Room cleanup handled automatically by Socket.IO
        });
    });

    return io;
};

export const getIO = (): SocketIOServer | null => io;