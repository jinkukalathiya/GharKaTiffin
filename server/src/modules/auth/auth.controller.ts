import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { User } from '../../models/User.model';
import { AppError } from '../../middlewares/errorHandler';
import { asyncHandler } from '../../utils/asyncHandler';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../../utils/jwt';
import { registerSchema, loginSchema, addressSchema } from './auth.validation';
import { env } from '../../config/env';

const hashToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex');

const setRefreshCookie = (res: Response, refreshToken: string) => {
    res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });
};

export const register = asyncHandler(async (req: Request, res: Response) => {

    const data = registerSchema.parse(req.body);

    const existing = await User.findOne(
        { 
            $or: [
                { 
                    email: data.email 
                }, 
                { 
                    phone: data.phone 
                }
            ] 
        }
    );

    if (existing) {
        throw new AppError('An account with this email or mobile number already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    const user = await User.create({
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
    const accessToken = signAccessToken(payload);

    const refreshToken = signRefreshToken(payload);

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

export const login = asyncHandler(async (req: Request, res: Response) => {

    const data = loginSchema.parse(req.body);

    const user = await User.findOne({ email: data.email }).select('+passwordHash');

    if (!user || !(await bcrypt.compare(data.password, user.passwordHash))) {
        throw new AppError('Invalid email or password.', 401);
    }

    if (!user.isActive) {
        throw new AppError('Your account has been suspended. Please contact support.', 403);
    }

    const payload = { 
        userId: user._id.toString(), 
        role: user.role 
    };
    const accessToken = signAccessToken(payload);

    const refreshToken = signRefreshToken(payload);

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

export const refreshToken = asyncHandler(async (req: Request, res: Response) => {

    const token = req.cookies?.refreshToken;

    if (!token) {
        throw new AppError('No refresh token provided.', 401);
    }

    const decoded = verifyRefreshToken(token);

    const user = await User.findById(decoded.userId).select('+refreshTokenHash');

    if (!user || !user.isActive || user.refreshTokenHash !== hashToken(token)) {
        throw new AppError('Invalid refresh session. Please log in again.', 401);
    }

    const payload = { 
        userId: user._id.toString(), 
        role: user.role 
    };

    const newAccessToken = signAccessToken(payload);

    const newRefreshToken = signRefreshToken(payload);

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

export const logout = asyncHandler(async (req: Request, res: Response) => {
    if (req.user?.id) {
        await User.findByIdAndUpdate(req.user.id, 
            { 
                $unset: 
                { 
                    refreshTokenHash: 1 
                } 
            }
        );
    }
    res.clearCookie('refreshToken');

    res.status(200).json({ 
        success: true, 
        message: 'Logged out successfully.' 
    });
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
    const user = await User.findById(req.user!.id);

    if (!user) throw new AppError('User not found.', 404);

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

export const addAddress = asyncHandler(async (req: Request, res: Response) => {
    const addrData = addressSchema.parse(req.body);

    const user = await User.findById(req.user!.id);

    if (!user) throw new AppError('User not found.', 404);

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

export const deleteAddress = asyncHandler(async (req: Request, res: Response) => {

    const user = await User.findById(req.user!.id);
    if (!user) throw new AppError('User not found.', 404);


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