import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { MAX_LIMIT_MINUTES, MIN_LIMIT_MINUTES } from '@/shared/constants';
import { normalize } from '@/shared/domain';
import { getSites, setSites } from '@/shared/storage';
export function SiteEditor({ mode, initial, onClose }) {
    const [raw, setRaw] = useState(initial?.rawInput ?? '');
    const [normalized, setNormalized] = useState(initial?.normalizedDomain ?? '');
    const [m, setMode] = useState(initial?.mode ?? 'limited');
    const [limit, setLimit] = useState(initial?.dailyLimitMinutes ?? 10);
    const [category, setCategory] = useState(initial?.category ?? '');
    const [error, setError] = useState(null);
    const [saving, setSaving] = useState(false);
    useEffect(() => {
        if (mode === 'edit')
            return;
        const n = normalize(raw);
        setNormalized(n ?? '');
    }, [raw, mode]);
    const valid = !!normalized && limit >= MIN_LIMIT_MINUTES && limit <= MAX_LIMIT_MINUTES;
    const onSave = async () => {
        if (!valid)
            return;
        setSaving(true);
        setError(null);
        try {
            const sites = await getSites();
            if (mode === 'create' && sites[normalized]) {
                setError(`${normalized} is already in your list.`);
                setSaving(false);
                return;
            }
            const now = Date.now();
            const next = initial
                ? {
                    ...initial,
                    mode: m,
                    dailyLimitMinutes: limit,
                    category: category.trim() || undefined,
                    updatedAt: now,
                }
                : {
                    id: normalized,
                    rawInput: raw.trim(),
                    normalizedDomain: normalized,
                    mode: m,
                    dailyLimitMinutes: limit,
                    enabled: true,
                    category: category.trim() || undefined,
                    createdAt: now,
                    updatedAt: now,
                };
            sites[normalized] = next;
            await setSites(sites);
            onClose();
        }
        finally {
            setSaving(false);
        }
    };
    return (_jsx("div", { className: "fixed inset-0 z-50 bg-ink-950/80 backdrop-blur-sm flex items-center justify-center px-4", children: _jsxs("div", { className: "w-full max-w-lg b-card p-8 animate-fade-up", children: [_jsxs("div", { className: "flex items-center justify-between mb-6", children: [_jsx("h2", { className: "b-h2", children: mode === 'create' ? 'Add site' : 'Edit site' }), _jsx("button", { className: "b-label hover:text-paper transition-colors", onClick: onClose, children: "Close" })] }), _jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "space-y-2", children: [_jsx("label", { className: "b-label block", children: "Domain" }), _jsx("input", { autoFocus: mode === 'create', disabled: mode === 'edit', className: "b-input w-full disabled:opacity-50", placeholder: "youtube.com or https://www.youtube.com/watch?v=\u2026", value: raw, onChange: (e) => setRaw(e.target.value) }), raw && (_jsxs("div", { className: "text-xs text-ink-200", children: ["Normalized:", ' ', _jsx("span", { className: normalized ? 'text-paper font-mono' : 'text-danger', children: normalized || 'unrecognized' })] }))] }), _jsxs("div", { className: "space-y-2", children: [_jsx("label", { className: "b-label block", children: "Mode" }), _jsxs("div", { className: "grid grid-cols-2 gap-2", children: [_jsx(ModeOption, { active: m === 'blocked', onClick: () => setMode('blocked'), title: "Fully blocked", sub: "No continue button. Ever." }), _jsx(ModeOption, { active: m === 'limited', onClick: () => setMode('limited'), title: "Time limited", sub: "Daily minutes with friction prompts." })] })] }), m === 'limited' && (_jsxs("div", { className: "space-y-3", children: [_jsxs("div", { className: "flex items-baseline justify-between", children: [_jsx("label", { className: "b-label", children: "Daily limit" }), _jsxs("span", { className: "text-paper num", children: [limit, " min"] })] }), _jsx("input", { type: "range", min: MIN_LIMIT_MINUTES, max: MAX_LIMIT_MINUTES, value: limit, onChange: (e) => setLimit(Number(e.target.value)), className: "w-full accent-paper" }), _jsxs("div", { className: "flex justify-between text-[10px] text-ink-200 num", children: [_jsxs("span", { children: [MIN_LIMIT_MINUTES, "m"] }), _jsxs("span", { children: [MAX_LIMIT_MINUTES, "m"] })] })] })), _jsxs("div", { className: "space-y-2", children: [_jsx("label", { className: "b-label block", children: "Category (optional)" }), _jsx("input", { className: "b-input w-full", placeholder: "social, video, news\u2026", value: category, onChange: (e) => setCategory(e.target.value) })] }), error && _jsx("div", { className: "text-sm text-danger", children: error })] }), _jsxs("div", { className: "flex items-center gap-3 mt-8", children: [_jsx("button", { className: "b-btn b-btn-primary disabled:opacity-40 disabled:cursor-not-allowed", disabled: !valid || saving, onClick: onSave, children: mode === 'create' ? 'Add site' : 'Save changes' }), _jsx("button", { className: "b-btn b-btn-ghost", onClick: onClose, children: "Cancel" })] })] }) }));
}
function ModeOption({ active, onClick, title, sub, }) {
    return (_jsxs("button", { onClick: onClick, className: `text-left p-4 rounded-ctrl border transition-all ${active
            ? 'border-paper bg-ink-800'
            : 'border-ink-600 hover:border-ink-300 hover:bg-ink-800/50'}`, children: [_jsx("div", { className: "text-sm font-medium text-paper", children: title }), _jsx("div", { className: "text-xs text-ink-200 mt-1", children: sub })] }));
}
