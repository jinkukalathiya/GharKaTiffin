"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyPaymentSchema = exports.createOrderSchema = void 0;
const zod_1 = require("zod");
exports.createOrderSchema = zod_1.z.object({
    planId: zod_1.z.string().min(1, 'Plan ID is required'),
    startDate: zod_1.z.string().refine((val) => !Number.isNaN(Date.parse(val)), 'Valid start date required'),
    lunchAddressId: zod_1.z.string().optional(),
    dinnerAddressId: zod_1.z.string().optional(),
    useWalletCredits: zod_1.z.boolean().optional().default(false),
    customizationPrefs: zod_1.z
        .object({
        spiceLevel: zod_1.z.enum(['Mild', 'Medium', 'Spicy']).default('Medium'),
        lessOil: zod_1.z.boolean().default(false),
        noOnionGarlic: zod_1.z.boolean().default(false),
        customNotes: zod_1.z.string().max(200).optional(),
    })
        .default({ spiceLevel: 'Medium', lessOil: false, noOnionGarlic: false }),
});
exports.verifyPaymentSchema = zod_1.z.object({
    razorpay_order_id: zod_1.z.string().min(1),
    razorpay_payment_id: zod_1.z.string().min(1),
    razorpay_signature: zod_1.z.string().min(1),
});
