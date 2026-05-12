import { DAILY_RESET_ALARM, TICK_ALARM } from '@/shared/constants';
import { normalize } from '@/shared/domain';
import { getSettings, getSites, getUsage } from '@/shared/storage';
import { dateKey, getRemainingSeconds, getUsedSeconds } from '@/shared/usage';
import { handleDailyReset, scheduleAlarms } from './alarms';
import { buildBlockUrl, decide, isBlockPage } from './blocker';
import { addGrant, clearGrantsForDomain, getGrant, removeGrant } from './grants';
import { clearActive, flushElapsed, maybeExpire, setActiveFromTab } from './timer';
chrome.runtime.onInstalled.addListener(async () => {
    await scheduleAlarms();
});
chrome.runtime.onStartup.addListener(async () => {
    await scheduleAlarms();
});
self.addEventListener('activate', () => {
    void scheduleAlarms();
});
chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === TICK_ALARM) {
        await flushElapsed();
        const sites = await getSites();
        for (const site of Object.values(sites)) {
            if (site.mode === 'limited' && site.enabled) {
                await maybeExpire(site.normalizedDomain);
            }
        }
    }
    else if (alarm.name === DAILY_RESET_ALARM) {
        await handleDailyReset();
    }
});
chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
    if (details.frameId !== 0)
        return;
    if (details.tabId < 0)
        return;
    const decision = await decide(details.url, details.tabId);
    if (decision.action === 'redirect' && decision.redirectUrl) {
        try {
            await chrome.tabs.update(details.tabId, { url: decision.redirectUrl });
        }
        catch {
            // tab closed before update
        }
    }
});
chrome.webNavigation.onCommitted.addListener(async (details) => {
    if (details.frameId !== 0)
        return;
    if (details.tabId < 0)
        return;
    if (isBlockPage(details.url))
        return;
    const domain = normalize(details.url);
    const grant = await getGrant(details.tabId);
    if (grant && grant !== domain) {
        // tab navigated to a different domain — drop grant
        await removeGrant(details.tabId);
        await clearActive();
    }
    const tab = await chrome.tabs.get(details.tabId).catch(() => null);
    if (tab?.active) {
        const window = await chrome.windows.get(tab.windowId).catch(() => null);
        await setActiveFromTab(tab, !!window?.focused);
    }
});
chrome.tabs.onActivated.addListener(async ({ tabId }) => {
    const tab = await chrome.tabs.get(tabId).catch(() => null);
    if (!tab)
        return;
    const window = await chrome.windows.get(tab.windowId).catch(() => null);
    await setActiveFromTab(tab, !!window?.focused);
});
chrome.tabs.onRemoved.addListener(async (tabId) => {
    await removeGrant(tabId);
    await flushElapsed();
});
chrome.tabs.onUpdated.addListener(async (tabId, change, tab) => {
    if (change.status === 'loading' && change.url) {
        const newDomain = normalize(change.url);
        const grant = await getGrant(tabId);
        if (grant && grant !== newDomain) {
            await removeGrant(tabId);
        }
    }
    if (tab.active && change.status === 'complete') {
        const window = await chrome.windows.get(tab.windowId).catch(() => null);
        await setActiveFromTab(tab, !!window?.focused);
    }
});
chrome.windows.onFocusChanged.addListener(async (windowId) => {
    if (windowId === chrome.windows.WINDOW_ID_NONE) {
        await clearActive();
        return;
    }
    const [tab] = await chrome.tabs.query({ active: true, windowId });
    await setActiveFromTab(tab, true);
});
chrome.idle.setDetectionInterval(60);
chrome.idle.onStateChanged.addListener(async (state) => {
    if (state === 'active') {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab) {
            const window = await chrome.windows.get(tab.windowId).catch(() => null);
            await setActiveFromTab(tab, !!window?.focused);
        }
    }
    else {
        await clearActive();
    }
});
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    ;
    (async () => {
        if (message.type === 'grant') {
            await addGrant(message.tabId, message.domain);
            try {
                await chrome.tabs.update(message.tabId, { url: message.target });
            }
            catch {
                // ignore
            }
            sendResponse({ ok: true });
            return;
        }
        if (message.type === 'cancel') {
            try {
                await chrome.tabs.update(message.tabId, { url: 'chrome://newtab' });
            }
            catch {
                // ignore
            }
            sendResponse({ ok: true });
            return;
        }
        if (message.type === 'getCurrentSite') {
            const tab = await chrome.tabs.get(message.tabId).catch(() => null);
            const url = tab?.url ?? '';
            const domain = normalize(url);
            const sites = await getSites();
            const site = domain ? sites[domain] : null;
            const settings = await getSettings();
            const usage = await getUsage();
            const date = dateKey(new Date(), settings.resetTimeMinutes);
            const used = site ? getUsedSeconds(usage, date, site.normalizedDomain) : 0;
            const remaining = site ? getRemainingSeconds(site, used) : Number.POSITIVE_INFINITY;
            sendResponse({
                type: 'siteStatus',
                site: site ?? null,
                usedSeconds: used,
                remainingSeconds: Number.isFinite(remaining) ? remaining : -1,
                isBlocked: !!site && site.enabled && (site.mode === 'blocked' || (site.mode === 'limited' && remaining <= 0)),
            });
            return;
        }
        if (message.type === 'visibility') {
            const tabId = sender.tab?.id;
            if (tabId === undefined) {
                sendResponse({ ok: false });
                return;
            }
            if (message.visible) {
                const tab = await chrome.tabs.get(tabId).catch(() => null);
                const window = tab ? await chrome.windows.get(tab.windowId).catch(() => null) : null;
                await setActiveFromTab(tab, !!window?.focused);
            }
            else {
                await clearActive();
            }
            sendResponse({ ok: true });
            return;
        }
        if (message.type === 'heartbeat') {
            await flushElapsed();
            sendResponse({ ok: true });
            return;
        }
        if (message.type === 'warning:dismiss') {
            const tabId = sender.tab?.id ?? message.tabId;
            if (message.continue) {
                const tab = tabId >= 0 ? await chrome.tabs.get(tabId).catch(() => null) : null;
                const window = tab ? await chrome.windows.get(tab.windowId).catch(() => null) : null;
                await setActiveFromTab(tab, !!window?.focused);
            }
            else {
                const cleared = await clearGrantsForDomain(message.domain);
                await clearActive();
                for (const id of cleared) {
                    try {
                        await chrome.tabs.update(id, {
                            url: buildBlockUrl({ reason: 'expired', domain: message.domain }),
                        });
                    }
                    catch {
                        // ignore
                    }
                }
            }
            sendResponse({ ok: true });
            return;
        }
        if (message.type === 'ping') {
            sendResponse({ ok: true });
        }
    })();
    return true;
});
// On any settings change that affects daily reset, reschedule:
chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local')
        return;
    if (changes['settings']) {
        void scheduleAlarms();
    }
    // If sites changed, re-check active domain to possibly drop tracking
    if (changes['sites']) {
        void (async () => {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (tab) {
                const window = await chrome.windows.get(tab.windowId).catch(() => null);
                await setActiveFromTab(tab, !!window?.focused);
            }
        })();
    }
});
