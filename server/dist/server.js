"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_1 = __importDefault(require("http"));
const app_1 = __importDefault(require("./app"));
const env_1 = require("./config/env");
const db_1 = require("./config/db");
const socket_1 = require("./utils/socket");
const startServer = async () => {
    await (0, db_1.connectDB)();
    const server = http_1.default.createServer(app_1.default);
    (0, socket_1.initSocket)(server);
    const port = Number(env_1.env.PORT);
    server.listen(port, () => {
        console.log(`GharKaTiffin server running in ${env_1.env.NODE_ENV} mode on http://localhost:${port}`);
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
