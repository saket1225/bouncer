import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from 'react';
import { isInternalUrl, normalize } from '@/shared/domain';
import { useCurrentTab, useStorage, useTick } from '@/shared/hooks';
import { getSites, setSites } from '@/shared/storage';
import { dateKey, formatRemaining, formatUsed, getUsedSeconds } from '@/shared/usage';
export function Popup() {
    const tab = useCurrentTab();
    const state = useStorage();
    useTick(1000);
    const [adding, setAdding] = useState(false);
    const [mode, setMode] = useState('limited');
    const [limit, setLimit] = useState(10);
    const [saving, setSaving] = useState(false);
    const url = tab?.url ?? '';
    const internal = isInternalUrl(url);
    const domain = useMemo(() => (internal ? null : normalize(url)), [url, internal]);
    const site = domain && state ? state.sites[domain] ?? null : null;
    const today = useMemo(() => dateKey(new Date(), state?.settings.resetTimeMinutes ?? 0), [state?.settings.resetTimeMinutes]);
    const used = domain && state ? getUsedSeconds(state.usage, today, domain) : 0;
    const remaining = site?.mode === 'limited' ? Math.max(0, site.dailyLimitMinutes * 60 - used) : 0;
    const status = useMemo(() => {
        if (!state || !tab)
            return 'unknown';
        if (internal || !domain)
            return 'unknown';
        if (!site || !site.enabled)
            return 'untracked';
        if (site.mode === 'blocked')
            return 'blocked';
        if (site.mode === 'limited' && remaining <= 0)
            return 'expired';
        return 'limited';
    }, [state, tab, internal, domain, site, remaining]);
    useEffect(() => {
        if (!adding) {
            setMode('limited');
            setLimit(10);
        }
    }, [adding]);
    const onAdd = async () => {
        if (!domain)
            return;
        setSaving(true);
        try {
            const sites = await getSites();
            const now = Date.now();
            sites[domain] = {
                id: domain,
                rawInput: url,
                normalizedDomain: domain,
                mode,
                dailyLimitMinutes: limit,
                enabled: true,
                createdAt: now,
                updatedAt: now,
            };
            await setSites(sites);
            setAdding(false);
        }
        finally {
            setSaving(false);
        }
    };
    return (_jsxs("div", { className: "p-5 space-y-5", children: [_jsx(Header, {}), _jsxs("section", { className: "space-y-3", children: [_jsx("div", { className: "b-label", children: "Current site" }), _jsx("div", { className: "text-paper text-base tracking-tightish truncate", children: domain ?? (internal ? 'Internal browser page' : 'Unknown') }), _jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [status === 'blocked' && _jsx("span", { className: "b-chip b-chip-blocked", children: "Fully blocked" }), status === 'limited' && (_jsxs(_Fragment, { children: [_jsx("span", { className: "b-chip b-chip-limited", children: "Limited" }), _jsxs("span", { className: "text-xs text-ink-200 num", children: [formatRemaining(remaining), " left \u00B7 ", formatUsed(used), " used"] })] })), status === 'expired' && _jsx("span", { className: "b-chip b-chip-blocked", children: "Time expired" }), status === 'untracked' && _jsx("span", { className: "b-chip b-chip-muted", children: "Not tracked" }), status === 'unknown' && _jsx("span", { className: "b-chip b-chip-muted", children: "\u2014" })] }), status === 'limited' && site?.mode === 'limited' && (_jsx("div", { className: "h-1 w-full bg-ink-600 rounded-full overflow-hidden", children: _jsx("div", { className: "h-full bg-paper transition-all", style: {
                                width: `${Math.min(100, Math.round((used / (site.dailyLimitMinutes * 60)) * 100))}%`,
                            } }) }))] }), _jsx("div", { className: "b-divider" }), _jsx("section", { children: adding && domain ? (_jsxs("div", { className: "space-y-4 animate-fade-up", children: [_jsxs("div", { className: "b-label", children: ["Add ", domain] }), _jsxs("div", { className: "grid grid-cols-2 gap-2", children: [_jsx(PopupMode, { active: mode === 'limited', onClick: () => setMode('limited'), title: "Limited" }), _jsx(PopupMode, { active: mode === 'blocked', onClick: () => setMode('blocked'), title: "Blocked" })] }), mode === 'limited' && (_jsxs("div", { children: [_jsxs("div", { className: "flex items-baseline justify-between mb-2", children: [_jsx("span", { className: "b-label", children: "Daily limit" }), _jsxs("span", { className: "text-paper num", children: [limit, " min"] })] }), _jsx("input", { type: "range", min: 1, max: 60, value: limit, onChange: (e) => setLimit(Number(e.target.value)), className: "w-full accent-paper" })] })), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx("button", { className: "b-btn b-btn-primary flex-1 disabled:opacity-40", disabled: saving, onClick: onAdd, children: "Add" }), _jsx("button", { className: "b-btn b-btn-ghost", onClick: () => setAdding(false), children: "Cancel" })] })] })) : (_jsxs("div", { className: "grid grid-cols-2 gap-2", children: [_jsx("button", { className: "b-btn b-btn-primary disabled:opacity-40", disabled: !domain || !!site, onClick: () => setAdding(true), children: site ? 'Already added' : 'Add this site' }), _jsx("button", { className: "b-btn b-btn-ghost", onClick: () => chrome.runtime.openOptionsPage(), children: "Dashboard" })] })) }), _jsx("footer", { className: "pt-2 b-label opacity-50 leading-relaxed", children: "Bouncer can't stop you from disabling it in chrome://extensions. That part's on you." })] }));
}
function Header() {
    return (_jsxs("header", { className: "flex items-center justify-between", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("div", { className: "h-2 w-2 rounded-full bg-paper" }), _jsx("span", { className: "text-sm font-medium tracking-tightish", children: "Bouncer" })] }), _jsx("span", { className: "b-label", children: "on duty" })] }));
}
function PopupMode({ active, onClick, title }) {
    return (_jsx("button", { onClick: onClick, className: `text-left p-3 rounded-ctrl border text-sm transition-all ${active
            ? 'border-paper bg-ink-800 text-paper'
            : 'border-ink-600 text-ink-100 hover:border-ink-300'}`, children: title }));
}
