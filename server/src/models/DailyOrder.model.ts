import mongoose, { Document, Schema } from 'mongoose';
import { IAddress } from './User.model';

export type DeliveryStatus =
    | 'Scheduled'
    | 'Preparing'
    | 'Packed'
    | 'Out for Delivery'
    | 'Delivered'
    | 'Missed';

export interface IDailyOrder extends Document {
    subscriptionId: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    kitchenId: mongoose.Types.ObjectId;
    date: string;
    mealSlot: 'lunch' | 'dinner';
    menuSummary: string;
    deliveryAddress: IAddress;
    customNotes: string;
    deliveryStatus: DeliveryStatus;
    deliveryOtp: string;
    deliveredAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

const dailyOrderSchema = new Schema<IDailyOrder>(
    {
        subscriptionId: { 
            type: Schema.Types.ObjectId, 
            ref: 'Subscription', 
            required: true 
        },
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
        date: { 
            type: String, 
            required:true, 
            match: /^\d{4}-\d{2}-\d{2}$/ 
        },
        mealSlot: { 
            type: String, 
            enum: ['lunch', 'dinner'], 
            required: true 
        },
        menuSummary: { 
            type: String, 
            required: true 
        },
        deliveryAddress: { 
            type: Schema.Types.Mixed, 
            required: true 
        },
        customNotes: { 
            type: String, 
            default: '' 
        },
        deliveryStatus: {
            type: String,
            enum: ['Scheduled', 'Preparing', 'Packed', 'Out for Delivery', 'Delivered', 'Missed'],
            default: 'Scheduled',
        },
        deliveryOtp: { 
            type: String, 
            required: true, 
            match: /^[0-9]{4}$/ 
        },
        deliveredAt: { 
            type: Date 
        },
    },
    { 
        timestamps: true 
    }
);

dailyOrderSchema.index(
    { 
        subscriptionId: 1, 
        date: 1, 
        mealSlot: 1 
    }, 
    { 
        unique: true 
    }
);
dailyOrderSchema.index(
    { 
        kitchenId: 1, 
        date: 1, 
        mealSlot: 1 
    }
);

export const DailyOrder = mongoose.model<IDailyOrder>('DailyOrder', dailyOrderSchema);