import mongoose, { Document, Schema } from 'mongoose';

export type PaymentType =
    | 'subscription_charge'
    | 'wallet_credit'
    | 'refund'
    | 'provider_payout';

export type PaymentStatus = 'created' | 'captured' | 'failed' | 'refunded' | 'settled';

export interface IPayment extends Document {
    subscriptionId?: mongoose.Types.ObjectId;
    userId?: mongoose.Types.ObjectId;
    kitchenId?: mongoose.Types.ObjectId;
    type: PaymentType;
    amount: number;
    commissionAmount: number;
    providerNetAmount: number;
    gatewayOrderId?: string;
    gatewayPaymentId?: string;
    gatewaySignature?: string;
    notes?: string;
    status: PaymentStatus;
    createdAt: Date;
    updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
    {
        subscriptionId: { 
            type: Schema.Types.ObjectId, 
            ref: 'Subscription', 
            index: true 
        },
        userId: { 
            type: Schema.Types.ObjectId, 
            ref: 'User', 
            index: true 
        },
        kitchenId: { 
            type: Schema.Types.ObjectId, 
            ref: 'Kitchen', 
            index: true 
        },
        type: {
            type: String,
            enum: ['subscription_charge', 'wallet_credit', 'refund', 'provider_payout'],
            required: true,
        },
        amount: { 
            type: Number, 
            required: true, 
            min: 0 
        },
        commissionAmount: { 
            type: Number, 
            default: 0, 
            min: 0 
        },
        providerNetAmount: { 
            type: Number, 
            default: 0, 
            min: 0 
        },
        gatewayOrderId: { 
            type: String, 
            index: true 
        },
        gatewayPaymentId: { 
            type: String 
        },
        gatewaySignature: { 
            type: String 
        },
        notes: { 
            type: String 
        },
        status: {
            type: String,
            enum: ['created', 'captured', 'failed', 'refunded', 'settled'],
            default: 'created',
            index: true,
        },
    },
    { 
        timestamps: true 
    }
);

export const Payment = mongoose.model<IPayment>('Payment', paymentSchema);