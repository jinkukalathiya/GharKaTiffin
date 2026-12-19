"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDiscoveryMetadata = exports.getKitchenDetails = exports.getPublicKitchens = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const Kitchen_model_1 = require("../../models/Kitchen.model");
const MealPlan_model_1 = require("../../models/MealPlan.model");
const ServiceZone_model_1 = require("../../models/ServiceZone.model");
const errorHandler_1 = require("../../middlewares/errorHandler");
const asyncHandler_1 = require("../../utils/asyncHandler");
exports.getPublicKitchens = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { pinCode, city, dietaryTag, mealSlot, search, sort } = req.query;
    const filter = {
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
        const planFilter = {
            isActive: true,
            mealSlot: { $in: slotFilter },
        };
        const matchingKitchenIds = await MealPlan_model_1.MealPlan.find(planFilter).distinct('kitchenId');
        filter._id = { $in: matchingKitchenIds };
    }
    let sortOption = { 'ratingSummary.average': -1, createdAt: -1 };
    if (sort === 'repeatRate') {
        sortOption = { 'ratingSummary.repeatRatePercent': -1 };
    }
    else if (sort === 'newest') {
        sortOption = { createdAt: -1 };
    }
    const kitchens = await Kitchen_model_1.Kitchen.find(filter)
        .select('kitchenName slug tagline coverImage dietaryTags cuisineSpecialties packagingType city servicePinCodes cutoffTimes ratingSummary fssaiNumber')
        .sort(sortOption)
        .lean();
    const kitchenIds = kitchens.map((k) => k._id);
    const plans = await MealPlan_model_1.MealPlan.find({ kitchenId: { $in: kitchenIds }, isActive: true })
        .select('kitchenId type price mealSlot')
        .lean();
    const enrichedKitchens = kitchens.map((kitchen) => {
        const kPlans = plans.filter((p) => p.kitchenId.toString() === kitchen._id.toString());
        const monthlyPlans = kPlans.filter((p) => p.type === 'monthly');
        const startingMonthlyPrice = monthlyPlans.length > 0 ? Math.min(...monthlyPlans.map((p) => p.price)) : null;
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
exports.getKitchenDetails = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const slugOrId = String(req.params.slugOrId || '');
    const query = mongoose_1.default.Types.ObjectId.isValid(slugOrId)
        ? { _id: slugOrId, verificationStatus: 'approved' }
        : { slug: slugOrId.toLowerCase(), verificationStatus: 'approved' };
    const kitchen = await Kitchen_model_1.Kitchen.findOne(query).populate('providerId', 'name createdAt').lean();
    if (!kitchen) {
        throw new errorHandler_1.AppError('Kitchen not found or currently unavailable.', 404);
    }
    const plans = await MealPlan_model_1.MealPlan.find({ kitchenId: kitchen._id, isActive: true })
        .sort({ price: 1 })
        .lean();
    res.status(200).json({
        success: true,
        kitchen,
        plans,
    });
});
exports.getDiscoveryMetadata = (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    const zones = await ServiceZone_model_1.ServiceZone.find({ isActive: true }).select('city state pinCodes').lean();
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
