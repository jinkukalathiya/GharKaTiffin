"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateWeeklyMenuSchema = exports.createPlanSchema = exports.upsertKitchenSchema = void 0;
const zod_1 = require("zod");
exports.upsertKitchenSchema = zod_1.z.object({
    kitchenName: zod_1.z.string().min(3, 'Kitchen name must be at least 3 characters').max(100),
    tagline: zod_1.z.string().max(140).optional().default(''),
    description: zod_1.z.string().min(20, 'Description must be at least 20 characters').max(1000),
    fssaiNumber: zod_1.z.string().regex(/^[0-9]{14}$/, 'FSSAI number must be exactly 14 digits'),
    fssaiExpiry: zod_1.z.string().refine((val) => !Number.isNaN(Date.parse(val)), 'Valid FSSAI expiry date required'),
    fssaiDocUrl: zod_1.z.string().url('Valid FSSAI document URL is required'),
    coverImage: zod_1.z.string().url('Valid cover image URL is required'),
    hygienePhotos: zod_1.z.array(zod_1.z.string().url()).optional().default([]),
    dietaryTags: zod_1.z
        .array(zod_1.z.enum(['Pure Veg', 'Jain', 'Egg', 'Non-Veg', 'High-Protein', 'Satvik']))
        .min(1, 'Select at least one dietary tag'),
    cuisineSpecialties: zod_1.z.array(zod_1.z.string().min(1)).optional().default([]),
    packagingType: zod_1.z.enum(['Steel Dabba', 'Spill-Proof Meal Box']).default('Spill-Proof Meal Box'),
    city: zod_1.z.string().min(2).max(60),
    servicePinCodes: zod_1.z
        .array(zod_1.z.string().regex(/^[1-9][0-9]{5}$/, 'Each pin code must be a valid 6-digit Indian pin code'))
        .min(1, 'Add at least one serviceable pin code'),
    dailyCapacity: zod_1.z.number().int().min(5).max(500),
    cutoffTimes: zod_1.z.object({
        lunch: zod_1.z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Use HH:MM 24-hour format'),
        dinner: zod_1.z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Use HH:MM 24-hour format'),
    }),
    isAcceptingOrders: zod_1.z.boolean().optional().default(true),
});
exports.createPlanSchema = zod_1.z.object({
    title: zod_1.z.string().min(3).max(100),
    category: zod_1.z.enum([
        'Standard Home Thali',
        'Jain Special',
        'Executive Office Lunch',
        'Student Budget Plan',
        'Fitness / High-Protein',
        'Regional Speciality',
    ]),
    type: zod_1.z.enum(['daily', 'weekly', 'monthly']),
    mealSlot: zod_1.z.enum(['lunch', 'dinner', 'both']),
    price: zod_1.z.number().min(40, 'Minimum plan price is ₹40'),
    totalMeals: zod_1.z.number().int().min(1).max(90),
    inclusionsSummary: zod_1.z.string().min(5).max(250),
    allowedCustomizations: zod_1.z.array(zod_1.z.string()).optional().default([]),
});
exports.updateWeeklyMenuSchema = zod_1.z.object({
    weeklyMenu: zod_1.z
        .array(zod_1.z.object({
        day: zod_1.z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']),
        lunchItems: zod_1.z.array(zod_1.z.string()),
        dinnerItems: zod_1.z.array(zod_1.z.string()),
    }))
        .length(7, 'Weekly menu must contain all 7 days'),
});
