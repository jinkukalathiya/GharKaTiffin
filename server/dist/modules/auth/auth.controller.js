"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteAddress = exports.addAddress = exports.getMe = exports.logout = exports.refreshToken = exports.login = exports.register = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const crypto_1 = __importDefault(require("crypto"));
const User_model_1 = require("../../models/User.model");
const errorHandler_1 = require("../../middlewares/errorHandler");
const asyncHandler_1 = require("../../utils/asyncHandler");
const jwt_1 = require("../../utils/jwt");
const auth_validation_1 = require("./auth.validation");
const env_1 = require("../../config/env");
const hashToken = (token) => crypto_1.default.createHash('sha256').update(token).digest('hex');
const setRefreshCookie = (res, refreshToken) => {
    res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: env_1.env.NODE_ENV === 'production',
        sameSite: env_1.env.NODE_ENV === 'production' ? 'none' : 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });
};
exports.register = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const data = auth_validation_1.registerSchema.parse(req.body);
    const existing = await User_model_1.User.findOne({
        $or: [
            {
                email: data.email
            },
            {
                phone: data.phone
            }
        ]
    });
    if (existing) {
        throw new errorHandler_1.AppError('An account with this email or mobile number already exists.', 409);
    }
    const passwordHash = await bcryptjs_1.default.hash(data.password, 10);
    const user = await User_model_1.User.create({
        name: data.name,
        email: data.email,
        phone: data.phone,
        passwordHash,
        role: data.role,
    });
    const payload = {
        userId: user._id.toString(),
        role: user.role
    };
    const accessToken = (0, jwt_1.signAccessToken)(payload);
    const refreshToken = (0, jwt_1.signRefreshToken)(payload);
    user.refreshTokenHash = hashToken(refreshToken);
    await user.save();
    setRefreshCookie(res, refreshToken);
    res.status(201).json({
        success: true,
        accessToken,
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            addresses: user.addresses,
            walletBalance: user.walletBalance,
        },
    });
});
exports.login = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const data = auth_validation_1.loginSchema.parse(req.body);
    const user = await User_model_1.User.findOne({ email: data.email }).select('+passwordHash');
    if (!user || !(await bcryptjs_1.default.compare(data.password, user.passwordHash))) {
        throw new errorHandler_1.AppError('Invalid email or password.', 401);
    }
    if (!user.isActive) {
        throw new errorHandler_1.AppError('Your account has been suspended. Please contact support.', 403);
    }
    const payload = {
        userId: user._id.toString(),
        role: user.role
    };
    const accessToken = (0, jwt_1.signAccessToken)(payload);
    const refreshToken = (0, jwt_1.signRefreshToken)(payload);
    user.refreshTokenHash = hashToken(refreshToken);
    await user.save();
    setRefreshCookie(res, refreshToken);
    res.status(200).json({
        success: true,
        accessToken,
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            addresses: user.addresses,
            walletBalance: user.walletBalance,
        },
    });
});
exports.refreshToken = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const token = req.cookies?.refreshToken;
    if (!token) {
        throw new errorHandler_1.AppError('No refresh token provided.', 401);
    }
    const decoded = (0, jwt_1.verifyRefreshToken)(token);
    const user = await User_model_1.User.findById(decoded.userId).select('+refreshTokenHash');
    if (!user || !user.isActive || user.refreshTokenHash !== hashToken(token)) {
        throw new errorHandler_1.AppError('Invalid refresh session. Please log in again.', 401);
    }
    const payload = {
        userId: user._id.toString(),
        role: user.role
    };
    const newAccessToken = (0, jwt_1.signAccessToken)(payload);
    const newRefreshToken = (0, jwt_1.signRefreshToken)(payload);
    user.refreshTokenHash = hashToken(newRefreshToken);
    await user.save();
    setRefreshCookie(res, newRefreshToken);
    res.status(200).json({
        success: true,
        accessToken: newAccessToken,
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            addresses: user.addresses,
            walletBalance: user.walletBalance,
        },
    });
});
exports.logout = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (req.user?.id) {
        await User_model_1.User.findByIdAndUpdate(req.user.id, {
            $unset: {
                refreshTokenHash: 1
            }
        });
    }
    res.clearCookie('refreshToken');
    res.status(200).json({
        success: true,
        message: 'Logged out successfully.'
    });
});
exports.getMe = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const user = await User_model_1.User.findById(req.user.id);
    if (!user)
        throw new errorHandler_1.AppError('User not found.', 404);
    res.status(200).json({
        success: true,
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            addresses: user.addresses,
            walletBalance: user.walletBalance,
            containersHeld: user.containersHeld,
        },
    });
});
exports.addAddress = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const addrData = auth_validation_1.addressSchema.parse(req.body);
    const user = await User_model_1.User.findById(req.user.id);
    if (!user)
        throw new errorHandler_1.AppError('User not found.', 404);
    if (addrData.isDefault || user.addresses.length === 0) {
        user.addresses.forEach((a) => {
            a.isDefault = false;
        });
        addrData.isDefault = true;
    }
    user.addresses.push(addrData);
    await user.save();
    res.status(201).json({
        success: true,
        addresses: user.addresses
    });
});
exports.deleteAddress = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const user = await User_model_1.User.findById(req.user.id);
    if (!user)
        throw new errorHandler_1.AppError('User not found.', 404);
    user.addresses = user.addresses.filter((a) => a._id?.toString() !== req.params.addressId);
    if (user.addresses.length > 0 && !user.addresses.some((a) => a.isDefault)) {
        user.addresses[0].isDefault = true;
    }
    await user.save();
    res.status(200).json({
        success: true,
        addresses: user.addresses
    });
});
