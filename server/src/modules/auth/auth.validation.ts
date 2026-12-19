import { z } from 'zod';

export const registerSchema = z.object({
    name: z.string()
    .min(2, 'Name must be at least 2 characters')
    .max(80),
    email: z.string()
    .email('Invalid email address'),
    phone: z.string()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
    password: z
        .string()
        .min(8, 'Password must be at least 8 characters')
        .regex(/[A-Z]/, 'Password must include an uppercase letter')
        .regex(/[0-9]/, 'Password must include a number'),
    role: z.enum(['user', 'provider']).default('user'),
});

export const loginSchema = z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
});

export const addressSchema = z.object({
    label: z.enum(['Home', 'Office', 'PG/Hostel', 'Other']),
    recipientName: z.string().min(2).max(80),
    phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
    line1: z.string().min(5, 'Full street/building address is required').max(200),
    landmark: z.string().max(100).optional(),
    city: z.string().min(2).max(60),
    pinCode: z.string().regex(/^[1-9][0-9]{5}$/, 'Enter a valid 6-digit Indian pin code'),
    isDefault: z.boolean().optional().default(false),
});