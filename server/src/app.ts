import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { errorHandler, AppError } from './middlewares/errorHandler';
import authRoutes from './modules/auth/auth.routes';
import kitchenRoutes from './modules/kitchens/kitchen.routes';
import providerRoutes from './modules/providers/provider.routes';
import adminRoutes from './modules/admin/admin.routes';
import paymentRoutes from './modules/payments/payment.routes';
import subscriptionRoutes from './modules/subscriptions/subscription.routes';

const app = express();

app.use(helmet());

const allowedOrigins = [
    "http://localhost:5173",
    process.env.CLIENT_URL,
].filter(Boolean) as string[];

app.use(
    cors({
        origin: allowedOrigins,
        credentials: true,
    })
);

app.use(compression());

app.use(express.json({ limit: '10mb' }));

app.use(express.urlencoded({ extended: true }));

app.use(cookieParser());

if (env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
}

const apiLimiter = rateLimit({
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

app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        service: 'GharKaTiffin API',
        environment: env.NODE_ENV,
        timestamp: new Date().toISOString(),
    });
});

app.use('/api/auth', authRoutes);

app.use('/api/kitchens', kitchenRoutes);

app.use('/api/providers', providerRoutes);

app.use('/api/admin', adminRoutes);

app.use('/api/payments', paymentRoutes);

app.use('/api/subscriptions', subscriptionRoutes);

app.use((req: Request, _res: Response, next) => {
    next(new AppError(`Route ${req.originalUrl} not found`, 404));
});

app.use(errorHandler);

export default app;