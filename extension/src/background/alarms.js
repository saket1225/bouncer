import { DAILY_RESET_ALARM, TICK_ALARM, TICK_PERIOD_MINUTES } from '@/shared/constants';
import { getSettings, setActive, setWarnings } from '@/shared/storage';
import { nextResetMs } from '@/shared/usage';
import { clearAllGrants } from './grants';
export async function scheduleAlarms() {
    const settings = await getSettings();
    await chrome.alarms.create(TICK_ALARM, {
        periodInMinutes: TICK_PERIOD_MINUTES,
    });
    await chrome.alarms.create(DAILY_RESET_ALARM, {
        when: nextResetMs(new Date(), settings.resetTimeMinutes),
        periodInMinutes: 24 * 60,
    });
}
export async function handleDailyReset() {
    await clearAllGrants();
    await setWarnings({});
    await setActive(null);
    const settings = await getSettings();
    await chrome.alarms.create(DAILY_RESET_ALARM, {
        when: nextResetMs(new Date(), settings.resetTimeMinutes),
        periodInMinutes: 24 * 60,
    });
}
