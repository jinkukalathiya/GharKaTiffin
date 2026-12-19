import { Request, Response } from 'express';
import { User } from '../../models/User.model';
import { Kitchen } from '../../models/Kitchen.model';
import { Subscription } from '../../models/Subscription.model';
import { Payment } from '../../models/Payment.model';
import { ServiceZone } from '../../models/ServiceZone.model';
import { AppError } from '../../middlewares/errorHandler';
import { asyncHandler } from '../../utils/asyncHandler';
import {
    verifyKitchenSchema,
    createZoneSchema,
    updateZonePinsSchema,
} from './admin.validation';
import { z } from 'zod';
import { Ticket } from '../../models/Ticket.model';

export const getAdminDashboard = asyncHandler(async (_req: Request, res: Response) => {
    const [
        totalSubscribers,
        totalProviders,
        approvedKitchens,
        pendingKitchens,
        activeSubscriptions,
        revenueAgg,
    ] = await Promise.all([
        User.countDocuments({ role: 'user' }),
        User.countDocuments({ role: 'provider' }),
        Kitchen.countDocuments({ verificationStatus: 'approved' }),
        Kitchen.countDocuments({ verificationStatus: 'pending' }),
        Subscription.countDocuments({ status: 'active' }),
        Payment.aggregate([
            { $match: { type: 'subscription_charge', status: 'captured' } },
            {
                $group: {
                    _id: null,
                    grossVolume: { $sum: '$amount' },
                    platformCommission: { $sum: '$commissionAmount' },
                },
            },
        ]),
    ]);

    const financials = revenueAgg[0] || { grossVolume: 0, platformCommission: 0 };

    res.status(200).json({
        success: true,
        kpis: {
            totalSubscribers,
            totalProviders,
            approvedKitchens,
            pendingKitchens,
            activeSubscriptions,
            grossVolume: financials.grossVolume,
            platformCommission: financials.platformCommission,
        },
    });
});

export const getAdminKitchens = asyncHandler(async (req: Request, res: Response) => {
    const { status } = req.query;
    const filter: Record<string, unknown> = {};

    if (status && typeof status === 'string' && status !== 'all') {
        filter.verificationStatus = status;
    }

    const kitchens = await Kitchen.find(filter)
        .populate('providerId', 'name email phone isActive')
        .sort({ createdAt: -1 })
        .lean();

    res.status(200).json({
        success: true,
        kitchens,
    });
});

export const verifyKitchen = asyncHandler(async (req: Request, res: Response) => {
    const data = verifyKitchenSchema.parse(req.body);

    if (data.verificationStatus === 'rejected' && !data.rejectionReason?.trim()) {
        throw new AppError('Please provide a rejection reason so the chef can fix their application.', 400);
    }

    const kitchen = await Kitchen.findById(req.params.id);
    if (!kitchen) {
        throw new AppError('Kitchen not found.', 404);
    }

    kitchen.verificationStatus = data.verificationStatus;
    kitchen.rejectionReason =
        data.verificationStatus === 'rejected' || data.verificationStatus === 'suspended'
            ? data.rejectionReason?.trim()
            : undefined;

    if (typeof data.commissionRate === 'number') {
        kitchen.commissionRate = data.commissionRate;
    }

    await kitchen.save();

    res.status(200).json({
        success: true,
        message: `Kitchen status updated to ${kitchen.verificationStatus}.`,
        kitchen,
    });
});

export const getAdminUsers = asyncHandler(async (req: Request, res: Response) => {
    const { search, role } = req.query;
    const filter: Record<string, unknown> = { role: { $ne: 'admin' } };

    if (role && typeof role === 'string' && ['user', 'provider'].includes(role)) {
        filter.role = role;
    }

    if (search && typeof search === 'string' && search.trim()) {
        const regex = new RegExp(search.trim(), 'i');
        filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const users = await User.find(filter)
        .select('name email phone role walletBalance isActive createdAt')
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();

    res.status(200).json({
        success: true,
        users,
    });
});

export const toggleUserStatus = asyncHandler(async (req: Request, res: Response) => {
    const user = await User.findById(req.params.id);
    if (!user) throw new AppError('User not found.', 404);
    if (user.role === 'admin') throw new AppError('Admin accounts cannot be suspended.', 403);

    user.isActive = !user.isActive;
    await user.save();

    res.status(200).json({
        success: true,
        user: {
            id: user._id,
            isActive: user.isActive,
        },
    });
});

export const getServiceZones = asyncHandler(async (_req: Request, res: Response) => {
    const zones = await ServiceZone.find().sort({ city: 1 }).lean();
    res.status(200).json({ success: true, zones });
});

export const createServiceZone = asyncHandler(async (req: Request, res: Response) => {
    const data = createZoneSchema.parse(req.body);

    const existing = await ServiceZone.findOne({ city: new RegExp(`^${data.city}$`, 'i') });
    if (existing) {
        throw new AppError(`${data.city} already exists in service zones.`, 409);
    }

    const zone = await ServiceZone.create({
        city: data.city.trim(),
        state: data.state.trim(),
        pinCodes: Array.from(new Set(data.pinCodes)),
        isActive: true,
    });

    res.status(201).json({ success: true, zone });
});

export const updateServiceZonePins = asyncHandler(async (req: Request, res: Response) => {
    const data = updateZonePinsSchema.parse(req.body);
    const zone = await ServiceZone.findById(req.params.id);
    if (!zone) throw new AppError('Service zone not found.', 404);

    zone.pinCodes = Array.from(new Set(data.pinCodes));
    if (typeof data.isActive === 'boolean') {
        zone.isActive = data.isActive;
    }
    await zone.save();

    res.status(200).json({ success: true, zone });
});

const resolveTicketSchema = z.object({
    status: z.enum(['investigating', 'resolved']),
    resolutionNote: z.string().min(3).max(400),
    refundAmount: z.number().min(0).max(5000).optional().default(0),
});

export const getAdminTickets = asyncHandler(async (_req: Request, res: Response) => {
    const tickets = await Ticket.find()
        .populate('userId', 'name email phone walletBalance')
        .populate('kitchenId', 'kitchenName')
        .sort({ createdAt: -1 })
        .lean();

    res.status(200).json({ success: true, tickets });
});

export const resolveAdminTicket = asyncHandler(async (req: Request, res: Response) => {
    const data = resolveTicketSchema.parse(req.body);
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) throw new AppError('Ticket not found.', 404);

    ticket.status = data.status;
    ticket.resolutionNote = data.resolutionNote;

    // Issue instant wallet credit refund only once on resolution
    if (data.status === 'resolved' && data.refundAmount > 0 && ticket.refundAmount === 0) {
        ticket.refundAmount = data.refundAmount;
        await User.findByIdAndUpdate(ticket.userId, {
            $inc: { walletBalance: data.refundAmount },
        });
        await Payment.create({
            userId: ticket.userId,
            kitchenId: ticket.kitchenId,
            type: 'wallet_credit',
            amount: data.refundAmount,
            commissionAmount: 0,
            providerNetAmount: 0,
            status: 'captured',
            notes: `Refund credit for ticket #${ticket._id.toString().slice(-6)}: ${data.resolutionNote}`,
        });
    }

    await ticket.save();

    res.status(200).json({
        success: true,
        message:
            data.refundAmount > 0
                ? `Ticket resolved & ₹${data.refundAmount} credited to subscriber wallet.`
                : 'Ticket updated successfully.',
        ticket,
    });
});