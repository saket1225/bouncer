import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { EXPIRED_COPY } from '@/shared/copy';
import { getSettings, getSites, getUsage } from '@/shared/storage';
import { dateKey, formatHM, formatUsed, nextResetMs } from '@/shared/usage';
export function TimeExpired({ domain }) {
    const [info, setInfo] = useState(null);
    useEffect(() => {
        let cancelled = false;
        let timer = null;
        const refresh = async () => {
            const settings = await getSettings();
            const usage = await getUsage();
            const sites = await getSites();
            const site = sites[domain];
            const date = dateKey(new Date(), settings.resetTimeMinutes);
            const used = usage[date]?.[domain] ?? 0;
            const limit = site ? site.dailyLimitMinutes * 60 : used;
            const resetMs = nextResetMs(new Date(), settings.resetTimeMinutes);
            const diffMs = resetMs - Date.now();
            const h = Math.floor(diffMs / 3_600_000);
            const m = Math.floor((diffMs % 3_600_000) / 60_000);
            const countdown = `${h}h ${m}m`;
            if (cancelled)
                return;
            setInfo({
                used: formatUsed(used),
                limit: formatUsed(limit),
                reset: formatHM(new Date(resetMs)),
                countdown,
            });
        };
        void refresh();
        timer = setInterval(refresh, 30_000);
        return () => {
            cancelled = true;
            if (timer)
                clearInterval(timer);
        };
    }, [domain]);
    return (_jsxs("div", { className: "space-y-10", children: [_jsxs("div", { className: "space-y-3", children: [_jsx("span", { className: "b-label", children: EXPIRED_COPY.eyebrow }), _jsx("h1", { className: "b-h1", children: domain }), _jsx("p", { className: "text-ink-100 text-base max-w-md", children: EXPIRED_COPY.body })] }), info && (_jsxs("div", { className: "grid grid-cols-3 gap-px bg-ink-600 rounded-card overflow-hidden", children: [_jsx(Stat, { label: "Used today", value: info.used }), _jsx(Stat, { label: "Daily limit", value: info.limit }), _jsx(Stat, { label: "Resets at", value: info.reset, sub: `in ${info.countdown}` })] })), _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("button", { className: "b-btn b-btn-primary", onClick: () => history.back(), children: "Go back" }), _jsx("button", { className: "b-btn b-btn-ghost", onClick: () => chrome.runtime.openOptionsPage(), children: "Open Bouncer" })] })] }));
}
function Stat({ label, value, sub }) {
    return (_jsxs("div", { className: "bg-ink-900 p-5", children: [_jsx("div", { className: "b-label mb-2", children: label }), _jsx("div", { className: "text-2xl tracking-tighter2 num", children: value }), sub && _jsx("div", { className: "mt-1 text-xs text-ink-200 num", children: sub })] }));
}
