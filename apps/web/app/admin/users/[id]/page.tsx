import { PageHeader } from '@directora/ui';
import { notFound } from 'next/navigation';
import { getAdminUserDetail } from '../../../../src/admin/service';
import { AdminUserDetailPanel } from './admin-user-detail-panel';

export default async function AdminUserDetailPage(context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const detail = await getAdminUserDetail(id);
  if (!detail) notFound();
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader title="جزئیات کاربر" description="اشتراک، پرداخت، CRM" />
      <AdminUserDetailPanel initial={detail} />
    </div>
  );
}