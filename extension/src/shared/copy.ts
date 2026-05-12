export interface PromptContext {
  domain: string
  minutesLeft: string
}

export type PromptStep =
  | { kind: 'choice'; title: string; sub?: string; primary: string; secondary: string }
  | { kind: 'type'; title: string; sub?: string; expected: string; primary: string; secondary: string }

export function buildPrompts(ctx: PromptContext): PromptStep[] {
  return [
    {
      kind: 'choice',
      title: `You have ${ctx.minutesLeft} left on ${ctx.domain} today.`,
      sub: 'Still want in?',
      primary: 'Yeah, I want in',
      secondary: 'Take me back',
    },
    {
      kind: 'choice',
      title: 'You blocked this for a reason.',
      sub: 'That reason still exists. Continue?',
      primary: 'Continue',
      secondary: 'On second thought, no',
    },
    {
      kind: 'choice',
      title: 'Is this actually needed?',
      sub: 'Or are you just negotiating with your attention span?',
      primary: 'It is actually needed',
      secondary: 'You got me — back out',
    },
    {
      kind: 'choice',
      title: 'Once you enter, the timer starts.',
      sub: 'No takebacks. No pause button.',
      primary: 'Understood',
      secondary: 'Not today',
    },
    {
      kind: 'choice',
      title: 'Refreshing won’t save you.',
      sub: 'New tabs won’t save you either. The clock runs.',
      primary: 'I get it',
      secondary: 'Back out',
    },
    {
      kind: 'type',
      title: `Type the domain to confirm.`,
      sub: `Spell it correctly: ${ctx.domain}`,
      expected: ctx.domain,
      primary: 'Confirm',
      secondary: 'Cancel',
    },
    {
      kind: 'choice',
      title: 'Final call.',
      sub: 'Let me in?',
      primary: 'Let me in',
      secondary: 'Nope',
    },
  ]
}

export const INTERVAL_WARNING_COPY = (percent: number, usedMinutes: number, remaining: string, domain: string) => ({
  title: `You’ve spent ${usedMinutes}m on ${domain} today.`,
  sub: `That’s ${percent}% of your daily limit. ${remaining} left.`,
  primary: 'Yes, continue',
  secondary: 'No, get me out',
})

export const FINAL_WARNING_COPY = (remaining: string, domain: string) => ({
  title: `Final warning.`,
  sub: `You’ve burned 90% of ${domain} today. Only ${remaining} left.`,
  primary: 'Use the last bit',
  secondary: 'Get me out now',
})

export const FULLY_BLOCKED_COPY = {
  eyebrow: 'Access denied',
  body: 'You told Bouncer to keep this one shut.',
  reasonChip: 'Fully blocked',
}

export const EXPIRED_COPY = {
  eyebrow: 'Time’s up.',
  body: 'You’ve used your daily allowance. Try again after the reset.',
}

export const DELETE_FRICTION_COPY = (domain: string) => ({
  title: `Remove ${domain}?`,
  sub: `Type ${domain} below to confirm. Bouncer won’t guard it anymore.`,
  expected: domain,
})

export const DISABLE_FRICTION_COPY = (domain: string) => ({
  title: `Disable ${domain}?`,
  sub: 'This pauses the rule. You’ll have a 10s cooldown to reconsider.',
  expected: domain,
})

export const HONEST_LIMITATIONS = [
  'Anyone with access to chrome://extensions can disable Bouncer in two clicks. Bouncer can’t prevent that.',
  'Incognito only works if you manually enable Bouncer in incognito mode.',
  'Other browsers, devices, and DNS-level workarounds are out of scope.',
  'The goal is to remove casual bypasses, not to be prison-grade security.',
]
