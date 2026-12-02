import { OrdersDataTable } from './orders-data-table';

export default function OrdersPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <h1 className="text-3xl font-bold">سفارش‌ها</h1>
      <OrdersDataTable />
    </div>
  );
}