import { isInternalUrl, normalize } from '@/shared/domain';
import { getSettings, getSites, getUsage } from '@/shared/storage';
import { dateKey, getRemainingSeconds, getUsedSeconds } from '@/shared/usage';
import { getGrant } from './grants';
const BLOCK_PAGE = chrome.runtime.getURL('src/block/block.html');
export function buildBlockUrl(params) {
    const url = new URL(BLOCK_PAGE);
    url.searchParams.set('type', params.reason);
    url.searchParams.set('domain', params.domain);
    if (params.target)
        url.searchParams.set('target', params.target);
    if (params.tabId !== undefined)
        url.searchParams.set('tabId', String(params.tabId));
    return url.toString();
}
export async function decide(url, tabId) {
    if (!url || isInternalUrl(url) || url.startsWith(BLOCK_PAGE))
        return { action: 'allow' };
    const domain = normalize(url);
    if (!domain)
        return { action: 'allow' };
    const sites = await getSites();
    const site = sites[domain];
    if (!site || !site.enabled)
        return { action: 'allow' };
    if (site.mode === 'blocked') {
        return { action: 'redirect', redirectUrl: buildBlockUrl({ reason: 'blocked', domain }) };
    }
    // limited
    const settings = await getSettings();
    const today = dateKey(new Date(), settings.resetTimeMinutes);
    const usage = await getUsage();
    const used = getUsedSeconds(usage, today, domain);
    const remaining = getRemainingSeconds(site, used);
    if (remaining <= 0) {
        return { action: 'redirect', redirectUrl: buildBlockUrl({ reason: 'expired', domain }) };
    }
    const grantedDomain = await getGrant(tabId);
    if (grantedDomain === domain) {
        return { action: 'allow' };
    }
    return {
        action: 'redirect',
        redirectUrl: buildBlockUrl({ reason: 'confirm', domain, target: url, tabId }),
    };
}
export function isBlockPage(url) {
    return !!url && url.startsWith(BLOCK_PAGE);
}
