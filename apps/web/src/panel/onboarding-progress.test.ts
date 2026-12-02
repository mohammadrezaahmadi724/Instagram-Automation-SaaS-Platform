import { describe, expect, it } from 'vitest';
import { buildOnboardingSteps } from './onboarding-progress';

describe('buildOnboardingSteps', () => {
  it('marks required steps from real flags', () => {
    const { percent, complete } = buildOnboardingSteps({
      displayName: 'مریم',
      activeInstagram: true,
      ruleCount: 1,
      activeRuleCount: 1,
      executionCount: 2,
      paidPlan: false,
      emailRecoveryReady: false,
    });
    expect(percent).toBe(100);
    expect(complete).toBe(true);
  });

  it('ignores optional steps in percent', () => {
    const { percent } = buildOnboardingSteps({
      displayName: null,
      activeInstagram: false,
      ruleCount: 0,
      activeRuleCount: 0,
      executionCount: 0,
      paidPlan: true,
      emailRecoveryReady: true,
    });
    expect(percent).toBe(0);
  });
});