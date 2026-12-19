export function getNowIST(): { dateStr: string; timeStr: string; weekday: string } {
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

export function isBeforeCutoff(targetDateStr: string, cutoffHHMM: string): boolean {
    const { dateStr: todayStr, timeStr: nowHHMM } = getNowIST();
    if (targetDateStr > todayStr) return true;
    if (targetDateStr < todayStr) return false;
    return nowHHMM < cutoffHHMM;
}

export function expandDateRange(startStr: string, endStr: string): string[] {
    const dates: string[] = [];
    const curr = new Date(`${startStr}T00:00:00Z`);
    const end = new Date(`${endStr}T00:00:00Z`);

    while (curr <= end) {
        dates.push(curr.toISOString().slice(0, 10));
        curr.setUTCDate(curr.getUTCDate() + 1);
    }
    return dates;
}

export function generateDeliveryOtp(): string {
    return Math.floor(1000 + Math.random() * 9000).toString();
}