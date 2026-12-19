import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Kitchen } from '../../models/Kitchen.model';
import { MealPlan } from '../../models/MealPlan.model';
import { ServiceZone } from '../../models/ServiceZone.model';
import { AppError } from '../../middlewares/errorHandler';
import { asyncHandler } from '../../utils/asyncHandler';

export const getPublicKitchens = asyncHandler(async (req: Request, res: Response) => {
    const { pinCode, city, dietaryTag, mealSlot, search, sort } = req.query;

    const filter: Record<string, unknown> = {
        verificationStatus: 'approved',
        isAcceptingOrders: true,
    };

    if (pinCode && typeof pinCode === 'string' && pinCode.trim()) {
        filter.servicePinCodes = pinCode.trim();
    }

    if (city && typeof city === 'string' && city.trim()) {
        filter.city = new RegExp(`^${city.trim()}$`, 'i');
    }

    if (dietaryTag && typeof dietaryTag === 'string' && dietaryTag !== 'All') {
        filter.dietaryTags = dietaryTag;
    }

    if (search && typeof search === 'string' && search.trim()) {
        const regex = new RegExp(search.trim(), 'i');
        filter.$or = [{ kitchenName: regex }, { tagline: regex }, { cuisineSpecialties: regex }];
    }

    if (mealSlot && typeof mealSlot === 'string' && ['lunch', 'dinner', 'both'].includes(mealSlot)) {
        const slotFilter = mealSlot === 'both' ? ['both'] : [mealSlot, 'both'];
        const planFilter: Record<string, unknown> = {
            isActive: true,
            mealSlot: { $in: slotFilter },
        };
        const matchingKitchenIds = await MealPlan.find(planFilter).distinct('kitchenId');
        filter._id = { $in: matchingKitchenIds };
    }

    let sortOption: Record<string, 1 | -1> = { 'ratingSummary.average': -1, createdAt: -1 };
    if (sort === 'repeatRate') {
        sortOption = { 'ratingSummary.repeatRatePercent': -1 };
    } else if (sort === 'newest') {
        sortOption = { createdAt: -1 };
    }

    const kitchens = await Kitchen.find(filter)
        .select(
            'kitchenName slug tagline coverImage dietaryTags cuisineSpecialties packagingType city servicePinCodes cutoffTimes ratingSummary fssaiNumber'
        )
        .sort(sortOption)
        .lean();

    const kitchenIds = kitchens.map((k) => k._id);
    const plans = await MealPlan.find({ kitchenId: { $in: kitchenIds }, isActive: true })
        .select('kitchenId type price mealSlot')
        .lean();

    const enrichedKitchens = kitchens.map((kitchen) => {
        const kPlans = plans.filter((p) => p.kitchenId.toString() === kitchen._id.toString());
        const monthlyPlans = kPlans.filter((p) => p.type === 'monthly');
        const startingMonthlyPrice =
            monthlyPlans.length > 0 ? Math.min(...monthlyPlans.map((p) => p.price)) : null;
        const trialPlan = kPlans.find((p) => p.type === 'daily');

        return {
            ...kitchen,
            startingMonthlyPrice,
            trialPrice: trialPlan ? trialPlan.price : null,
            planCount: kPlans.length,
        };
    });

    res.status(200).json({
        success: true,
        count: enrichedKitchens.length,
        kitchens: enrichedKitchens,
    });
});

export const getKitchenDetails = asyncHandler(async (req: Request, res: Response) => {
    const slugOrId = String(req.params.slugOrId || '');

    const query: Record<string, unknown> = mongoose.Types.ObjectId.isValid(slugOrId)
        ? { _id: slugOrId, verificationStatus: 'approved' }
        : { slug: slugOrId.toLowerCase(), verificationStatus: 'approved' };

    const kitchen = await Kitchen.findOne(query).populate('providerId', 'name createdAt').lean();
    if (!kitchen) {
        throw new AppError('Kitchen not found or currently unavailable.', 404);
    }

    const plans = await MealPlan.find({ kitchenId: kitchen._id, isActive: true })
        .sort({ price: 1 })
        .lean();

    res.status(200).json({
        success: true,
        kitchen,
        plans,
    });
});

export const getDiscoveryMetadata = asyncHandler(async (_req: Request, res: Response) => {
    const zones = await ServiceZone.find({ isActive: true }).select('city state pinCodes').lean();

    res.status(200).json({
        success: true,
        zones,
        dietaryTags: ['Pure Veg', 'Jain', 'Satvik', 'High-Protein', 'Egg', 'Non-Veg'],
        planCategories: [
            'Standard Home Thali',
            'Jain Special',
            'Executive Office Lunch',
            'Student Budget Plan',
            'Fitness / High-Protein',
            'Regional Speciality',
        ],
    });
});