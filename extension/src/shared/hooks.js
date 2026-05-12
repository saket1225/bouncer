import { useEffect, useState } from 'react';
import { getAll, onChanged } from './storage';
export function useStorage() {
    const [state, setState] = useState(null);
    useEffect(() => {
        let mounted = true;
        void getAll().then((v) => {
            if (mounted)
                setState(v);
        });
        const unsub = onChanged(async () => {
            const next = await getAll();
            if (mounted)
                setState(next);
        });
        return () => {
            mounted = false;
            unsub();
        };
    }, []);
    return state;
}
export function useCurrentTab() {
    const [tab, setTab] = useState(null);
    useEffect(() => {
        let mounted = true;
        void chrome.tabs
            .query({ active: true, currentWindow: true })
            .then((tabs) => {
            if (mounted)
                setTab(tabs[0] ?? null);
        });
    }, []);
    return tab;
}
export function useTick(ms = 1000) {
    const [n, setN] = useState(0);
    useEffect(() => {
        const id = setInterval(() => setN((x) => x + 1), ms);
        return () => clearInterval(id);
    }, [ms]);
    return n;
}
