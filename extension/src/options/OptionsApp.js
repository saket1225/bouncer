import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { useStorage } from '@/shared/hooks';
import { getSites, setSites } from '@/shared/storage';
import { dateKey, getUsedSeconds } from '@/shared/usage';
import { DeleteConfirm } from './components/DeleteConfirm';
import { DisableConfirm } from './components/DisableConfirm';
import { SettingsPanel } from './components/SettingsPanel';
import { SiteDetail } from './components/SiteDetail';
import { SiteEditor } from './components/SiteEditor';
import { SiteRow } from './components/SiteRow';
export function OptionsApp() {
    const state = useStorage();
    const [tab, setTab] = useState('sites');
    const [search, setSearch] = useState('');
    const [selectedId, setSelectedId] = useState(null);
    const [editorOpen, setEditorOpen] = useState(null);
    const [pendingDelete, setPendingDelete] = useState(null);
    const [pendingDisable, setPendingDisable] = useState(null);
    const sites = useMemo(() => Object.values(state?.sites ?? {}), [state?.sites]);
    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q)
            return sites;
        return sites.filter((s) => s.normalizedDomain.includes(q) || s.category?.toLowerCase().includes(q));
    }, [sites, search]);
    const today = useMemo(() => dateKey(new Date(), state?.settings.resetTimeMinutes ?? 0), [state?.settings.resetTimeMinutes]);
    const selected = selectedId ? state?.sites[selectedId] : null;
    const onToggleSite = async (site) => {
        if (site.enabled) {
            setPendingDisable(site);
            return;
        }
        const sitesMap = await getSites();
        sitesMap[site.normalizedDomain] = { ...site, enabled: true, updatedAt: Date.now() };
        await setSites(sitesMap);
    };
    const onConfirmDisable = async () => {
        if (!pendingDisable)
            return;
        const sitesMap = await getSites();
        sitesMap[pendingDisable.normalizedDomain] = {
            ...pendingDisable,
            enabled: false,
            updatedAt: Date.now(),
        };
        await setSites(sitesMap);
        setPendingDisable(null);
    };
    const onConfirmDelete = async () => {
        if (!pendingDelete)
            return;
        const sitesMap = await getSites();
        delete sitesMap[pendingDelete.normalizedDomain];
        await setSites(sitesMap);
        if (selectedId === pendingDelete.normalizedDomain)
            setSelectedId(null);
        setPendingDelete(null);
    };
    return (_jsxs("div", { className: "min-h-screen flex flex-col", children: [_jsxs("header", { className: "px-8 py-6 border-b border-ink-600 flex items-center justify-between", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "h-2.5 w-2.5 rounded-full bg-paper" }), _jsx("span", { className: "text-base font-medium tracking-tightish", children: "Bouncer" }), _jsx("span", { className: "b-label opacity-50", children: "v0.1" })] }), _jsxs("nav", { className: "flex items-center gap-1", children: [_jsx(TabButton, { active: tab === 'sites', onClick: () => setTab('sites'), children: "Sites" }), _jsx(TabButton, { active: tab === 'settings', onClick: () => setTab('settings'), children: "Settings" })] })] }), _jsxs("div", { className: "flex-1 grid grid-cols-1 lg:grid-cols-[1fr_440px]", children: [_jsx("div", { className: "border-r border-ink-600 min-h-0", children: tab === 'sites' ? (_jsxs("div", { className: "p-8 space-y-6 max-w-3xl", children: [_jsxs("div", { className: "flex items-end justify-between gap-6 flex-wrap", children: [_jsxs("div", { children: [_jsx("span", { className: "b-label", children: "Your list" }), _jsx("h1", { className: "b-h1 mt-1", children: "Bouncer keeps the door." })] }), _jsx("button", { className: "b-btn b-btn-primary", onClick: () => setEditorOpen({ mode: 'create' }), children: "Add site" })] }), _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("input", { className: "b-input flex-1", placeholder: "Search domains or categories\u2026", value: search, onChange: (e) => setSearch(e.target.value) }), _jsxs("span", { className: "b-label num", children: [filtered.length, " / ", sites.length] })] }), _jsx("div", { className: "b-card overflow-hidden", children: filtered.length === 0 ? (_jsxs("div", { className: "p-16 text-center", children: [_jsx("div", { className: "b-label mb-3", children: "No sites yet" }), _jsx("p", { className: "text-ink-100 text-sm max-w-sm mx-auto", children: "Add the first website you don't trust yourself around. Bouncer takes it from there." })] })) : (filtered.map((site) => (_jsx(SiteRow, { site: site, usedSeconds: getUsedSeconds(state?.usage ?? {}, today, site.normalizedDomain), selected: selectedId === site.normalizedDomain, onSelect: () => setSelectedId(site.normalizedDomain), onToggle: () => void onToggleSite(site), onDelete: () => setPendingDelete(site) }, site.normalizedDomain)))) })] })) : (_jsx("div", { className: "p-8 max-w-2xl", children: state && _jsx(SettingsPanel, { settings: state.settings }) })) }), _jsx("aside", { className: "p-8 bg-ink-900/40", children: tab === 'sites' && selected ? (_jsx(SiteDetail, { site: selected, onEdit: () => setEditorOpen({ mode: 'edit', site: selected }) })) : tab === 'sites' ? (_jsx(EmptyDetail, {})) : (_jsx(SettingsAside, {})) })] }), editorOpen && (_jsx(SiteEditor, { mode: editorOpen.mode, initial: editorOpen.site, onClose: () => setEditorOpen(null) })), pendingDelete && (_jsx(DeleteConfirm, { domain: pendingDelete.normalizedDomain, onCancel: () => setPendingDelete(null), onConfirm: () => void onConfirmDelete() })), pendingDisable && (_jsx(DisableConfirm, { domain: pendingDisable.normalizedDomain, onCancel: () => setPendingDisable(null), onConfirm: () => void onConfirmDisable() }))] }));
}
function TabButton({ active, onClick, children, }) {
    return (_jsx("button", { onClick: onClick, className: `px-3 h-9 rounded-ctrl text-sm transition-colors ${active ? 'bg-ink-800 text-paper' : 'text-ink-100 hover:text-paper hover:bg-ink-800/60'}`, children: children }));
}
function EmptyDetail() {
    return (_jsx("div", { className: "h-full flex items-center justify-center", children: _jsxs("div", { className: "max-w-xs text-center", children: [_jsx("div", { className: "b-label mb-3", children: "Select a site" }), _jsx("p", { className: "text-ink-100 text-sm", children: "Pick a row to see today's usage, history, and edit options." })] }) }));
}
function SettingsAside() {
    return (_jsx("div", { className: "h-full flex items-start", children: _jsxs("div", { className: "max-w-xs", children: [_jsx("div", { className: "b-label mb-3", children: "Heads up" }), _jsx("p", { className: "text-ink-100 text-sm leading-relaxed", children: "Bouncer is built around friction, not impossibility. The point isn't to make a website impossible \u2014 it's to make showing up there a deliberate, slightly annoying choice." })] }) }));
}
