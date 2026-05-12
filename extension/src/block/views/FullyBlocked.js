import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { FULLY_BLOCKED_COPY } from '@/shared/copy';
export function FullyBlocked({ domain }) {
    return (_jsxs("div", { className: "space-y-10", children: [_jsxs("div", { className: "space-y-3", children: [_jsx("span", { className: "b-label", children: FULLY_BLOCKED_COPY.eyebrow }), _jsx("h1", { className: "b-h1", children: domain }), _jsx("p", { className: "text-ink-100 text-base max-w-md", children: FULLY_BLOCKED_COPY.body })] }), _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("button", { className: "b-btn b-btn-primary", onClick: () => history.back(), children: "Go back" }), _jsx("button", { className: "b-btn b-btn-ghost", onClick: () => chrome.runtime.openOptionsPage(), children: "Open Bouncer" })] }), _jsx("div", { className: "flex items-center gap-2 pt-6 border-t border-ink-600", children: _jsx("span", { className: "b-chip b-chip-blocked", children: FULLY_BLOCKED_COPY.reasonChip }) })] }));
}
