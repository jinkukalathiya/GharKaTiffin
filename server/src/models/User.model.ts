import mongoose, { Document, Schema } from 'mongoose';

export type UserRole = 'user' | 'provider' | 'admin';

export interface IAddress {
    _id?: mongoose.Types.ObjectId;
    label: 'Home' | 'Office' | 'PG/Hostel' | 'Other';
    recipientName: string;
    phone: string;
    line1: string;
    landmark?: string;
    city: string;
    pinCode: string;
    isDefault: boolean;
}

export interface IUser extends Document {
    name: string;
    email: string;
    phone: string;
    passwordHash: string;
    role: UserRole;
    addresses: IAddress[];
    walletBalance: number;
    containersHeld: number;
    refreshTokenHash?: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const addressSchema = new Schema<IAddress>(
    {
        label: {
            type: String,
            enum: ['Home', 'Office', 'PG/Hostel', 'Other'],
            default: 'Home',
        },
        recipientName: { 
            type: String, 
            required: true, 
            trim: true 
        },
        phone: { 
            type: String, 
            required: true, 
            trim: true 
        },
        line1: { 
            type: String, 
            required: true, 
            trim: true 
        },
        landmark: { 
            type: String, 
            trim: true 
        },
        city: { 
            type: String, 
            required: true, 
            trim: true 
        },
        pinCode: { 
            type: String, 
            required: true, 
            match: /^[1-9][0-9]{5}$/ 
        },
        isDefault: { 
            type: Boolean, 
            default: false 
        },
    },
    { _id: true }
);

const userSchema = new Schema<IUser>(
    {
        name: { 
            type: String, 
            required: true, 
            trim: true, 
            minlength: 2, 
            maxlength: 80 
        },
        email: { 
            type: String, 
            required: true, 
            unique: true, 
            lowercase: true, 
            trim: true 
        },
        phone: { 
            type: String, 
            required: true, 
            unique: true, 
            trim: true 
        },
        passwordHash: { 
            type: String, 
            required: true, 
            select: false 
        },
        role: { 
            type: String, 
            enum: ['user', 'provider', 'admin'], 
            default: 'user', 
            index: true 
        },
        addresses: { 
            type: [addressSchema], 
            default: [] 
        },
        walletBalance: { 
            type: Number, 
            default: 0, 
            min: 0 
        },
        containersHeld: { 
            type: Number, 
            default: 0, 
            min: 0 
        },
        refreshTokenHash: { 
            type: String, 
            select: false 
        },
        isActive: { 
            type: Boolean, 
            default: true 
        },
    },
    { 
        timestamps: true 
    }
);

export const User = mongoose.model<IUser>('User', userSchema);