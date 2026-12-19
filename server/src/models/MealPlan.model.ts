import mongoose, { Document, Schema } from 'mongoose';

export type PlanType = 'daily' | 'weekly' | 'monthly';
export type MealSlot = 'lunch' | 'dinner' | 'both';

export interface IDayMenu {
    day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
    lunchItems: string[];
    dinnerItems: string[];
}

export interface IMealPlan extends Document {
    kitchenId: mongoose.Types.ObjectId;
    title: string;
    category:
    | 'Standard Home Thali'
    | 'Jain Special'
    | 'Executive Office Lunch'
    | 'Student Budget Plan'
    | 'Fitness / High-Protein'
    | 'Regional Speciality';
    type: PlanType;
    mealSlot: MealSlot;
    price: number;
    totalMeals: number;
    inclusionsSummary: string;
    weeklyMenu: IDayMenu[];
    allowedCustomizations: string[];
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const dayMenuSchema = new Schema<IDayMenu>(
    {
        day: {
            type: String,
            enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
            required: true,
        },
        lunchItems: [
            { 
                type: String, 
                trim: true 
            }
        ],
        dinnerItems: [
            { 
                type: String, 
                trim: true 
            }
        ],
    },
    { 
        _id: false 
    }
);

const mealPlanSchema = new Schema<IMealPlan>(
    {
        kitchenId: { 
            type: Schema.Types.ObjectId, 
            ref: 'Kitchen', 
            required: true, 
            index: true 
        },
        title: { 
            type: String, 
            required: true, 
            trim: true,
            maxlength: 100
        },
        category: {
            type: String,
            enum: [
                'Standard Home Thali',
                'Jain Special',
                'Executive Office Lunch',
                'Student Budget Plan',
                'Fitness / High-Protein',
                'Regional Speciality',
            ],
            default: 'Standard Home Thali',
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
        price: { 
            type: Number, 
            required: true,
            min: 40 
        },
        totalMeals: { 
            type: Number, 
            required: true, 
            min: 1 
        },
        inclusionsSummary: { 
            type: String, 
            required: true, 
            trim: true 
        },
        weeklyMenu: { 
            type: [dayMenuSchema], 
            default: [] 
        },
        allowedCustomizations: [
            { 
                type: String, 
                trim: true 
            }
        ],
        isActive: { 
            type: Boolean, 
            default: true 
        },
    },
    { 
        timestamps: true 
    }
);

export const MealPlan = mongoose.model<IMealPlan>('MealPlan', mealPlanSchema);