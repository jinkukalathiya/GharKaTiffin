import { z } from 'zod';

export const upsertKitchenSchema = z.object({
    kitchenName: z.string().min(3, 'Kitchen name must be at least 3 characters').max(100),
    tagline: z.string().max(140).optional().default(''),
    description: z.string().min(20, 'Description must be at least 20 characters').max(1000),
    fssaiNumber: z.string().regex(/^[0-9]{14}$/, 'FSSAI number must be exactly 14 digits'),
    fssaiExpiry: z.string().refine((val) => !Number.isNaN(Date.parse(val)), 'Valid FSSAI expiry date required'),
    fssaiDocUrl: z.string().url('Valid FSSAI document URL is required'),
    coverImage: z.string().url('Valid cover image URL is required'),
    hygienePhotos: z.array(z.string().url()).optional().default([]),
    dietaryTags: z
        .array(z.enum(['Pure Veg', 'Jain', 'Egg', 'Non-Veg', 'High-Protein', 'Satvik']))
        .min(1, 'Select at least one dietary tag'),
    cuisineSpecialties: z.array(z.string().min(1)).optional().default([]),
    packagingType: z.enum(['Steel Dabba', 'Spill-Proof Meal Box']).default('Spill-Proof Meal Box'),
    city: z.string().min(2).max(60),
    servicePinCodes: z
        .array(z.string().regex(/^[1-9][0-9]{5}$/, 'Each pin code must be a valid 6-digit Indian pin code'))
        .min(1, 'Add at least one serviceable pin code'),
    dailyCapacity: z.number().int().min(5).max(500),
    cutoffTimes: z.object({
        lunch: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Use HH:MM 24-hour format'),
        dinner: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Use HH:MM 24-hour format'),
    }),
    isAcceptingOrders: z.boolean().optional().default(true),
});

export const createPlanSchema = z.object({
    title: z.string().min(3).max(100),
    category: z.enum([
        'Standard Home Thali',
        'Jain Special',
        'Executive Office Lunch',
        'Student Budget Plan',
        'Fitness / High-Protein',
        'Regional Speciality',
    ]),
    type: z.enum(['daily', 'weekly', 'monthly']),
    mealSlot: z.enum(['lunch', 'dinner', 'both']),
    price: z.number().min(40, 'Minimum plan price is ₹40'),
    totalMeals: z.number().int().min(1).max(90),
    inclusionsSummary: z.string().min(5).max(250),
    allowedCustomizations: z.array(z.string()).optional().default([]),
});

export const updateWeeklyMenuSchema = z.object({
    weeklyMenu: z
        .array(
            z.object({
                day: z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']),
                lunchItems: z.array(z.string()),
                dinnerItems: z.array(z.string()),
            })
        )
        .length(7, 'Weekly menu must contain all 7 days'),
});