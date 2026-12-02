import { NotificationsList } from './notifications-list';

export default function NotificationsPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <h1 className="text-3xl font-bold">اعلان‌ها</h1>
      <p className="text-sm text-muted">اعلان‌های درون‌برنامه برای همین کاربر (ایمیل/SMS جداگانه در تنظیمات رویدادها).</p>
      <NotificationsList />
    </div>
  );
}