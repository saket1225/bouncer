import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo } from 'react';
import { ConfirmationFlow } from './ConfirmationFlow';
import { Shell } from './Shell';
import { FullyBlocked } from './views/FullyBlocked';
import { TimeExpired } from './views/TimeExpired';
export function BlockPage() {
    const params = useMemo(() => new URLSearchParams(window.location.search), []);
    const type = (params.get('type') ?? 'blocked');
    const domain = params.get('domain') ?? '';
    const target = params.get('target') ?? '';
    const tabId = Number(params.get('tabId') ?? '-1');
    return (_jsxs(Shell, { children: [type === 'blocked' && _jsx(FullyBlocked, { domain: domain }), type === 'expired' && _jsx(TimeExpired, { domain: domain }), type === 'confirm' && tabId >= 0 && target && (_jsx(ConfirmationFlow, { domain: domain, target: target, tabId: tabId }))] }));
}
