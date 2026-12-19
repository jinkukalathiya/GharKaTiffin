import mongoose, { Document, Schema } from 'mongoose';

export interface IServiceZone extends Document {
    city: string;
    state: string;
    pinCodes: string[];
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const serviceZoneSchema = new Schema<IServiceZone>(
    {
        city: { 
            type: String, 
            required: true, 
            unique: true, 
            trim: true 
        },
        state: { 
            type: String, 
            required: true, 
            trim: true 
        },
        pinCodes: [
            { 
                type: String, 
                match: /^[1-9][0-9]{5}$/, 
                index: true 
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

export const ServiceZone = mongoose.model<IServiceZone>('ServiceZone', serviceZoneSchema);