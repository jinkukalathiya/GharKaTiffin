"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorize = exports.protect = void 0;
const jwt_1 = require("../utils/jwt");
const errorHandler_1 = require("./errorHandler");
const User_model_1 = require("../models/User.model");
const asyncHandler_1 = require("../utils/asyncHandler");
exports.protect = (0, asyncHandler_1.asyncHandler)(async (req, _res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw new errorHandler_1.AppError('Authentication required. Please log in.', 401);
    }
    const token = authHeader.split(' ')[1];
    try {
        const decoded = (0, jwt_1.verifyAccessToken)(token);
        const user = await User_model_1.User.findById(decoded.userId).select('name email role isActive');
        if (!user || !user.isActive) {
            throw new errorHandler_1.AppError('Account not found or suspended.', 401);
        }
        req.user = {
            id: user._id.toString(),
            role: user.role,
            email: user.email,
            name: user.name,
        };
        next();
    }
    catch (err) {
        if (err instanceof errorHandler_1.AppError)
            throw err;
        throw new errorHandler_1.AppError('Invalid or expired access token.', 401);
    }
});
const authorize = (...allowedRoles) => {
    return (req, _res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            throw new errorHandler_1.AppError('You do not have permission to perform this action.', 403);
        }
        next();
    };
};
exports.authorize = authorize;
