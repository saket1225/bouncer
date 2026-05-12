import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { DELETE_FRICTION_COPY } from '@/shared/copy';
export function DeleteConfirm({ domain, onCancel, onConfirm, }) {
    const [typed, setTyped] = useState('');
    const copy = DELETE_FRICTION_COPY(domain);
    const matches = typed.trim().toLowerCase() === copy.expected.toLowerCase();
    return (_jsx("div", { className: "fixed inset-0 z-50 bg-ink-950/80 backdrop-blur-sm flex items-center justify-center px-4", children: _jsxs("div", { className: "w-full max-w-md b-card p-8 animate-fade-up", children: [_jsx("h2", { className: "b-h2 mb-2", children: copy.title }), _jsx("p", { className: "text-ink-100 text-sm mb-6", children: copy.sub }), _jsx("input", { autoFocus: true, className: "b-input w-full font-mono mb-6", placeholder: copy.expected, value: typed, onChange: (e) => setTyped(e.target.value), onKeyDown: (e) => {
                        if (e.key === 'Enter' && matches)
                            onConfirm();
                    } }), _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("button", { className: "b-btn b-btn-danger disabled:opacity-40 disabled:cursor-not-allowed", disabled: !matches, onClick: onConfirm, children: "Remove site" }), _jsx("button", { className: "b-btn b-btn-ghost", onClick: onCancel, children: "Cancel" })] })] }) }));
}
