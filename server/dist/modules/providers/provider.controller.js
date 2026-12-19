"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProviderEarnings = exports.updateOrderStatus = exports.getDailyPrepSheet = exports.generateDailyPrepBatch = exports.updatePlanMenu = exports.toggleMealPlan = exports.createMealPlan = exports.upsertMyKitchen = exports.getMyKitchen = void 0;
const Kitchen_model_1 = require("../../models/Kitchen.model");
const MealPlan_model_1 = require("../../models/MealPlan.model");
const errorHandler_1 = require("../../middlewares/errorHandler");
const asyncHandler_1 = require("../../utils/asyncHandler");
const provider_validation_1 = require("./provider.validation");
const Subscription_model_1 = require("../../models/Subscription.model");
const DailyOrder_model_1 = require("../../models/DailyOrder.model");
const cutoff_1 = require("../../utils/cutoff");
const zod_1 = require("zod");
const socket_1 = require("../../utils/socket");
const User_model_1 = require("../../models/User.model");
const Payment_model_1 = require("../../models/Payment.model");
const generateSlug = (name) => name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') +
    '-' +
    Math.floor(100 + Math.random() * 900);
const DEFAULT_DAYS = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
];
const updateOrderStatusSchema = zod_1.z.object({
    status: zod_1.z.enum(['Scheduled', 'Preparing', 'Packed', 'Out for Delivery', 'Delivered', 'Missed']),
    deliveryOtp: zod_1.z.string().optional(),
});
exports.getMyKitchen = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const kitchen = await Kitchen_model_1.Kitchen.findOne({ providerId: req.user.id }).lean();
    if (!kitchen) {
        res.status(200).json({
            success: true,
            kitchen: null,
            plans: [],
        });
        return;
    }
    const plans = await MealPlan_model_1.MealPlan.find({ kitchenId: kitchen._id }).sort({ createdAt: -1 }).lean();
    res.status(200).json({
        success: true,
        kitchen,
        plans,
    });
});
exports.upsertMyKitchen = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const data = provider_validation_1.upsertKitchenSchema.parse(req.body);
    let kitchen = await Kitchen_model_1.Kitchen.findOne({ providerId: req.user.id });
    if (!kitchen) {
        const fssaiExists = await Kitchen_model_1.Kitchen.findOne({ fssaiNumber: data.fssaiNumber });
        if (fssaiExists) {
            throw new errorHandler_1.AppError('This FSSAI number is already registered with another kitchen.', 409);
        }
        kitchen = await Kitchen_model_1.Kitchen.create({
            providerId: req.user.id,
            kitchenName: data.kitchenName,
            slug: generateSlug(data.kitchenName),
            tagline: data.tagline,
            description: data.description,
            fssaiNumber: data.fssaiNumber,
            fssaiExpiry: new Date(data.fssaiExpiry),
            documents: [{ type: 'FSSAI Certificate', url: data.fssaiDocUrl }],
            coverImage: data.coverImage,
            hygienePhotos: data.hygienePhotos,
            dietaryTags: data.dietaryTags,
            cuisineSpecialties: data.cuisineSpecialties,
            packagingType: data.packagingType,
            city: data.city,
            servicePinCodes: data.servicePinCodes,
            dailyCapacity: data.dailyCapacity,
            cutoffTimes: data.cutoffTimes,
            isAcceptingOrders: data.isAcceptingOrders,
            verificationStatus: 'pending',
        });
        res.status(201).json({
            success: true,
            message: 'Kitchen profile submitted for FSSAI verification.',
            kitchen,
        });
        return;
    }
    // If FSSAI number changed, re-trigger pending review
    const fssaiChanged = kitchen.fssaiNumber !== data.fssaiNumber;
    kitchen.kitchenName = data.kitchenName;
    kitchen.tagline = data.tagline;
    kitchen.description = data.description;
    kitchen.fssaiNumber = data.fssaiNumber;
    kitchen.fssaiExpiry = new Date(data.fssaiExpiry);
    kitchen.documents = [{ type: 'FSSAI Certificate', url: data.fssaiDocUrl }];
    kitchen.coverImage = data.coverImage;
    kitchen.hygienePhotos = data.hygienePhotos;
    kitchen.dietaryTags = data.dietaryTags;
    kitchen.cuisineSpecialties = data.cuisineSpecialties;
    kitchen.packagingType = data.packagingType;
    kitchen.city = data.city;
    kitchen.servicePinCodes = data.servicePinCodes;
    kitchen.dailyCapacity = data.dailyCapacity;
    kitchen.cutoffTimes = data.cutoffTimes;
    kitchen.isAcceptingOrders = data.isAcceptingOrders;
    if (fssaiChanged) {
        kitchen.verificationStatus = 'pending';
        kitchen.rejectionReason = undefined;
    }
    await kitchen.save();
    res.status(200).json({
        success: true,
        message: 'Kitchen profile updated successfully.',
        kitchen,
    });
});
exports.createMealPlan = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const data = provider_validation_1.createPlanSchema.parse(req.body);
    const kitchen = await Kitchen_model_1.Kitchen.findOne({ providerId: req.user.id });
    if (!kitchen) {
        throw new errorHandler_1.AppError('Please complete your kitchen profile before creating meal plans.', 400);
    }
    // Inherit existing 7-day menu from an existing plan if present, otherwise initialize empty 7 days
    const existingPlan = await MealPlan_model_1.MealPlan.findOne({ kitchenId: kitchen._id }).lean();
    const initialWeeklyMenu = existingPlan?.weeklyMenu?.length === 7
        ? existingPlan.weeklyMenu
        : DEFAULT_DAYS.map((day) => ({
            day,
            lunchItems: ['4 Phulka Rotis', 'Seasonal Sabzi', 'Dal Fry', 'Steamed Rice'],
            dinnerItems: ['3 Rotis', 'Homestyle Sabzi', 'Kadhi / Dal', 'Khichdi'],
        }));
    const plan = await MealPlan_model_1.MealPlan.create({
        kitchenId: kitchen._id,
        ...data,
        weeklyMenu: initialWeeklyMenu,
        isActive: true,
    });
    res.status(201).json({
        success: true,
        message: 'Meal plan created successfully.',
        plan,
    });
});
exports.toggleMealPlan = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const kitchen = await Kitchen_model_1.Kitchen.findOne({ providerId: req.user.id });
    if (!kitchen)
        throw new errorHandler_1.AppError('Kitchen not found.', 404);
    const plan = await MealPlan_model_1.MealPlan.findOne({ _id: req.params.planId, kitchenId: kitchen._id });
    if (!plan)
        throw new errorHandler_1.AppError('Meal plan not found.', 404);
    plan.isActive = !plan.isActive;
    await plan.save();
    res.status(200).json({
        success: true,
        plan,
    });
});
exports.updatePlanMenu = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { weeklyMenu } = provider_validation_1.updateWeeklyMenuSchema.parse(req.body);
    const kitchen = await Kitchen_model_1.Kitchen.findOne({ providerId: req.user.id });
    if (!kitchen)
        throw new errorHandler_1.AppError('Kitchen not found.', 404);
    const plan = await MealPlan_model_1.MealPlan.findOne({ _id: req.params.planId, kitchenId: kitchen._id });
    if (!plan)
        throw new errorHandler_1.AppError('Meal plan not found.', 404);
    plan.weeklyMenu = weeklyMenu;
    await plan.save();
    res.status(200).json({
        success: true,
        message: '7-day rotating menu updated.',
        plan,
    });
});
exports.generateDailyPrepBatch = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const kitchen = await Kitchen_model_1.Kitchen.findOne({ providerId: req.user.id });
    if (!kitchen)
        throw new errorHandler_1.AppError('Kitchen not found.', 404);
    const { dateStr: todayIST } = (0, cutoff_1.getNowIST)();
    const targetDate = typeof req.body?.date === 'string' ? req.body.date : todayIST;
    const mealSlot = req.body?.mealSlot === 'dinner' ? 'dinner' : 'lunch';
    const dayStart = new Date(`${targetDate}T00:00:00.000Z`);
    const dayEnd = new Date(`${targetDate}T23:59:59.999Z`);
    const weekday = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Kolkata',
        weekday: 'long',
    }).format(dayStart);
    // Find all active subscriptions eligible for this kitchen + date + slot
    const activeSubs = await Subscription_model_1.Subscription.find({
        kitchenId: kitchen._id,
        status: 'active',
        startDate: { $lte: dayEnd },
        endDate: { $gte: dayStart },
        'planSnapshot.mealSlot': { $in: [mealSlot, 'both'] },
    }).populate('planId', 'weeklyMenu');
    let createdCount = 0;
    let skippedPausedCount = 0;
    for (const sub of activeSubs) {
        const isPaused = sub.pausedDates.includes(targetDate);
        const isSkipped = sub.skippedSlots.some((s) => s.date === targetDate && s.slot === mealSlot);
        if (isPaused || isSkipped) {
            skippedPausedCount += 1;
            continue;
        }
        const exists = await DailyOrder_model_1.DailyOrder.findOne({
            subscriptionId: sub._id,
            date: targetDate,
            mealSlot,
        });
        if (exists)
            continue;
        const deliveryAddress = mealSlot === 'lunch' ? sub.slotAddresses.lunch : sub.slotAddresses.dinner;
        if (!deliveryAddress)
            continue;
        const weeklyMenu = sub.planId?.weeklyMenu || [];
        const todayMenu = weeklyMenu.find((d) => d.day === weekday);
        const menuItems = mealSlot === 'lunch' ? todayMenu?.lunchItems : todayMenu?.dinnerItems;
        const menuSummary = menuItems && menuItems.length > 0
            ? menuItems.join(', ')
            : sub.planSnapshot.inclusionsSummary;
        const notesParts = [];
        if (sub.customizationPrefs.spiceLevel !== 'Medium') {
            notesParts.push(`${sub.customizationPrefs.spiceLevel} Spice`);
        }
        if (sub.customizationPrefs.lessOil)
            notesParts.push('Less Oil');
        if (sub.customizationPrefs.noOnionGarlic)
            notesParts.push('No Onion/Garlic');
        if (sub.customizationPrefs.customNotes)
            notesParts.push(sub.customizationPrefs.customNotes);
        await DailyOrder_model_1.DailyOrder.create({
            subscriptionId: sub._id,
            userId: sub.userId,
            kitchenId: kitchen._id,
            date: targetDate,
            mealSlot,
            menuSummary,
            deliveryAddress,
            customNotes: notesParts.join(' • '),
            deliveryStatus: 'Scheduled',
            deliveryOtp: (0, cutoff_1.generateDeliveryOtp)(),
        });
        createdCount += 1;
    }
    res.status(200).json({
        success: true,
        message: `Generated ${createdCount} order(s) for ${targetDate} (${mealSlot}). ${skippedPausedCount} paused/skipped.`,
        createdCount,
        skippedPausedCount,
    });
});
exports.getDailyPrepSheet = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const kitchen = await Kitchen_model_1.Kitchen.findOne({ providerId: req.user.id });
    if (!kitchen)
        throw new errorHandler_1.AppError('Kitchen not found.', 404);
    const { dateStr: todayIST } = (0, cutoff_1.getNowIST)();
    const targetDate = typeof req.query.date === 'string' ? req.query.date : todayIST;
    const mealSlot = req.query.mealSlot === 'dinner' ? 'dinner' : 'lunch';
    const orders = await DailyOrder_model_1.DailyOrder.find({
        kitchenId: kitchen._id,
        date: targetDate,
        mealSlot,
    })
        .populate('userId', 'name phone')
        .sort({ 'deliveryAddress.pinCode': 1, createdAt: 1 })
        .lean();
    const summary = {
        totalTiffins: orders.length,
        lessOilCount: orders.filter((o) => o.customNotes.includes('Less Oil')).length,
        noOnionGarlicCount: orders.filter((o) => o.customNotes.includes('No Onion/Garlic')).length,
        mildSpiceCount: orders.filter((o) => o.customNotes.includes('Mild Spice')).length,
        spicyCount: orders.filter((o) => o.customNotes.includes('Spicy Spice')).length,
        deliveredCount: orders.filter((o) => o.deliveryStatus === 'Delivered').length,
    };
    res.status(200).json({
        success: true,
        date: targetDate,
        mealSlot,
        summary,
        orders,
    });
});
exports.updateOrderStatus = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { status, deliveryOtp } = updateOrderStatusSchema.parse(req.body);
    const kitchen = await Kitchen_model_1.Kitchen.findOne({ providerId: req.user.id });
    if (!kitchen)
        throw new errorHandler_1.AppError('Kitchen not found.', 404);
    const order = await DailyOrder_model_1.DailyOrder.findOne({
        _id: req.params.orderId,
        kitchenId: kitchen._id,
    });
    if (!order)
        throw new errorHandler_1.AppError('Daily order not found.', 404);
    // Require valid 4-digit OTP when completing delivery
    if (status === 'Delivered') {
        if (!deliveryOtp || deliveryOtp.trim() !== order.deliveryOtp) {
            throw new errorHandler_1.AppError('Invalid 4-digit delivery OTP. Ask the subscriber for their handover code.', 400);
        }
        order.deliveredAt = new Date();
        // Decrement remaining meals on the subscription
        await Subscription_model_1.Subscription.findByIdAndUpdate(order.subscriptionId, {
            $inc: { mealsRemaining: -1 },
        });
        // If kitchen uses reusable steel dabbas, track container handover
        if (kitchen.packagingType === 'Steel Dabba') {
            await User_model_1.User.findByIdAndUpdate(order.userId, {
                $inc: { containersHeld: 1 },
            });
        }
    }
    order.deliveryStatus = status;
    await order.save();
    // Emit real-time update to the subscriber's private room
    const io = (0, socket_1.getIO)();
    if (io) {
        io.to(`user:${order.userId.toString()}`).emit('order:status-updated', {
            orderId: order._id,
            date: order.date,
            mealSlot: order.mealSlot,
            deliveryStatus: order.deliveryStatus,
            deliveredAt: order.deliveredAt,
        });
    }
    res.status(200).json({
        success: true,
        message: `Order marked as ${status}.`,
        order,
    });
});
exports.getProviderEarnings = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const kitchen = await Kitchen_model_1.Kitchen.findOne({ providerId: req.user.id });
    if (!kitchen)
        throw new errorHandler_1.AppError('Kitchen not found.', 404);
    const transactions = await Payment_model_1.Payment.find({
        kitchenId: kitchen._id,
        type: 'subscription_charge',
        status: 'captured',
    })
        .populate('userId', 'name')
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();
    const summary = transactions.reduce((acc, tx) => {
        acc.grossSales += tx.amount;
        acc.platformCommission += tx.commissionAmount;
        acc.netEarnings += tx.providerNetAmount;
        return acc;
    }, { grossSales: 0, platformCommission: 0, netEarnings: 0, commissionRate: kitchen.commissionRate });
    res.status(200).json({
        success: true,
        summary,
        transactions,
    });
});
