import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { HONEST_LIMITATIONS } from '@/shared/copy';
import { setSettings } from '@/shared/storage';
export function SettingsPanel({ settings }) {
    const [warningInterval, setWarningInterval] = useState(settings.warningIntervalPercent);
    const [resetMinutes, setResetMinutes] = useState(settings.resetTimeMinutes);
    const [promptCount] = useState(settings.promptCount);
    const [saving, setSaving] = useState(false);
    const onSave = async () => {
        setSaving(true);
        try {
            await setSettings({
                ...settings,
                warningIntervalPercent: warningInterval,
                resetTimeMinutes: resetMinutes,
                promptCount,
            });
        }
        finally {
            setSaving(false);
        }
    };
    const resetHours = Math.floor(resetMinutes / 60);
    const resetMins = resetMinutes % 60;
    return (_jsxs("div", { className: "space-y-10", children: [_jsxs("div", { children: [_jsx("h2", { className: "b-h2 mb-1", children: "Settings" }), _jsx("p", { className: "text-sm text-ink-200", children: "Tune Bouncer to your taste." })] }), _jsxs("section", { className: "b-card p-6 space-y-6", children: [_jsxs("div", { className: "space-y-3", children: [_jsxs("div", { className: "flex items-baseline justify-between", children: [_jsx("label", { className: "b-label", children: "Warning interval" }), _jsxs("span", { className: "text-paper num", children: [warningInterval, "%"] })] }), _jsx("input", { type: "range", min: 5, max: 50, step: 5, value: warningInterval, onChange: (e) => setWarningInterval(Number(e.target.value)), className: "w-full accent-paper" }), _jsxs("p", { className: "text-xs text-ink-200", children: ["Bouncer nags you each time you cross another ", warningInterval, "% of a site's daily limit."] })] }), _jsx("div", { className: "b-divider" }), _jsxs("div", { className: "space-y-3", children: [_jsxs("div", { className: "flex items-baseline justify-between", children: [_jsx("label", { className: "b-label", children: "Daily reset" }), _jsxs("span", { className: "text-paper num", children: [String(resetHours).padStart(2, '0'), ":", String(resetMins).padStart(2, '0')] })] }), _jsx("input", { type: "range", min: 0, max: 23 * 60 + 59, step: 30, value: resetMinutes, onChange: (e) => setResetMinutes(Number(e.target.value)), className: "w-full accent-paper" }), _jsx("p", { className: "text-xs text-ink-200", children: "Default is midnight local time. Counters reset, grants clear, warnings reset." })] }), _jsx("div", { className: "b-divider" }), _jsxs("div", { children: [_jsxs("div", { className: "flex items-baseline justify-between mb-2", children: [_jsx("label", { className: "b-label", children: "Confirmation prompts" }), _jsx("span", { className: "text-paper num", children: promptCount })] }), _jsx("p", { className: "text-xs text-ink-200", children: "The seven-step flow that gates every entry into a time-limited site. Locked at 7 for now." })] })] }), _jsx("button", { className: "b-btn b-btn-primary disabled:opacity-40", disabled: saving, onClick: onSave, children: saving ? 'Saving…' : 'Save settings' }), _jsxs("section", { children: [_jsx("h3", { className: "b-h3 mb-3", children: "Honest limitations" }), _jsx("ul", { className: "space-y-2", children: HONEST_LIMITATIONS.map((line, i) => (_jsxs("li", { className: "text-sm text-ink-100 flex gap-3", children: [_jsxs("span", { className: "text-ink-300 num", children: ["0", i + 1] }), _jsx("span", { children: line })] }, i))) })] })] }));
}
