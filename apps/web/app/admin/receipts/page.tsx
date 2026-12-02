import { PageHeader } from '@directora/ui';
import { AdminReceiptsDataTable } from './admin-receipts-data-table';

export default function AdminReceiptsPage() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
      <PageHeader
        title="سفارش‌ها و فیش‌ها"
        description="بررسی فیش اشتراک و حمایت (کارت‌به‌کارت — بدون درگاه آنلاین)"
      />
      <AdminReceiptsDataTable />
    </div>
  );
}
