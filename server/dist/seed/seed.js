"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const mongoose_1 = __importDefault(require("mongoose"));
const db_1 = require("../config/db");
const User_model_1 = require("../models/User.model");
const ServiceZone_model_1 = require("../models/ServiceZone.model");
const Kitchen_model_1 = require("../models/Kitchen.model");
const MealPlan_model_1 = require("../models/MealPlan.model");
const seedDatabase = async () => {
    await (0, db_1.connectDB)();
    console.log('🧹 Clearing existing seed collections...');
    await Promise.all([
        User_model_1.User.deleteMany({}),
        ServiceZone_model_1.ServiceZone.deleteMany({}),
        Kitchen_model_1.Kitchen.deleteMany({}),
        MealPlan_model_1.MealPlan.deleteMany({}),
    ]);
    const salt = await bcryptjs_1.default.genSalt(10);
    // 1. Seed Service Zones
    await ServiceZone_model_1.ServiceZone.insertMany([
        {
            city: 'Surat',
            state: 'Gujarat',
            pinCodes: ['395009', '395007', '395001', '394510', '395006'],
            isActive: true,
        },
        {
            city: 'Ahmedabad',
            state: 'Gujarat',
            pinCodes: ['380015', '380054', '380009', '380061'],
            isActive: true,
        },
    ]);
    // 2. Seed Users (Admin, Providers, Subscriber)
    const [adminUser, chefMeera, chefRajesh, subscriberUser] = await User_model_1.User.insertMany([
        {
            name: 'Platform Admin',
            email: 'admin@gharkatiffin.in',
            phone: '9876500001',
            passwordHash: await bcryptjs_1.default.hash('Admin@123', salt),
            role: 'admin',
            isActive: true,
        },
        {
            name: 'Meera Ben Patel',
            email: 'annapurna@gharkatiffin.in',
            phone: '9876500002',
            passwordHash: await bcryptjs_1.default.hash('Chef@123', salt),
            role: 'provider',
            isActive: true,
        },
        {
            name: 'Rajeshwar Shah',
            email: 'satvik@gharkatiffin.in',
            phone: '9876500003',
            passwordHash: await bcryptjs_1.default.hash('Chef@123', salt),
            role: 'provider',
            isActive: true,
        },
        {
            name: 'Aarav Desai',
            email: 'aarav@gharkatiffin.in',
            phone: '9876500004',
            passwordHash: await bcryptjs_1.default.hash('User@123', salt),
            role: 'user',
            walletBalance: 150,
            addresses: [
                {
                    label: 'PG/Hostel',
                    recipientName: 'Aarav Desai',
                    phone: '9876500004',
                    line1: 'Room 304, Shanti Niketan Boys PG, Near LP Savani Road, Adajan',
                    landmark: 'Opp. Honey Park Circle',
                    city: 'Surat',
                    pinCode: '395009',
                    isDefault: true,
                },
                {
                    label: 'Office',
                    recipientName: 'Aarav Desai',
                    phone: '9876500004',
                    line1: '4th Floor, International Finance Centre, VIP Road, Vesu',
                    landmark: 'Reception Desk B',
                    city: 'Surat',
                    pinCode: '395007',
                    isDefault: false,
                },
            ],
            isActive: true,
        },
    ]);
    // 3. Seed Verified Kitchens
    const [annapurnaKitchen, satvikKitchen] = await Kitchen_model_1.Kitchen.insertMany([
        {
            providerId: chefMeera._id,
            kitchenName: "Maa Annapurna's Home Kitchen",
            slug: 'maa-annapurna-home-kitchen',
            tagline: 'Homestyle Gujarati & North Indian phulka thalis cooked in pure groundnut oil',
            description: 'Run by Meera Ben with 12+ years of home cooking experience. Freshly kneaded whole-wheat phulkas, zero palm oil, and daily farm-fresh sabzis packed hot in sanitized steel dabbas.',
            fssaiNumber: '10724021000451',
            fssaiExpiry: new Date('2028-06-30'),
            documents: [
                { type: 'FSSAI Certificate', url: 'https://placehold.co/600x400?text=FSSAI+Verified' },
            ],
            coverImage: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=1000&q=80',
            hygienePhotos: [
                'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=800&q=80',
            ],
            dietaryTags: ['Pure Veg'],
            cuisineSpecialties: ['Gujarati', 'North Indian'],
            packagingType: 'Steel Dabba',
            city: 'Surat',
            servicePinCodes: ['395009', '395007', '395001'],
            dailyCapacity: 60,
            cutoffTimes: { lunch: '09:00', dinner: '16:30' },
            commissionRate: 10,
            verificationStatus: 'approved',
            ratingSummary: { average: 4.8, count: 142, repeatRatePercent: 84 },
            isAcceptingOrders: true,
        },
        {
            providerId: chefRajesh._id,
            kitchenName: 'Shree Satvik Jain Tiffins',
            slug: 'shree-satvik-jain-tiffins',
            tagline: '100% Pure Jain & Satvik meals — Zero Onion, Garlic, Potato, or Root Veggies',
            description: 'Dedicated Jain kitchen following strict Vaishnav & Jain dietary rules. Separate utensils, freshly ground masalas, and mild homestyle seasoning ideal for students and professionals.',
            fssaiNumber: '10724021000892',
            fssaiExpiry: new Date('2028-09-15'),
            documents: [
                { type: 'FSSAI Certificate', url: 'https://placehold.co/600x400?text=FSSAI+Jain+Verified' },
            ],
            coverImage: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=1000&q=80',
            hygienePhotos: [],
            dietaryTags: ['Pure Veg', 'Jain', 'Satvik'],
            cuisineSpecialties: ['Jain', 'Kathiyawadi', 'Gujarati'],
            packagingType: 'Spill-Proof Meal Box',
            city: 'Surat',
            servicePinCodes: ['395009', '395007', '394510'],
            dailyCapacity: 45,
            cutoffTimes: { lunch: '08:45', dinner: '16:00' },
            commissionRate: 10,
            verificationStatus: 'approved',
            ratingSummary: { average: 4.9, count: 98, repeatRatePercent: 89 },
            isAcceptingOrders: true,
        },
    ]);
    const standardWeeklyMenu = [
        {
            day: 'Monday',
            lunchItems: ['4 Ghee Phulka Rotis', 'Aloo Matar Sabzi', 'Dal Fry', 'Steamed Rice', 'Roasted Papad'],
            dinnerItems: ['3 Rotis', 'Sev Tameta', 'Gujarati Kadhi', 'Khichdi', 'Masala Chaas'],
        },
        {
            day: 'Tuesday',
            lunchItems: ['4 Ghee Phulka Rotis', 'Bhindi Masala', 'Toor Dal', 'Jeera Rice', 'Kachumber Salad'],
            dinnerItems: ['4 Rotis', 'Chana Masala', 'Dal Tadka', 'Steamed Rice'],
        },
        {
            day: 'Wednesday',
            lunchItems: ['4 Ghee Phulka Rotis', 'Paneer Butter Masala', 'Dal Fry', 'Peas Pulao', 'Gulab Jamun (1 pc)'],
            dinnerItems: ['3 Rotis', 'Dudhi Chana Dal', 'Vaghareli Khichdi', 'Curd'],
        },
        {
            day: 'Thursday',
            lunchItems: ['4 Ghee Phulka Rotis', 'Mix Veg Curry', 'Panchratna Dal', 'Steamed Rice', 'Pickle'],
            dinnerItems: ['4 Rotis', 'Baingan Bharta', 'Dal Fry', 'Jeera Rice'],
        },
        {
            day: 'Friday',
            lunchItems: ['4 Ghee Phulka Rotis', 'Rajma Masala', 'Aloo Jeera', 'Steamed Rice', 'Buttermilk'],
            dinnerItems: ['3 Methi Thepla', 'Sukhi Bhaji', 'Kadhi', 'Khichdi'],
        },
        {
            day: 'Saturday',
            lunchItems: ['4 Ghee Phulka Rotis', 'Chole', 'Toor Dal', 'Jeera Rice', 'Salad'],
            dinnerItems: ['Pav Bhaji (3 Pav)', 'Masala Chaas', 'Moong Dal Khichdi'],
        },
        {
            day: 'Sunday',
            lunchItems: ['4 Pooris / Phulkas', 'Shahi Paneer', 'Dal Makhani', 'Veg Biryani', 'Shrikhand'],
            dinnerItems: ['Light Dal Khichdi', 'Kadhi', 'Papad'],
        },
    ];
    // 4. Seed Meal Plans
    await MealPlan_model_1.MealPlan.insertMany([
        {
            kitchenId: annapurnaKitchen._id,
            title: '1-Day Trial Ghar Ki Thali',
            category: 'Standard Home Thali',
            type: 'daily',
            mealSlot: 'lunch',
            price: 110,
            totalMeals: 1,
            inclusionsSummary: '4 Ghee Phulka Rotis, 1 Seasonal Sabzi, Dal, Rice, Salad & Papad',
            weeklyMenu: standardWeeklyMenu,
            allowedCustomizations: ['Less Oil', 'Mild Spice', 'Extra 2 Rotis'],
            isActive: true,
        },
        {
            kitchenId: annapurnaKitchen._id,
            title: 'Monthly Complete Lunch + Dinner Plan',
            category: 'Standard Home Thali',
            type: 'monthly',
            mealSlot: 'both',
            price: 4800,
            totalMeals: 60,
            inclusionsSummary: 'Full Lunch & Dinner Thali (4 Rotis, Sabzi, Dal, Rice/Khichdi) — ₹80/meal',
            weeklyMenu: standardWeeklyMenu,
            allowedCustomizations: ['Less Oil', 'Mild Spice', 'No Onion/Garlic'],
            isActive: true,
        },
        {
            kitchenId: annapurnaKitchen._id,
            title: 'Executive Office Lunch (26 Working Days)',
            category: 'Executive Office Lunch',
            type: 'monthly',
            mealSlot: 'lunch',
            price: 2450,
            totalMeals: 26,
            inclusionsSummary: '4 Ghee Phulkas, Paneer/Special Sabzi, Dal, Jeera Rice & Buttermilk',
            weeklyMenu: standardWeeklyMenu,
            allowedCustomizations: ['Less Oil', 'Mild Spice'],
            isActive: true,
        },
        {
            kitchenId: satvikKitchen._id,
            title: 'Pure Jain Monthly Dinner Subscription',
            category: 'Jain Special',
            type: 'monthly',
            mealSlot: 'dinner',
            price: 2550,
            totalMeals: 30,
            inclusionsSummary: '100% Jain 4 Phulkas, Jain Sabzi, Dal/Kadhi, Rice/Khichdi (Zero Root Veggies)',
            weeklyMenu: standardWeeklyMenu.map((d) => ({
                day: d.day,
                lunchItems: ['4 Jain Phulkas', 'Paneer / Banana Sabzi', 'Jain Dal', 'Rice'],
                dinnerItems: ['4 Jain Phulkas', 'Gatta / Sev Tameta (No Onion/Garlic)', 'Kadhi', 'Khichdi'],
            })),
            allowedCustomizations: ['Less Oil', 'Mild Spice', 'Chauvihar (Early 6 PM Delivery)'],
            isActive: true,
        },
    ]);
    console.log('Database seeded successfully!');
    console.log('-------------------------------------------');
    console.log('Admin Login:    admin@gharkatiffin.in     / Admin@123');
    console.log('Provider Login: annapurna@gharkatiffin.in / Chef@123');
    console.log('User Login:     aarav@gharkatiffin.in     / User@123');
    console.log('-------------------------------------------');
    await mongoose_1.default.disconnect();
    process.exit(0);
};
seedDatabase().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
});
