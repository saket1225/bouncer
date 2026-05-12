// All user-facing strings live here.

export const COPY = {
  appTitle: 'Bouncer',
  tagline: 'You said no. Bouncer remembers.',

  // Dashboard
  tabApps: 'Apps',
  tabSettings: 'Settings',
  emptyAppsTitle: 'No apps on the list yet.',
  emptyAppsBody: 'Add an app to start blocking or budgeting it.',
  addAppBtn: 'Add app',
  pickInstalledTitle: 'Pick an installed app',
  pickInstalledBody:
    'Bouncer found these in /Applications and /System/Applications. Choose one to add to the list.',
  modeBlockedLabel: 'Fully blocked',
  modeBlockedHint: 'Bouncer asks once, you confirm, and the app shuts.',
  modeLimitedLabel: 'Time limited',
  modeLimitedHint: 'A daily minute budget. Spend it, get bounced.',
  dailyLimitLabel: 'Daily limit',
  enabledLabel: 'Enabled',
  deleteLabel: 'Remove',
  deleteConfirmTitle: 'Remove this app from Bouncer?',
  deleteConfirmBody: 'Type the app name to confirm.',
  disableConfirmTitle: 'Disable Bouncer for this app?',
  disableConfirmBody: 'Sit with it for ten seconds first.',
  settingsTitle: 'Settings',
  settingsWarningPercent: 'Warning interval (% of daily limit)',
  settingsResetTime: 'Daily reset time (minutes after local midnight)',
  settingsLaunchLogin: 'Launch Bouncer at login',
  limitationsTitle: 'Honest limitations',
  quitTitle: 'Quit Bouncer?',
  quitBody:
    'Quitting means nothing gets blocked. Type "let me out" to confirm. (Yes, that is the friction.)',
  quitMagicWord: 'let me out',

  // Overlay / gate
  blockedHeadline: (name: string) => `You said no to ${name}.`,
  blockedBody: 'Bouncer remembers. There is no continue button. Walk away.',
  expiredHeadline: (name: string) => `${name} is out for today.`,
  expiredBody: 'Daily budget spent. Comes back when the day rolls over.',
  expiredReset: (label: string) => `Resets ${label}.`,
  closeOverlay: 'Close',

  warning: (percent: number, name: string) =>
    `You're ${percent}% through your ${name} budget.`,
  warningFinal: (name: string) =>
    `Last call — ${name} is at 90% of its daily budget.`,
  warningContinue: 'Yes, keep me here',
  warningOut: 'No, get me out',

  // Confirmation flow (7 steps)
  step1Title: (name: string) => `${name}?`,
  step1Body: 'Sure?',
  step1Continue: 'Open it',
  step1Cancel: 'Not now',

  step2Title: 'Are you sure-sure?',
  step2Body: 'You added this to Bouncer on purpose.',
  step2Continue: 'Still sure',
  step2Cancel: 'Actually no',

  step3Title: 'Why this app, right now?',
  step3Body:
    'No need to type it. Just hold the answer in your head for a beat.',
  step3Continue: 'I have a reason',
  step3Cancel: 'I don’t really',

  step4Title: 'Would past-you approve?',
  step4Body: 'The one who set this rule.',
  step4Continue: 'They would',
  step4Cancel: 'They wouldn’t',

  step5Title: 'How long do you think you’ll be in there?',
  step5Body: 'Be honest. Bouncer is keeping time.',
  step5Continue: 'A short visit',
  step5Cancel: 'Probably too long',

  step6Title: (name: string) => `Type "${name}" to open it.`,
  step6Body: 'Last bit of friction. Then the door opens.',
  step6Placeholder: 'app name',
  step6Continue: 'Open',
  step6Cancel: 'Forget it',

  step7Title: 'Final thought.',
  step7Body:
    'A few minutes from now, you’ll either be glad you opened it or wish you hadn’t.',
  step7Continue: 'Open anyway',
  step7Cancel: 'Walk away',
}

export type Step = {
  kind: 'choice' | 'type'
  title: string
  body: string
  primary: string
  secondary: string
  placeholder?: string
  expected?: string
}

export function buildSteps(appName: string): Step[] {
  return [
    {
      kind: 'choice',
      title: COPY.step1Title(appName),
      body: COPY.step1Body,
      primary: COPY.step1Continue,
      secondary: COPY.step1Cancel,
    },
    {
      kind: 'choice',
      title: COPY.step2Title,
      body: COPY.step2Body,
      primary: COPY.step2Continue,
      secondary: COPY.step2Cancel,
    },
    {
      kind: 'choice',
      title: COPY.step3Title,
      body: COPY.step3Body,
      primary: COPY.step3Continue,
      secondary: COPY.step3Cancel,
    },
    {
      kind: 'choice',
      title: COPY.step4Title,
      body: COPY.step4Body,
      primary: COPY.step4Continue,
      secondary: COPY.step4Cancel,
    },
    {
      kind: 'choice',
      title: COPY.step5Title,
      body: COPY.step5Body,
      primary: COPY.step5Continue,
      secondary: COPY.step5Cancel,
    },
    {
      kind: 'type',
      title: COPY.step6Title(appName),
      body: COPY.step6Body,
      primary: COPY.step6Continue,
      secondary: COPY.step6Cancel,
      placeholder: COPY.step6Placeholder,
      expected: appName,
    },
    {
      kind: 'choice',
      title: COPY.step7Title,
      body: COPY.step7Body,
      primary: COPY.step7Continue,
      secondary: COPY.step7Cancel,
    },
  ]
}
