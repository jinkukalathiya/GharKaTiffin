import mongoose, { Document, Schema } from 'mongoose';

export interface IComplaint extends Document {
    userId: mongoose.Types.ObjectId;
    kitchenId: mongoose.Types.ObjectId;
    dailyOrderId?: mongoose.Types.ObjectId;
    issueType: 'Missed Delivery' | 'Food Quality' | 'Packaging / Spill' | 'Wrong Customization' | 'Other';
    description: string;
    images: string[];
    status: 'open' | 'in_review' | 'resolved' | 'rejected';
    resolution?: {
        action: 'wallet_credit' | 'refund' | 'warning_issued' | 'no_action';
        creditAmount: number;
        adminNotes: string;
        resolvedAt: Date;
    };
    createdAt: Date;
    updatedAt: Date;
}

const complaintSchema = new Schema<IComplaint>(
    {
        userId: { 
            type: Schema.Types.ObjectId, 
            ref: 'User', 
            required: true, 
            index: true 
        },
        kitchenId: { 
            type: Schema.Types.ObjectId, 
            ref: 'Kitchen', 
            required: true, 
            index: true 
        },
        dailyOrderId: { 
            type: Schema.Types.ObjectId, 
            ref: 'DailyOrder' 
        },
        issueType: {
            type: String,
            enum: ['Missed Delivery', 'Food Quality', 'Packaging / Spill', 'Wrong Customization', 'Other'],
            required: true,
        },
        description: { type: String, required: true, maxlength: 1000 },
        images: [{ type: String }],
        status: {
            type: String,
            enum: ['open', 'in_review', 'resolved', 'rejected'],
            default: 'open',
            index: true,
        },
        resolution: {
            action: {
                type: String,
                enum: ['wallet_credit', 'refund', 'warning_issued', 'no_action'],
            },
            creditAmount: { 
                type: Number, 
                default: 0 
            },
            adminNotes: { 
                type: String 
            },
            resolvedAt: { 
                type: Date 
            },
        },
    },
    { 
        timestamps: true 
    }
);

export const Complaint = mongoose.model<IComplaint>('Complaint', complaintSchema);