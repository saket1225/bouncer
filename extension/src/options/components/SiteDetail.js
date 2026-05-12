import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { getSettings, getUsage, setSites, getSites } from '@/shared/storage';
import { dateKey, formatRemaining, formatUsed, getUsedSeconds } from '@/shared/usage';
import { MAX_LIMIT_MINUTES, MIN_LIMIT_MINUTES } from '@/shared/constants';
export function SiteDetail({ site, onEdit }) {
    const [usedToday, setUsedToday] = useState(0);
    const [history, setHistory] = useState([]);
    const [limit, setLimit] = useState(site.dailyLimitMinutes);
    useEffect(() => {
        setLimit(site.dailyLimitMinutes);
    }, [site.dailyLimitMinutes]);
    useEffect(() => {
        let cancelled = false;
        void (async () => {
            const settings = await getSettings();
            const usage = await getUsage();
            const today = dateKey(new Date(), settings.resetTimeMinutes);
            const used = getUsedSeconds(usage, today, site.normalizedDomain);
            const days = 7;
            const series = [];
            for (let i = days - 1; i >= 0; i--) {
                const d = new Date();
                d.setDate(d.getDate() - i);
                const k = dateKey(d, settings.resetTimeMinutes);
                series.push({ date: k, seconds: usage[k]?.[site.normalizedDomain] ?? 0 });
            }
            if (cancelled)
                return;
            setUsedToday(used);
            setHistory(series);
        })();
        return () => {
            cancelled = true;
        };
    }, [site.normalizedDomain]);
    const onLimitCommit = async (newLimit) => {
        const sites = await getSites();
        if (!sites[site.normalizedDomain])
            return;
        sites[site.normalizedDomain] = {
            ...sites[site.normalizedDomain],
            dailyLimitMinutes: newLimit,
            updatedAt: Date.now(),
        };
        await setSites(sites);
    };
    const limitSeconds = site.dailyLimitMinutes * 60;
    const remaining = site.mode === 'limited' ? Math.max(0, limitSeconds - usedToday) : 0;
    const max = Math.max(1, ...history.map((h) => h.seconds));
    return (_jsxs("div", { className: "space-y-8", children: [_jsxs("div", { className: "flex items-start justify-between", children: [_jsxs("div", { children: [_jsx("span", { className: "b-label", children: "Site" }), _jsx("h2", { className: "b-h2 mt-1", children: site.normalizedDomain })] }), _jsx("button", { className: "b-btn b-btn-ghost", onClick: onEdit, children: "Edit" })] }), site.mode === 'limited' ? (_jsxs(_Fragment, { children: [_jsxs("div", { className: "grid grid-cols-2 gap-px bg-ink-600 rounded-card overflow-hidden", children: [_jsx(Stat, { label: "Used today", value: formatUsed(usedToday) }), _jsx(Stat, { label: "Remaining", value: formatRemaining(remaining) })] }), _jsxs("div", { className: "b-card p-6 space-y-3", children: [_jsxs("div", { className: "flex items-baseline justify-between", children: [_jsx("span", { className: "b-label", children: "Daily limit" }), _jsxs("span", { className: "text-paper num", children: [limit, " min"] })] }), _jsx("input", { type: "range", min: MIN_LIMIT_MINUTES, max: MAX_LIMIT_MINUTES, value: limit, onChange: (e) => setLimit(Number(e.target.value)), onMouseUp: (e) => void onLimitCommit(Number(e.target.value)), onTouchEnd: (e) => void onLimitCommit(Number(e.target.value)), className: "w-full accent-paper" })] }), _jsxs("div", { className: "b-card p-6", children: [_jsx("div", { className: "b-label mb-4", children: "Last 7 days" }), _jsx("div", { className: "flex items-end gap-2 h-24", children: history.map((h, i) => {
                                    const heightPct = (h.seconds / max) * 100;
                                    return (_jsx("div", { className: "flex-1 flex flex-col items-center gap-2", children: _jsx("div", { className: "w-full h-full flex items-end", children: _jsx("div", { className: "w-full bg-paper rounded-sm transition-all", style: { height: `${heightPct}%`, minHeight: h.seconds > 0 ? '2px' : '0px' } }) }) }, i));
                                }) }), _jsx("div", { className: "flex justify-between text-[10px] text-ink-200 mt-2 num", children: history.map((h, i) => (_jsx("span", { children: h.date.slice(5) }, i))) })] })] })) : (_jsxs("div", { className: "b-card p-6", children: [_jsx("div", { className: "b-label mb-2", children: "Mode" }), _jsx("div", { className: "text-paper", children: "Fully blocked \u2014 no daily allowance." })] })), _jsxs("div", { className: "text-xs text-ink-200 pt-4 border-t border-ink-600", children: ["Added ", new Date(site.createdAt).toLocaleDateString(), " \u00B7 Updated", ' ', new Date(site.updatedAt).toLocaleDateString()] })] }));
}
function Stat({ label, value }) {
    return (_jsxs("div", { className: "bg-ink-900 p-5", children: [_jsx("div", { className: "b-label mb-2", children: label }), _jsx("div", { className: "text-2xl tracking-tighter2 num", children: value })] }));
}
