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
exports.DailyOrder = void 0;
const mongoose_1 = __importStar(require("mongoose"));
const dailyOrderSchema = new mongoose_1.Schema({
    subscriptionId: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: 'Subscription',
        required: true
    },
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
    date: {
        type: String,
        required: true,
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
        type: mongoose_1.Schema.Types.Mixed,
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
}, {
    timestamps: true
});
dailyOrderSchema.index({
    subscriptionId: 1,
    date: 1,
    mealSlot: 1
}, {
    unique: true
});
dailyOrderSchema.index({
    kitchenId: 1,
    date: 1,
    mealSlot: 1
});
exports.DailyOrder = mongoose_1.default.model('DailyOrder', dailyOrderSchema);
