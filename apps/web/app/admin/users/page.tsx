import { AdminUsersDataTable } from './admin-users-data-table';

export default function AdminUsersPage() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-3">
      <AdminUsersDataTable />
    </div>
  );
}