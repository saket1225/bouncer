import { defineManifest } from '@crxjs/vite-plugin';
export default defineManifest({
    manifest_version: 3,
    name: 'Bouncer',
    short_name: 'Bouncer',
    version: '0.1.0',
    description: 'A strict, friction-first website blocker. Block sites fully, or give them a daily minute budget — no easy backdoor.',
    permissions: ['storage', 'tabs', 'webNavigation', 'alarms', 'scripting', 'idle'],
    host_permissions: ['<all_urls>'],
    background: {
        service_worker: 'src/background/service-worker.ts',
        type: 'module',
    },
    action: {
        default_popup: 'src/popup/popup.html',
        default_title: 'Bouncer',
        default_icon: {
            16: 'icons/icon-16.png',
            32: 'icons/icon-32.png',
        },
    },
    options_page: 'src/options/options.html',
    content_scripts: [
        {
            matches: ['<all_urls>'],
            js: ['src/content/activity.ts'],
            run_at: 'document_start',
            all_frames: false,
        },
    ],
    web_accessible_resources: [
        {
            resources: ['src/block/block.html', 'assets/*'],
            matches: ['<all_urls>'],
        },
    ],
    icons: {
        16: 'icons/icon-16.png',
        32: 'icons/icon-32.png',
        48: 'icons/icon-48.png',
        128: 'icons/icon-128.png',
    },
});
