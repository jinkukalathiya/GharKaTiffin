"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMyTickets = exports.createSupportTicket = exports.getMyDeliveries = exports.updateSubscriptionPreferences = exports.pauseOrSkipSubscription = exports.getSubscriptionById = exports.getMySubscriptions = void 0;
const zod_1 = require("zod");
const Subscription_model_1 = require("../../models/Subscription.model");
const Kitchen_model_1 = require("../../models/Kitchen.model");
const errorHandler_1 = require("../../middlewares/errorHandler");
const asyncHandler_1 = require("../../utils/asyncHandler");
const cutoff_1 = require("../../utils/cutoff");
const DailyOrder_model_1 = require("../../models/DailyOrder.model");
const Ticket_model_1 = require("../../models/Ticket.model");
const pauseSchema = zod_1.z.object({
    mode: zod_1.z.enum(['pause_range', 'skip_slot']),
    startDate: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
    endDate: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    slot: zod_1.z.enum(['lunch', 'dinner']).optional(),
});
const customizeSchema = zod_1.z.object({
    spiceLevel: zod_1.z.enum(['Mild', 'Medium', 'Spicy']),
    lessOil: zod_1.z.boolean(),
    noOnionGarlic: zod_1.z.boolean(),
    customNotes: zod_1.z.string().max(200).optional().default(''),
});
exports.getMySubscriptions = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const subscriptions = await Subscription_model_1.Subscription.find({
        userId: req.user.id,
        status: { $ne: 'pending_payment' },
    })
        .populate('kitchenId', 'kitchenName slug coverImage packagingType cutoffTimes city')
        .sort({ createdAt: -1 })
        .lean();
    res.status(200).json({
        success: true,
        subscriptions,
    });
});
exports.getSubscriptionById = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const subscription = await Subscription_model_1.Subscription.findOne({
        _id: req.params.id,
        userId: req.user.id,
    })
        .populate('kitchenId', 'kitchenName slug coverImage packagingType cutoffTimes')
        .populate('planId', 'weeklyMenu allowedCustomizations')
        .lean();
    if (!subscription) {
        throw new errorHandler_1.AppError('Subscription not found.', 404);
    }
    res.status(200).json({
        success: true,
        subscription,
    });
});
exports.pauseOrSkipSubscription = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const data = pauseSchema.parse(req.body);
    const subscription = await Subscription_model_1.Subscription.findOne({
        _id: req.params.id,
        userId: req.user.id,
    });
    if (!subscription)
        throw new errorHandler_1.AppError('Subscription not found.', 404);
    if (subscription.status !== 'active') {
        throw new errorHandler_1.AppError('Only active subscriptions can be paused or skipped.', 400);
    }
    const kitchen = await Kitchen_model_1.Kitchen.findById(subscription.kitchenId);
    if (!kitchen)
        throw new errorHandler_1.AppError('Kitchen not found.', 404);
    if (data.mode === 'skip_slot') {
        const slot = data.slot || 'lunch';
        const cutoff = slot === 'lunch' ? kitchen.cutoffTimes.lunch : kitchen.cutoffTimes.dinner;
        if (!(0, cutoff_1.isBeforeCutoff)(data.startDate, cutoff)) {
            throw new errorHandler_1.AppError(`Cutoff time (${cutoff} IST) has already passed for ${slot} on ${data.startDate}.`, 400);
        }
        const alreadySkipped = subscription.skippedSlots.some((s) => s.date === data.startDate && s.slot === slot);
        if (alreadySkipped) {
            throw new errorHandler_1.AppError(`You already skipped ${slot} on ${data.startDate}.`, 400);
        }
        subscription.skippedSlots.push({ date: data.startDate, slot });
        // Extend end date by 1 day if it's a single-slot plan
        if (subscription.planSnapshot.mealSlot !== 'both') {
            const nextEnd = new Date(subscription.endDate);
            nextEnd.setDate(nextEnd.getDate() + 1);
            subscription.endDate = nextEnd;
        }
        await subscription.save();
        res.status(200).json({
            success: true,
            message: `Skipped ${slot} for ${data.startDate}.`,
            subscription,
        });
        return;
    }
    // Pause Date Range + Auto-Extend
    const rangeEnd = data.endDate || data.startDate;
    if (rangeEnd < data.startDate) {
        throw new errorHandler_1.AppError('End date cannot be before start date.', 400);
    }
    if (!(0, cutoff_1.isBeforeCutoff)(data.startDate, kitchen.cutoffTimes.lunch)) {
        throw new errorHandler_1.AppError(`Cannot pause ${data.startDate} — today's cutoff (${kitchen.cutoffTimes.lunch} IST) has passed. Choose tomorrow or later.`, 400);
    }
    const datesToPause = (0, cutoff_1.expandDateRange)(data.startDate, rangeEnd);
    const newDates = datesToPause.filter((d) => !subscription.pausedDates.includes(d));
    if (newDates.length === 0) {
        throw new errorHandler_1.AppError('All selected dates are already paused.', 400);
    }
    subscription.pausedDates.push(...newDates);
    // Auto-extend subscription endDate by number of newly paused days
    const extendedEnd = new Date(subscription.endDate);
    extendedEnd.setDate(extendedEnd.getDate() + newDates.length);
    subscription.endDate = extendedEnd;
    await subscription.save();
    res.status(200).json({
        success: true,
        message: `Paused ${newDates.length} day(s). Your plan end date has been auto-extended to ${extendedEnd.toLocaleDateString('en-IN')}.`,
        subscription,
    });
});
exports.updateSubscriptionPreferences = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const prefs = customizeSchema.parse(req.body);
    const subscription = await Subscription_model_1.Subscription.findOne({
        _id: req.params.id,
        userId: req.user.id,
    });
    if (!subscription)
        throw new errorHandler_1.AppError('Subscription not found.', 404);
    subscription.customizationPrefs = prefs;
    await subscription.save();
    res.status(200).json({
        success: true,
        message: 'Meal customization preferences updated for upcoming deliveries.',
        subscription,
    });
});
exports.getMyDeliveries = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const deliveries = await DailyOrder_model_1.DailyOrder.find({ userId: req.user.id })
        .populate('kitchenId', 'kitchenName packagingType')
        .sort({ date: -1, createdAt: -1 })
        .limit(10)
        .lean();
    res.status(200).json({
        success: true,
        deliveries,
    });
});
const createTicketSchema = zod_1.z.object({
    kitchenId: zod_1.z.string().min(1),
    orderId: zod_1.z.string().optional(),
    category: zod_1.z.enum(['Late Delivery', 'Missed Meal', 'Quality Issue', 'Wrong Customization', 'Billing']),
    description: zod_1.z.string().min(10, 'Please describe the issue in at least 10 characters.').max(500),
});
exports.createSupportTicket = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const data = createTicketSchema.parse(req.body);
    const ticket = await Ticket_model_1.Ticket.create({
        userId: req.user.id,
        kitchenId: data.kitchenId,
        orderId: data.orderId,
        category: data.category,
        description: data.description,
        status: 'open',
    });
    res.status(201).json({
        success: true,
        message: 'Issue reported. Our team will review and respond shortly.',
        ticket,
    });
});
exports.getMyTickets = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const tickets = await Ticket_model_1.Ticket.find({ userId: req.user.id })
        .populate('kitchenId', 'kitchenName')
        .sort({ createdAt: -1 })
        .lean();
    res.status(200).json({ success: true, tickets });
});
