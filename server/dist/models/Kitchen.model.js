"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.Kitchen = void 0;
const mongoose_1 = __importStar(require("mongoose"));
const kitchenSchema = new mongoose_1.Schema({
    providerId: {
        type: mongoose_1.Schema.Types.ObjectId,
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
}, { timestamps: true });
kitchenSchema.index({
    servicePinCodes: 1,
    verificationStatus: 1,
    isAcceptingOrders: 1
});
exports.Kitchen = mongoose_1.default.model('Kitchen', kitchenSchema);
