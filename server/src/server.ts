import http from 'http';
import app from './app';
import { env } from './config/env';
import { connectDB } from './config/db';
import { initSocket } from './utils/socket';

const startServer = async () => {
    await connectDB();

    const server = http.createServer(app);
    initSocket(server);
    const port = Number(env.PORT);

    server.listen(port, () => {
        console.log(`GharKaTiffin server running in ${env.NODE_ENV} mode on http://localhost:${port}`);
    });

    const shutdown = () => {
        console.log('Shutting down server gracefully...');
        server.close(() => {
            process.exit(0);
        });
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
};

startServer();