import { ReportsPanel } from './reports-panel';

export default function ReportsPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <h1 className="text-3xl font-bold">گزارش تعاملات</h1>
      <p className="text-sm text-muted">خلاصهٔ اجرای دستورها در بازهٔ انتخابی — متمایز از گزارش تک‌تک در `/app/logs`.</p>
      <ReportsPanel />
    </div>
  );
}