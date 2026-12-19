import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { AppError } from './errorHandler';
import { User, UserRole } from '../models/User.model';
import { asyncHandler } from '../utils/asyncHandler';

declare global {
    namespace Express {
        interface Request {
            user?: {
                id: string;
                role: UserRole;
                email: string;
                name: string;
            };
        }
    }
}

export const protect = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw new AppError('Authentication required. Please log in.', 401);
    }

    const token = authHeader.split(' ')[1];
    try {
        const decoded = verifyAccessToken(token);
        const user = await User.findById(decoded.userId).select('name email role isActive');

        if (!user || !user.isActive) {
            throw new AppError('Account not found or suspended.', 401);
        }

        req.user = {
            id: user._id.toString(),
            role: user.role,
            email: user.email,
            name: user.name,
        };
        next();
    } catch (err) {
        if (err instanceof AppError) throw err;
        throw new AppError('Invalid or expired access token.', 401);
    }
});

export const authorize = (...allowedRoles: UserRole[]) => {
    return (req: Request, _res: Response, next: NextFunction) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            throw new AppError('You do not have permission to perform this action.', 403);
        }
        next();
    };
};