"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getNowIST = getNowIST;
exports.isBeforeCutoff = isBeforeCutoff;
exports.expandDateRange = expandDateRange;
exports.generateDeliveryOtp = generateDeliveryOtp;
function getNowIST() {
    const now = new Date();
    const dateStr = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(now);
    const timeStr = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
    }).format(now);
    const weekday = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Kolkata',
        weekday: 'long',
    }).format(now);
    return { dateStr, timeStr, weekday };
}
function isBeforeCutoff(targetDateStr, cutoffHHMM) {
    const { dateStr: todayStr, timeStr: nowHHMM } = getNowIST();
    if (targetDateStr > todayStr)
        return true;
    if (targetDateStr < todayStr)
        return false;
    return nowHHMM < cutoffHHMM;
}
function expandDateRange(startStr, endStr) {
    const dates = [];
    const curr = new Date(`${startStr}T00:00:00Z`);
    const end = new Date(`${endStr}T00:00:00Z`);
    while (curr <= end) {
        dates.push(curr.toISOString().slice(0, 10));
        curr.setUTCDate(curr.getUTCDate() + 1);
    }
    return dates;
}
function generateDeliveryOtp() {
    return Math.floor(1000 + Math.random() * 9000).toString();
}
