"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveAdminTicket = exports.getAdminTickets = exports.updateServiceZonePins = exports.createServiceZone = exports.getServiceZones = exports.toggleUserStatus = exports.getAdminUsers = exports.verifyKitchen = exports.getAdminKitchens = exports.getAdminDashboard = void 0;
const User_model_1 = require("../../models/User.model");
const Kitchen_model_1 = require("../../models/Kitchen.model");
const Subscription_model_1 = require("../../models/Subscription.model");
const Payment_model_1 = require("../../models/Payment.model");
const ServiceZone_model_1 = require("../../models/ServiceZone.model");
const errorHandler_1 = require("../../middlewares/errorHandler");
const asyncHandler_1 = require("../../utils/asyncHandler");
const admin_validation_1 = require("./admin.validation");
const zod_1 = require("zod");
const Ticket_model_1 = require("../../models/Ticket.model");
exports.getAdminDashboard = (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    const [totalSubscribers, totalProviders, approvedKitchens, pendingKitchens, activeSubscriptions, revenueAgg,] = await Promise.all([
        User_model_1.User.countDocuments({ role: 'user' }),
        User_model_1.User.countDocuments({ role: 'provider' }),
        Kitchen_model_1.Kitchen.countDocuments({ verificationStatus: 'approved' }),
        Kitchen_model_1.Kitchen.countDocuments({ verificationStatus: 'pending' }),
        Subscription_model_1.Subscription.countDocuments({ status: 'active' }),
        Payment_model_1.Payment.aggregate([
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
exports.getAdminKitchens = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { status } = req.query;
    const filter = {};
    if (status && typeof status === 'string' && status !== 'all') {
        filter.verificationStatus = status;
    }
    const kitchens = await Kitchen_model_1.Kitchen.find(filter)
        .populate('providerId', 'name email phone isActive')
        .sort({ createdAt: -1 })
        .lean();
    res.status(200).json({
        success: true,
        kitchens,
    });
});
exports.verifyKitchen = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const data = admin_validation_1.verifyKitchenSchema.parse(req.body);
    if (data.verificationStatus === 'rejected' && !data.rejectionReason?.trim()) {
        throw new errorHandler_1.AppError('Please provide a rejection reason so the chef can fix their application.', 400);
    }
    const kitchen = await Kitchen_model_1.Kitchen.findById(req.params.id);
    if (!kitchen) {
        throw new errorHandler_1.AppError('Kitchen not found.', 404);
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
exports.getAdminUsers = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { search, role } = req.query;
    const filter = { role: { $ne: 'admin' } };
    if (role && typeof role === 'string' && ['user', 'provider'].includes(role)) {
        filter.role = role;
    }
    if (search && typeof search === 'string' && search.trim()) {
        const regex = new RegExp(search.trim(), 'i');
        filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }
    const users = await User_model_1.User.find(filter)
        .select('name email phone role walletBalance isActive createdAt')
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();
    res.status(200).json({
        success: true,
        users,
    });
});
exports.toggleUserStatus = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const user = await User_model_1.User.findById(req.params.id);
    if (!user)
        throw new errorHandler_1.AppError('User not found.', 404);
    if (user.role === 'admin')
        throw new errorHandler_1.AppError('Admin accounts cannot be suspended.', 403);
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
exports.getServiceZones = (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    const zones = await ServiceZone_model_1.ServiceZone.find().sort({ city: 1 }).lean();
    res.status(200).json({ success: true, zones });
});
exports.createServiceZone = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const data = admin_validation_1.createZoneSchema.parse(req.body);
    const existing = await ServiceZone_model_1.ServiceZone.findOne({ city: new RegExp(`^${data.city}$`, 'i') });
    if (existing) {
        throw new errorHandler_1.AppError(`${data.city} already exists in service zones.`, 409);
    }
    const zone = await ServiceZone_model_1.ServiceZone.create({
        city: data.city.trim(),
        state: data.state.trim(),
        pinCodes: Array.from(new Set(data.pinCodes)),
        isActive: true,
    });
    res.status(201).json({ success: true, zone });
});
exports.updateServiceZonePins = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const data = admin_validation_1.updateZonePinsSchema.parse(req.body);
    const zone = await ServiceZone_model_1.ServiceZone.findById(req.params.id);
    if (!zone)
        throw new errorHandler_1.AppError('Service zone not found.', 404);
    zone.pinCodes = Array.from(new Set(data.pinCodes));
    if (typeof data.isActive === 'boolean') {
        zone.isActive = data.isActive;
    }
    await zone.save();
    res.status(200).json({ success: true, zone });
});
const resolveTicketSchema = zod_1.z.object({
    status: zod_1.z.enum(['investigating', 'resolved']),
    resolutionNote: zod_1.z.string().min(3).max(400),
    refundAmount: zod_1.z.number().min(0).max(5000).optional().default(0),
});
exports.getAdminTickets = (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    const tickets = await Ticket_model_1.Ticket.find()
        .populate('userId', 'name email phone walletBalance')
        .populate('kitchenId', 'kitchenName')
        .sort({ createdAt: -1 })
        .lean();
    res.status(200).json({ success: true, tickets });
});
exports.resolveAdminTicket = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const data = resolveTicketSchema.parse(req.body);
    const ticket = await Ticket_model_1.Ticket.findById(req.params.id);
    if (!ticket)
        throw new errorHandler_1.AppError('Ticket not found.', 404);
    ticket.status = data.status;
    ticket.resolutionNote = data.resolutionNote;
    // Issue instant wallet credit refund only once on resolution
    if (data.status === 'resolved' && data.refundAmount > 0 && ticket.refundAmount === 0) {
        ticket.refundAmount = data.refundAmount;
        await User_model_1.User.findByIdAndUpdate(ticket.userId, {
            $inc: { walletBalance: data.refundAmount },
        });
        await Payment_model_1.Payment.create({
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
        message: data.refundAmount > 0
            ? `Ticket resolved & ₹${data.refundAmount} credited to subscriber wallet.`
            : 'Ticket updated successfully.',
        ticket,
    });
});
