import mongoose, { Document, Schema } from 'mongoose';

export interface ITicket extends Document {
    userId: mongoose.Types.ObjectId;
    kitchenId: mongoose.Types.ObjectId;
    orderId?: mongoose.Types.ObjectId;
    category: 'Late Delivery' | 'Missed Meal' | 'Quality Issue' | 'Wrong Customization' | 'Billing';
    description: string;
    status: 'open' | 'investigating' | 'resolved';
    resolutionNote?: string;
    refundAmount: number;
    createdAt: Date;
    updatedAt: Date;
}

const ticketSchema = new Schema<ITicket>(
    {
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
        kitchenId: { type: Schema.Types.ObjectId, ref: 'Kitchen', required: true, index: true },
        orderId: { type: Schema.Types.ObjectId, ref: 'DailyOrder' },
        category: {
            type: String,
            enum: ['Late Delivery', 'Missed Meal', 'Quality Issue', 'Wrong Customization', 'Billing'],
            required: true,
        },
        description: { type: String, required: true, maxlength: 500 },
        status: {
            type: String,
            enum: ['open', 'investigating', 'resolved'],
            default: 'open',
            index: true,
        },
        resolutionNote: { type: String, maxlength: 400 },
        refundAmount: { type: Number, default: 0, min: 0 },
    },
    { timestamps: true }
);

export const Ticket = mongoose.model<ITicket>('Ticket', ticketSchema);