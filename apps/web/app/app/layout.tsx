import type { ReactNode } from 'react';
import { getPrisma } from '@directora/db';
import { trialDaysLeft } from '../../src/panel/plan-badge';
import { billingData, requireProfile } from '../../src/panel/queries';
import { PanelShell, type PanelPlanBadge } from './panel-shell';

export default async function AppLayout({ children }: { children: ReactNode }) {
  const profile = await requireProfile();
  const billing = await billingData(profile.workspace.id);
  let planBadge: PanelPlanBadge | null = null;
  if (billing.subscription) {
    const daysLeft =
      billing.subscription.status === 'TRIAL' && billing.subscription.endsAt
        ? trialDaysLeft(billing.subscription.endsAt)
        : null;
    planBadge = {
      nameFa: billing.subscription.plan.nameFa,
      status: billing.subscription.status,
      trialDaysLeft: daysLeft,
    };
  }
  const url = process.env.DATABASE_URL;
  const row = url
    ? await getPrisma(url).user.findUnique({
        where: { id: profile.user.id },
        select: { isSuperAdmin: true },
      })
    : null;
  return (
    <PanelShell
      user={profile.user}
      workspace={profile.workspace}
      workspaces={profile.workspaces}
      isSuperAdmin={row?.isSuperAdmin === true}
      planBadge={planBadge}
    >
      {children}
    </PanelShell>
  );
}
