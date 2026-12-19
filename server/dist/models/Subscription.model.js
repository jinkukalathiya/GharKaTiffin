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
exports.Subscription = void 0;
const mongoose_1 = __importStar(require("mongoose"));
const subscriptionSchema = new mongoose_1.Schema({
    userId: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    kitchenId: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: 'Kitchen',
        required: true,
        index: true
    },
    planId: {
        type: mongoose_1.Schema.Types.ObjectId,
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
            type: mongoose_1.Schema.Types.Mixed
        },
        dinner: {
            type: mongoose_1.Schema.Types.Mixed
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
}, {
    timestamps: true
});
subscriptionSchema.index({
    kitchenId: 1,
    status: 1,
    startDate: 1,
    endDate: 1
});
exports.Subscription = mongoose_1.default.model('Subscription', subscriptionSchema);
