"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addressSchema = exports.loginSchema = exports.registerSchema = void 0;
const zod_1 = require("zod");
exports.registerSchema = zod_1.z.object({
    name: zod_1.z.string()
        .min(2, 'Name must be at least 2 characters')
        .max(80),
    email: zod_1.z.string()
        .email('Invalid email address'),
    phone: zod_1.z.string()
        .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
    password: zod_1.z
        .string()
        .min(8, 'Password must be at least 8 characters')
        .regex(/[A-Z]/, 'Password must include an uppercase letter')
        .regex(/[0-9]/, 'Password must include a number'),
    role: zod_1.z.enum(['user', 'provider']).default('user'),
});
exports.loginSchema = zod_1.z.object({
    email: zod_1.z.string().email('Invalid email address'),
    password: zod_1.z.string().min(1, 'Password is required'),
});
exports.addressSchema = zod_1.z.object({
    label: zod_1.z.enum(['Home', 'Office', 'PG/Hostel', 'Other']),
    recipientName: zod_1.z.string().min(2).max(80),
    phone: zod_1.z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
    line1: zod_1.z.string().min(5, 'Full street/building address is required').max(200),
    landmark: zod_1.z.string().max(100).optional(),
    city: zod_1.z.string().min(2).max(60),
    pinCode: zod_1.z.string().regex(/^[1-9][0-9]{5}$/, 'Enter a valid 6-digit Indian pin code'),
    isDefault: zod_1.z.boolean().optional().default(false),
});
