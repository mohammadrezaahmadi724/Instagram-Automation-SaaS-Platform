import { listContactMessages } from '../../../../src/contact/contact-service';
import { ContactMessagesPanel } from './contact-messages-panel';

export const dynamic = 'force-dynamic';

export default async function AdminContactMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? '1') || 1);
  const data = (await listContactMessages(page)) ?? { messages: [], total: 0, page: 1 };
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">پیام‌های تماس</h1>
      <ContactMessagesPanel initial={data} />
    </div>
  );
}