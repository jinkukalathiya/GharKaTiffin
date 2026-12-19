import { Request, Response } from 'express';
import { z } from 'zod';
import { Subscription } from '../../models/Subscription.model';
import { Kitchen } from '../../models/Kitchen.model';
import { AppError } from '../../middlewares/errorHandler';
import { asyncHandler } from '../../utils/asyncHandler';
import { expandDateRange, isBeforeCutoff } from '../../utils/cutoff';
import { DailyOrder } from '../../models/DailyOrder.model';
import { Ticket } from '../../models/Ticket.model';

const pauseSchema = z.object({
    mode: z.enum(['pause_range', 'skip_slot']),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    slot: z.enum(['lunch', 'dinner']).optional(),
});

const customizeSchema = z.object({
    spiceLevel: z.enum(['Mild', 'Medium', 'Spicy']),
    lessOil: z.boolean(),
    noOnionGarlic: z.boolean(),
    customNotes: z.string().max(200).optional().default(''),
});

export const getMySubscriptions = asyncHandler(async (req: Request, res: Response) => {
    const subscriptions = await Subscription.find({
        userId: req.user!.id,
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

export const getSubscriptionById = asyncHandler(async (req: Request, res: Response) => {
    const subscription = await Subscription.findOne({
        _id: req.params.id,
        userId: req.user!.id,
    })
        .populate('kitchenId', 'kitchenName slug coverImage packagingType cutoffTimes')
        .populate('planId', 'weeklyMenu allowedCustomizations')
        .lean();

    if (!subscription) {
        throw new AppError('Subscription not found.', 404);
    }

    res.status(200).json({
        success: true,
        subscription,
    });
});

export const pauseOrSkipSubscription = asyncHandler(async (req: Request, res: Response) => {
    const data = pauseSchema.parse(req.body);
    const subscription = await Subscription.findOne({
        _id: req.params.id,
        userId: req.user!.id,
    });

    if (!subscription) throw new AppError('Subscription not found.', 404);
    if (subscription.status !== 'active') {
        throw new AppError('Only active subscriptions can be paused or skipped.', 400);
    }

    const kitchen = await Kitchen.findById(subscription.kitchenId);
    if (!kitchen) throw new AppError('Kitchen not found.', 404);

    if (data.mode === 'skip_slot') {
        const slot = data.slot || 'lunch';
        const cutoff = slot === 'lunch' ? kitchen.cutoffTimes.lunch : kitchen.cutoffTimes.dinner;

        if (!isBeforeCutoff(data.startDate, cutoff)) {
            throw new AppError(
                `Cutoff time (${cutoff} IST) has already passed for ${slot} on ${data.startDate}.`,
                400
            );
        }

        const alreadySkipped = subscription.skippedSlots.some(
            (s) => s.date === data.startDate && s.slot === slot
        );
        if (alreadySkipped) {
            throw new AppError(`You already skipped ${slot} on ${data.startDate}.`, 400);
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
        throw new AppError('End date cannot be before start date.', 400);
    }

    if (!isBeforeCutoff(data.startDate, kitchen.cutoffTimes.lunch)) {
        throw new AppError(
            `Cannot pause ${data.startDate} — today's cutoff (${kitchen.cutoffTimes.lunch} IST) has passed. Choose tomorrow or later.`,
            400
        );
    }

    const datesToPause = expandDateRange(data.startDate, rangeEnd);
    const newDates = datesToPause.filter((d) => !subscription.pausedDates.includes(d));

    if (newDates.length === 0) {
        throw new AppError('All selected dates are already paused.', 400);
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

export const updateSubscriptionPreferences = asyncHandler(async (req: Request, res: Response) => {
    const prefs = customizeSchema.parse(req.body);

    const subscription = await Subscription.findOne({
        _id: req.params.id,
        userId: req.user!.id,
    });
    if (!subscription) throw new AppError('Subscription not found.', 404);

    subscription.customizationPrefs = prefs;
    await subscription.save();

    res.status(200).json({
        success: true,
        message: 'Meal customization preferences updated for upcoming deliveries.',
        subscription,
    });
});

export const getMyDeliveries = asyncHandler(async (req: Request, res: Response) => {
    const deliveries = await DailyOrder.find({ userId: req.user!.id })
        .populate('kitchenId', 'kitchenName packagingType')
        .sort({ date: -1, createdAt: -1 })
        .limit(10)
        .lean();

    res.status(200).json({
        success: true,
        deliveries,
    });
});

const createTicketSchema = z.object({
    kitchenId: z.string().min(1),
    orderId: z.string().optional(),
    category: z.enum(['Late Delivery', 'Missed Meal', 'Quality Issue', 'Wrong Customization', 'Billing']),
    description: z.string().min(10, 'Please describe the issue in at least 10 characters.').max(500),
});

export const createSupportTicket = asyncHandler(async (req: Request, res: Response) => {
    const data = createTicketSchema.parse(req.body);
    const ticket = await Ticket.create({
        userId: req.user!.id,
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

export const getMyTickets = asyncHandler(async (req: Request, res: Response) => {
    const tickets = await Ticket.find({ userId: req.user!.id })
        .populate('kitchenId', 'kitchenName')
        .sort({ createdAt: -1 })
        .lean();

    res.status(200).json({ success: true, tickets });
});