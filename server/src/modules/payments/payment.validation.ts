import { z } from 'zod';

export const createOrderSchema = z.object({
    planId: z.string().min(1, 'Plan ID is required'),
    startDate: z.string().refine((val) => !Number.isNaN(Date.parse(val)), 'Valid start date required'),
    lunchAddressId: z.string().optional(),
    dinnerAddressId: z.string().optional(),
    useWalletCredits: z.boolean().optional().default(false),
    customizationPrefs: z
        .object({
            spiceLevel: z.enum(['Mild', 'Medium', 'Spicy']).default('Medium'),
            lessOil: z.boolean().default(false),
            noOnionGarlic: z.boolean().default(false),
            customNotes: z.string().max(200).optional(),
        })
        .default({ spiceLevel: 'Medium', lessOil: false, noOnionGarlic: false }),
});

export const verifyPaymentSchema = z.object({
    razorpay_order_id: z.string().min(1),
    razorpay_payment_id: z.string().min(1),
    razorpay_signature: z.string().min(1),
});