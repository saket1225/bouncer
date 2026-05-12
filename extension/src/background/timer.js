import { normalize } from '@/shared/domain';
import { getActive, getSettings, getSites, getUsage, setActive } from '@/shared/storage';
import { dateKey, getRemainingSeconds, getUsedSeconds, getWarningProgress, incrementUsage, setWarningProgress, } from '@/shared/usage';
import { buildBlockUrl } from './blocker';
import { clearGrantsForDomain, getGrant } from './grants';
const SUSPICIOUS_GAP_MS = 2 * 60 * 1000;
let warningInFlight = false;
export async function resolveTabDomain(tab) {
    if (!tab || !tab.url)
        return null;
    return normalize(tab.url);
}
export async function setActiveFromTab(tab, focused = true) {
    await flushElapsed();
    if (!focused || !tab || tab.id === undefined) {
        await setActive(null);
        return;
    }
    const domain = await resolveTabDomain(tab);
    if (!domain) {
        await setActive(null);
        return;
    }
    const sites = await getSites();
    const site = sites[domain];
    if (!site || !site.enabled || site.mode !== 'limited') {
        await setActive(null);
        return;
    }
    const grant = await getGrant(tab.id);
    if (grant !== domain) {
        await setActive(null);
        return;
    }
    const ctx = {
        tabId: tab.id,
        windowId: tab.windowId ?? -1,
        domain,
        startedAt: Date.now(),
    };
    await setActive(ctx);
}
export async function clearActive() {
    await flushElapsed();
    await setActive(null);
}
export async function flushElapsed() {
    const active = await getActive();
    if (!active || !active.domain)
        return;
    const now = Date.now();
    const gap = now - active.startedAt;
    if (gap <= 0)
        return;
    const delta = gap > SUSPICIOUS_GAP_MS ? 0 : Math.floor(gap / 1000);
    if (delta > 0) {
        await incrementUsage(active.domain, delta);
    }
    await setActive({ ...active, startedAt: now });
    if (delta > 0) {
        await maybeFireWarning(active.domain, active.tabId);
        await maybeExpire(active.domain);
    }
}
export async function maybeFireWarning(domain, tabId) {
    if (warningInFlight)
        return;
    const settings = await getSettings();
    const sites = await getSites();
    const site = sites[domain];
    if (!site || site.mode !== 'limited')
        return;
    const limitSeconds = site.dailyLimitMinutes * 60;
    const date = dateKey(new Date(), settings.resetTimeMinutes);
    const lastPercent = await getWarningProgress(date, domain);
    const usage = await getUsage();
    const used = getUsedSeconds(usage, date, domain);
    const percent = Math.floor((used / limitSeconds) * 100);
    const step = settings.warningIntervalPercent;
    const nextThreshold = Math.floor(lastPercent / step) * step + step;
    if (percent >= nextThreshold && nextThreshold > 0 && nextThreshold < 100) {
        await setWarningProgress(date, domain, nextThreshold);
        warningInFlight = true;
        try {
            await sendWarning(tabId, domain, nextThreshold >= 90 ? 'final' : 'interval', {
                percent: nextThreshold,
                used,
                remaining: Math.max(0, limitSeconds - used),
                limit: limitSeconds,
            });
        }
        finally {
            warningInFlight = false;
        }
    }
}
async function sendWarning(tabId, domain, tier, bundle) {
    try {
        await chrome.tabs.sendMessage(tabId, {
            type: 'warning:show',
            tier,
            percent: bundle.percent,
            usedSeconds: bundle.used,
            remainingSeconds: bundle.remaining,
            limitSeconds: bundle.limit,
            domain,
        });
    }
    catch {
        // content script may not be loaded yet (e.g., chrome:// page) — ignore
    }
}
export async function maybeExpire(domain) {
    const sites = await getSites();
    const site = sites[domain];
    if (!site || site.mode !== 'limited')
        return;
    const settings = await getSettings();
    const date = dateKey(new Date(), settings.resetTimeMinutes);
    const usage = await getUsage();
    const used = getUsedSeconds(usage, date, domain);
    const remaining = getRemainingSeconds(site, used);
    if (remaining > 0)
        return;
    const cleared = await clearGrantsForDomain(domain);
    await setActive(null);
    for (const tabId of cleared) {
        try {
            await chrome.tabs.update(tabId, {
                url: buildBlockUrl({ reason: 'expired', domain }),
            });
        }
        catch {
            // tab may have closed
        }
    }
}
