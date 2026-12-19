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
exports.MealPlan = void 0;
const mongoose_1 = __importStar(require("mongoose"));
const dayMenuSchema = new mongoose_1.Schema({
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
}, {
    _id: false
});
const mealPlanSchema = new mongoose_1.Schema({
    kitchenId: {
        type: mongoose_1.Schema.Types.ObjectId,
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
}, {
    timestamps: true
});
exports.MealPlan = mongoose_1.default.model('MealPlan', mealPlanSchema);
