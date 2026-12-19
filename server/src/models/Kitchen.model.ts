import mongoose, { Document, Schema } from 'mongoose';

export type VerificationStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export type DietaryTag = 'Pure Veg' | 'Jain' | 'Egg' | 'Non-Veg' | 'High-Protein' | 'Satvik';

export interface IKitchen extends Document {
    providerId: mongoose.Types.ObjectId;
    kitchenName: string;
    slug: string;
    tagline: string;
    description: string;
    fssaiNumber: string;
    fssaiExpiry: Date;
    documents: { 
        type: string; 
        url: string 
    }[];
    coverImage: string;
    hygienePhotos: string[];
    dietaryTags: DietaryTag[];
    cuisineSpecialties: string[];
    packagingType: 'Steel Dabba' | 'Spill-Proof Meal Box';
    city: string;
    servicePinCodes: string[];
    dailyCapacity: number;
    cutoffTimes: {
        lunch: string;
        dinner: string;
    };
    commissionRate: number;
    verificationStatus: VerificationStatus;
    rejectionReason?: string;
    ratingSummary: {
        average: number;
        count: number;
        repeatRatePercent: number;
    };
    isAcceptingOrders: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const kitchenSchema = new Schema<IKitchen>(
    {
        providerId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            unique: true,
        },
        kitchenName: { 
            type: String, 
            required: true, 
            trim: true, 
            minlength: 3, 
            maxlength: 100 
        },
        slug: { 
            type: String, 
            required: true, 
            unique: true, 
            lowercase: true, 
            trim: true 
        },
        tagline: { 
            type: String, 
            trim: true, 
            maxlength: 140 
        },
        description: { 
            type: String, 
            required: true, 
            maxlength: 1000 
        },
        fssaiNumber: { 
            type: String, 
            required: true, 
            unique: true, 
            match: /^[0-9]{14}$/ 
        },
        fssaiExpiry: { 
            type: Date, 
            required: true 
        },
        documents: [
            {
                type: { 
                    type: String, 
                    required: true 
                },
                url: { 
                    type: String, 
                    required: true 
                },
            },
        ],
        coverImage: { 
            type: String, 
            required: true 
        },
        hygienePhotos: [
            { 
                type: String 
            }
        ],
        dietaryTags: [
            {
                type: String,
                enum: ['Pure Veg', 'Jain', 'Egg', 'Non-Veg', 'High-Protein', 'Satvik'],
            },
        ],
        cuisineSpecialties: [
            { 
                type: String, 
                trim: true 
            }
        ],
        packagingType: {
            type: String,
            enum: ['Steel Dabba', 'Spill-Proof Meal Box'],
            default: 'Spill-Proof Meal Box',
        },
        city: { 
            type: String, 
            required: true, 
            trim: true, 
            index: true 
        },
        servicePinCodes: [
            { 
                type: String, 
                match: /^[1-9][0-9]{5}$/, 
                index: true 
            }
        ],
        dailyCapacity: { 
            type: Number, 
            required: true, 
            min: 5, 
            max: 500, 
            default: 40 
        },
        cutoffTimes: {
            lunch: { 
                type: String, 
                default: '09:00', 
                match: /^([01]\d|2[0-3]):([0-5]\d)$/
            },
            dinner: { 
                type: String, 
                default: '16:00', 
                match: /^([01]\d|2[0-3]):([0-5]\d)$/ 
            },
        },
        commissionRate: { 
            type: Number, 
            default: 10, 
            min: 0, 
            max: 30 
        },
        verificationStatus: {
            type: String,
            enum: ['pending', 'approved', 'rejected', 'suspended'],
            default: 'pending',
            index: true,
        },
        rejectionReason: { type: String },
        ratingSummary: {
            average: { 
                type: Number, 
                default: 4.5, 
                min: 0, 
                max: 5 
            },
            count: { 
                type: Number, 
                default: 0, 
                min: 0 
            },
            repeatRatePercent: { 
                type: Number, 
                default: 75, 
                min: 0, 
                max: 100 
            },
        },
        isAcceptingOrders: { 
            type: Boolean, 
            default: true 
        },
    },
    { timestamps: true }
);

kitchenSchema.index(
    { 
        servicePinCodes: 1, 
        verificationStatus: 1, 
        isAcceptingOrders: 1 
    });

export const Kitchen = mongoose.model<IKitchen>('Kitchen', kitchenSchema);