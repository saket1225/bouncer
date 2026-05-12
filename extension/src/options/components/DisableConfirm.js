import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { DISABLE_FRICTION_COPY } from '@/shared/copy';
const COOLDOWN_SECONDS = 10;
export function DisableConfirm({ domain, onCancel, onConfirm, }) {
    const [left, setLeft] = useState(COOLDOWN_SECONDS);
    const copy = DISABLE_FRICTION_COPY(domain);
    useEffect(() => {
        if (left <= 0)
            return;
        const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
        return () => clearInterval(id);
    }, [left]);
    return (_jsx("div", { className: "fixed inset-0 z-50 bg-ink-950/80 backdrop-blur-sm flex items-center justify-center px-4", children: _jsxs("div", { className: "w-full max-w-md b-card p-8 animate-fade-up", children: [_jsx("h2", { className: "b-h2 mb-2", children: copy.title }), _jsx("p", { className: "text-ink-100 text-sm mb-6", children: copy.sub }), _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("button", { className: "b-btn b-btn-primary disabled:opacity-40 disabled:cursor-not-allowed", disabled: left > 0, onClick: onConfirm, children: left > 0 ? `Disable in ${left}s` : 'Disable rule' }), _jsx("button", { className: "b-btn b-btn-ghost", onClick: onCancel, children: "Cancel" })] })] }) }));
}
