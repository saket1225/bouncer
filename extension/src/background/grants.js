import { getGrants, setGrants } from '@/shared/storage';
export async function getGrant(tabId) {
    const grants = await getGrants();
    return grants[tabId]?.domain ?? null;
}
export async function addGrant(tabId, domain) {
    const grants = await getGrants();
    grants[tabId] = { domain, grantedAt: Date.now() };
    await setGrants(grants);
}
export async function removeGrant(tabId) {
    const grants = await getGrants();
    if (tabId in grants) {
        delete grants[tabId];
        await setGrants(grants);
    }
}
export async function clearAllGrants() {
    await setGrants({});
}
export async function clearGrantsForDomain(domain) {
    const grants = await getGrants();
    const cleared = [];
    for (const [tabIdStr, g] of Object.entries(grants)) {
        if (g.domain === domain) {
            delete grants[Number(tabIdStr)];
            cleared.push(Number(tabIdStr));
        }
    }
    await setGrants(grants);
    return cleared;
}
