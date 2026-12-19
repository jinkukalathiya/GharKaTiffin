"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateZonePinsSchema = exports.createZoneSchema = exports.verifyKitchenSchema = void 0;
const zod_1 = require("zod");
exports.verifyKitchenSchema = zod_1.z.object({
    verificationStatus: zod_1.z.enum(['approved', 'rejected', 'suspended']),
    rejectionReason: zod_1.z.string().max(300).optional(),
    commissionRate: zod_1.z.number().min(0).max(30).optional(),
});
exports.createZoneSchema = zod_1.z.object({
    city: zod_1.z.string().min(2).max(60),
    state: zod_1.z.string().min(2).max(60),
    pinCodes: zod_1.z
        .array(zod_1.z.string().regex(/^[1-9][0-9]{5}$/, 'Each pin code must be 6 digits'))
        .min(1, 'At least one pin code is required'),
});
exports.updateZonePinsSchema = zod_1.z.object({
    pinCodes: zod_1.z
        .array(zod_1.z.string().regex(/^[1-9][0-9]{5}$/, 'Each pin code must be 6 digits'))
        .min(1),
    isActive: zod_1.z.boolean().optional(),
});
