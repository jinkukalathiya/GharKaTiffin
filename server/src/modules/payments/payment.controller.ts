import { Request, Response } from 'express';
import crypto from 'crypto';
import Razorpay from 'razorpay';
import { env } from '../../config/env';
import { User } from '../../models/User.model';
import { Kitchen } from '../../models/Kitchen.model';
import { MealPlan } from '../../models/MealPlan.model';
import { Subscription } from '../../models/Subscription.model';
import { Payment } from '../../models/Payment.model';
import { AppError } from '../../middlewares/errorHandler';
import { asyncHandler } from '../../utils/asyncHandler';
import { createOrderSchema, verifyPaymentSchema } from './payment.validation';

const isRazorpayConfigured =
    env.RAZORPAY_KEY_ID.startsWith('rzp_') && !env.RAZORPAY_KEY_ID.includes('placeholder');

const razorpayInstance = isRazorpayConfigured
    ? new Razorpay({
        key_id: env.RAZORPAY_KEY_ID,
        key_secret: env.RAZORPAY_KEY_SECRET,
    })
    : null;

const calculateEndDate = (start: Date, type: 'daily' | 'weekly' | 'monthly'): Date => {
    const end = new Date(start);
    const daysToAdd = type === 'daily' ? 0 : type === 'weekly' ? 6 : 29;
    end.setDate(end.getDate() + daysToAdd);
    return end;
};

export const createSubscriptionOrder = asyncHandler(async (req: Request, res: Response) => {
    const data = createOrderSchema.parse(req.body);

    const [user, plan] = await Promise.all([
        User.findById(req.user!.id),
        MealPlan.findById(data.planId),
    ]);

    if (!user) throw new AppError('User not found.', 404);
    if (!plan || !plan.isActive) throw new AppError('Selected meal plan is unavailable.', 404);

    const kitchen = await Kitchen.findById(plan.kitchenId);
    if (!kitchen || kitchen.verificationStatus !== 'approved' || !kitchen.isAcceptingOrders) {
        throw new AppError('This kitchen is currently not accepting new subscriptions.', 400);
    }

    const needsLunch = plan.mealSlot === 'lunch' || plan.mealSlot === 'both';
    const needsDinner = plan.mealSlot === 'dinner' || plan.mealSlot === 'both';

    const lunchAddr = needsLunch
        ? user.addresses.find((a) => a._id?.toString() === data.lunchAddressId) ||
        user.addresses.find((a) => a.isDefault)
        : undefined;

    const dinnerAddr = needsDinner
        ? user.addresses.find((a) => a._id?.toString() === data.dinnerAddressId) ||
        user.addresses.find((a) => a.isDefault)
        : undefined;

    if (needsLunch && !lunchAddr) {
        throw new AppError('Please add a delivery address for your Lunch slot.', 400);
    }
    if (needsDinner && !dinnerAddr) {
        throw new AppError('Please add a delivery address for your Dinner slot.', 400);
    }

    if (lunchAddr && !kitchen.servicePinCodes.includes(lunchAddr.pinCode)) {
        throw new AppError(`Kitchen does not deliver to Lunch pin code ${lunchAddr.pinCode}.`, 400);
    }
    if (dinnerAddr && !kitchen.servicePinCodes.includes(dinnerAddr.pinCode)) {
        throw new AppError(`Kitchen does not deliver to Dinner pin code ${dinnerAddr.pinCode}.`, 400);
    }

    const startDate = new Date(data.startDate);
    const endDate = calculateEndDate(startDate, plan.type);

    const walletApplied = data.useWalletCredits
        ? Math.min(user.walletBalance, Math.max(0, plan.price - 10))
        : 0;
    const payableAmount = plan.price - walletApplied;

    const subscription = await Subscription.create({
        userId: user._id,
        kitchenId: kitchen._id,
        planId: plan._id,
        planSnapshot: {
            title: plan.title,
            type: plan.type,
            mealSlot: plan.mealSlot,
            pricePaid: plan.price,
            totalMeals: plan.totalMeals,
            inclusionsSummary: plan.inclusionsSummary,
            commissionRate: kitchen.commissionRate,
        },
        startDate,
        endDate,
        mealsRemaining: plan.totalMeals,
        slotAddresses: {
            ...(lunchAddr && { lunch: lunchAddr }),
            ...(dinnerAddr && { dinner: dinnerAddr }),
        },
        customizationPrefs: data.customizationPrefs,
        status: 'pending_payment',
    });

    let gatewayOrderId = `order_sim_${crypto.randomBytes(6).toString('hex')}`;
    if (razorpayInstance) {
        const rzpOrder = await razorpayInstance.orders.create({
            amount: Math.round(payableAmount * 100),
            currency: 'INR',
            receipt: `sub_${subscription._id.toString().slice(-10)}`,
            notes: {
                subscriptionId: subscription._id.toString(),
                userId: user._id.toString(),
            },
        });
        gatewayOrderId = rzpOrder.id;
    }

    const commissionAmount = Math.round((plan.price * kitchen.commissionRate) / 100);
    const providerNetAmount = plan.price - commissionAmount;

    await Payment.create({
        subscriptionId: subscription._id,
        userId: user._id,
        kitchenId: kitchen._id,
        type: 'subscription_charge',
        amount: payableAmount,
        commissionAmount,
        providerNetAmount,
        gatewayOrderId,
        notes: walletApplied > 0 ? `₹${walletApplied} wallet credit applied` : undefined,
        status: 'created',
    });

    res.status(201).json({
        success: true,
        simulatedMode: !isRazorpayConfigured,
        razorpayKeyId: env.RAZORPAY_KEY_ID,
        order: {
            id: gatewayOrderId,
            amount: Math.round(payableAmount * 100),
            currency: 'INR',
            walletApplied,
            totalPlanPrice: plan.price,
        },
        subscriptionId: subscription._id,
        prefill: {
            name: user.name,
            email: user.email,
            contact: user.phone,
        },
    });
});

