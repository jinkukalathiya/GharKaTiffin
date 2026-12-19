"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const compression_1 = __importDefault(require("compression"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const env_1 = require("./config/env");
const errorHandler_1 = require("./middlewares/errorHandler");
const auth_routes_1 = __importDefault(require("./modules/auth/auth.routes"));
const kitchen_routes_1 = __importDefault(require("./modules/kitchens/kitchen.routes"));
const provider_routes_1 = __importDefault(require("./modules/providers/provider.routes"));
const admin_routes_1 = __importDefault(require("./modules/admin/admin.routes"));
const payment_routes_1 = __importDefault(require("./modules/payments/payment.routes"));
const subscription_routes_1 = __importDefault(require("./modules/subscriptions/subscription.routes"));
const app = (0, express_1.default)();
app.use((0, helmet_1.default)());
const allowedOrigins = [
    "http://localhost:5173",
    process.env.CLIENT_URL,
].filter(Boolean);
app.use((0, cors_1.default)({
    origin: allowedOrigins,
    credentials: true,
}));
app.use((0, compression_1.default)());
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true }));
app.use((0, cookie_parser_1.default)());
if (env_1.env.NODE_ENV === 'development') {
    app.use((0, morgan_1.default)('dev'));
}
const apiLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many requests, please try again later.'
    },
});
app.use('/api', apiLimiter);
app.get('/api/health', (_req, res) => {
    res.status(200).json({
        success: true,
        service: 'GharKaTiffin API',
        environment: env_1.env.NODE_ENV,
        timestamp: new Date().toISOString(),
    });
});
app.use('/api/auth', auth_routes_1.default);
app.use('/api/kitchens', kitchen_routes_1.default);
app.use('/api/providers', provider_routes_1.default);
app.use('/api/admin', admin_routes_1.default);
app.use('/api/payments', payment_routes_1.default);
app.use('/api/subscriptions', subscription_routes_1.default);
app.use((req, _res, next) => {
    next(new errorHandler_1.AppError(`Route ${req.originalUrl} not found`, 404));
});
app.use(errorHandler_1.errorHandler);
exports.default = app;
