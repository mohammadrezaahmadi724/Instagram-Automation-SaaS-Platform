export type OnboardingStep = {
  id: string;
  title: string;
  href: string;
  done: boolean;
  optional?: boolean;
};

export type OnboardingInput = {
  displayName: string | null;
  activeInstagram: boolean;
  ruleCount: number;
  activeRuleCount: number;
  executionCount: number;
  paidPlan: boolean;
  emailRecoveryReady: boolean;
};

export function buildOnboardingSteps(input: OnboardingInput): {
  steps: OnboardingStep[];
  percent: number;
  complete: boolean;
} {
  const steps: OnboardingStep[] = [
    {
      id: 'display-name',
      title: 'نام نمایشی را تنظیم کنید',
      href: '/app/settings',
      done: Boolean(input.displayName?.trim()),
    },
    {
      id: 'instagram',
      title: 'پیج اینستاگرام را وصل کنید',
      href: '/app/instagram',
      done: input.activeInstagram,
    },
    {
      id: 'rule-created',
      title: 'اولین دستور را بسازید',
      href: '/app/automations/new',
      done: input.ruleCount > 0,
    },
    {
      id: 'rule-active',
      title: 'یک دستور را فعال کنید',
      href: '/app/automations',
      done: input.activeRuleCount > 0,
    },
    {
      id: 'first-run',
      title: 'اولین اجرا را در گزارش ببینید',
      href: '/app/logs',
      done: input.executionCount > 0,
    },
    {
      id: 'plan',
      title: 'پلن مناسب را انتخاب کنید',
      href: '/app/billing',
      done: input.paidPlan,
      optional: true,
    },
    {
      id: 'email-recovery',
      title: 'ایمیل بازیابی اضافه کنید',
      href: '/app/settings',
      done: input.emailRecoveryReady,
      optional: true,
    },
  ];
  const required = steps.filter((step) => !step.optional);
  const doneRequired = required.filter((step) => step.done).length;
  const percent = Math.round((doneRequired / required.length) * 100);
  return { steps, percent, complete: doneRequired === required.length };
}