import mongoose, { Document, Schema } from 'mongoose';
import { IAddress } from './User.model';
import { MealSlot, PlanType } from './MealPlan.model';

export type SubscriptionStatus = 'pending_payment' | 'active' | 'paused' | 'completed' | 'cancelled';

export interface ISubscription extends Document {
    userId: mongoose.Types.ObjectId;
    kitchenId: mongoose.Types.ObjectId;
    planId: mongoose.Types.ObjectId;
    planSnapshot: {
        title: string;
        type: PlanType;
        mealSlot: MealSlot;
        pricePaid: number;
        totalMeals: number;
        inclusionsSummary: string;
        commissionRate: number;
    };
    startDate: Date;
    endDate: Date;
    mealsRemaining: number;
    pausedDates: string[];
    skippedSlots: { date: string; slot: 'lunch' | 'dinner' }[];
    slotAddresses: {
        lunch?: IAddress;
        dinner?: IAddress;
    };
    customizationPrefs: {
        spiceLevel: 'Mild' | 'Medium' | 'Spicy';
        lessOil: boolean;
        noOnionGarlic: boolean;
        customNotes?: string;
    };
    status: SubscriptionStatus;
    createdAt: Date;
    updatedAt: Date;
}

const subscriptionSchema = new Schema<ISubscription>(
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
        planId: { 
            type: Schema.Types.ObjectId, 
            ref: 'MealPlan', 
            required: true 
        },
        planSnapshot: {
            title: { 
                type: String, 
                required: true 
            },
            type: { 
                type: String, 
                enum: ['daily', 'weekly', 'monthly'], 
                required: true 
            },
            mealSlot: { 
                type: String, 
                enum: ['lunch', 'dinner', 'both'], 
                required: true 
            },
            pricePaid: { 
                type: Number, 
                required: true 
            },
            totalMeals: { 
                type: Number, 
                required: true 
            },
            inclusionsSummary: { 
                type: String, 
                required: true 
            },
            commissionRate: { 
                type: Number, 
                required: true 
            },
        },
        startDate: { 
            type: Date, 
            required: true 
        },
        endDate: { 
            type: Date, 
            required: true 
        },
        mealsRemaining: { 
            type: Number, 
            required: true, 
            min: 0 
        },
        pausedDates: [
            { 
                type: String, 
                match: /^\d{4}-\d{2}-\d{2}$/ 
            }
        ],
        skippedSlots: [
            {
                date: { 
                    type: String, 
                    match: /^\d{4}-\d{2}-\d{2}$/, 
                    required: true 
                },
                slot: { 
                    type: String, 
                    enum: ['lunch', 'dinner'], 
                    required: true 
                },
            },
        ],
        slotAddresses: {
            lunch: { 
                type: Schema.Types.Mixed 
            },
            dinner: { 
                type: Schema.Types.Mixed 
            },
        },
        customizationPrefs: {
            spiceLevel: { 
                type: String, 
                enum: ['Mild', 'Medium', 'Spicy'], 
                default: 'Medium' 
            },
            lessOil: { 
                type: Boolean, 
                default: false 
            },
            noOnionGarlic: { 
                type: Boolean, 
                default: false 
            },
            customNotes: { 
                type: String, 
                maxlength: 200 
            },
        },
        status: {
            type: String,
            enum: ['pending_payment', 'active', 'paused', 'completed', 'cancelled'],
            default: 'pending_payment',
            index: true,
        },
    },
    { 
        timestamps: true 
    }
);

subscriptionSchema.index(
    { 
        kitchenId: 1, 
        status: 1, 
        startDate: 1, 
        endDate: 1 
    });

export const Subscription = mongoose.model<ISubscription>('Subscription', subscriptionSchema);