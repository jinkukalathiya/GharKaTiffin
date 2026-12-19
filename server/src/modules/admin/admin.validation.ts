import { z } from 'zod';

export const verifyKitchenSchema = z.object({
    verificationStatus: z.enum(['approved', 'rejected', 'suspended']),
    rejectionReason: z.string().max(300).optional(),
    commissionRate: z.number().min(0).max(30).optional(),
});

export const createZoneSchema = z.object({
    city: z.string().min(2).max(60),
    state: z.string().min(2).max(60),
    pinCodes: z
        .array(z.string().regex(/^[1-9][0-9]{5}$/, 'Each pin code must be 6 digits'))
        .min(1, 'At least one pin code is required'),
});

export const updateZonePinsSchema = z.object({
    pinCodes: z
        .array(z.string().regex(/^[1-9][0-9]{5}$/, 'Each pin code must be 6 digits'))
        .min(1),
    isActive: z.boolean().optional(),
});