import { DEFAULT_SETTINGS, STORAGE_KEYS } from './constants';
const DEFAULTS = {
    sites: {},
    usage: {},
    warnings: {},
    settings: { ...DEFAULT_SETTINGS },
    grants: {},
    active: null,
};
export async function getAll() {
    const raw = (await chrome.storage.local.get(Object.values(STORAGE_KEYS)));
    return {
        sites: raw.sites ?? DEFAULTS.sites,
        usage: raw.usage ?? DEFAULTS.usage,
        warnings: raw.warnings ?? DEFAULTS.warnings,
        settings: { ...DEFAULTS.settings, ...(raw.settings ?? {}) },
        grants: raw.grants ?? DEFAULTS.grants,
        active: raw.active ?? null,
    };
}
export async function getSites() {
    const out = (await chrome.storage.local.get(STORAGE_KEYS.sites));
    return out.sites ?? {};
}
export async function setSites(sites) {
    await chrome.storage.local.set({ [STORAGE_KEYS.sites]: sites });
}
export async function getUsage() {
    const out = (await chrome.storage.local.get(STORAGE_KEYS.usage));
    return out.usage ?? {};
}
export async function setUsage(usage) {
    await chrome.storage.local.set({ [STORAGE_KEYS.usage]: usage });
}
export async function getWarnings() {
    const out = (await chrome.storage.local.get(STORAGE_KEYS.warnings));
    return out.warnings ?? {};
}
export async function setWarnings(warnings) {
    await chrome.storage.local.set({ [STORAGE_KEYS.warnings]: warnings });
}
export async function getSettings() {
    const out = (await chrome.storage.local.get(STORAGE_KEYS.settings));
    return { ...DEFAULTS.settings, ...(out.settings ?? {}) };
}
export async function setSettings(settings) {
    await chrome.storage.local.set({ [STORAGE_KEYS.settings]: settings });
}
export async function getGrants() {
    const out = (await chrome.storage.local.get(STORAGE_KEYS.grants));
    return out.grants ?? {};
}
export async function setGrants(grants) {
    await chrome.storage.local.set({ [STORAGE_KEYS.grants]: grants });
}
export async function getActive() {
    const out = (await chrome.storage.local.get(STORAGE_KEYS.active));
    return out.active ?? null;
}
export async function setActive(active) {
    await chrome.storage.local.set({ [STORAGE_KEYS.active]: active });
}
export function onChanged(cb) {
    const handler = (changes, area) => {
        if (area !== 'local')
            return;
        const out = {};
        for (const key of Object.keys(changes)) {
            ;
            out[key] = changes[key]?.newValue;
        }
        cb(out);
    };
    chrome.storage.onChanged.addListener(handler);
    return () => chrome.storage.onChanged.removeListener(handler);
}
