import { PageHeader } from '@directora/ui';
import { AdminUsersDataTable } from './admin-users-data-table';

export default function AdminUsersPage() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
      <PageHeader title="کاربران و فضاها" description="جستجو، مرتب‌سازی و مدیریت وضعیت حساب" />
      <AdminUsersDataTable />
    </div>
  );
}