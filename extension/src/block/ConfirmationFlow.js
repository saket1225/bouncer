import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from 'react';
import { buildPrompts } from '@/shared/copy';
import { getSettings, getSites, getUsage } from '@/shared/storage';
import { dateKey, formatRemaining, getRemainingSeconds, getUsedSeconds } from '@/shared/usage';
export function ConfirmationFlow({ domain, target, tabId, }) {
    const [prompts, setPrompts] = useState([]);
    const [step, setStep] = useState(0);
    const [typed, setTyped] = useState('');
    const [remainingLabel, setRemainingLabel] = useState('');
    useEffect(() => {
        let cancelled = false;
        void (async () => {
            const settings = await getSettings();
            const sites = await getSites();
            const usage = await getUsage();
            const site = sites[domain];
            const date = dateKey(new Date(), settings.resetTimeMinutes);
            const used = getUsedSeconds(usage, date, domain);
            const remaining = site ? getRemainingSeconds(site, used) : 0;
            const label = formatRemaining(remaining);
            if (cancelled)
                return;
            setRemainingLabel(label);
            setPrompts(buildPrompts({ domain, minutesLeft: label }));
        })();
        return () => {
            cancelled = true;
        };
    }, [domain]);
    const current = prompts[step];
    const total = prompts.length;
    const onPrimary = async () => {
        if (current?.kind === 'type' && typed.trim().toLowerCase() !== current.expected.toLowerCase()) {
            return;
        }
        if (step === total - 1) {
            await chrome.runtime.sendMessage({ type: 'grant', tabId, domain, target });
            return;
        }
        setStep((s) => Math.min(total - 1, s + 1));
        setTyped('');
    };
    const onSecondary = async () => {
        await chrome.runtime.sendMessage({ type: 'cancel', tabId });
    };
    const progress = useMemo(() => Array.from({ length: total }), [total]);
    if (!current)
        return null;
    const primaryDisabled = current.kind === 'type' && typed.trim().toLowerCase() !== current.expected.toLowerCase();
    return (_jsxs("div", { className: "space-y-10", children: [_jsxs("div", { className: "space-y-3", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("span", { className: "b-label", children: ["Confirm to enter \u2014 ", remainingLabel, " left"] }), _jsxs("span", { className: "b-label num", children: [String(step + 1).padStart(2, '0'), " / ", String(total).padStart(2, '0')] })] }), _jsx("div", { className: "flex items-center gap-1.5", children: progress.map((_, i) => (_jsx("div", { className: `h-px flex-1 transition-colors duration-300 ${i <= step ? 'bg-paper' : 'bg-ink-500'}` }, i))) })] }), _jsxs("div", { className: "space-y-4 animate-fade-up", children: [_jsx("h1", { className: "b-h1", children: current.title }), current.sub && _jsx("p", { className: "text-ink-100 text-base max-w-md", children: current.sub }), current.kind === 'type' && (_jsx("input", { autoFocus: true, className: "b-input w-full max-w-sm mt-3 font-mono", placeholder: current.expected, value: typed, onChange: (e) => setTyped(e.target.value), onKeyDown: (e) => {
                            if (e.key === 'Enter' && !primaryDisabled)
                                void onPrimary();
                        } }))] }, step), _jsxs("div", { className: "flex items-center gap-3 pt-2", children: [_jsx("button", { className: "b-btn b-btn-primary disabled:opacity-40 disabled:cursor-not-allowed", onClick: onPrimary, disabled: primaryDisabled, children: current.primary }), _jsx("button", { className: "b-btn b-btn-ghost", onClick: onSecondary, children: current.secondary })] })] }));
}