export const verifySubscriptionPayment = asyncHandler(async (req: Request, res: Response) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = verifyPaymentSchema.parse(
        req.body
    );

    const payment = await Payment.findOne({ gatewayOrderId: razorpay_order_id });
    if (!payment) {
        throw new AppError('Payment order record not found.', 404);
    }

    if (isRazorpayConfigured) {
        const expectedSignature = crypto
            .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest('hex');

        if (expectedSignature !== razorpay_signature) {
            payment.status = 'failed';
            await payment.save();
            throw new AppError('Invalid payment signature verification failed.', 400);
        }
    }

    if (payment.status !== 'captured') {
        payment.status = 'captured';
        payment.gatewayPaymentId = razorpay_payment_id;
        payment.gatewaySignature = razorpay_signature;
        await payment.save();

        const subscription = await Subscription.findByIdAndUpdate(
            payment.subscriptionId,
            { status: 'active' },
            { new: true }
        );

        if (subscription && payment.amount < subscription.planSnapshot.pricePaid) {
            const walletUsed = subscription.planSnapshot.pricePaid - payment.amount;
            await User.findByIdAndUpdate(payment.userId, {
                $inc: { walletBalance: -walletUsed },
            });
        }
    }

    const updatedUser = await User.findById(req.user!.id).select('walletBalance');

    res.status(200).json({
        success: true,
        message: 'Subscription activated! Your homemade meals are scheduled.',
        walletBalance: updatedUser?.walletBalance ?? 0,
    });
});

export const handleRazorpayWebhook = asyncHandler(async (req: Request, res: Response) => {
    const webhookSignature = req.headers['x-razorpay-signature'] as string;
    if (!webhookSignature) {
        throw new AppError('Missing webhook signature.', 400);
    }

    const expectedSignature = crypto
        .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
        .update(JSON.stringify(req.body))
        .digest('hex');

    if (expectedSignature !== webhookSignature) {
        throw new AppError('Invalid webhook signature.', 400);
    }

    const event = req.body.event;
    if (event === 'payment.captured') {
        const entity = req.body.payload?.payment?.entity;
        if (entity?.order_id) {
            const payment = await Payment.findOne({ gatewayOrderId: entity.order_id });
            if (payment && payment.status !== 'captured') {
                payment.status = 'captured';
                payment.gatewayPaymentId = entity.id;
                await payment.save();

                await Subscription.findByIdAndUpdate(payment.subscriptionId, { status: 'active' });
            }
        }
    }

    res.status(200).json({ received: true });
});