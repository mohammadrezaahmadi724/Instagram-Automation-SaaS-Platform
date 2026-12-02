import { listAccounts } from '../../../../src/instagram/queries';
import { requireProfile } from '../../../../src/panel/queries';
import { AutoReplyWizard } from '../../../../src/components/auto-reply-wizard';
import { SimpleKindWizard } from '../../../../src/components/simple-kind-wizard';
import { AutomationForm } from '../automation-form';

const allowedTriggers = new Set(['POST_COMMENT', 'LIVE_COMMENT', 'DM', 'STORY_REPLY']);

export default async function NewAutomationPage({
  searchParams,
}: {
  searchParams: Promise<{ trigger?: string; kind?: string }>;
}) {
  const profile = await requireProfile();
  const { trigger, kind } = await searchParams;
  const accounts = await listAccounts(profile.workspace.id);
  const initialTrigger =
    trigger && allowedTriggers.has(trigger) ? trigger : undefined;

  const useAutoWizard = kind === 'auto';
  const simpleKind =
    kind === 'form' || kind === 'showcase' || kind === 'payment' ? kind : null;
  const heading =
    useAutoWizard
      ? 'پاسخ خودکار'
      : simpleKind === 'form'
        ? 'فرم‌ساز'
        : simpleKind === 'showcase'
          ? 'ویترین‌ساز'
          : simpleKind === 'payment'
            ? 'دستور پرداخت'
            : 'دستور تازه';

  return (
    <div className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-6">
      <h1 className="text-3xl font-bold">{heading}</h1>
      {accounts.length === 0 ? (
        <p className="text-subtle">اول یک حساب اینستاگرام وصل کنید.</p>
      ) : useAutoWizard ? (
        <AutoReplyWizard
          accounts={accounts.map((account) => ({ id: account.id, username: account.username }))}
          {...(initialTrigger ? { defaultTrigger: initialTrigger } : {})}
        />
      ) : simpleKind ? (
        <SimpleKindWizard
          kind={simpleKind}
          accounts={accounts.map((account) => ({ id: account.id, username: account.username }))}
        />
      ) : (
        <AutomationForm
          accounts={accounts.map((account) => ({ id: account.id, username: account.username }))}
          {...(initialTrigger ? { defaultTrigger: initialTrigger } : {})}
        />
      )}
    </div>
  );
}