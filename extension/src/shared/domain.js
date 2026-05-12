import { getDomain, parse } from 'tldts';
import { SKIPPED_PROTOCOLS } from './constants';
const IP_RE = /^(\d{1,3}\.){3}\d{1,3}$/;
export function isInternalUrl(url) {
    if (!url)
        return true;
    try {
        const u = new URL(url);
        if (SKIPPED_PROTOCOLS.has(u.protocol))
            return true;
        if (u.hostname === 'localhost' || u.hostname === '127.0.0.1')
            return true;
        if (IP_RE.test(u.hostname))
            return true;
        return false;
    }
    catch {
        return true;
    }
}
export function normalize(input) {
    if (!input)
        return null;
    let raw = input.trim().toLowerCase();
    if (!raw)
        return null;
    if (!/^[a-z][a-z0-9+.-]*:\/\//.test(raw)) {
        raw = 'https://' + raw;
    }
    let hostname;
    try {
        hostname = new URL(raw).hostname;
    }
    catch {
        return null;
    }
    if (!hostname)
        return null;
    if (hostname === 'localhost' || IP_RE.test(hostname))
        return hostname;
    const apex = getDomain(hostname);
    return apex ?? hostname.replace(/^www\./, '');
}
export function matches(url, normalizedDomain) {
    const candidate = normalize(url);
    if (!candidate)
        return false;
    return candidate === normalizedDomain;
}
export function getHostInfo(url) {
    try {
        const parsed = parse(url);
        return { hostname: parsed.hostname, normalized: parsed.domain ?? parsed.hostname };
    }
    catch {
        return { hostname: null, normalized: null };
    }
}
